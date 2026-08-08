'use client'

export function RetryButton({ label = 'Try again' }: { label?: string }) {
  return <button type="button" onClick={() => window.location.reload()} className="control-focus mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover">{label}</button>
}
