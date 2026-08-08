'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Icon } from '@/components/Icon'
import type { ChatMessage as ChatMessageType } from '@/lib/useChatWorkspace'

export function ChatMessage({ message, streaming = false }: { message: ChatMessageType; streaming?: boolean }) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className={`group flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name="spark" className="size-4" /></span>}
      <div className={`min-w-0 ${isUser ? 'max-w-[min(82%,680px)]' : 'max-w-[min(88%,760px)]'}`}>
        <div className={isUser
          ? 'rounded-2xl rounded-br-md bg-brand px-4 py-3 text-sm leading-6 text-white shadow-soft'
          : 'surface-card rounded-2xl rounded-bl-md px-4 py-3 text-sm text-ink sm:px-5 sm:py-4'}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="message-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>
          )}
          {streaming && <span className="ml-1 inline-block h-4 w-0.5 animate-pulse bg-brand align-middle" />}
        </div>
        <div className={`mt-1.5 flex items-center gap-2 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
          <span className="hidden text-[11px] text-ink-faint sm:inline">{isUser ? 'You' : 'Agent'}</span>
          {!streaming && <button type="button" onClick={() => void copyMessage()} className="touch-target -my-1 inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded text-[11px] text-ink-faint opacity-100 transition hover:text-ink sm:my-0 sm:h-auto sm:min-w-0 sm:justify-start sm:px-1 sm:py-0.5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label={copied ? 'Message copied' : 'Copy message'}><Icon name={copied ? 'check' : 'copy'} className="size-3" /><span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span><span className="sr-only" aria-live="polite">{copied ? 'Message copied' : ''}</span></button>}
        </div>
      </div>
      {isUser && <span className="mt-1 hidden size-8 shrink-0 place-items-center rounded-xl bg-panel-muted text-ink-muted sm:grid"><Icon name="user" className="size-4" /></span>}
    </article>
  )
}
