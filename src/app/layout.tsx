import type { Metadata, Viewport } from 'next'
import { Schibsted_Grotesk, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/site/theme-provider'
import { socialMetadata } from '@/lib/social'

const schibstedGrotesk = Schibsted_Grotesk({
  variable: '--font-schibsted',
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

const HOME_TITLE = 'do-harness: agents that prove their work'
const HOME_DESCRIPTION =
  'A compiled agent-execution harness CLI. Feedforward guides plus feedback sensors that agents and CI must pass before code ships.'
const HOME_SOCIAL_DESCRIPTION =
  'Feedforward guides plus feedback sensors that agents and CI must pass.'

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  ),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  ...socialMetadata({
    title: HOME_TITLE,
    description: HOME_SOCIAL_DESCRIPTION,
    url: '/',
  }),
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
        className={`${schibstedGrotesk.variable} ${jetbrainsMono.variable} font-sans`}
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
