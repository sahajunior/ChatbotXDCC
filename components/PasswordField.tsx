'use client'

import { useState } from 'react'
import { Icon } from '@/components/Icon'
import { MAX_PASSWORD_LENGTH } from '@/lib/limits'

type PasswordFieldProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete: 'current-password' | 'new-password'
  showStrength?: boolean
}

export function PasswordField({ value, onChange, placeholder, autoComplete, showStrength = false }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const strength = [value.length >= 8, /[a-zA-Z]/.test(value), /\d|[^a-zA-Z0-9]/.test(value)].filter(Boolean).length

  return (
    <div>
      <label htmlFor="password" className="block text-sm font-medium text-ink">Password</label>
      <div className="relative mt-2">
        <input
          id="password"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          minLength={autoComplete === 'new-password' ? 8 : undefined}
          maxLength={MAX_PASSWORD_LENGTH}
          autoComplete={autoComplete}
          className="control-focus min-h-11 w-full rounded-xl border border-line-strong bg-panel-muted px-3 pr-11 text-sm text-ink placeholder:text-ink-faint"
          placeholder={placeholder}
        />
        <button type="button" onClick={() => setVisible((current) => !current)} className="control-focus absolute right-0.5 top-0.5 grid size-10 place-items-center rounded-lg text-ink-faint hover:bg-panel hover:text-ink" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
          <Icon name={visible ? 'eye-off' : 'eye'} className="size-[18px]" />
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2" aria-live="polite">
          <div className="flex gap-1">{[1, 2, 3].map((level) => <span key={level} className={`h-1 flex-1 rounded-full ${strength >= level ? (strength === 3 ? 'bg-success' : 'bg-brand') : 'bg-line'}`} />)}</div>
          <p className="mt-1.5 text-xs text-ink-faint">Use 8+ characters with letters and a number or symbol.</p>
        </div>
      )}
    </div>
  )
}
