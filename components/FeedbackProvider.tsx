'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Icon } from '@/components/Icon'

type ToastTone = 'neutral' | 'success' | 'error'
type Toast = { id: number; message: string; tone: ToastTone }
type FeedbackContextValue = {
  notify: (message: string, options?: { tone?: ToastTone; duration?: number }) => void
  online: boolean
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null)

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function getOnlineSnapshot() {
  return navigator.onLine
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const online = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true)
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Set<number>())

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback((message: string, options: { tone?: ToastTone; duration?: number } = {}) => {
    const id = ++nextId.current
    const duration = options.duration ?? (options.tone === 'error' ? 6000 : 4000)
    setToasts((current) => [...current.slice(-2), { id, message, tone: options.tone || 'neutral' }])
    const timer = window.setTimeout(() => {
      dismiss(id)
      timers.current.delete(timer)
    }, duration)
    timers.current.add(timer)
  }, [dismiss])

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const value = useMemo(() => ({ notify, online }), [notify, online])

  return (
    <FeedbackContext.Provider value={value}>
      {!online && (
        <div className="fixed inset-x-3 top-3 z-[90] mx-auto flex min-h-11 max-w-lg items-center justify-center gap-2 rounded-xl border border-warning/30 bg-panel px-4 py-2 text-center text-sm font-medium text-ink shadow-float" role="status" aria-live="assertive">
          <Icon name="wifi-off" className="size-[18px] text-warning" /> You’re offline. Drafts stay here; network actions will wait.
        </div>
      )}
      {children}
      <div className={`pointer-events-none fixed inset-x-3 z-[80] flex flex-col items-end gap-2 sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-96 ${online ? 'top-3' : 'top-20'}`} aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm shadow-float ${toast.tone === 'error' ? 'border-danger/25 bg-danger-soft text-danger' : toast.tone === 'success' ? 'border-success/25 bg-success-soft text-success' : 'border-line-strong bg-panel text-ink'}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
            <Icon name={toast.tone === 'error' ? 'close' : toast.tone === 'success' ? 'check' : 'spark'} className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 leading-5">{toast.message}</span>
            <button type="button" onClick={() => dismiss(toast.id)} className="control-focus grid size-9 shrink-0 place-items-center rounded-lg opacity-70 hover:bg-black/5 hover:opacity-100" aria-label="Dismiss notification"><Icon name="close" className="size-3.5" /></button>
          </div>
        ))}
      </div>
    </FeedbackContext.Provider>
  )
}

export function useFeedback() {
  const value = useContext(FeedbackContext)
  if (!value) throw new Error('useFeedback must be used within FeedbackProvider')
  return value
}
