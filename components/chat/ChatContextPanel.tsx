'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/Icon'
import type { ChatFile, ChatProject } from '@/lib/useChatWorkspace'

type ContextPanelProps = {
  project: ChatProject
  files: ChatFile[]
  attachedFileIds: string[]
  onRename: (name: string) => Promise<boolean>
  onToggleFile: (id: string) => void
}

export function ChatContextPanel({ project, files, attachedFileIds, onRename, onToggleFile }: ContextPanelProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(project.name)

  async function submitName() {
    if (await onRename(name)) setEditing(false)
  }

  return (
    <div className="flex h-full flex-col bg-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name="bot" className="size-5" /></div>
      </div>

      <div className="mt-5">
        {editing ? (
          <form onSubmit={(event) => { event.preventDefault(); void submitName() }}>
            <label className="sr-only" htmlFor="project-name">Project name</label>
            <input id="project-name" value={name} onChange={(event) => setName(event.target.value)} onBlur={() => void submitName()} autoFocus className="control-focus min-h-10 w-full rounded-xl border border-line-strong bg-panel-muted px-3 text-sm font-semibold text-ink" />
          </form>
        ) : (
          <button type="button" onClick={() => { setName(project.name); setEditing(true) }} className="control-focus group min-h-10 max-w-full rounded-lg text-left">
            <span className="block truncate text-base font-semibold tracking-[-0.02em] text-ink group-hover:text-brand">{project.name}</span>
            <span className="mt-1 block text-xs text-ink-faint">Click to rename</span>
          </button>
        )}
      </div>

      <div className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-faint">Knowledge</h2>
          <span className="rounded-full bg-panel-muted px-2 py-0.5 text-[11px] text-ink-faint">{files.length}</span>
        </div>
        {files.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {files.map((file) => {
              const selected = attachedFileIds.includes(file.id)
              return (
                <li key={file.id}>
                  <button type="button" onClick={() => onToggleFile(file.id)} aria-pressed={selected} className={`control-focus flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${selected ? 'border-brand/35 bg-brand-soft text-brand' : 'border-line bg-panel-muted text-ink-muted hover:border-line-strong hover:text-ink'}`}>
                    <Icon name={selected ? 'check' : 'file'} className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{file.filename}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-line-strong bg-panel-muted p-4 text-center">
            <p className="text-xs leading-5 text-ink-muted">Attach a text file from the composer to add project knowledge.</p>
          </div>
        )}
      </div>

      <div className="mt-auto rounded-2xl bg-panel-muted p-4">
        <p className="text-xs font-medium text-ink">Conversation context</p>
        <p className="mt-1 text-xs leading-5 text-ink-muted">Selected knowledge applies to your next message only.</p>
        {project.type !== 'chat' && <Link href={`/projects/${project.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-hover"><Icon name="settings" className="size-3.5" /> Agent settings</Link>}
      </div>
    </div>
  )
}
