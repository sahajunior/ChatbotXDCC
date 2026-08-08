import Link from 'next/link'
import type { Metadata } from 'next'
import { Brand } from '@/components/Brand'
import { Icon } from '@/components/Icon'

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The requested page could not be found.',
}

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-dvh place-items-center bg-canvas px-5 py-12 outline-none">
      <div className="w-full max-w-lg text-center">
        <div className="flex justify-center"><Brand href="/" /></div>
        <div className="surface-card mt-8 rounded-3xl px-6 py-10 shadow-float sm:px-10">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="search" className="size-6" /></span>
          <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-brand">Error 404</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink">Page not found</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-ink-muted">The page may have moved, or the address may be incomplete. Your workspace is still safe.</p>
          <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/dashboard" className="control-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover">Open dashboard <Icon name="chevron-right" className="size-4" /></Link>
            <Link href="/" className="control-focus inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-panel px-4 text-sm font-semibold text-ink hover:bg-panel-muted">Return home</Link>
          </div>
        </div>
      </div>
    </main>
  )
}
