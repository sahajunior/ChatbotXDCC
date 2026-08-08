import { LoginForm } from '@/components/auth/LoginForm'

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams
  const expired = params.notice === 'session-expired'
  return <LoginForm notice={expired ? 'Your session expired. Log in again to continue.' : undefined} />
}
