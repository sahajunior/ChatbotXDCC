'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from '@/components/Icon'

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

type ModalDrawerProps = {
  children: ReactNode
  id: string
  label: string
  onClose: () => void
  open: boolean
  side: 'left' | 'right'
}

export function ModalDrawer({ children, id, label, onClose, open, side }: ModalDrawerProps) {
  const panelRef = useRef<HTMLElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const panel = panelRef.current
    const firstControl = panel?.querySelector<HTMLElement>(focusableSelector)
    firstControl?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const controls = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector))
      if (!controls.length) { event.preventDefault(); panel.focus(); return }
      const first = controls[0]
      const last = controls.at(-1)!
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus.current?.focus()
    }
  }, [onClose, open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={onClose} />
      <aside
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`absolute inset-y-0 w-[min(88vw,340px)] bg-panel shadow-float ${side === 'left' ? 'left-0 border-r border-line' : 'right-0 border-l border-line'}`}
      >
        <button type="button" onClick={onClose} className="control-focus absolute right-4 top-5 z-10 grid size-10 place-items-center rounded-lg text-ink-muted hover:bg-panel-muted hover:text-ink" aria-label={`Close ${label.toLowerCase()}`}>
          <Icon name="close" />
        </button>
        {children}
      </aside>
    </div>
  )
}
