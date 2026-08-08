import { getOpenRouterEnvironment } from '@/lib/env'

type ChatProviderErrorCode = 'cancelled' | 'rate_limit' | 'timeout' | 'unavailable'

export class ChatProviderError extends Error {
  constructor(readonly code: ChatProviderErrorCode, message: string) {
    super(message)
    this.name = 'ChatProviderError'
  }
}

function cancellationError() {
  return new ChatProviderError('cancelled', 'Generation stopped.')
}

function unavailableError() {
  return new ChatProviderError('unavailable', 'The model provider is temporarily unavailable. Please try again.')
}

function emptyResponseError() {
  return new ChatProviderError('unavailable', 'The model returned no answer. Please try again.')
}

function normalizeProviderError(value: unknown) {
  if (typeof value !== 'object' || value === null) return unavailableError()
  const error = value as { code?: unknown; metadata?: { error_type?: unknown } }
  const code = typeof error.code === 'number' ? error.code : Number(error.code)
  const errorType = error.metadata?.error_type

  if (code === 429 || errorType === 'rate_limit_exceeded') {
    return new ChatProviderError('rate_limit', 'The model is busy. Please try again shortly.')
  }
  if ([408, 504].includes(code) || errorType === 'timeout') {
    return new ChatProviderError('timeout', 'The model took too long to respond. Please try again.')
  }
  return unavailableError()
}

function delay(ms: number, signal?: AbortSignal) {
  if (!signal) return new Promise<void>((resolve) => setTimeout(resolve, ms))
  if (signal.aborted) return Promise.reject(cancellationError())

  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    function onAbort() {
      clearTimeout(timer)
      reject(cancellationError())
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export async function streamChat(
  messages: { role: string; content: string }[],
  systemPrompt: string,
  onChunk: (chunk: string) => void,
  options: { signal?: AbortSignal } = {},
): Promise<string> {
  const { apiKey, model, chatUrl, timeoutMs } = getOpenRouterEnvironment()
  const maxRetries = 2
  let lastError = new ChatProviderError('rate_limit', 'The model is busy. Please try again shortly.')

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const retryDelay = Math.min(2_000 * Math.pow(2, attempt - 1), 10_000)
      await delay(retryDelay, options.signal)
    }

    if (options.signal?.aborted) throw cancellationError()

    const timeoutController = new AbortController()
    const timeout = setTimeout(() => timeoutController.abort(), timeoutMs)
    const signal = options.signal
      ? AbortSignal.any([options.signal, timeoutController.signal])
      : timeoutController.signal

    try {
      const response = await fetch(chatUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages,
          ],
        }),
        signal,
      })

      if (response.status === 429) {
        await response.body?.cancel()
        lastError = new ChatProviderError('rate_limit', 'The model is busy. Please try again shortly.')
        continue
      }

      if (!response.ok) {
        await response.body?.cancel()
        console.error('OpenRouter request failed', { status: response.status })
        throw unavailableError()
      }

      if (!response.body) {
        throw unavailableError()
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''
      let buffer = ''
      let streamError: ChatProviderError | null = null

      function consume(line: string) {
        if (!line.startsWith('data: ')) return
        const data = line.slice(6)
        if (!data || data === '[DONE]') return

        try {
          const parsed = JSON.parse(data)
          if (parsed.error) {
            streamError = normalizeProviderError(parsed.error)
            return
          }
          const delta = parsed.choices?.[0]?.delta?.content
          if (typeof delta === 'string' && delta) {
            fullResponse += delta
            onChunk(delta)
          }
        } catch {
          // Ignore one malformed provider event without discarding later events.
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        buffer += decoder.decode(value, { stream: !done })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() || ''
        lines.forEach(consume)
        if (done) break
      }
      if (buffer.trim()) consume(buffer)

      if (streamError) {
        if (!fullResponse.trim() && attempt < maxRetries) {
          lastError = streamError
          continue
        }
        throw streamError
      }
      if (!fullResponse.trim()) {
        lastError = emptyResponseError()
        if (attempt < maxRetries) continue
        throw lastError
      }

      return fullResponse
    } catch (error) {
      if (options.signal?.aborted) throw cancellationError()
      if (timeoutController.signal.aborted) {
        throw new ChatProviderError('timeout', 'The model took too long to respond. Please try again.')
      }
      if (error instanceof ChatProviderError) throw error
      console.error('OpenRouter stream failed', error)
      throw unavailableError()
    } finally {
      clearTimeout(timeout)
    }
  }

  throw lastError
}
