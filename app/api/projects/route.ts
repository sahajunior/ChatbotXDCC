import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const userId = getUserFromRequest(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ projects })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = getUserFromRequest(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let body: { name?: unknown; systemPrompt?: unknown; type?: unknown }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }
    const { name, systemPrompt, type } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Project name is required' }, { status: 400 })
    }
    if (name.trim().length > 80) {
      return NextResponse.json({ error: 'Project name must be 80 characters or fewer' }, { status: 400 })
    }
    if (systemPrompt !== undefined && typeof systemPrompt !== 'string') {
      return NextResponse.json({ error: 'System prompt must be text' }, { status: 400 })
    }
    if (typeof systemPrompt === 'string' && systemPrompt.length > 4000) {
      return NextResponse.json({ error: 'System prompt must be 4000 characters or fewer' }, { status: 400 })
    }

    const project = await prisma.project.create({
      data: {
        userId,
        name: name.trim(),
        type: type === 'chat' ? 'chat' : 'agent',
        systemPrompt: systemPrompt || '',
      },
    })

    return NextResponse.json({ project }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
