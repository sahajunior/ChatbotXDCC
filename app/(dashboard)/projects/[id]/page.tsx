import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EditForm } from './edit-form'
import { KnowledgeManager } from '@/components/KnowledgeManager'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Agent settings',
  description: 'Update agent identity, instructions, and knowledge.',
}

async function getProject(id: string) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return null
    const { userId } = verifyToken(token)
    const project = await prisma.project.findUnique({ where: { id } })
    if (!project || project.userId !== userId) return null
    return project
  } catch {
    return null
  }
}

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const project = await getProject(id)

  if (!project) notFound()

  if (project.type === 'chat') {
    redirect(`/projects/${project.id}/chat`)
  }

  return (
    <div className="page-shell max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Agent</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">Project settings</h1>
        </div>
        <Link
          href={`/projects/${project.id}/chat`}
          className="control-focus inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium text-brand hover:bg-brand-soft"
        >
          Open chat
        </Link>
      </div>

      <EditForm project={project} />
      <KnowledgeManager projectId={project.id} />
    </div>
  )
}
