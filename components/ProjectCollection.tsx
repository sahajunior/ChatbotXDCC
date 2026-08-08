'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { ProjectCard, type ProjectSummary } from '@/components/ProjectCard'

type Filter = 'all' | 'agent' | 'chat'

export function ProjectCollection({ projects }: { projects: ProjectSummary[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesType = filter === 'all' || project.type === filter
      const matchesQuery = !normalized || `${project.name} ${project.systemPrompt}`.toLowerCase().includes(normalized)
      return matchesType && matchesQuery
    })
  }, [filter, projects, query])

  return (
    <section className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 className="text-lg font-semibold text-ink">Projects</h2><p className="mt-1 text-sm text-ink-muted">Find an agent or continue a recent conversation.</p></div>
        <div className="relative w-full sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects" aria-label="Search projects" className="control-focus min-h-10 w-full rounded-xl border border-line bg-panel pl-9 pr-3 text-sm text-ink shadow-soft placeholder:text-ink-faint" />
        </div>
      </div>

      <div className="mt-5 flex gap-1 rounded-xl border border-line bg-panel-muted p-1 sm:w-fit" role="group" aria-label="Filter projects">
        {([['all', 'All'], ['agent', 'Agents'], ['chat', 'Quick chats']] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`control-focus min-h-10 flex-1 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-none ${filter === value ? 'bg-panel text-ink shadow-soft' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-panel-muted px-6 py-12 text-center">
          <Icon name="search" className="mx-auto size-6 text-ink-faint" />
          <p className="mt-3 text-sm font-semibold text-ink">No matching projects</p>
          <p className="mt-1 text-xs text-ink-muted">Try another search or create a new agent.</p>
          <Link href="/projects/new" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"><Icon name="plus" className="size-3.5" /> New agent</Link>
        </div>
      )}
    </section>
  )
}
