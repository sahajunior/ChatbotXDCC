import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to continue building and testing your focused AI agents.',
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
