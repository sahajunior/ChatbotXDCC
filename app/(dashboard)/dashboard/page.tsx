import { cookies } from 'next/headers'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { Icon } from '@/components/Icon'
import { ProjectCollection } from '@/components/ProjectCollection'
import { RetryButton } from '@/components/RetryButton'
import { QuickChatButton } from '@/lib/quick-chat-button'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Find agents and continue recent conversations.',
}

async function getProjects() {
  try {
    const token = (await cookies()).get('token')?.value
    if (!token) return { agents: [], chats: [], loadError: false }
    const { userId } = verifyToken(token)
    const all = await prisma.project.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
    return {
      agents: all.filter((project) => project.type === 'agent'),
      chats: all.filter((project) => project.type === 'chat'),
      loadError: false,
    }
  } catch {
    return { agents: [], chats: [], loadError: true }
  }
}

export default async function DashboardPage() {
  const { agents, chats, loadError } = await getProjects()
  const total = agents.length + chats.length

  return (
    <div className="page-shell">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">Your AI workspace</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">
            Build focused agents, attach the context they need, and continue every conversation from one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <QuickChatButton />
          <Link href="/projects/new" className="control-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast shadow-soft transition-colors hover:bg-brand-hover">
            <Icon name="plus" className="size-[18px]" /> New agent
          </Link>
        </div>
      </header>

      {!loadError && <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          ['Agents', agents.length, 'Reusable custom instructions'],
          ['Quick chats', chats.length, 'Fast general conversations'],
          ['Total projects', total, 'Everything in this workspace'],
        ].map(([label, value, note]) => (
          <div key={label} className="rounded-2xl border border-line bg-panel-muted/80 px-4 py-3">
            <p className="text-xs font-medium text-ink-faint">{label}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="text-2xl font-semibold tracking-[-0.03em] text-ink">{value}</p>
              <p className="hidden truncate text-xs text-ink-faint xl:block">{note}</p>
            </div>
          </div>
        ))}
      </div>}

      {loadError ? (
        <section className="surface-card mt-8 grid min-h-72 place-items-center rounded-3xl px-6 py-12 text-center" role="alert">
          <div className="max-w-md"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger"><Icon name="close" className="size-5" /></span><h2 className="mt-5 text-xl font-semibold text-ink">Workspace could not load</h2><p className="mt-2 text-sm leading-6 text-ink-muted">Your projects were not changed. Check the connection and try loading them again.</p><RetryButton label="Reload workspace" /></div>
        </section>
      ) : total === 0 ? (
        <section className="surface-card mt-8 grid min-h-80 place-items-center rounded-3xl px-6 py-12 text-center">
          <div className="max-w-md">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="spark" className="size-7" /></span>
            <h2 className="mt-5 text-xl font-semibold text-ink">Create your first agent</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Define a role and instructions, then start a conversation in a workspace built around that context.</p>
            <Link href="/projects/new" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-contrast hover:bg-brand-hover">
              <Icon name="plus" className="size-[18px]" /> New agent
            </Link>
          </div>
        </section>
      ) : <ProjectCollection projects={[...agents, ...chats].map((project) => ({ ...project, createdAt: project.createdAt.toISOString() }))} />}
    </div>
  )
}
