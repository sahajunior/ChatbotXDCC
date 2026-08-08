import Link from 'next/link'
import { Brand } from '@/components/Brand'
import { Icon } from '@/components/Icon'
import { ProductPreview } from '@/components/landing/ProductPreview'

const features = [
  ['bot', 'Focused agents', 'Save role, tone, and operating instructions for work you repeat.'],
  ['file', 'Knowledge-aware', 'Attach project context and choose exactly when it joins a conversation.'],
  ['message', 'Conversation continuity', 'Stream responses, preserve history, and return without losing context.'],
] as const

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh overflow-hidden bg-canvas outline-none">
      <nav className="mx-auto flex h-20 max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <span className="sm:hidden"><Brand compact href="/" /></span>
        <span className="hidden sm:inline"><Brand href="/" /></span>
        <div className="flex items-center gap-2">
          <Link href="/login" className="control-focus inline-flex min-h-10 items-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-ink-muted hover:bg-panel-muted hover:text-ink">Log in</Link>
          <Link href="/register" className="control-focus inline-flex min-h-10 items-center whitespace-nowrap rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover"><span className="sm:hidden">Sign up</span><span className="hidden sm:inline">Create workspace</span></Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-[1240px] gap-14 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:pb-32 lg:pt-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand"><Icon name="spark" className="size-3.5" /> Build agents around real work</span>
          <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.02] tracking-[-0.055em] text-ink sm:text-6xl lg:text-7xl">Useful AI starts with clear context.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">Create focused assistants, give them the knowledge they need, and keep every conversation organized in one calm workspace.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="control-focus inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover">Start building free <Icon name="chevron-right" className="size-4" /></Link>
            <Link href="/login" className="control-focus inline-flex min-h-12 items-center justify-center rounded-xl border border-line-strong bg-panel px-5 text-sm font-semibold text-ink shadow-soft hover:bg-panel-muted">Open your workspace</Link>
          </div>
          <p className="mt-4 text-xs text-ink-faint">No model picker. No complex setup. Start with one focused agent.</p>
        </div>
        <ProductPreview />
      </section>

      <section id="features" className="border-y border-line bg-panel/55">
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Built for focus</p><h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">Everything needed for context-rich chat. Nothing noisy.</h2></div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {features.map(([icon, title, description]) => (
              <article key={title} className="surface-card rounded-2xl p-6"><span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name={icon} className="size-5" /></span><h3 className="mt-5 font-semibold text-ink">{title}</h3><p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
        <div className="rounded-[2rem] border border-line bg-canvas-strong px-6 py-12 text-center sm:px-10 lg:py-16">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="spark" className="size-6" /></span>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">Build one useful agent today.</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">Write the instructions, attach the context, and start testing in minutes.</p>
          <Link href="/register" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover">Create your workspace <Icon name="chevron-right" className="size-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-line"><div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-8 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>Chatbot · Focused AI workspaces</span><div className="flex gap-5"><Link href="/login" className="hover:text-ink">Log in</Link><Link href="/register" className="hover:text-ink">Register</Link></div></div></footer>
    </main>
  )
}
