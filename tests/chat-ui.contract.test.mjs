import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'

const roots = [
  path.join(process.cwd(), 'app', '(dashboard)', 'projects', '[id]', 'chat'),
  path.join(process.cwd(), 'components', 'chat'),
  path.join(process.cwd(), 'lib'),
]

async function collectSource(directory) {
  try {
    const entries = await readdir(directory, { withFileTypes: true })
    const parts = await Promise.all(entries.map(async (entry) => {
      const target = path.join(directory, entry.name)
      if (entry.isDirectory()) return collectSource(target)
      if (!/\.(ts|tsx)$/.test(entry.name)) return ''
      return readFile(target, 'utf8')
    }))
    return parts.join('\n')
  } catch (error) {
    if (error?.code === 'ENOENT') return ''
    throw error
  }
}

const source = (await Promise.all(roots.map(collectSource))).join('\n')

test('chat loads project, message, and file context with cookie auth', () => {
  assert.match(source, /api\/projects\/\$\{projectId\}/)
  assert.match(source, /api\/projects\/\$\{projectId\}\/messages/)
  assert.match(source, /api\/projects\/\$\{projectId\}\/files/)
  assert.match(source, /credentials:\s*['"]include['"]/)
})

test('chat submission preserves streaming and file attachment contract', () => {
  assert.match(source, /api\/projects\/\$\{projectId\}\/chat/)
  assert.match(source, /fileIds/)
  assert.match(source, /getReader\(\)/)
  assert.match(source, /TextDecoder/)
})

test('chat preserves upload, rename, and markdown behavior', () => {
  assert.match(source, /FormData/)
  assert.match(source, /method:\s*['"]POST['"]/)
  assert.match(source, /method:\s*['"]PUT['"]/)
  assert.match(source, /ReactMarkdown/)
  assert.match(source, /remarkGfm/)
})
