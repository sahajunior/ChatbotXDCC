'use client'

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'
import { Icon } from '@/components/Icon'
import type { ChatFile } from '@/lib/useChatWorkspace'
import { MAX_CHAT_MESSAGE_LENGTH } from '@/lib/limits'

type ComposerProps = {
  input: string
  files: ChatFile[]
  attachedFileIds: string[]
  streaming: boolean
  uploadingFile: boolean
  uploadProgress: number | null
  online: boolean
  onInput: (value: string) => void
  onSend: () => Promise<void>
  onStop: () => void
  onUpload: (file: File) => Promise<void>
  onRemoveFile: (id: string) => void
}

export function ChatComposer(props: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = '0px'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
  }, [props.input])

  function submit(event: FormEvent) {
    event.preventDefault()
    void props.onSend()
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void props.onSend()
    }
  }

  function onFileChange() {
    const input = fileInputRef.current
    const file = input?.files?.[0]
    if (file) void props.onUpload(file)
    if (input) input.value = ''
  }

  return (
    <div className="shrink-0 border-t border-line bg-canvas/92 px-3 pb-3 pt-3 backdrop-blur-xl sm:px-6 sm:pb-5">
      <div className="mx-auto max-w-4xl">
        {props.uploadingFile && props.uploadProgress !== null && (
          <div className="mb-2 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2 text-xs text-brand" role="status">
            <div className="flex items-center justify-between gap-3"><span className="font-semibold">Uploading knowledge</span><span>{props.uploadProgress}%</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand/15" role="progressbar" aria-label="Chat file upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={props.uploadProgress}><span className="block h-full rounded-full bg-brand transition-[width]" style={{ width: `${props.uploadProgress}%` }} /></div>
          </div>
        )}
        {props.attachedFileIds.length > 0 && (
          <div className="mb-2">
            <p className="mb-1.5 text-[11px] font-medium text-ink-faint">Attached to next message</p>
            <div className="flex flex-wrap gap-2">
            {props.attachedFileIds.map((id) => {
              const file = props.files.find((item) => item.id === id)
              return (
                <span key={id} className="inline-flex min-h-8 items-center gap-2 rounded-lg border border-brand/25 bg-brand-soft px-2.5 text-xs font-medium text-brand">
                  <Icon name="file" className="size-3.5" /><span className="max-w-44 truncate">{file?.filename || 'Attached file'}</span>
                  <button type="button" onClick={() => props.onRemoveFile(id)} className="touch-target rounded text-brand/70 hover:text-danger" aria-label={`Remove ${file?.filename || 'attached file'}`}><Icon name="close" className="size-3.5" /></button>
                </span>
              )
            })}
            </div>
          </div>
        )}

        <form onSubmit={submit} className="surface-card flex items-end gap-2 rounded-2xl p-2 shadow-float">
          <input ref={fileInputRef} type="file" accept=".txt,.md,.markdown,.csv,.json" onChange={onFileChange} className="hidden" />
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={props.streaming || props.uploadingFile || !props.online} className="control-focus grid size-10 shrink-0 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-panel-muted hover:text-ink disabled:opacity-50" aria-label="Attach knowledge file">
            <Icon name="paperclip" className={`size-[19px] ${props.uploadingFile ? 'animate-pulse' : ''}`} />
          </button>
          <label className="sr-only" htmlFor="chat-message">Message</label>
          <textarea
            ref={textareaRef}
            id="chat-message"
            rows={1}
            maxLength={MAX_CHAT_MESSAGE_LENGTH}
            value={props.input}
            onChange={(event) => props.onInput(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message your agent..."
            disabled={props.streaming}
            aria-describedby="composer-help"
            className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm leading-5 text-ink outline-none placeholder:text-ink-faint disabled:opacity-50"
          />
          {props.streaming ? (
            <button type="button" onClick={props.onStop} className="control-focus grid size-10 shrink-0 place-items-center rounded-xl bg-danger-soft text-danger transition-colors hover:bg-danger/15" aria-label="Stop generation"><Icon name="stop" className="size-[18px]" /></button>
          ) : (
            <button type="submit" disabled={!props.input.trim() || !props.online} className="control-focus grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-contrast shadow-soft transition-colors hover:bg-brand-hover disabled:bg-panel-muted disabled:text-ink-faint disabled:shadow-none" aria-label="Send message"><Icon name="send" className="size-[18px]" /></button>
          )}
        </form>
        <p id="composer-help" className="sr-only">Press Enter to send, or Shift and Enter for a new line. Attached files apply to the next message.</p>
        <p aria-hidden="true" className="mt-2 hidden text-center text-[11px] text-ink-faint sm:block">Enter to send · Shift + Enter for a new line · Files apply to the next message</p>
      </div>
    </div>
  )
}
