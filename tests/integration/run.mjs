import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createServer as createNetServer } from 'node:net'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import dotenv from 'dotenv'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
process.chdir(root)

function readEnvironment() {
  const files = ['.env', '.env.local', '.env.test.local']
  const parsed = Object.fromEntries(files
    .filter(existsSync)
    .map((file) => [file, dotenv.parse(readFileSync(file))]))
  const first = (key, order) => process.env[key] || order.map((file) => parsed[file]?.[key]).find(Boolean)
  return {
    developmentUrl: first('DATABASE_URL', ['.env.local', '.env']),
    testUrl: first('TEST_DATABASE_URL', ['.env.test.local', '.env.local', '.env']),
  }
}

function databaseIdentity(value) {
  const url = new URL(value)
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('TEST_DATABASE_URL must be a PostgreSQL URL.')
  return `${url.hostname.toLowerCase()}:${url.port || '5432'}${url.pathname}`
}

function hardenedTestConnection(value) {
  const url = new URL(value)
  const sslMode = url.searchParams.get('sslmode')
  if (['prefer', 'require', 'verify-ca'].includes(sslMode || '')) {
    url.searchParams.set('sslmode', 'verify-full')
  }
  return url.toString()
}

function command(binary, args, options = {}) {
  return new Promise((resolveCommand, reject) => {
    const child = spawn(binary, args, { cwd: root, stdio: 'inherit', ...options })
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) resolveCommand()
      else reject(new Error(`${args.join(' ')} failed (${signal || code}).`))
    })
  })
}

async function freePort() {
  const server = createNetServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0
  server.close()
  await once(server, 'close')
  return port
}

async function readBody(request) {
  let body = ''
  for await (const chunk of request) body += chunk
  return body
}

async function startOpenRouterStub(port) {
  const requests = []
  const retryAttempts = new Map()
  const server = createServer(async (request, response) => {
    const url = new URL(request.url || '/', `http://127.0.0.1:${port}`)
    if (request.method === 'GET' && url.pathname === '/health') {
      response.writeHead(200).end('ok')
      return
    }
    if (request.method === 'GET' && url.pathname === '/requests') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ requests }))
      return
    }
    if (request.method !== 'POST' || url.pathname !== '/api/v1/chat/completions') {
      response.writeHead(404).end('Not found')
      return
    }

    const body = JSON.parse(await readBody(request))
    const authorized = request.headers.authorization === 'Bearer integration-test-key'
    const requestRecord = { body, authorized, disconnected: false }
    requests.push(requestRecord)
    response.on('close', () => {
      if (!response.writableEnded) requestRecord.disconnected = true
    })
    if (!authorized) {
      response.writeHead(401).end('Unauthorized')
      return
    }

    const lastContent = body.messages?.at(-1)?.content || ''
    if (lastContent.includes('provider-secret-error')) {
      response.writeHead(500).end('sensitive-provider-debug-payload')
      return
    }
    if (lastContent.includes('timeout-provider')) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      response.write(': waiting\n\n')
      setTimeout(() => {
        if (!response.destroyed) response.end('data: [DONE]\n\n')
      }, 1_000)
      return
    }
    if (lastContent.includes('abort-provider')) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      response.write('data: {"choices":[{"delta":{"content":"Partial"}}]}\n\n')
      return
    }
    if (lastContent.includes('in-stream-secret-error')) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      response.end('data: {"error":{"code":502,"message":"sensitive-provider-stream-payload","metadata":{"error_type":"provider_unavailable"}},"choices":[{"delta":{"content":""},"finish_reason":"error"}]}\n\ndata: [DONE]\n\n')
      return
    }
    if (lastContent.includes('empty-once')) {
      const attempts = retryAttempts.get(lastContent) || 0
      retryAttempts.set(lastContent, attempts + 1)
      if (attempts === 0) {
        response.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        })
        response.end('data: {"choices":[{"delta":{"reasoning":"Invisible reasoning without an answer."}}]}\n\ndata: [DONE]\n\n')
        return
      }
    }
    if (lastContent.includes('retry-once')) {
      const attempts = retryAttempts.get(lastContent) || 0
      retryAttempts.set(lastContent, attempts + 1)
      if (attempts === 0) {
        response.writeHead(429).end('Rate limited')
        return
      }
    }

    response.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    response.write('data: {"choices":[{"delta":{"content":"Integration ')
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 20))
    response.write('response "}}]}\n\n')
    response.write('data: {"choices":[{"delta":{"content":"verified."}}]}\n\n')
    response.end('data: [DONE]\n\n')
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server
}

