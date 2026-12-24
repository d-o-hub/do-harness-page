import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/site/theme-provider'

const spaceGrotesk = Space_Grotesk({
  variable: '--font-sg',
  subsets: ['latin'],
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jb',
  subsets: ['latin'],
  display: 'swap',
})

const buildSha = process.env.BUILD_SHA ?? process.env.GITHUB_SHA ?? ''
const commitMarker = /^[0-9a-f]{40}$/.test(buildSha) ? buildSha : null

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  ),
  title: 'do-harness: agents that prove their work',
  description:
    'A compiled agent-execution harness CLI. Feedforward guides plus feedback sensors that agents and CI must pass before code ships.',
  keywords: [
    'do-harness',
    'AI agents',
    'verification',
    'CI',
    'developer tools',
    'Rust CLI',
  ],
  authors: [{ name: 'd-o-hub contributors' }],
  ...(commitMarker ? { other: { 'build-sha': commitMarker } } : {}),
  openGraph: {
    siteName: 'do-harness',
    url: '/',
    title: 'do-harness: agents that prove their work',
    description:
      'Feedforward guides plus feedback sensors that agents and CI must pass.',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'do-harness: agents that prove their work. The four-stage loop from guides to state, with the verdicts exit 0 GREEN and exit 1 RED.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'do-harness: agents that prove their work',
    description:
      'Feedforward guides plus feedback sensors that agents and CI must pass.',
    images: [
      {
        url: '/og.png',
        alt: 'do-harness: agents that prove their work. The four-stage loop from guides to state, with the verdicts exit 0 GREEN and exit 1 RED.',
      },
    ],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8faf7' },
    { media: '(prefers-color-scheme: dark)', color: '#0c100d' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
