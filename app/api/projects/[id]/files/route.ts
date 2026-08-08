import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const MAX_FILE_SIZE = 2 * 1024 * 1024
const ALLOWED_FILE_EXTENSIONS = new Set(['.txt', '.md', '.markdown', '.csv', '.json'])

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getUserFromRequest(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const project = await prisma.project.findUnique({ where: { id } })
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }
    if (project.userId !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }
    if (file.size === 0) {
      return NextResponse.json({ error: 'The selected file is empty' }, { status: 400 })
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Files must be 2 MB or smaller' }, { status: 400 })
    }

    const extensionIndex = file.name.lastIndexOf('.')
    const extension = extensionIndex >= 0 ? file.name.slice(extensionIndex).toLowerCase() : ''
    if (!ALLOWED_FILE_EXTENSIONS.has(extension)) {
      return NextResponse.json({ error: 'Use a TXT, Markdown, CSV, or JSON file' }, { status: 400 })
    }

    const content = await file.text()

    const saved = await prisma.file.create({
      data: {
        projectId: id,
        filename: file.name,
        content,
      },
    })

    return NextResponse.json({ file: saved }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getUserFromRequest(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const project = await prisma.project.findUnique({ where: { id } })
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }
    if (project.userId !== userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const files = await prisma.file.findMany({
      where: { projectId: id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, filename: true, createdAt: true },
    })

    return NextResponse.json({ files })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