async function waitForApplication(url, child) {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('next start exited before becoming ready.')
    try {
      const response = await fetch(`${url}/login`)
      if (response.ok) return
    } catch {
      // Server is still starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250))
  }
  throw new Error('Timed out waiting for next start.')
}

async function stopApplication(child) {
  if (!child || child.exitCode !== null) return
  child.kill('SIGTERM')
  await Promise.race([
    once(child, 'exit'),
    new Promise((resolveDelay) => setTimeout(resolveDelay, 5_000)),
  ])
  if (child.exitCode === null) child.kill('SIGKILL')
}

async function cleanup(testUrl, runId) {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: testUrl }) })
  try {
    await prisma.rateLimitBucket.deleteMany()
    const users = await prisma.user.findMany({
      where: { email: runId
        ? { startsWith: `api-${runId}-`, endsWith: '@api.integration.invalid' }
        : { startsWith: 'api-', endsWith: '@api.integration.invalid' },
      },
      select: { id: true },
    })
    const userIds = users.map(({ id }) => id)
    if (userIds.length) {
      await prisma.project.deleteMany({ where: { userId: { in: userIds } } })
      await prisma.user.deleteMany({ where: { id: { in: userIds } } })
    }
    return prisma.user.count({
      where: { email: runId
        ? { startsWith: `api-${runId}-`, endsWith: '@api.integration.invalid' }
        : { startsWith: 'api-', endsWith: '@api.integration.invalid' },
      },
    })
  } finally {
    await prisma.$disconnect()
  }
}

const { developmentUrl, testUrl } = readEnvironment()
if (!testUrl) throw new Error('TEST_DATABASE_URL is missing.')
if (!developmentUrl) throw new Error('DATABASE_URL is missing; the safety comparison cannot run.')
if (testUrl === developmentUrl || databaseIdentity(testUrl) === databaseIdentity(developmentUrl)) {
  throw new Error('TEST_DATABASE_URL must differ from DATABASE_URL.')
}

const runId = `${Date.now()}-${createHash('sha256').update(String(Math.random())).digest('hex').slice(0, 8)}`
const runtimeTestUrl = hardenedTestConnection(testUrl)
const appPort = await freePort()
const stubPort = await freePort()
const baseUrl = `http://127.0.0.1:${appPort}`
const stubUrl = `http://127.0.0.1:${stubPort}`
const bin = (name) => resolve(root, 'node_modules', '.bin', name)
const appEnvironment = {
  ...process.env,
  NODE_ENV: 'production',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_DIST_DIR: '.next-integration',
  DATABASE_URL: runtimeTestUrl,
  JWT_SECRET: 'integration-test-secret-do-not-use-outside-tests',
  OPENROUTER_API_KEY: 'integration-test-key',
  OPENROUTER_MODEL: 'integration-test-model',
  OPENROUTER_TIMEOUT_MS: '250',
  OPENROUTER_CHAT_URL: `${stubUrl}/api/v1/chat/completions`,
  NEXT_PUBLIC_APP_URL: baseUrl,
  API_TEST_BASE_URL: baseUrl,
  API_TEST_STUB_URL: stubUrl,
  API_TEST_RUN_ID: runId,
}

let application
let stub
let failure
try {
  console.log('api-test: safety guard passed; test database is isolated')
  await command(bin('prisma'), ['migrate', 'deploy'], { env: appEnvironment })
  await cleanup(runtimeTestUrl)
  await command(bin('next'), ['build'], { env: appEnvironment })
  stub = await startOpenRouterStub(stubPort)
  // next start is intentionally exercised instead of the development server.
  application = spawn(bin('next'), ['start', '--port', String(appPort), '--hostname', '127.0.0.1'], {
    cwd: root,
    env: appEnvironment,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  application.stdout.pipe(process.stdout)
  application.stderr.pipe(process.stderr)
  await waitForApplication(baseUrl, application)
  await command(process.execPath, ['--test', '--test-concurrency=1', 'tests/integration/api.test.mjs'], { env: appEnvironment })
} catch (error) {
  failure = error
} finally {
  await stopApplication(application)
  if (stub) await new Promise((resolveClose) => stub.close(resolveClose))
  const remaining = await cleanup(runtimeTestUrl, runId).catch(() => -1)
  console.log(`api-test: cleanup remaining users=${remaining}`)
  await rm(resolve(root, '.next-integration'), { recursive: true, force: true })
}

if (failure) throw failure
