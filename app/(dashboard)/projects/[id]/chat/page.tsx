'use client'

import { useCallback, useState } from 'react'
import { useParams } from 'next/navigation'
import { Icon } from '@/components/Icon'
import { ChatComposer } from '@/components/chat/ChatComposer'
import { ChatContextPanel } from '@/components/chat/ChatContextPanel'
import { ChatHeader } from '@/components/chat/ChatHeader'
import { MessageList } from '@/components/chat/MessageList'
import { ModalDrawer } from '@/components/ModalDrawer'
import { useChatWorkspace } from '@/lib/useChatWorkspace'

export default function ChatPage() {
  const projectId = useParams<{ id: string }>().id
  const chat = useChatWorkspace(projectId)
  const [contextOpen, setContextOpen] = useState(false)
  const closeContext = useCallback(() => setContextOpen(false), [])

  if (chat.loading) {
    return (
      <div className="grid h-[calc(100dvh-4rem)] place-items-center lg:h-dvh">
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="spark" className="size-6 animate-pulse" /></span>
          <p className="mt-4 text-sm font-medium text-ink">Opening conversation</p>
          <p className="mt-1 text-xs text-ink-faint">Loading project context...</p>
        </div>
      </div>
    )
  }

  if (!chat.project) {
    return <div className="page-shell"><div className="rounded-2xl border border-danger/20 bg-danger-soft p-4 text-sm text-danger">{chat.error || 'This conversation is unavailable.'}</div></div>
  }

  const contextProps = {
    project: chat.project,
    files: chat.files,
    attachedFileIds: chat.attachedFileIds,
    onRename: chat.renameProject,
    onToggleFile: chat.toggleFile,
  }

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-[520px] flex-col overflow-hidden lg:h-dvh">
      <ChatHeader project={chat.project} streaming={chat.streaming} contextOpen={contextOpen} onOpenContext={() => setContextOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-line xl:block"><ChatContextPanel {...contextProps} /></aside>
        <section className="flex min-w-0 flex-1 flex-col">
          <MessageList messages={chat.messages} streamContent={chat.streamContent} streaming={chat.streaming} onSuggestion={chat.setInput} />
          {chat.error && (
            <div className="mx-auto mb-2 flex w-[calc(100%-1.5rem)] max-w-4xl items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3 py-2.5 text-xs text-danger" role="alert">
              <span className="flex-1">{chat.error}</span>
              {chat.lastFailedInput && <button type="button" onClick={chat.restoreFailedMessage} className="control-focus min-h-10 shrink-0 rounded-lg px-2 font-semibold underline underline-offset-2">Restore message</button>}
              <button type="button" onClick={() => chat.setError('')} className="control-focus grid size-10 shrink-0 place-items-center rounded-lg hover:bg-danger/10" aria-label="Dismiss error"><Icon name="close" className="size-3.5" /></button>
            </div>
          )}
          <ChatComposer input={chat.input} files={chat.files} attachedFileIds={chat.attachedFileIds} streaming={chat.streaming} uploadingFile={chat.uploadingFile} uploadProgress={chat.uploadProgress} online={chat.online} onInput={chat.setInput} onSend={chat.sendMessage} onStop={chat.stopStreaming} onUpload={chat.uploadFile} onRemoveFile={chat.toggleFile} />
        </section>
      </div>

      <div className="xl:hidden">
        <ModalDrawer id="project-context-drawer" open={contextOpen} onClose={closeContext} side="right" label="Project context">
          <ChatContextPanel {...contextProps} />
        </ModalDrawer>
      </div>
    </div>
  )
}
