'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useFeedback } from '@/components/FeedbackProvider'
import { Icon, type IconName } from '@/components/Icon'
import { apiFetch } from '@/lib/client-api'

const templates: { title: string; description: string; prompt: string; icon: IconName }[] = [
  { title: 'Blank agent', description: 'Start from your own instructions.', prompt: '', icon: 'plus' },
  { title: 'Support copilot', description: 'Warm, concise customer help.', prompt: 'You are a concise customer support specialist. Be warm, acknowledge the issue, ask only for necessary context, and finish with a clear next step.', icon: 'message' },
  { title: 'Research assistant', description: 'Organize findings and unknowns.', prompt: 'You are a rigorous research assistant. Separate evidence from inference, cite provided context, identify unknowns, and end with a concise synthesis.', icon: 'search' },
  { title: 'Writing partner', description: 'Clear, audience-aware drafts.', prompt: 'You are an expert writing partner. Ask about audience and goal when unclear, preserve the author’s voice, and produce direct, well-structured drafts.', icon: 'file' },
]

export default function NewProjectPage() {
  const router = useRouter()
  const { notify, online } = useFeedback()
  const [name, setName] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function chooseTemplate(index: number) {
    setSelectedTemplate(index)
    setSystemPrompt(templates[index].prompt)
    if (!name && index > 0) setName(templates[index].title)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await apiFetch('/api/projects', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({ name, systemPrompt }),
      })
      const data = await response.json()
      if (!response.ok) { setError(data.error || 'Could not create this agent.'); return }
      notify('Agent created.', { tone: 'success' })
      router.push(`/projects/${data.project.id}/chat`)
    } catch {
      setError(online ? 'Could not create this agent.' : 'You’re offline. Your agent details are still here.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell max-w-5xl">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">New agent</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">Create an agent</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Choose a starting point, then tailor the instructions around one clear job.</p></div>
        <Link href="/dashboard" className="control-focus inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-ink-muted hover:bg-panel-muted hover:text-ink">Cancel</Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <section>
          <h2 className="text-sm font-semibold text-ink">Start with a template</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1" role="group" aria-label="Agent templates">
            {templates.map((template, index) => (
              <button key={template.title} type="button" onClick={() => chooseTemplate(index)} aria-pressed={selectedTemplate === index} className={`control-focus flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${selectedTemplate === index ? 'border-brand/40 bg-brand-soft' : 'border-line bg-panel hover:border-line-strong'}`}>
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${selectedTemplate === index ? 'bg-brand text-brand-contrast' : 'bg-panel-muted text-ink-muted'}`}><Icon name={template.icon} className="size-4" /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{template.title}</span><span className="mt-0.5 block text-xs text-ink-muted">{template.description}</span></span>
                {selectedTemplate === index && <Icon name="check" className="ml-auto size-4 shrink-0 text-brand" />}
              </button>
            ))}
          </div>
        </section>

        <form onSubmit={handleSubmit} className="surface-card space-y-6 rounded-2xl p-5 sm:p-7">
          {error && <div className="rounded-xl border border-danger/20 bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</div>}
          <div>
            <div className="flex items-center justify-between"><label htmlFor="name" className="text-sm font-semibold text-ink">Agent name</label><span id="name-count" className="text-[11px] text-ink-faint">{name.length}/80</span></div>
            <p id="name-help" className="mt-1 text-xs text-ink-muted">Use a name that describes the job, not the technology.</p>
            <input id="name" type="text" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} aria-describedby="name-help name-count" className="control-focus mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-panel-muted px-3 text-sm text-ink placeholder:text-ink-faint" placeholder="Customer support copilot" />
          </div>
          <div>
            <div className="flex items-center justify-between"><label htmlFor="prompt" className="text-sm font-semibold text-ink">Instructions</label><span id="prompt-count" className="text-[11px] text-ink-faint">{systemPrompt.length}/4000</span></div>
            <p id="prompt-help" className="mt-1 text-xs text-ink-muted">Include role, tone, expected output, and important constraints.</p>
            <textarea id="prompt" value={systemPrompt} onChange={(event) => setSystemPrompt(event.target.value)} rows={9} maxLength={4000} aria-describedby="prompt-help prompt-count" className="control-focus mt-2 w-full resize-y rounded-xl border border-line-strong bg-panel-muted px-3 py-3 text-sm leading-6 text-ink placeholder:text-ink-faint" placeholder="You are a concise support specialist..." />
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-ink-faint">You can change these settings anytime.</p>
            <button type="submit" disabled={loading || !name.trim()} aria-busy={loading} className="control-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-contrast shadow-soft hover:bg-brand-hover disabled:opacity-50"><Icon name="spark" className={`size-[18px] ${loading ? 'animate-pulse' : ''}`} />{loading ? 'Creating...' : 'Create agent'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
