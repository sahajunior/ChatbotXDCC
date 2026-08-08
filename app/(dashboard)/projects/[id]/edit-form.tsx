'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useFeedback } from '@/components/FeedbackProvider'
import { Icon } from '@/components/Icon'
import { apiFetch } from '@/lib/client-api'

type Props = { project: { id: string; name: string; systemPrompt: string } }

export function EditForm({ project }: Props) {
  const router = useRouter()
  const { notify } = useFeedback()
  const [name, setName] = useState(project.name)
  const [systemPrompt, setSystemPrompt] = useState(project.systemPrompt)
  const [savedSnapshot, setSavedSnapshot] = useState({ name: project.name, systemPrompt: project.systemPrompt })
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const dirty = name !== savedSnapshot.name || systemPrompt !== savedSnapshot.systemPrompt
  const closeDelete = useCallback(() => setDeleteOpen(false), [])

  useEffect(() => {
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      if (!dirty) return
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [dirty])

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setFeedback('')
    setSaving(true)
    try {
      const response = await apiFetch(`/api/projects/${project.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ name, systemPrompt }),
      })
      if (!response.ok) {
        const data = await response.json()
        setFeedback(data.error || 'Could not save your changes.')
        return
      }
      setFeedback('Saved')
      setSavedSnapshot({ name, systemPrompt })
      notify('Agent settings saved.', { tone: 'success' })
      router.refresh()
    } catch {
      setFeedback('Could not save your changes.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setFeedback('')
    try {
      const response = await apiFetch(`/api/projects/${project.id}`, { method: 'DELETE' })
      if (!response.ok) {
        setFeedback('Could not delete this project.')
        return
      }
      setDeleteOpen(false)
      router.push('/dashboard')
    } catch {
      setFeedback('Could not delete this project.')
    } finally {
      setDeleting(false)
    }
  }

  const saved = feedback === 'Saved'

  return (
    <>
      <form onSubmit={handleSave} className="surface-card mt-8 overflow-hidden rounded-2xl">
      <div className="space-y-6 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-semibold text-ink">General settings</h2><p className="mt-1 text-xs text-ink-muted">Identity and operating instructions for this agent.</p></div>{dirty && <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">Unsaved</span>}</div>
        {feedback && (
          <div className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${saved ? 'border-success/20 bg-success-soft text-success' : 'border-danger/20 bg-danger-soft text-danger'}`} role={saved ? 'status' : 'alert'}>
            <Icon name={saved ? 'check' : 'close'} className="size-4" /> {saved ? 'Changes saved.' : feedback}
          </div>
        )}

        <div>
          <label htmlFor="name" className="text-sm font-semibold text-ink">Agent name</label>
          <p className="mt-1 text-xs leading-5 text-ink-muted">Shown in your dashboard and conversation header.</p>
          <input id="name" type="text" value={name} onChange={(event) => setName(event.target.value)} required className="control-focus mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-panel-muted px-3 text-sm text-ink" />
        </div>

        <div>
          <label htmlFor="prompt" className="text-sm font-semibold text-ink">Instructions</label>
          <p className="mt-1 text-xs leading-5 text-ink-muted">Define the role, response style, and constraints this agent should follow.</p>
          <textarea id="prompt" value={systemPrompt} onChange={(event) => setSystemPrompt(event.target.value)} rows={7} className="control-focus mt-2 w-full resize-y rounded-xl border border-line-strong bg-panel-muted px-3 py-3 text-sm leading-6 text-ink" />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving || !name.trim() || !dirty} className="control-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-contrast shadow-soft transition-colors hover:bg-brand-hover disabled:opacity-50">
            <Icon name={saving ? 'spark' : 'check'} className={`size-[18px] ${saving ? 'animate-pulse' : ''}`} />
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-line bg-danger-soft/45 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div><p className="text-sm font-semibold text-ink">Delete project</p><p className="mt-1 text-xs leading-5 text-ink-muted">Permanently removes this agent, its files, and conversation history.</p></div>
        <button type="button" onClick={() => setDeleteOpen(true)} disabled={deleting} className="control-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-danger/30 px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft disabled:opacity-50">
          {deleting ? 'Deleting...' : 'Delete project'}
        </button>
      </div>
      </form>
      <ConfirmDialog
        open={deleteOpen}
        busy={deleting}
        title="Delete this project?"
        description="This permanently removes the agent, its knowledge files, and all conversation history. This action cannot be undone."
        confirmLabel="Delete project"
        onCancel={closeDelete}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
