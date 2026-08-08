import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { AppShell } from '@/components/AppShell'

async function getUser() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) return null
    const { userId } = verifyToken(token)
    return await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    })
  } catch {
    return null
  }
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser()

  return (
    <AppShell email={user?.email}>{children}</AppShell>
  )
}
