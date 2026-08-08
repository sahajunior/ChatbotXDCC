import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type RateLimitOptions = {
  key: string
  limit: number
  windowMs: number
}

type RateLimitResult = {
  allowed: boolean
  limit: number
  remaining: number
  retryAfterSeconds: number
}

let lastCleanupAt = 0

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function getClientAddress(request: NextRequest) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return (forwarded || request.headers.get('x-real-ip') || 'unknown').slice(0, 128)
}

export async function enforceRateLimit({ key, limit, windowMs }: RateLimitOptions): Promise<RateLimitResult> {
  const now = Date.now()
  const windowStartMs = Math.floor(now / windowMs) * windowMs
  const windowStart = new Date(windowStartMs)
  const expiresAt = new Date(windowStartMs + windowMs * 2)
  const hashedKey = digest(key)

  const bucket = await prisma.rateLimitBucket.upsert({
    where: { key_windowStart: { key: hashedKey, windowStart } },
    create: { key: hashedKey, windowStart, expiresAt },
    update: { count: { increment: 1 }, expiresAt },
  })

  if (now - lastCleanupAt > 60 * 60 * 1_000) {
    lastCleanupAt = now
    await prisma.rateLimitBucket.deleteMany({ where: { expiresAt: { lt: new Date(now) } } })
  }

  const resetAt = windowStartMs + windowMs
  return {
    allowed: bucket.count <= limit,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1_000)),
  }
}

export function rateLimitResponse(result: RateLimitResult) {
  return NextResponse.json(
    { error: 'Too many requests. Please wait and try again.' },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfterSeconds),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
      },
    },
  )
}

