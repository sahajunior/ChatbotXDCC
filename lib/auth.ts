import jwt from 'jsonwebtoken'
import { type NextRequest } from 'next/server'
import { getJwtSecret } from '@/lib/env'

const SECRET = getJwtSecret()

export function signToken(userId: string): string {
  return jwt.sign({ userId }, SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): { userId: string } {
  return jwt.verify(token, SECRET) as { userId: string }
}

export function getUserFromRequest(request: NextRequest): string | null {
  const cookieToken = request.cookies.get('token')?.value
  if (cookieToken) {
    try {
      const { userId } = verifyToken(cookieToken)
      return userId
    } catch {
      // fall through to try Bearer header
    }
  }

  const authHeader = request.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const { userId } = verifyToken(authHeader.slice(7))
      return userId
    } catch {
      return null
    }
  }

  return null
}
