import assert from 'node:assert/strict'
import test from 'node:test'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const baseUrl = process.env.API_TEST_BASE_URL
const stubUrl = process.env.API_TEST_STUB_URL
const runId = process.env.API_TEST_RUN_ID
const databaseUrl = process.env.DATABASE_URL
if (!baseUrl || !stubUrl || !runId || !databaseUrl) throw new Error('Integration test environment is incomplete.')

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) })
const ownerEmail = `api-${runId}-owner@api.integration.invalid`
const outsiderEmail = `api-${runId}-outsider@api.integration.invalid`
const password = 'Integration123!'
let ownerCookie = ''
let ownerToken = ''
let outsiderCookie = ''
let ownerId = ''
let outsiderId = ''
let projectId = ''
let fileId = ''

function cookieFrom(response) {
  const values = response.headers.getSetCookie?.() || [response.headers.get('set-cookie')]
  const header = values.find((value) => value?.startsWith('token='))
  assert.ok(header, 'Expected token Set-Cookie header')
  return { pair: header.split(';')[0], header }
}

function streamedContent(stream) {
  return stream.split(/\r?\n/)
    .filter((line) => line.startsWith('data: ') && line !== 'data: [DONE]')
    .map((line) => JSON.parse(line.slice(6)).content || '')
    .join('')
}

function streamedError(stream) {
  return stream.split(/\r?\n/)
    .filter((line) => line.startsWith('data: ') && line !== 'data: [DONE]')
    .map((line) => JSON.parse(line.slice(6)).error || '')
    .find(Boolean) || ''
}

async function request(path, { cookie, token, json, ...options } = {}) {
  const headers = new Headers(options.headers)
  if (!headers.has('X-Forwarded-For')) headers.set('X-Forwarded-For', `integration-${runId}`)
  if (cookie) headers.set('Cookie', cookie)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (json !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    body: json !== undefined ? JSON.stringify(json) : options.body,
    redirect: 'manual',
  })
  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json') ? await response.json() : await response.text()
  return { response, body }
}

async function cleanup() {
  await prisma.rateLimitBucket.deleteMany()
  const users = await prisma.user.findMany({
    where: { email: { in: [ownerEmail, outsiderEmail] } },
    select: { id: true },
  })
  const userIds = users.map(({ id }) => id)
  if (userIds.length) {
    await prisma.project.deleteMany({ where: { userId: { in: userIds } } })
    await prisma.user.deleteMany({ where: { id: { in: userIds } } })
  }
}

test.before(async () => {
  await cleanup()
})

test.after(async () => {
  await cleanup()
  await prisma.$disconnect()
})

