import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8')
const [home, login, loginForm, register, dashboard, collection, create, edit, knowledge, clientApi, chatPage, chatComposer] = await Promise.all([
  read('app/page.tsx'),
  read('app/(auth)/login/page.tsx'),
  read('components/auth/LoginForm.tsx'),
  read('app/(auth)/register/page.tsx'),
  read('app/(dashboard)/dashboard/page.tsx'),
  read('components/ProjectCollection.tsx'),
  read('app/(dashboard)/projects/new/page.tsx'),
  read('app/(dashboard)/projects/[id]/edit-form.tsx'),
  read('components/KnowledgeManager.tsx'),
  read('lib/client-api.ts'),
  read('app/(dashboard)/projects/[id]/chat/page.tsx'),
  read('components/chat/ChatComposer.tsx'),
])

test('public entry keeps authentication paths', () => {
  assert.match(home, /href=["']\/login["']/)
  assert.match(home, /href=["']\/register["']/)
})

test('authentication keeps API and dashboard redirect contracts', () => {
  assert.match(loginForm, /\/api\/auth\/login/)
  assert.match(register, /\/api\/auth\/register/)
  assert.match(loginForm + register, /setUser/)
  assert.match(loginForm + register, /router\.push\(['"]\/dashboard['"]\)/)
  assert.match(login, /session-expired/)
})

test('dashboard keeps quick chat and new agent entry points', () => {
  assert.match(dashboard, /QuickChatButton/)
  assert.match(dashboard, /href=["']\/projects\/new["']/)
  assert.match(dashboard, /ProjectCollection/)
  assert.match(collection, /Search projects/)
  assert.match(collection, /Quick chats/)
})

test('agent setup includes guided prompt templates', () => {
  assert.match(create, /Support copilot/)
  assert.match(create, /Research assistant/)
  assert.match(create, /4000/)
})

test('agent creation keeps API payload and chat redirect', () => {
  assert.match(create, /\/api\/projects/)
  assert.match(create, /JSON\.stringify\(\{ name, systemPrompt \}\)/)
  assert.match(create, /\/projects\/\$\{data\.project\.id\}\/chat/)
})

test('settings expose knowledge upload and removal controls', () => {
  assert.match(clientApi, /FormData/)
  assert.match(clientApi, /xhr\.open\(['"]POST['"]/)
  assert.match(knowledge, /uploadFileWithProgress/)
  assert.match(knowledge, /method:\s*['"]DELETE['"]/)
})

test('chat exposes generation stop and recovery controls', () => {
  assert.match(chatComposer, /onStop/)
  assert.match(chatComposer, /Stop generation/)
  assert.match(chatPage, /Restore message/)
})

test('settings keep update and destructive delete contracts', () => {
  assert.match(edit, /method:\s*['"]PUT['"]/)
  assert.match(edit, /method:\s*['"]DELETE['"]/)
  assert.match(edit, /router\.push\(['"]\/dashboard['"]\)/)
})
