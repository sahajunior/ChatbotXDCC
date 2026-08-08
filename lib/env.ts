const DEFAULT_OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const DEFAULT_OPENROUTER_TIMEOUT_MS = 45_000
const MIN_OPENROUTER_TIMEOUT_MS = 100
const MAX_OPENROUTER_TIMEOUT_MS = 120_000

function required(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function httpUrl(name: string, value: string) {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new Error(`${name} must be a valid URL`)
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${name} must use HTTP or HTTPS`)
  }
  return value
}

export function getDatabaseUrl() {
  const value = required('DATABASE_URL')
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL URL')
  }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('DATABASE_URL must use the PostgreSQL protocol')
  }
  return value
}

export function getJwtSecret() {
  const value = required('JWT_SECRET')
  if (value.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters')
  return value
}

export function getOpenRouterEnvironment() {
  const timeoutText = process.env.OPENROUTER_TIMEOUT_MS?.trim()
  const timeoutMs = timeoutText ? Number(timeoutText) : DEFAULT_OPENROUTER_TIMEOUT_MS
  if (!Number.isInteger(timeoutMs) || timeoutMs < MIN_OPENROUTER_TIMEOUT_MS || timeoutMs > MAX_OPENROUTER_TIMEOUT_MS) {
    throw new Error(`OPENROUTER_TIMEOUT_MS must be an integer between ${MIN_OPENROUTER_TIMEOUT_MS} and ${MAX_OPENROUTER_TIMEOUT_MS}`)
  }

  return {
    apiKey: required('OPENROUTER_API_KEY'),
    model: required('OPENROUTER_MODEL'),
    chatUrl: httpUrl('OPENROUTER_CHAT_URL', process.env.OPENROUTER_CHAT_URL?.trim() || DEFAULT_OPENROUTER_URL),
    timeoutMs,
  }
}

export function validateServerEnvironment() {
  getDatabaseUrl()
  getJwtSecret()
  getOpenRouterEnvironment()
}

