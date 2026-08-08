export async function streamChat(
  messages: { role: string; content: string }[],
  systemPrompt: string,
  onChunk: (chunk: string) => void
): Promise<string> {
  const chatUrl = process.env.OPENROUTER_CHAT_URL || 'https://openrouter.ai/api/v1/chat/completions'
  const maxRetries = 2
  let lastError: Error | null = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const delay = Math.min(2000 * Math.pow(2, attempt - 1), 10000)
      await new Promise((r) => setTimeout(r, delay))
    }

    const response = await fetch(chatUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
      }),
    })

    if (response.status === 429) {
      lastError = new Error('Rate limited. Retrying...')
      continue
    }

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OpenRouter error: ${response.status} ${error}`)
    }

    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let fullResponse = ''
    let buffer = ''

    function consume(line: string) {
      if (!line.startsWith('data: ')) return
      const data = line.slice(6)
      if (!data || data === '[DONE]') return

      try {
        const parsed = JSON.parse(data)
        const delta = parsed.choices?.[0]?.delta?.content
        if (delta) {
          fullResponse += delta
          onChunk(delta)
        }
      } catch {
        // Ignore malformed provider events without discarding later events.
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

    return fullResponse
  }

  throw lastError || new Error('OpenRouter rate limit exceeded after retries')
}
