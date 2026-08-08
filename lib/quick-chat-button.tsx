'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useFeedback } from '@/components/FeedbackProvider'
import { Icon } from '@/components/Icon'
import { apiFetch } from '@/lib/client-api'

export function QuickChatButton({ variant = 'button', onStarted }: {
  variant?: 'button' | 'nav'
  onStarted?: () => void
}) {
  const router = useRouter()
  const { notify } = useFeedback()
  const [loading, setLoading] = useState(false)

  async function handleQuickChat() {
    setLoading(true)
    try {
      const res = await apiFetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: 'Quick Chat',
          type: 'chat',
          systemPrompt: 'You are a helpful assistant.',
        }),
      })
      if (res.status === 401) return
      const data = await res.json()
      if (data.project) {
        notify('Quick chat ready.', { tone: 'success' })
        onStarted?.()
        router.push(`/projects/${data.project.id}/chat`)
      } else {
        notify('Quick chat could not start. Opening agent setup instead.', { tone: 'error' })
        router.push('/projects/new')
      }
    } catch {
      notify('Quick chat could not start. Opening agent setup instead.', { tone: 'error' })
      router.push('/projects/new')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleQuickChat}
      disabled={loading}
      aria-busy={loading}
      className={variant === 'nav'
        ? 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-panel-muted hover:text-ink disabled:opacity-50'
        : 'control-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-panel px-4 text-sm font-semibold text-ink shadow-soft transition-colors hover:bg-panel-muted disabled:opacity-50'
      }
    >
      <Icon name="message" className="size-[18px]" />
      {loading ? 'Starting...' : 'Quick chat'}
    </button>
  )
}
