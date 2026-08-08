import Link from 'next/link'
import { Icon } from '@/components/Icon'
import type { ChatProject } from '@/lib/useChatWorkspace'

export function ChatHeader({ project, streaming, contextOpen, onOpenContext }: { project: ChatProject; streaming: boolean; contextOpen: boolean; onOpenContext: () => void }) {
  return (
    <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-line bg-panel/82 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/dashboard" className="control-focus grid size-10 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-panel-muted hover:text-ink" aria-label="Back to dashboard">
          <Icon name="arrow-left" className="size-[18px]" />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-ink sm:text-base">{project.name}</h1>
            <span className={`hidden items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold sm:inline-flex ${streaming ? 'bg-brand-soft text-brand' : 'bg-success-soft text-success'}`} aria-live="polite">
              <span className={`size-1.5 rounded-full ${streaming ? 'animate-pulse bg-brand' : 'bg-success'}`} /> {streaming ? 'Generating' : 'Ready'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-faint">{project.type === 'chat' ? 'Quick chat' : 'Custom agent'}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {project.type !== 'chat' && (
          <Link href={`/projects/${project.id}`} className="control-focus hidden min-h-10 items-center gap-2 rounded-lg px-3 text-xs font-medium text-ink-muted hover:bg-panel-muted hover:text-ink sm:inline-flex">
            <Icon name="settings" className="size-4" /> Settings
          </Link>
        )}
        <button type="button" onClick={onOpenContext} className="control-focus grid size-10 place-items-center rounded-lg text-ink-muted hover:bg-panel-muted hover:text-ink xl:hidden" aria-label="Open project context" aria-controls="project-context-drawer" aria-expanded={contextOpen} aria-haspopup="dialog">
          <Icon name="file" className="size-[18px]" />
        </button>
      </div>
    </header>
  )
}
