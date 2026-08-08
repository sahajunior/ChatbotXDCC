import { Icon } from '@/components/Icon'

export default function WorkspaceLoading() {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] place-items-center px-5 lg:min-h-dvh" role="status" aria-live="polite">
      <div className="text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="spark" className="size-6 animate-pulse" /></span>
        <p className="mt-4 text-sm font-semibold text-ink">Loading workspace</p>
        <p className="mt-1 text-xs text-ink-faint">Restoring your latest context...</p>
      </div>
    </div>
  )
}
