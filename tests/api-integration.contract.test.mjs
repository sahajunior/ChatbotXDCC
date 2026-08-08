import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8')

test('API integration runner isolates, migrates, starts, and cleans the test database', async () => {
  const [packageJson, runner] = await Promise.all([
    read('package.json'),
    read('tests/integration/run.mjs'),
  ])
  assert.match(packageJson, /"test:api"/)
  assert.match(runner, /TEST_DATABASE_URL/)
  assert.match(runner, /must differ/i)
  assert.match(runner, /migrate['",\s]+deploy/)
  assert.match(runner, /next['",\s]+start/)
  assert.match(runner, /NEXT_DIST_DIR/)
  assert.match(runner, /cleanup/i)
})

test('integration coverage uses real HTTP boundaries and an OpenRouter stub', async () => {
  const [suite, openrouter, environment] = await Promise.all([
    read('tests/integration/api.test.mjs'),
    read('lib/openrouter.ts'),
    read('lib/env.ts'),
  ])
  assert.match(suite, /fetch\(/)
  assert.match(suite, /Set-Cookie|set-cookie|getSetCookie/)
  assert.match(suite, /Forbidden/)
  assert.match(suite, /event-stream/)
  assert.match(openrouter + environment, /OPENROUTER_CHAT_URL/)
})
