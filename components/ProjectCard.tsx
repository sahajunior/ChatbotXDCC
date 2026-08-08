import Link from 'next/link'
import { Icon } from '@/components/Icon'

export type ProjectSummary = {
  id: string
  name: string
  systemPrompt: string
  type: string
  createdAt: string | Date
}

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const isChat = project.type === 'chat'
  const createdAt = new Date(project.createdAt)
  const date = createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <article className="surface-card group flex min-h-52 flex-col rounded-2xl p-5 transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-float">
      <div className="flex items-start justify-between gap-4">
        <span className={`grid size-10 place-items-center rounded-xl ${isChat ? 'bg-success-soft text-success' : 'bg-brand-soft text-brand'}`}><Icon name={isChat ? 'message' : 'bot'} className="size-5" /></span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isChat ? 'bg-success-soft text-success' : 'bg-brand-soft text-brand'}`}>{isChat ? 'Quick chat' : 'Agent'}</span>
      </div>
      <div className="mt-5">
        <h3 className="truncate font-semibold tracking-[-0.01em] text-ink">{project.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-muted">{isChat ? 'General conversation without custom instructions.' : project.systemPrompt || 'No instructions added yet.'}</p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
        <time dateTime={createdAt.toISOString()} className="text-xs text-ink-faint">{date}</time>
        <div className="flex items-center gap-1">
          {!isChat && <Link href={`/projects/${project.id}`} className="control-focus grid size-10 place-items-center rounded-lg text-ink-faint hover:bg-panel-muted hover:text-ink" aria-label={`Settings for ${project.name}`}><Icon name="settings" className="size-4" /></Link>}
          <Link href={`/projects/${project.id}/chat`} className="control-focus inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-brand hover:bg-brand-soft">Open <Icon name="chevron-right" className="size-3.5" /></Link>
        </div>
      </div>
    </article>
  )
}
