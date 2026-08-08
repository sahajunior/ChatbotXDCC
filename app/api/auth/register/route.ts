import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { signToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { MAX_EMAIL_LENGTH, MAX_PASSWORD_LENGTH } from '@/lib/limits'
import { enforceRateLimit, getClientAddress, rateLimitResponse } from '@/lib/rate-limit'

const AUTH_RATE_LIMIT = { limit: 10, windowMs: 10 * 60 * 1_000 }

export async function POST(request: NextRequest) {
  try {
    const rateLimit = await enforceRateLimit({
      key: `auth:register:${getClientAddress(request)}`,
      ...AUTH_RATE_LIMIT,
    })
    if (!rateLimit.allowed) return rateLimitResponse(rateLimit)

    let body: { email?: unknown; password?: unknown }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }
    const { email, password } = body

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (normalizedEmail.length > MAX_EMAIL_LENGTH) {
      return NextResponse.json({ error: 'Email is too long' }, { status: 400 })
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json({ error: 'Password is too long' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { email: normalizedEmail, passwordHash },
    })

    const token = signToken(user.id)
    const response = NextResponse.json({ user: { id: user.id, email: user.email } })
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 604800,
    })

    return response
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
