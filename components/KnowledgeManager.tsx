'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useFeedback } from '@/components/FeedbackProvider'
import { Icon } from '@/components/Icon'
import { apiFetch, uploadFileWithProgress } from '@/lib/client-api'

type KnowledgeFile = { id: string; filename: string; createdAt: string }

export function KnowledgeManager({ projectId }: { projectId: string }) {
  const { notify, online } = useFeedback()
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<KnowledgeFile[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fileToRemove, setFileToRemove] = useState<KnowledgeFile | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const closeRemove = useCallback(() => setFileToRemove(null), [])

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await apiFetch(`/api/projects/${projectId}/files`, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load knowledge files.')
        const data = await response.json()
        if (!controller.signal.aborted) setFiles(data.files || [])
      } catch (reason) {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load knowledge files.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [projectId])

  async function upload(file: File) {
    if (file.size > 2 * 1024 * 1024) { setError('Files must be 2 MB or smaller.'); return }
    if (!online) { setError('You’re offline. Reconnect and try the upload again.'); return }
    setBusy(true)
    setError('')
    setUploadProgress(0)
    try {
      const data = await uploadFileWithProgress<{ file: KnowledgeFile }>(`/api/projects/${projectId}/files`, file, setUploadProgress)
      setFiles((current) => [{ id: data.file.id, filename: data.file.filename, createdAt: data.file.createdAt }, ...current])
      notify(`${file.name} added to knowledge.`, { tone: 'success' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not upload this file.')
    } finally {
      setBusy(false)
      setUploadProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function remove(file: KnowledgeFile) {
    setBusy(true)
    setError('')
    try {
      const response = await apiFetch(`/api/projects/${projectId}/files/${file.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Could not remove this file.')
      setFiles((current) => current.filter((item) => item.id !== file.id))
      setFileToRemove(null)
      notify(`${file.filename} removed from knowledge.`, { tone: 'success' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove this file.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="surface-card mt-6 rounded-2xl p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div><div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand"><Icon name="file" className="size-4" /></span><h2 className="text-base font-semibold text-ink">Knowledge files</h2></div><p className="mt-2 max-w-xl text-xs leading-5 text-ink-muted">Upload text, Markdown, CSV, or JSON files. Select files from chat when they should inform a response.</p></div>
        <input ref={inputRef} type="file" accept=".txt,.md,.markdown,.csv,.json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file) }} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="control-focus inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-panel px-4 text-xs font-semibold text-ink shadow-soft hover:bg-panel-muted disabled:opacity-50"><Icon name="plus" className="size-4" />{busy ? 'Working...' : 'Upload file'}</button>
      </div>
      {error && <div className="mt-4 rounded-xl border border-danger/20 bg-danger-soft p-3 text-xs text-danger" role="alert">{error}</div>}
      {uploadProgress !== null && (
        <div className="mt-4 rounded-xl border border-brand/20 bg-brand-soft p-3 text-xs text-brand" role="status">
          <div className="flex items-center justify-between gap-3"><span className="font-semibold">Uploading knowledge</span><span>{uploadProgress}%</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand/15" role="progressbar" aria-label="Knowledge upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}><span className="block h-full rounded-full bg-brand transition-[width]" style={{ width: `${uploadProgress}%` }} /></div>
        </div>
      )}
      <div className="mt-5 border-t border-line pt-5">
        {loading ? <p className="text-xs text-ink-faint">Loading knowledge...</p> : files.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-panel-muted px-5 py-8 text-center"><Icon name="file" className="mx-auto size-5 text-ink-faint" /><p className="mt-2 text-sm font-medium text-ink">No knowledge added</p><p className="mt-1 text-xs text-ink-muted">Upload a small text-based file to ground future responses.</p></div>
        ) : (
          <ul className="divide-y divide-line">{files.map((file) => <li key={file.id} className="flex items-center gap-3 py-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-panel-muted text-ink-muted"><Icon name="file" className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{file.filename}</p><p className="mt-0.5 text-[11px] text-ink-faint">Added {new Date(file.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p></div><button type="button" onClick={() => setFileToRemove(file)} disabled={busy} className="control-focus min-h-10 rounded-lg px-2 text-xs font-semibold text-ink-faint hover:bg-danger-soft hover:text-danger disabled:opacity-50">Remove</button></li>)}</ul>
        )}
      </div>
      </section>
      <ConfirmDialog
        open={Boolean(fileToRemove)}
        busy={busy}
        title="Remove this knowledge file?"
        description={`${fileToRemove?.filename || 'This file'} will no longer be available as project context. The rest of the agent remains unchanged.`}
        confirmLabel="Remove file"
        onCancel={closeRemove}
        onConfirm={() => { if (fileToRemove) void remove(fileToRemove) }}
      />
    </>
  )
}
