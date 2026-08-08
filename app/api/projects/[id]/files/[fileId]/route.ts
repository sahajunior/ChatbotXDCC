import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const userId = getUserFromRequest(request)
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { id, fileId } = await params
    const project = await prisma.project.findUnique({ where: { id }, select: { userId: true } })
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    if (project.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const file = await prisma.file.findUnique({ where: { id: fileId }, select: { projectId: true } })
    if (!file) return NextResponse.json({ error: 'File not found' }, { status: 404 })
    if (file.projectId !== id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    await prisma.file.delete({ where: { id: fileId } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

