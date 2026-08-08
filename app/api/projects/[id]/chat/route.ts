import { NextRequest } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ChatProviderError, streamChat } from '@/lib/openrouter'
import {
  CHAT_HISTORY_LIMIT,
  MAX_ATTACHED_FILES,
  MAX_CHAT_MESSAGE_LENGTH,
  MAX_FILE_CONTEXT_CHARACTERS,
} from '@/lib/limits'
import { enforceRateLimit, rateLimitResponse } from '@/lib/rate-limit'

const CHAT_RATE_LIMIT = { limit: 20, windowMs: 60 * 1_000 }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  const userId = getUserFromRequest(request)
  if (!userId) return new Response('Unauthorized', { status: 401 })

  const rateLimit = await enforceRateLimit({ key: `chat:${userId}`, ...CHAT_RATE_LIMIT })
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit)

  const project = await prisma.project.findUnique({ where: { id } })
  if (!project) return new Response('Project not found', { status: 404 })
  if (project.userId !== userId) return new Response('Forbidden', { status: 403 })

  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }
  if (!isRecord(rawBody)) return new Response('Invalid request body', { status: 400 })

  const message = rawBody.message
  if (typeof message !== 'string' || message.trim().length === 0) {
    return new Response('Message is required', { status: 400 })
  }
  const userContent = message.trim()
  if (userContent.length > MAX_CHAT_MESSAGE_LENGTH) {
    return new Response(`Message must be ${MAX_CHAT_MESSAGE_LENGTH} characters or fewer`, { status: 400 })
  }

  const rawFileIds = rawBody.fileIds
  if (rawFileIds !== undefined && (!Array.isArray(rawFileIds) || rawFileIds.some((fileId) => typeof fileId !== 'string' || !fileId))) {
    return new Response('File IDs must be a list of identifiers', { status: 400 })
  }
  if (Array.isArray(rawFileIds) && rawFileIds.length > MAX_ATTACHED_FILES) {
    return new Response(`Attach no more than ${MAX_ATTACHED_FILES} files`, { status: 400 })
  }
  const fileIds = [...new Set((rawFileIds as string[] | undefined) || [])]

  let augmentedUserContent = userContent
  if (fileIds.length > 0) {
    const attachedFiles = await prisma.file.findMany({
      where: { id: { in: fileIds }, projectId: id },
      select: { id: true, filename: true, content: true },
    })
    if (attachedFiles.length !== fileIds.length) {
      return new Response('One or more attached files are unavailable', { status: 400 })
    }

    const filesById = new Map(attachedFiles.map((file) => [file.id, file]))
    const fileContext = fileIds
      .map((fileId) => filesById.get(fileId)!)
      .map((file) => `[File: ${file.filename}]\n${file.content}`)
      .join('\n\n')
    if (fileContext.length > MAX_FILE_CONTEXT_CHARACTERS) {
      return new Response('Attached file context is too large. Select fewer or smaller files.', { status: 400 })
    }
    augmentedUserContent = `${fileContext}\n\n---\n\n${userContent}`
  }

  const recentHistory = await prisma.message.findMany({
    where: { projectId: id },
    orderBy: { createdAt: 'desc' },
    take: CHAT_HISTORY_LIMIT - 1,
  })

  await prisma.message.create({
    data: { projectId: id, role: 'user', content: userContent },
  })

  const chatMessages = recentHistory.reverse().map((historyMessage) => ({
    role: historyMessage.role,
    content: historyMessage.content,
  }))
  chatMessages.push({ role: 'user', content: augmentedUserContent })

  const encoder = new TextEncoder()
  const providerController = new AbortController()
  let fullResponse = ''
  let assistantSaved = false
  let clientCancelled = request.signal.aborted

  function abortProvider() {
    clientCancelled = true
    providerController.abort()
  }
  request.signal.addEventListener('abort', abortProvider, { once: true })

  async function saveAssistantResponse() {
    if (!fullResponse || assistantSaved) return
    await prisma.message.create({
      data: { projectId: id, role: 'assistant', content: fullResponse },
    })
    assistantSaved = true
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        await streamChat(
          chatMessages,
          project.systemPrompt,
          (chunk) => {
            fullResponse += chunk
            if (!clientCancelled) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`))
            }
          },
          { signal: providerController.signal },
        )

        await saveAssistantResponse()
        if (!clientCancelled) {
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        }
      } catch (error) {
        try {
          await saveAssistantResponse()
        } catch (persistenceError) {
          console.error('Assistant response persistence failed', persistenceError)
        }

        if (clientCancelled || (error instanceof ChatProviderError && error.code === 'cancelled')) return
        const message = error instanceof ChatProviderError
          ? error.message
          : 'The response could not be generated. Please try again.'
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`))
        controller.close()
      } finally {
        request.signal.removeEventListener('abort', abortProvider)
      }
    },
    cancel() {
      abortProvider()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
