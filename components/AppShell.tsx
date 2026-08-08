'use client'

import { useCallback, useState, type ReactNode } from 'react'
import { Brand } from '@/components/Brand'
import { Icon } from '@/components/Icon'
import { ModalDrawer } from '@/components/ModalDrawer'
import { WorkspaceNav } from '@/components/WorkspaceNav'

export function AppShell({ children, email }: { children: ReactNode; email?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-panel/92 backdrop-blur-xl lg:block">
        <WorkspaceNav email={email} />
      </aside>

      <section className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-panel/90 px-4 backdrop-blur-xl lg:hidden">
          <Brand compact />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="control-focus grid size-10 place-items-center rounded-xl border border-line bg-panel text-ink-muted hover:text-ink"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            aria-controls="workspace-navigation-drawer"
            aria-haspopup="dialog"
          >
            <Icon name="menu" />
          </button>
        </header>

        <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 outline-none">{children}</main>
      </section>

      <div className="lg:hidden">
        <ModalDrawer id="workspace-navigation-drawer" open={mobileOpen} onClose={closeMobile} side="left" label="Workspace navigation">
          <WorkspaceNav email={email} onNavigate={closeMobile} />
        </ModalDrawer>
      </div>
    </div>
  )
}
