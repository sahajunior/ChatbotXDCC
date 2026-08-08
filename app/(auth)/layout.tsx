import { Brand } from '@/components/Brand'
import { Icon } from '@/components/Icon'

const benefits = [
  'Create reusable agents with focused instructions',
  'Bring project knowledge into every conversation',
  'Keep streaming chat history in one workspace',
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-dvh bg-canvas outline-none lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden border-r border-line bg-canvas-strong p-12 lg:flex lg:flex-col">
        <div className="absolute -left-40 -top-40 size-[34rem] rounded-full bg-brand/10 blur-3xl" />
        <div className="relative"><Brand href="/" /></div>
        <div className="relative my-auto max-w-xl py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
            <Icon name="spark" className="size-3.5" /> AI workspace
          </span>
          <h2 className="mt-6 text-5xl font-semibold leading-[1.05] tracking-[-0.05em] text-ink">Turn focused instructions into useful conversations.</h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-ink-muted">Build agents around real work, add the context they need, and pick up every conversation where you left it.</p>
          <ul className="mt-9 space-y-4">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-3 text-sm text-ink-muted">
                <span className="grid size-6 place-items-center rounded-full bg-success-soft text-success"><Icon name="check" className="size-3.5" strokeWidth="2.2" /></span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-faint">Designed for clear, context-rich AI work.</p>
      </section>

      <section className="flex min-h-dvh flex-col px-5 py-5 sm:px-8">
        <div className="lg:hidden"><Brand compact href="/" /></div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </section>
    </main>
  )
}
