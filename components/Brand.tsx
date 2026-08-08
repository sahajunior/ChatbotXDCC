import Link from 'next/link'
import { Icon } from '@/components/Icon'

export function Brand({ compact = false, href = '/dashboard' }: { compact?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={compact ? 'Chatbot workspace' : undefined}
      className="group inline-flex items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-brand/25"
    >
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand text-brand-contrast shadow-soft">
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_70%_15%,rgba(255,255,255,.48),transparent_42%)]" />
        <Icon name="spark" className="relative size-5" strokeWidth="2" />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block text-sm font-semibold tracking-[-0.01em] text-ink">Chatbot</span>
          <span className="block text-xs text-ink-faint">Agent workspace</span>
        </span>
      )}
    </Link>
  )
}
