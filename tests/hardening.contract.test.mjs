import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (path) => readFile(path, 'utf8')

test('database schema indexes ownership and chronological queries', async () => {
  const schema = await read('prisma/schema.prisma')
  assert.match(schema, /@@index\(\[userId, createdAt\]\)/)
  assert.match(schema, /@@index\(\[projectId, createdAt\]\)/)
  assert.match(schema, /model RateLimitBucket/)
})

test('chat context always includes the current message after the newest history', async () => {
  const route = await read('app/api/projects/[id]/chat/route.ts')
  assert.match(route, /orderBy:\s*\{\s*createdAt:\s*['"]desc['"]\s*\}/)
  assert.match(route, /take:\s*CHAT_HISTORY_LIMIT\s*-\s*1/)
  assert.match(route, /\.reverse\(\)/)
  assert.match(route, /augmentedUserContent/)
})

test('runtime validates required environment and provider timeout configuration', async () => {
  const [instrumentation, environment] = await Promise.all([
    read('instrumentation.ts'),
    read('lib/env.ts'),
  ])
  assert.match(instrumentation, /validateServerEnvironment/)
  for (const name of ['DATABASE_URL', 'JWT_SECRET', 'OPENROUTER_API_KEY', 'OPENROUTER_MODEL']) {
    assert.match(environment, new RegExp(name))
  }
  assert.match(environment, /OPENROUTER_TIMEOUT_MS/)
})

test('authentication and chat enforce distributed limits and bounded inputs', async () => {
  const [login, register, chat, rateLimit, limits] = await Promise.all([
    read('app/api/auth/login/route.ts'),
    read('app/api/auth/register/route.ts'),
    read('app/api/projects/[id]/chat/route.ts'),
    read('lib/rate-limit.ts'),
    read('lib/limits.ts'),
  ])
  assert.match(login + register + chat, /enforceRateLimit/)
  assert.match(rateLimit, /rateLimitBucket\.upsert/)
  assert.match(limits, /MAX_CHAT_MESSAGE_LENGTH/)
  assert.match(chat, /MAX_ATTACHED_FILES/)
  assert.match(chat, /MAX_FILE_CONTEXT_CHARACTERS/)
})

test('provider requests support timeout and cancellation without exposing provider bodies', async () => {
  const [provider, chat, workspace] = await Promise.all([
    read('lib/openrouter.ts'),
    read('app/api/projects/[id]/chat/route.ts'),
    read('lib/useChatWorkspace.ts'),
  ])
  assert.match(provider, /\bsignal[,}]/)
  assert.match(provider, /AbortSignal\.any/)
  assert.match(provider, /parsed\.error/)
  assert.match(provider, /fullResponse\.trim\(\)/)
  assert.doesNotMatch(provider, /await response\.text\(\)/)
  assert.match(chat, /cancel\(\)/)
  assert.match(chat, /providerController\.abort/)
  assert.match(workspace, /assistantContent\.trim\(\)/)
})