test('auth validates input, issues secure cookies, supports login, and clears logout', async () => {
  let result = await request('/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/auth/register', {
    method: 'POST', json: { email: 123, password: [] },
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/auth/register', {
    method: 'POST',
    json: { email: 'bad-email', password },
  })
  assert.equal(result.response.status, 400)
  assert.equal(result.body.error, 'Invalid email format')

  result = await request('/api/auth/register', {
    method: 'POST',
    json: { email: ownerEmail, password: 'short' },
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/auth/register', {
    method: 'POST',
    json: { email: ownerEmail, password },
  })
  assert.equal(result.response.status, 200)
  assert.equal(result.body.user.email, ownerEmail)
  assert.equal('passwordHash' in result.body.user, false)
  ownerId = result.body.user.id
  const ownerSession = cookieFrom(result.response)
  ownerCookie = ownerSession.pair
  ownerToken = ownerCookie.slice('token='.length)
  assert.match(ownerSession.header, /HttpOnly/i)
  assert.match(ownerSession.header, /Secure/i)
  assert.match(ownerSession.header, /SameSite=Lax/i)
  assert.match(ownerSession.header, /Max-Age=604800/i)

  result = await request('/api/auth/register', {
    method: 'POST',
    json: { email: ownerEmail, password },
  })
  assert.equal(result.response.status, 400)
  assert.equal(result.body.error, 'Email already registered')

  result = await request('/api/auth/login', {
    method: 'POST',
    json: { email: ownerEmail, password: 'WrongPassword!' },
  })
  assert.equal(result.response.status, 401)
  assert.equal(result.body.error, 'Invalid credentials')

  result = await request('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/auth/login', {
    method: 'POST',
    json: { email: ownerEmail, password },
  })
  assert.equal(result.response.status, 200)
  ownerCookie = cookieFrom(result.response).pair
  ownerToken = ownerCookie.slice('token='.length)

  result = await request('/api/auth/me', { cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  assert.equal(result.body.user.id, ownerId)

  result = await request('/api/auth/register', {
    method: 'POST',
    json: { email: outsiderEmail, password },
  })
  assert.equal(result.response.status, 200)
  outsiderId = result.body.user.id
  outsiderCookie = cookieFrom(result.response).pair

  result = await request('/api/auth/logout', { method: 'POST', cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  const cleared = cookieFrom(result.response).header
  assert.match(cleared, /Max-Age=0/i)
  assert.match(cleared, /HttpOnly/i)
  assert.match(cleared, /Secure/i)

  let rateLimited = false
  for (let attempt = 0; attempt < 12; attempt++) {
    result = await request('/api/auth/login', {
      method: 'POST', json: { email: ownerEmail, password: 'WrongPassword!' },
    })
    if (result.response.status === 429) {
      rateLimited = true
      assert.ok(Number(result.response.headers.get('retry-after')) >= 1)
      break
    }
  }
  assert.equal(rateLimited, true)
})

test('projects enforce authentication, validation, ownership, and CRUD persistence', async () => {
  let result = await request('/api/projects')
  assert.equal(result.response.status, 401)

  result = await request('/api/projects', {
    method: 'POST', cookie: ownerCookie, headers: { 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/projects', {
    method: 'POST', cookie: ownerCookie, json: { name: '   ', systemPrompt: 'Ignored' },
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/projects', {
    method: 'POST', cookie: ownerCookie, json: { name: 'x'.repeat(81), systemPrompt: 'Ignored' },
  })
  assert.equal(result.response.status, 400)

  result = await request('/api/projects', {
    method: 'POST',
    cookie: ownerCookie,
    json: { name: '  Integration Agent  ', systemPrompt: 'Use verified context.', type: 'agent' },
  })
  assert.equal(result.response.status, 201)
  assert.equal(result.body.project.name, 'Integration Agent')
  assert.equal(result.body.project.userId, ownerId)
  projectId = result.body.project.id

  result = await request('/api/projects', { token: ownerToken })
  assert.equal(result.response.status, 200)
  assert.ok(result.body.projects.some(({ id }) => id === projectId))

  result = await request(`/api/projects/${projectId}`, { cookie: outsiderCookie })
  assert.equal(result.response.status, 403)
  assert.equal(result.body.error, 'Forbidden')

  result = await request(`/api/projects/${projectId}`, {
    method: 'PUT', cookie: ownerCookie, json: { name: '   ' },
  })
  assert.equal(result.response.status, 400)

  result = await request(`/api/projects/${projectId}`, {
    method: 'PUT', cookie: ownerCookie, headers: { 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(result.response.status, 400)

  result = await request(`/api/projects/${projectId}`, {
    method: 'PUT', cookie: ownerCookie, json: { systemPrompt: 'x'.repeat(4001) },
  })
  assert.equal(result.response.status, 400)

  result = await request(`/api/projects/${projectId}`, {
    method: 'PUT', cookie: ownerCookie, json: { name: 'Updated Integration Agent', systemPrompt: 'Use uploaded policy.' },
  })
  assert.equal(result.response.status, 200)
  assert.equal(result.body.project.name, 'Updated Integration Agent')
  assert.equal(result.body.project.systemPrompt, 'Use uploaded policy.')

  result = await request(`/api/projects/${projectId}`, { cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  assert.equal(result.body.project.name, 'Updated Integration Agent')
})

test('knowledge endpoints validate files, persist content, and enforce ownership', async () => {
  const validForm = new FormData()
  validForm.append('file', new File(['Return window: 30 days.'], 'policy.md', { type: 'text/markdown' }))
  let result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: validForm,
  })
  assert.equal(result.response.status, 201)
  assert.equal(result.body.file.filename, 'policy.md')
  fileId = result.body.file.id

  result = await request(`/api/projects/${projectId}/files`, { cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  assert.ok(result.body.files.some(({ id }) => id === fileId))

  result = await request(`/api/projects/${projectId}/files`, { cookie: outsiderCookie })
  assert.equal(result.response.status, 403)
  assert.equal(result.body.error, 'Forbidden')

  const missing = new FormData()
  result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: missing,
  })
  assert.equal(result.response.status, 400)
  assert.match(result.body.error, /No file/)

  const unsupported = new FormData()
  unsupported.append('file', new File(['not a PDF'], 'policy.pdf', { type: 'application/pdf' }))
  result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: unsupported,
  })
  assert.equal(result.response.status, 400)
  assert.match(result.body.error, /TXT, Markdown, CSV, or JSON/)

  const oversized = new FormData()
  oversized.append('file', new File(['x'.repeat(2 * 1024 * 1024 + 1)], 'large.txt', { type: 'text/plain' }))
  result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: oversized,
  })
  assert.equal(result.response.status, 400)
  assert.match(result.body.error, /2 MB/)

  const empty = new FormData()
  empty.append('file', new File([], 'empty.txt', { type: 'text/plain' }))
  result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: empty,
  })
  assert.equal(result.response.status, 400)
  assert.match(result.body.error, /empty/i)
})

test('chat streams stubbed provider output, attaches owned files, and persists history', async () => {
  const messagesBeforeInvalidRequests = await prisma.message.count({ where: { projectId } })
  let result = await request(`/api/projects/${projectId}/chat`, {
    method: 'POST', cookie: ownerCookie, json: { message: '   ' },
  })
  assert.equal(result.response.status, 400)

  result = await request(`/api/projects/${projectId}/chat`, {
    method: 'POST', cookie: ownerCookie, json: { message: 'x'.repeat(12_001) },
  })
  assert.equal(result.response.status, 400)

  result = await request(`/api/projects/${projectId}/chat`, {
    method: 'POST', cookie: ownerCookie, json: { message: 'Too many files', fileIds: Array(6).fill(fileId) },
  })
  assert.equal(result.response.status, 400)
  assert.equal(await prisma.message.count({ where: { projectId } }), messagesBeforeInvalidRequests)

  result = await request(`/api/projects/${projectId}/chat`, {
    method: 'POST', cookie: outsiderCookie, json: { message: 'Forbidden request' },
  })
  assert.equal(result.response.status, 403)
  assert.equal(result.body, 'Forbidden')

  const response = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Answer using the attachment.', fileIds: [fileId] }),
  })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') || '', /text\/event-stream/)
  const stream = await response.text()
  assert.equal(streamedContent(stream), 'Integration response verified.')
  assert.match(stream, /data: \[DONE\]/)

  result = await request(`/api/projects/${projectId}/messages`, { cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  assert.deepEqual(result.body.messages.map(({ role }) => role), ['user', 'assistant'])
  assert.equal(result.body.messages[0].content, 'Answer using the attachment.')
  assert.equal(result.body.messages[1].content, 'Integration response verified.')

  const inspection = await fetch(`${stubUrl}/requests`).then((stubResponse) => stubResponse.json())
  const providerRequest = inspection.requests.at(-1)
  assert.equal(providerRequest.authorized, true)
  assert.equal(providerRequest.body.model, 'integration-test-model')
  assert.equal(providerRequest.body.messages[0].content, 'Use uploaded policy.')
  assert.match(providerRequest.body.messages.at(-1).content, /Return window: 30 days\./)

  const retryResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'retry-once' }),
  })
  assert.equal(retryResponse.status, 200)
  assert.equal(streamedContent(await retryResponse.text()), 'Integration response verified.')

  const retriedInspection = await fetch(`${stubUrl}/requests`).then((stubResponse) => stubResponse.json())
  const retryRequests = retriedInspection.requests.filter(({ body }) => body.messages?.at(-1)?.content === 'retry-once')
  assert.equal(retryRequests.length, 2)

  const emptyRetryResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'empty-once' }),
  })
  assert.equal(emptyRetryResponse.status, 200)
  assert.equal(streamedContent(await emptyRetryResponse.text()), 'Integration response verified.')

  const emptyRetryInspection = await fetch(`${stubUrl}/requests`).then((stubResponse) => stubResponse.json())
  const emptyRetryRequests = emptyRetryInspection.requests.filter(({ body }) => body.messages?.at(-1)?.content === 'empty-once')
  assert.equal(emptyRetryRequests.length, 2)

  result = await request(`/api/projects/${projectId}/messages`, { cookie: ownerCookie })
  assert.deepEqual(result.body.messages.map(({ role }) => role), ['user', 'assistant', 'user', 'assistant', 'user', 'assistant'])
  assert.equal(result.body.messages.at(-1).content, 'Integration response verified.')

  const historyBase = Date.now() - 120_000
  await prisma.message.createMany({
    data: Array.from({ length: 25 }, (_, index) => ({
      projectId,
      role: index % 2 === 0 ? 'user' : 'assistant',
      content: `history-seed-${String(index).padStart(2, '0')}`,
      createdAt: new Date(historyBase + index * 1_000),
    })),
  })

  const newestResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'newest-context-request' }),
  })
  assert.equal(streamedContent(await newestResponse.text()), 'Integration response verified.')
  const newestInspection = await fetch(`${stubUrl}/requests`).then((stubResponse) => stubResponse.json())
  const newestProviderRequest = newestInspection.requests.at(-1)
  assert.equal(newestProviderRequest.body.messages.length, 21)
  assert.equal(newestProviderRequest.body.messages.at(-1).content, 'newest-context-request')
  assert.equal(newestProviderRequest.body.messages.some(({ content }) => content === 'history-seed-00'), false)
  assert.equal(newestProviderRequest.body.messages.some(({ content }) => content === 'history-seed-24'), true)

  const providerErrorResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'provider-secret-error' }),
  })
  const providerErrorStream = await providerErrorResponse.text()
  assert.match(streamedError(providerErrorStream), /temporarily unavailable/i)
  assert.doesNotMatch(providerErrorStream, /sensitive-provider-debug-payload/)

  const inStreamErrorResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'in-stream-secret-error' }),
  })
  const inStreamError = await inStreamErrorResponse.text()
  assert.match(streamedError(inStreamError), /temporarily unavailable/i)
  assert.doesNotMatch(inStreamError, /sensitive-provider-stream-payload/)

  const timeoutResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'timeout-provider' }),
  })
  assert.match(streamedError(await timeoutResponse.text()), /too long/i)

  const abortController = new AbortController()
  const abortResponse = await fetch(`${baseUrl}/api/projects/${projectId}/chat`, {
    method: 'POST',
    headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'abort-provider' }),
    signal: abortController.signal,
  })
  setTimeout(() => abortController.abort(), 40)
  await assert.rejects(abortResponse.text(), (error) => error?.name === 'AbortError')
  await new Promise((resolveDelay) => setTimeout(resolveDelay, 80))
  const abortInspection = await fetch(`${stubUrl}/requests`).then((stubResponse) => stubResponse.json())
  const abortedProviderRequest = abortInspection.requests.find(({ body }) => body.messages?.at(-1)?.content === 'abort-provider')
  assert.equal(abortedProviderRequest?.disconnected, true)
})

test('project deletion cascades messages and files without affecting another user', async () => {
  const cascadeForm = new FormData()
  cascadeForm.append('file', new File(['cascade evidence'], 'cascade.txt', { type: 'text/plain' }))
  let result = await request(`/api/projects/${projectId}/files`, {
    method: 'POST', cookie: ownerCookie, body: cascadeForm,
  })
  assert.equal(result.response.status, 201)

  assert.ok(await prisma.message.count({ where: { projectId } }) > 0)
  assert.ok(await prisma.file.count({ where: { projectId } }) > 0)

  result = await request(`/api/projects/${projectId}`, { method: 'DELETE', cookie: outsiderCookie })
  assert.equal(result.response.status, 403)

  result = await request(`/api/projects/${projectId}`, { method: 'DELETE', cookie: ownerCookie })
  assert.equal(result.response.status, 200)
  assert.equal(result.body.success, true)
  assert.equal(await prisma.message.count({ where: { projectId } }), 0)
  assert.equal(await prisma.file.count({ where: { projectId } }), 0)
  assert.ok(await prisma.user.findUnique({ where: { id: outsiderId } }))

  result = await request(`/api/projects/${projectId}`, { cookie: ownerCookie })
  assert.equal(result.response.status, 404)
})
