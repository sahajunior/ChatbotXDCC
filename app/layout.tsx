import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { FeedbackProvider } from '@/components/FeedbackProvider'
import { UserProvider } from '@/lib/user-context'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'Chatbot — Focused AI workspaces',
    template: '%s · Chatbot',
  },
  description: 'Create focused AI agents, attach project knowledge, and keep every conversation organized.',
  applicationName: 'Chatbot',
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }] },
  openGraph: {
    type: 'website',
    siteName: 'Chatbot',
    title: 'Chatbot — Focused AI workspaces',
    description: 'Create focused AI agents, attach project knowledge, and keep every conversation organized.',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Chatbot agent workspace' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Chatbot — Focused AI workspaces',
    description: 'Create focused AI agents, attach project knowledge, and keep every conversation organized.',
    images: ['/opengraph-image'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <UserProvider><FeedbackProvider>{children}</FeedbackProvider></UserProvider>
      </body>
    </html>
  )
}
