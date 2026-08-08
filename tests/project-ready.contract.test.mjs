import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (path) => readFile(path, 'utf8')

test('product metadata and branded recovery routes are present', async () => {
  const [layout, notFound, errorPage, icon, social] = await Promise.all([
    read('app/layout.tsx'),
    read('app/not-found.tsx'),
    read('app/error.tsx'),
    read('app/icon.svg'),
    read('app/opengraph-image.tsx'),
  ])
  assert.match(layout, /title:\s*\{/)
  assert.match(layout, /openGraph:/)
  assert.match(notFound, /Page not found/)
  assert.match(errorPage, /reset\(\)/)
  assert.match(icon, /<svg/)
  assert.match(social, /ImageResponse/)
})

test('workspace overlays share modal and focus-management behavior', async () => {
  const [drawer, shell, chat] = await Promise.all([
    read('components/ModalDrawer.tsx'),
    read('components/AppShell.tsx'),
    read('app/(dashboard)/projects/[id]/chat/page.tsx'),
  ])
  assert.match(drawer, /role="dialog"/)
  assert.match(drawer, /aria-modal="true"/)
  assert.match(drawer, /event\.key !== 'Tab'/)
  assert.match(drawer, /previousFocus/)
  assert.match(shell, /<ModalDrawer/)
  assert.match(chat, /<ModalDrawer/)
})

test('destructive actions use an accessible confirmation dialog', async () => {
  const [dialog, settings, knowledge] = await Promise.all([
    read('components/ConfirmDialog.tsx'),
    read('app/(dashboard)/projects/[id]/edit-form.tsx'),
    read('components/KnowledgeManager.tsx'),
  ])
  assert.match(dialog, /role="alertdialog"/)
  assert.match(dialog, /aria-describedby/)
  assert.doesNotMatch(settings, /confirm\(/)
  assert.doesNotMatch(knowledge, /confirm\(/)
})

test('global accessibility contract covers focus, skip navigation, and reduced motion', async () => {
  const [layout, styles, nav, messages] = await Promise.all([
    read('app/layout.tsx'),
    read('app/globals.css'),
    read('components/WorkspaceNav.tsx'),
    read('components/chat/MessageList.tsx'),
  ])
  assert.match(layout, /Skip to content/)
  assert.match(styles, /:focus-visible/)
  assert.match(styles, /prefers-reduced-motion: reduce/)
  assert.match(nav, /aria-current/)
  assert.match(messages, /prefers-reduced-motion/)
})

test('critical controls expose names, states, and descriptions', async () => {
  const [createPage, composer, context] = await Promise.all([
    read('app/(dashboard)/projects/new/page.tsx'),
    read('components/chat/ChatComposer.tsx'),
    read('components/chat/ChatContextPanel.tsx'),
  ])
  assert.match(createPage, /aria-pressed/)
  assert.match(createPage, /aria-describedby="name-help name-count"/)
  assert.match(composer, /aria-describedby="composer-help"/)
  assert.match(context, /aria-pressed=\{selected\}/)
})

test('route protection uses the Next 16 proxy convention', async () => {
  const proxy = await read('proxy.ts')
  assert.match(proxy, /export async function proxy/)
  await assert.rejects(access('middleware.ts'), { code: 'ENOENT' })
  assert.match(proxy, /matcher: \['\/dashboard\/:path\*', '\/projects\/:path\*'\]/)
})
