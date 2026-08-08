import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Create agent',
  description: 'Create a focused AI agent with reusable instructions.',
}

export default function NewAgentLayout({ children }: { children: React.ReactNode }) {
  return children
}
