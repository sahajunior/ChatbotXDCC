import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Conversation',
  description: 'Continue a context-rich conversation with your agent.',
}

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return children
}
