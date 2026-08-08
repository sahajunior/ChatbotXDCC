import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (path) => readFile(path, 'utf8')

test('root feedback layer exposes offline and toast status accessibly', async () => {
  const [layout, provider] = await Promise.all([
    read('app/layout.tsx'),
    read('components/FeedbackProvider.tsx'),
  ])
  assert.match(layout, /<FeedbackProvider>/)
  assert.match(provider, /useSyncExternalStore/)
  assert.match(provider, /navigator\.onLine/)
  assert.match(provider, /You’re offline/)
  assert.match(provider, /aria-live="polite"/)
})

test('protected requests share expired-session recovery', async () => {
  const [clientApi, chat, knowledge, settings] = await Promise.all([
    read('lib/client-api.ts'),
    read('lib/useChatWorkspace.ts'),
    read('components/KnowledgeManager.tsx'),
    read('app/(dashboard)/projects/[id]/edit-form.tsx'),
  ])
  assert.match(clientApi, /response\.status === 401/)
  assert.match(clientApi, /notice=session-expired/)
  assert.match(chat, /apiFetch/)
  assert.match(knowledge, /apiFetch/)
  assert.match(settings, /apiFetch/)
})

test('file uploads report real progress in settings and chat', async () => {
  const [clientApi, workspace, composer, knowledge] = await Promise.all([
    read('lib/client-api.ts'),
    read('lib/useChatWorkspace.ts'),
    read('components/chat/ChatComposer.tsx'),
    read('components/KnowledgeManager.tsx'),
  ])
  assert.match(clientApi, /XMLHttpRequest/)
  assert.match(clientApi, /xhr\.upload\.onprogress/)
  assert.match(workspace, /uploadProgress/)
  assert.match(composer, /role="progressbar"/)
  assert.match(knowledge, /role="progressbar"/)
})

test('high-value actions publish explicit success or failure feedback', async () => {
  const [quickChat, logout, newAgent, knowledge] = await Promise.all([
    read('lib/quick-chat-button.tsx'),
    read('lib/logout-button.tsx'),
    read('app/(dashboard)/projects/new/page.tsx'),
    read('components/KnowledgeManager.tsx'),
  ])
  for (const source of [quickChat, logout, newAgent, knowledge]) assert.match(source, /useFeedback/)
  assert.match(quickChat, /notify/)
  assert.match(logout, /Could not log out/)
})

test('expired sessions return to login with a clear explanation', async () => {
  const [page, form] = await Promise.all([
    read('app/(auth)/login/page.tsx'),
    read('components/auth/LoginForm.tsx'),
  ])
  assert.match(page, /searchParams/)
  assert.match(page, /session-expired/)
  assert.match(page, /session expired/i)
  assert.match(form, /role="status"/)
})

test('knowledge uploads enforce server-side size and text-format limits', async () => {
  const route = await read('app/api/projects/[id]/files/route.ts')
  assert.match(route, /2 \* 1024 \* 1024/)
  assert.match(route, /file\.size/)
  assert.match(route, /ALLOWED_FILE_EXTENSIONS/)
  assert.match(route, /\.txt/)
  assert.match(route, /\.md/)
  assert.match(route, /\.csv/)
  assert.match(route, /\.json/)
})
