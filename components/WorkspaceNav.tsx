'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Brand } from '@/components/Brand'
import { Icon, type IconName } from '@/components/Icon'
import { LogoutButton } from '@/lib/logout-button'
import { QuickChatButton } from '@/lib/quick-chat-button'

type WorkspaceNavProps = {
  email?: string
  onNavigate?: () => void
}

function NavLink({ href, icon, label, active, onClick }: {
  href: string
  icon: IconName
  label: string
  active: boolean
  onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`control-focus flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
        active ? 'bg-brand-soft text-brand' : 'text-ink-muted hover:bg-panel-muted hover:text-ink'
      }`}
    >
      <Icon name={icon} className="size-[18px]" />
      {label}
    </Link>
  )
}

export function WorkspaceNav({ email, onNavigate }: WorkspaceNavProps) {
  const pathname = usePathname()
  const initial = email?.trim().charAt(0).toUpperCase() || 'U'

  return (
    <div className="flex h-full flex-col px-4 py-5">
      <div className="px-2"><Brand /></div>

      <div className="mt-8">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-faint">Workspace</p>
        <nav aria-label="Workspace" className="mt-2 space-y-1">
          <NavLink href="/dashboard" icon="dashboard" label="Dashboard" active={pathname === '/dashboard'} onClick={onNavigate} />
          <NavLink href="/projects/new" icon="plus" label="New agent" active={pathname === '/projects/new'} onClick={onNavigate} />
          <QuickChatButton variant="nav" onStarted={onNavigate} />
        </nav>
      </div>

      <div className="mt-8 rounded-2xl border border-line bg-panel-muted p-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
          <Icon name="spark" className="size-4" />
        </div>
        <p className="mt-3 text-sm font-medium text-ink">Build with context</p>
        <p className="mt-1 text-xs leading-5 text-ink-muted">Give each agent focused instructions and knowledge files.</p>
      </div>

      <div className="mt-auto border-t border-line pt-4">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{initial}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">{email || 'Signed in'}</span>
          <LogoutButton compact />
        </div>
      </div>
    </div>
  )
}
