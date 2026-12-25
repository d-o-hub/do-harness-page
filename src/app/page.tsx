import type { Metadata } from 'next'
import { Nav } from '@/components/site/nav'
import { Hero } from '@/components/site/hero'
import { LogoStrip } from '@/components/site/logo-strip'
import { Thesis } from '@/components/site/thesis'
import { HowItWorks } from '@/components/site/how-it-works'
import { Bento } from '@/components/site/bento'
import { Install } from '@/components/site/install'
import { Compliance } from '@/components/site/compliance'
import { Faq } from '@/components/site/faq'
import { Cta } from '@/components/site/cta'
import { ReleasesStrip } from '@/components/site/releases-strip'
import { Footer } from '@/components/site/footer'
import {
  getReleases,
  parseInstallSha256,
  releaseAssetUrl,
} from '@/lib/releases'

export const metadata: Metadata = {
  alternates: {
    canonical: './',
    types: { 'application/atom+xml': 'feed.xml' },
  },
}

const REPO_API = 'https://api.github.com/repos/d-o-hub/do-harness'
const REPO_URL = 'https://github.com/d-o-hub/do-harness'
const MAIN_COMMIT_API = 'https://api.github.com/repos/d-o-hub/do-harness/commits/main'

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'do-harness',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  codeRepository: REPO_URL,
  description:
    'A compiled agent-execution harness CLI. Feedforward guides plus feedback sensors that agents and CI must pass before code ships.',
  author: {
    '@type': 'Organization',
    name: 'd-o-hub',
    url: 'https://github.com/d-o-hub',
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  license: 'https://github.com/d-o-hub/do-harness/blob/main/LICENSE',
  downloadUrl: 'https://github.com/d-o-hub/do-harness/releases/latest',
  softwareRequirements: 'Rust 1.85 or newer for source builds',
  featureList: [
    'Feedforward guides that shape what the agent writes',
    'Feedback sensors that verify what shipped',
    'Exit codes: 0 GREEN (all sensors passed), 1 RED (a sensor failed), 2 usage or config error, or every selected sensor was unrunnable',
    'A zero-sensor verify run exits 0 flagged vacuous in the JSON report, it is not verification evidence',
    'A sensor that fails three consecutive times is halted until the fix lands',
    'verify --record writes beats to agent_state.db',
    'Prebuilt binaries for Linux, macOS, and Windows with SHA-256 checksum verification',
    'CI gate: do-harness verify --format json --evidence .do-harness/evidence.json --strict',
    'Compliance mapping to OWASP Agentic Top 10 (2026), NIST AI RMF 1.0, the EU AI Act, and SOC 2',
  ],
}

async function getStars(): Promise<number | null> {
  try {
    /* The anonymous API quota is shared by IP and exhausts fast on CI and
       build runners, which would freeze stars:null into the static export.
       GITHUB_TOKEN (build-time env, never inlined into the exported bundle)
       lifts the quota when present; the fetch still degrades silently
       without one. */
    const token = process.env.GITHUB_TOKEN
    const res = await fetch(REPO_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const data = (await res.json()) as { stargazers_count?: unknown }
    return typeof data.stargazers_count === 'number'
      ? data.stargazers_count
      : null
  } catch {
    return null
  }
}

/**
 * HEAD commit SHA of do-harness main. Same source, token lift, and 1h
 * revalidate as the star count. null on any failure. The rendered
 * data-upstream-commit attribute is the second state the upstream-release
 * workflow compares against, so a push to upstream main that is not yet a
 * release also reads as a lagging page and gets redeployed.
 */
async function getUpstreamMainSha(): Promise<string | null> {
  try {
    const token = process.env.GITHUB_TOKEN
    const res = await fetch(MAIN_COMMIT_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const data = (await res.json()) as { sha?: unknown }
    return typeof data.sha === 'string' && /^[0-9a-f]{40}$/.test(data.sha)
      ? data.sha
      : null
  } catch {
    return null
  }
}

/**
 * Digest from the resolved release's own install.sh.sha256 asset. One
 * release resolution (getReleases) drives the version link, the
 * `curl | sh` command, and this fetch, so the page never advertises one
 * release beside a checksum of another source. Same 1h revalidate as the
 * star count. fetchedAt (HH:MM UTC) records when the asset was fetched.
 * null on any failure, a missing asset, or a malformed body: the row
 * degrades to an explicit "verify after download" line instead of a stale
 * or invented hash. A release without installer assets passes null and
 * never falls back to hashing main.
 */
async function getInstallScriptChecksum(
  tag: string | null,
): Promise<{
  hash: string
  fetchedAt: string
} | null> {
  if (!tag) return null
  try {
    const res = await fetch(releaseAssetUrl(tag, 'install.sh.sha256'), {
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const hash = parseInstallSha256(await res.text())
    if (!hash) return null
    return {
      hash,
      fetchedAt: new Date().toISOString().slice(11, 16),
    }
  } catch {
    return null
  }
}

export default async function Home() {
  const [stars, releases, upstreamCommit] = await Promise.all([
    getStars(),
    getReleases(),
    getUpstreamMainSha(),
  ])
  const latestVersion = releases[0]?.tag ?? null
  // One release resolution drives the install command, the checksum asset,
  // and data-release-version. A release without installer assets degrades
  // the shell and checksum rows; it never falls back to hashing main.
  const installerVersion = releases[0]?.installerAssets ? releases[0].tag : null
  const scriptChecksum = await getInstallScriptChecksum(installerVersion)
  const structuredData = {
    ...jsonLd,
    ...(latestVersion ? { softwareVersion: latestVersion.slice(1) } : {}),
  }

  return (
    <div id="top" className="flex min-h-svh flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-sm"
      >
        Skip to content
      </a>
      <Nav stars={stars} />
      <main id="main" tabIndex={-1} className="flex-1">
        <Hero />
        <LogoStrip />
        <Thesis />
        <HowItWorks />
        <Bento />
        <Install
          scriptChecksum={scriptChecksum}
          latestVersion={latestVersion}
          installerVersion={installerVersion}
          upstreamCommit={upstreamCommit}
        />
        <Compliance />
        <Faq />
        <Cta />
      </main>
      <ReleasesStrip releases={releases} />
      <Footer />
    </div>
  )
}
