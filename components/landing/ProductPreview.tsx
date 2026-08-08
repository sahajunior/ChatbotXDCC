import { Icon } from '@/components/Icon'

export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-brand/10 blur-3xl" />
      <div className="surface-card relative overflow-hidden rounded-[1.75rem] border-line-strong bg-canvas shadow-float">
        <div className="flex h-11 items-center gap-2 border-b border-line bg-panel px-4">
          <span className="size-2 rounded-full bg-danger/70" /><span className="size-2 rounded-full bg-warning/70" /><span className="size-2 rounded-full bg-success/70" />
          <span className="ml-2 text-[10px] font-medium text-ink-faint">Customer support copilot</span>
        </div>
        <div className="grid min-h-[360px] grid-cols-[116px_1fr] sm:grid-cols-[160px_1fr]">
          <aside className="border-r border-line bg-panel p-3 sm:p-4">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name="spark" className="size-4" /></span>
            <p className="mt-4 truncate text-[10px] font-semibold text-ink sm:text-xs">Support copilot</p>
            <p className="mt-1 text-[9px] text-ink-faint">Custom agent</p>
            <div className="mt-6 border-t border-line pt-4">
              <p className="text-[8px] font-semibold uppercase tracking-widest text-ink-faint">Knowledge</p>
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-panel-muted px-2 py-2 text-[9px] text-ink-muted"><Icon name="file" className="size-3" /> policy.md</div>
            </div>
          </aside>
          <div className="flex min-w-0 flex-col p-4 sm:p-6">
            <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-brand px-3 py-2 text-[10px] leading-4 text-white sm:text-xs">Write a warm response for a damaged order.</div>
            <div className="mt-5 flex gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name="spark" className="size-3" /></span>
              <div className="max-w-[88%] rounded-xl rounded-bl-sm border border-line bg-panel px-3 py-2 text-[10px] leading-4 text-ink sm:text-xs sm:leading-5">
                I’m sorry your order arrived damaged. Send your order number and a quick photo, and we’ll arrange a refund or replacement.
              </div>
            </div>
            <div className="mt-auto flex items-center gap-2 rounded-xl border border-line bg-panel p-2 shadow-soft">
              <Icon name="paperclip" className="size-4 text-ink-faint" /><span className="flex-1 text-[10px] text-ink-faint">Message your agent...</span><span className="grid size-7 place-items-center rounded-lg bg-brand text-brand-contrast"><Icon name="send" className="size-3" /></span>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3 shadow-float sm:flex">
        <span className="grid size-8 place-items-center rounded-full bg-success-soft text-success"><Icon name="check" className="size-4" /></span>
        <div><p className="text-xs font-semibold text-ink">Context connected</p><p className="text-[10px] text-ink-faint">Knowledge ready for chat</p></div>
      </div>
    </div>
  )
}

