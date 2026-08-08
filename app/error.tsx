'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Brand } from '@/components/Brand'
import { Icon } from '@/components/Icon'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])

  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-dvh place-items-center bg-canvas px-5 py-12 outline-none">
      <div className="w-full max-w-lg text-center">
        <div className="flex justify-center"><Brand href="/" /></div>
        <div className="surface-card mt-8 rounded-3xl px-6 py-10 shadow-float sm:px-10">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-danger-soft text-danger"><Icon name="close" className="size-6" /></span>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-danger">Something went wrong</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink">This view could not load</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-ink-muted">Try the request again. If it still fails, return to your workspace and continue from there.</p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <button type="button" onClick={() => reset()} className="control-focus inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover">Try again</button>
            <Link href="/dashboard" className="control-focus inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-panel px-4 text-sm font-semibold text-ink hover:bg-panel-muted">Open dashboard</Link>
          </div>
        </div>
      </div>
    </main>
  )
}
