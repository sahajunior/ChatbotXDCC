'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useFeedback } from '@/components/FeedbackProvider'
import { useUser } from '@/lib/user-context'
import { Icon } from '@/components/Icon'

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter()
  const { setUser } = useUser()
  const { notify } = useFeedback()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error('Logout failed')
      setUser(null)
      router.push('/login')
    } catch {
      notify('Could not log out. Check your connection and try again.', { tone: 'error' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      aria-busy={loading}
      className={compact
        ? 'control-focus grid size-9 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-danger-soft hover:text-danger'
        : 'control-focus inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger'
      }
      aria-label={compact ? (loading ? 'Logging out' : 'Log out') : undefined}
    >
      <Icon name="logout" className="size-[18px]" />
      {!compact && (loading ? 'Logging out...' : 'Log out')}
    </button>
  )
}
