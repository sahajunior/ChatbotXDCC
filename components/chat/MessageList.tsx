'use client'

import { useEffect, useRef } from 'react'
import { Icon } from '@/components/Icon'
import { ChatMessage } from '@/components/chat/ChatMessage'
import type { ChatMessage as ChatMessageType } from '@/lib/useChatWorkspace'

const suggestions = [
  'Summarize what you can help me with',
  'Create a clear step-by-step plan',
  'Ask me the questions you need first',
]

export function MessageList({ messages, streamContent, streaming, onSuggestion }: {
  messages: ChatMessageType[]
  streamContent: string
  streaming: boolean
  onSuggestion: (text: string) => void
}) {
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    bottomRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' })
  }, [messages, streamContent])

  return (
    <div className="scrollbar-subtle flex-1 overflow-y-auto px-4 py-6 sm:px-8 lg:px-10">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col">
        {messages.length === 0 && !streaming ? (
          <div className="my-auto py-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="spark" className="size-7" /></span>
            <h2 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-ink">Start with a clear request</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">Share a goal, paste context, or attach a knowledge file. Your agent will use its saved instructions automatically.</p>
            <div className="mx-auto mt-6 grid max-w-xl gap-2 sm:grid-cols-3">
              {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => onSuggestion(suggestion)} className="control-focus min-h-11 rounded-xl border border-line bg-panel px-3 py-3 text-left text-xs leading-5 text-ink-muted shadow-soft transition-colors hover:border-brand/35 hover:text-ink">{suggestion}</button>)}
            </div>
          </div>
        ) : (
          <div className="space-y-5 sm:space-y-6">
            {messages.map((message) => <ChatMessage key={message.id} message={message} />)}
            {streaming && streamContent && <ChatMessage streaming message={{ id: 'streaming', role: 'assistant', content: streamContent, createdAt: new Date().toISOString() }} />}
            {streaming && !streamContent && (
              <div className="flex items-center gap-3 text-sm text-ink-muted">
                <span className="grid size-8 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name="spark" className="size-4" /></span>
                <span className="surface-card inline-flex gap-1 rounded-2xl rounded-bl-md px-4 py-4" role="status" aria-label="Agent is thinking">
                  {[0, 1, 2].map((item) => <span key={item} className="size-1.5 animate-bounce rounded-full bg-ink-faint" style={{ animationDelay: `${item * 140}ms` }} />)}
                </span>
              </div>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
