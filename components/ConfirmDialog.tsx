'use client'

import { useEffect, useId, useRef } from 'react'

const focusableSelector = 'button:not([disabled]), [tabindex]:not([tabindex="-1"])'

type ConfirmDialogProps = {
  busy?: boolean
  confirmLabel: string
  description: string
  onCancel: () => void
  onConfirm: () => void
  open: boolean
  title: string
}

export function ConfirmDialog({ busy = false, confirmLabel, description, onCancel, onConfirm, open, title }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cancelRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) { event.preventDefault(); onCancel(); return }
      if (event.key !== 'Tab') return
      const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector) || [])
      const first = controls[0]
      const last = controls.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previousFocus.current?.focus()
    }
  }, [busy, onCancel, open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center px-4">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={busy ? undefined : onCancel} />
      <div ref={dialogRef} role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} className="surface-card relative w-full max-w-md rounded-2xl p-6 shadow-float sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-danger">Please confirm</p>
        <h2 id={titleId} className="mt-2 text-xl font-semibold tracking-[-0.025em] text-ink">{title}</h2>
        <p id={descriptionId} className="mt-3 text-sm leading-6 text-ink-muted">{description}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" onClick={onCancel} disabled={busy} className="control-focus min-h-11 rounded-xl border border-line-strong bg-panel px-4 text-sm font-semibold text-ink hover:bg-panel-muted disabled:opacity-50">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="control-focus min-h-11 rounded-xl bg-danger px-4 text-sm font-semibold text-white shadow-soft hover:brightness-95 disabled:opacity-50">{busy ? 'Working...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
