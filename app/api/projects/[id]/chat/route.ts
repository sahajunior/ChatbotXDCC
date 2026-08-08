import { NextRequest } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { streamChat } from '@/lib/openrouter'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const userId = getUserFromRequest(request)
  if (!userId) {
    return new Response('Unauthorized', { status: 401 })
  }

  const project = await prisma.project.findUnique({ where: { id } })
  if (!project) {
    return new Response('Project not found', { status: 404 })
  }
  if (project.userId !== userId) {
    return new Response('Forbidden', { status: 403 })
  }

  let body: { message: string; fileIds?: string[] }
  try {
    body = await request.json()
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  if (!body.message || typeof body.message !== 'string' || body.message.trim().length === 0) {
    return new Response('Message is required', { status: 400 })
  }

  const userContent = body.message.trim()

  await prisma.message.create({
    data: {
      projectId: id,
      role: 'user',
      content: userContent,
    },
  })

  const history = await prisma.message.findMany({
    where: { projectId: id },
    orderBy: { createdAt: 'asc' },
    take: 20,
  })

  const fileIds: string[] = Array.isArray(body.fileIds) ? body.fileIds : []
  let augmentedUserContent = userContent

  if (fileIds.length > 0) {
    const attachedFiles = await prisma.file.findMany({
      where: { id: { in: fileIds }, projectId: id },
    })
    if (attachedFiles.length > 0) {
      const fileContext = attachedFiles
        .map((f) => `[File: ${f.filename}]\n${f.content}`)
        .join('\n\n')
      augmentedUserContent = `${fileContext}\n\n---\n\n${userContent}`
    }
  }

  const chatMessages = history.map((m) => ({
    role: m.role,
    content: m.content,
  }))

  if (augmentedUserContent !== userContent && chatMessages.length > 0) {
    chatMessages[chatMessages.length - 1].content = augmentedUserContent
  }

  const encoder = new TextEncoder()
  let fullResponse = ''

  const stream = new ReadableStream({
    async start(controller) {
      try {
        await streamChat(chatMessages, project.systemPrompt, (chunk) => {
          fullResponse += chunk
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`))
        })

        if (fullResponse) {
          await prisma.message.create({
            data: {
              projectId: id,
              role: 'assistant',
              content: fullResponse,
            },
          })
        }

        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (error) {
        if (fullResponse) {
          await prisma.message.create({
            data: {
              projectId: id,
              role: 'assistant',
              content: fullResponse,
            },
          })
        }

        const message = error instanceof Error ? error.message : 'Stream error'
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
