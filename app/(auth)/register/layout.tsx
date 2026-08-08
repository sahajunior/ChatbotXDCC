import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Create workspace',
  description: 'Create a workspace and build your first focused AI agent.',
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
