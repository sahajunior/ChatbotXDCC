'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useFeedback } from '@/components/FeedbackProvider'
import { useUser } from '@/lib/user-context'
import { PasswordField } from '@/components/PasswordField'
import { MAX_EMAIL_LENGTH } from '@/lib/limits'

export default function RegisterPage() {
  const router = useRouter()
  const { setUser } = useUser()
  const { notify, online } = useFeedback()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Registration failed')
        return
      }

      setUser(data.user)
      notify('Workspace created.', { tone: 'success' })
      router.push('/dashboard')
    } catch {
      setError(online ? 'Something went wrong. Please try again.' : 'You’re offline. Reconnect, then try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="surface-card rounded-3xl p-6 shadow-float sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Get started</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink">Create your workspace</h1>
      <p className="mt-2 text-sm leading-6 text-ink-muted">Your first focused agent is only a minute away.</p>

      {error && (
        <div className="mt-5 rounded-xl border border-danger/20 bg-danger-soft p-3 text-sm text-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={MAX_EMAIL_LENGTH}
            autoComplete="email"
            className="control-focus mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-panel-muted px-3 text-sm text-ink placeholder:text-ink-faint"
            placeholder="you@example.com"
          />
        </div>

        <PasswordField value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" showStrength />

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="control-focus min-h-11 w-full rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft transition-colors hover:bg-brand-hover disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-brand hover:text-brand-hover">
          Log in
        </Link>
      </p>
    </div>
  )
}
