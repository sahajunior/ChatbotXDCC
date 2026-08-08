'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFeedback } from '@/components/FeedbackProvider'
import { apiFetch, uploadFileWithProgress } from '@/lib/client-api'
import { MAX_ATTACHED_FILES } from '@/lib/limits'

export type ChatMessage = { id: string; role: string; content: string; createdAt: string }
export type ChatProject = { id: string; name: string; type: string }
export type ChatFile = { id: string; filename: string }

async function readError(response: Response, fallback: string) {
  try {
    const data = await response.json()
    return data.error || fallback
  } catch {
    return (await response.text()) || fallback
  }
}

async function readEventStream(response: Response, onContent: (content: string) => void) {
  if (!response.body) throw new Error('The chat stream was unavailable.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullContent = ''

  function consume(frame: string) {
    const payload = frame.split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n')
    if (!payload || payload === '[DONE]') return
    const parsed = JSON.parse(payload)
    if (parsed.error) throw new Error(parsed.error)
    if (parsed.content) {
      fullContent += parsed.content
      onContent(fullContent)
    }
  }

  while (true) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const frames = buffer.split(/\r?\n\r?\n/)
    buffer = frames.pop() || ''
    frames.forEach(consume)
    if (done) break
  }
  if (buffer.trim()) consume(buffer)
  return fullContent
}

export function useChatWorkspace(projectId: string) {
  const router = useRouter()
  const { notify, online } = useFeedback()
  const [project, setProject] = useState<ChatProject | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [files, setFiles] = useState<ChatFile[]>([])
  const [attachedFileIds, setAttachedFileIds] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [streamContent, setStreamContent] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [streaming, setStreaming] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [lastFailedInput, setLastFailedInput] = useState('')
  const streamControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const options = { credentials: 'include' as const, signal: controller.signal }

    Promise.all([
      apiFetch(`/api/projects/${projectId}`, options),
      apiFetch(`/api/projects/${projectId}/messages`, options),
      apiFetch(`/api/projects/${projectId}/files`, options),
    ]).then(async ([projectResponse, messageResponse, fileResponse]) => {
      if (!projectResponse.ok) {
        if (projectResponse.status === 401) return
        if ([403, 404].includes(projectResponse.status)) router.replace('/dashboard')
        else throw new Error('Could not load this project.')
        return
      }
      const [projectData, messageData, fileData] = await Promise.all([
        projectResponse.json(),
        messageResponse.ok ? messageResponse.json() : { messages: [] },
        fileResponse.ok ? fileResponse.json() : { files: [] },
      ])
      if (controller.signal.aborted) return
      setProject(projectData.project)
      setMessages(messageData.messages || [])
      setFiles(fileData.files || [])
    }).catch((reason) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load chat.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })

    return () => controller.abort()
  }, [projectId, router])

  useEffect(() => {
    function refreshProject() {
      if (document.visibilityState !== 'visible') return
      apiFetch(`/api/projects/${projectId}`)
        .then((response) => response.ok ? response.json() : null)
        .then((data) => { if (data?.project) setProject(data.project) })
        .catch(() => undefined)
    }
    document.addEventListener('visibilitychange', refreshProject)
    return () => document.removeEventListener('visibilitychange', refreshProject)
  }, [projectId])

  async function renameProject(name: string) {
    const nextName = name.trim()
    if (!nextName || nextName === project?.name) return true
    try {
      const response = await apiFetch(`/api/projects/${projectId}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ name: nextName }),
      })
      if (!response.ok) throw new Error(await readError(response, 'Could not rename this project.'))
      const data = await response.json()
      setProject(data.project)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not rename this project.')
      return false
    }
  }

  async function uploadFile(file: File) {
    if (file.size > 2 * 1024 * 1024) {
      setError('Files must be 2 MB or smaller.')
      return
    }
    if (!online) {
      setError('You’re offline. Reconnect and try the upload again.')
      return
    }
    setUploadingFile(true)
    setUploadProgress(0)
    setError('')
    try {
      const data = await uploadFileWithProgress<{ file: ChatFile }>(`/api/projects/${projectId}/files`, file, setUploadProgress)
      setFiles((current) => [data.file, ...current])
      if (attachedFileIds.length >= MAX_ATTACHED_FILES) {
        setError(`File uploaded, but only ${MAX_ATTACHED_FILES} files can be attached to one message.`)
      } else {
        setAttachedFileIds((current) => [...current, data.file.id])
      }
      notify(`${file.name} uploaded to project knowledge.`, { tone: 'success' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload this file.')
    } finally {
      setUploadingFile(false)
      setUploadProgress(null)
    }
  }

  function toggleFile(fileId: string) {
    if (!attachedFileIds.includes(fileId) && attachedFileIds.length >= MAX_ATTACHED_FILES) {
      setError(`Attach no more than ${MAX_ATTACHED_FILES} files to one message.`)
      return
    }
    setAttachedFileIds((current) => current.includes(fileId)
      ? current.filter((id) => id !== fileId)
      : [...current, fileId])
  }

  async function sendMessage() {
    const content = input.trim()
    if (!content || streaming) return
    if (!online) {
      setError('You’re offline. Your draft is still here; reconnect to send it.')
      return
    }
    const fileIds = [...attachedFileIds]
    setInput('')
    setError('')
    setStreaming(true)
    setLastFailedInput('')
    setStreamContent('')
    setAttachedFileIds([])
    setMessages((current) => [...current, {
      id: `temp-user-${Date.now()}`, role: 'user', content, createdAt: new Date().toISOString(),
    }])

    let generatedContent = ''
    const streamController = new AbortController()
    streamControllerRef.current = streamController
    try {
      const response = await apiFetch(`/api/projects/${projectId}/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ message: content, fileIds }),
        signal: streamController.signal,
      })
      if (!response.ok) throw new Error(await readError(response, 'The message could not be sent.'))
      const assistantContent = await readEventStream(response, (nextContent) => {
        generatedContent = nextContent
        setStreamContent(nextContent)
      })
      if (!assistantContent.trim()) {
        throw new Error('The model returned no answer. Please try again.')
      }
      if (assistantContent) {
        setMessages((current) => [...current, {
          id: `temp-assistant-${Date.now()}`, role: 'assistant', content: assistantContent, createdAt: new Date().toISOString(),
        }])
      }
    } catch (reason) {
      if (generatedContent) {
        setMessages((current) => [...current, {
          id: `temp-assistant-${Date.now()}`, role: 'assistant', content: generatedContent, createdAt: new Date().toISOString(),
        }])
      }
      if (reason instanceof DOMException && reason.name === 'AbortError') {
        setError('Generation stopped.')
      } else {
        setLastFailedInput(content)
        setError(!navigator.onLine ? 'Connection lost. Restore your message, then send it when you’re back online.' : reason instanceof Error ? reason.message : 'The message could not be sent.')
      }
    } finally {
      streamControllerRef.current = null
      setStreaming(false)
      setStreamContent('')
    }
  }

  function stopStreaming() {
    streamControllerRef.current?.abort()
  }

  function restoreFailedMessage() {
    if (!lastFailedInput) return
    setInput(lastFailedInput)
    setLastFailedInput('')
    setError('')
  }

  return {
    project, messages, files, attachedFileIds, input, streamContent, error, loading, streaming, uploadingFile, uploadProgress, online, lastFailedInput,
    setInput, setError, renameProject, uploadFile, toggleFile, sendMessage, stopStreaming, restoreFailedMessage,
  }
}

export type ChatWorkspaceController = ReturnType<typeof useChatWorkspace>
