'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PasswordField } from '@/components/PasswordField'
import { useFeedback } from '@/components/FeedbackProvider'
import { useUser } from '@/lib/user-context'
import { MAX_EMAIL_LENGTH } from '@/lib/limits'

export function LoginForm({ notice }: { notice?: string }) {
  const router = useRouter()
  const { setUser } = useUser()
  const { notify } = useFeedback()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await response.json()
      if (!response.ok) { setError(data.error || 'Login failed'); return }
      setUser(data.user)
      notify('Welcome back.', { tone: 'success' })
      router.push('/dashboard')
    } catch {
      setError(navigator.onLine ? 'Something went wrong. Please try again.' : 'You’re offline. Reconnect, then try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="surface-card rounded-3xl p-6 shadow-float sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Welcome back</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink">Log in to your workspace</h1>
      <p className="mt-2 text-sm leading-6 text-ink-muted">Continue building and testing your agents.</p>

      {notice && <div className="mt-5 rounded-xl border border-brand/20 bg-brand-soft p-3 text-sm text-brand" role="status">{notice}</div>}
      {error && <div className="mt-5 rounded-xl border border-danger/20 bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={MAX_EMAIL_LENGTH} autoComplete="email" className="control-focus mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-panel-muted px-3 text-sm text-ink placeholder:text-ink-faint" placeholder="you@example.com" />
        </div>
        <PasswordField value={password} onChange={setPassword} autoComplete="current-password" placeholder="Enter your password" />
        <button type="submit" disabled={loading} aria-busy={loading} className="control-focus min-h-11 w-full rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft transition-colors hover:bg-brand-hover disabled:opacity-50">{loading ? 'Logging in...' : 'Log in'}</button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">Don&apos;t have an account? <Link href="/register" className="font-semibold text-brand hover:text-brand-hover">Register</Link></p>
    </div>
  )
}
