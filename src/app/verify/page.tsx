import type { Metadata } from 'next'
import { Nav } from '@/components/site/nav'
import { Footer } from '@/components/site/footer'

export const metadata: Metadata = {
  title: 'How this site is verified',
  description:
    'The gates this repository runs on every change: CI checks, the do-harness verification sweep, and the Pages deploy, with the exact commands, the sensor sets, and the most recent completed run per gate.',
  alternates: { canonical: './' },
}

/* ----------------------------------------------------------------
   Dogfood transparency page. Every claim maps to a committed file
   (.github/workflows/*.yml, do-harness.toml, scripts/qa-e2e.sh): if
   the pipeline changes, this page changes in the same commit. The
   one dynamic element is the latest run per gate, fetched at build
   time from the Actions API for this repository under the standard
   fetch contract (token lift, revalidate 3600, explicit unavailable
   state on failure).
----------------------------------------------------------------- */

type LatestRun = {
  status?: unknown
  conclusion?: unknown
  created_at?: unknown
  run_started_at?: unknown
  updated_at?: unknown
  html_url?: unknown
}

function apiHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function getLatestRun(workflow: string): Promise<LatestRun | null> {
  try {
    // status=completed: a build can never see its own deploy run as
    // green, so "latest run" would render in_progress on every refresh
    // and never settle. The most recent completed run is the gate's
    // last verdict, which is what the section documents.
    const res = await fetch(
      `https://api.github.com/repos/d-o-hub/do-harness-page/actions/workflows/${workflow}/runs?status=completed&per_page=1`,
      { headers: apiHeaders(), next: { revalidate: 3600 } },
    )
    if (!res.ok) return null
    const data = (await res.json()) as { workflow_runs?: LatestRun[] }
    const run = data.workflow_runs?.[0]
    return run && typeof run === 'object' ? run : null
  } catch {
    return null
  }
}

function formatRunWhen(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const iso = date.toISOString()
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`
}

function formatRunDuration(run: LatestRun): string | null {
  const start =
    typeof run.run_started_at === 'string'
      ? Date.parse(run.run_started_at)
      : typeof run.created_at === 'string'
        ? Date.parse(run.created_at)
        : null
  const end = typeof run.updated_at === 'string' ? Date.parse(run.updated_at) : null
  if (start === null || Number.isNaN(start) || end === null || Number.isNaN(end)) {
    return null
  }
  return `${Math.max(1, Math.round((end - start) / 60000))}m`
}

const WORKFLOW_BASE =
  'https://github.com/d-o-hub/do-harness-page/blob/main/.github/workflows'

const GATES = [
  {
    file: 'ci.yml',
    name: 'CI',
    trigger: 'every pull request and push to main',
    steps: [
      'actionlint lints the workflow files (pinned v1.7.7)',
      'eslint with zero warnings allowed',
      'the repo-target audit fails when site copy names this repository outside the verify page (AGENTS.md hard rule 10)',
      'tsc --noEmit over the whole repo',
      'bun run build:pages produces the static export',
      'bun test smoke-tests the exported artifact',
    ],
  },
  {
    file: 'verify.yml',
    name: 'do-harness verify',
    trigger: 'every pull request and push to main',
    steps: [
      'installs the latest do-harness release and prints the resolved version',
      'builds the standalone bundle',
      'runs the e2e sweep twice, once per browser (chromium, firefox)',
      'audits axe accessibility, target sizes and text, and console noise',
      'runs a Lighthouse CWV budget audit (LCP budget 3200 ms on CI)',
    ],
  },
  {
    file: 'deploy-pages.yml',
    name: 'Deploy Pages',
    trigger: 'push to main only; PRs are covered by the other gates',
    steps: [
      'runs do-harness metrics pr against the do-harness repository and records the snapshot on the metrics-history branch, which the next build restores',
      'runs the static export with a GITHUB_TOKEN lift for the API fetches',
      'uploads the export as the github-pages artifact',
      'deploys the artifact atomically, with listing-lag retries',
    ],
  },
]

const VERIFICATION_SET = [
  'web-ui-tests',
  'viewport-ux',
  'a11y',
  'console',
  'e2e',
  'lint',
  'typecheck',
  'test',
  'repo-target',
]

const FAST_SET = ['lint', 'typecheck', 'test', 'repo-target']

export default async function VerifyPage() {
  const latestRuns = await Promise.all(GATES.map((g) => getLatestRun(g.file)))
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-sm"
      >
        Skip to content
      </a>
      <Nav stars={null} showSections={false} homeHref="./" />
      <main id="main" className="flex-1">
        <section className="mx-auto max-w-[1200px] px-5 py-16 md:px-8 md:py-20">
          <h1 className="text-balance text-[clamp(1.9rem,3.4vw,2.9rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
            How this site is verified
          </h1>
          <p className="mt-5 max-w-[70ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            This repository runs do-harness on itself. The same CLI the
            page advertises gates every change here: three GitHub Actions
            workflows and the do-harness sensor set in{' '}
            <code className="font-mono text-[13px] text-foreground">
              do-harness.toml
            </code>
            . Every claim below maps to a committed file.
          </p>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            The three gates
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {GATES.map((gate) => (
              <div
                key={gate.file}
                className="rounded-xl border border-border bg-card p-5"
              >
                <a
                  href={`${WORKFLOW_BASE}/${gate.file}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 min-w-6 items-center font-mono text-[13px] text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
                >
                  {gate.name}
                </a>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                  {gate.trigger}
                </p>
                <ul className="mt-3 space-y-2">
                  {gate.steps.map((step) => (
                    <li
                      key={step}
                      className="text-[13px] leading-relaxed text-muted-foreground"
                    >
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            Latest runs
          </h2>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            The most recent completed run of each gate, fetched at build
            time from the{' '}
            <a
              href="https://github.com/d-o-hub/do-harness-page/actions"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
            >
              Actions API
            </a>{' '}
            and refreshed on each deploy. A failed call renders the explicit
            unavailable state instead of a stale value.
          </p>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {GATES.map((gate, i) => {
              const run = latestRuns[i]
              const when = run ? formatRunWhen(run.created_at) : null
              const duration = run ? formatRunDuration(run) : null
              let verdict = 'unavailable at build time'
              let verdictClass = 'text-muted-foreground'
              if (run) {
                if (run.status === 'completed') {
                  if (run.conclusion === 'success') {
                    verdict = 'green'
                    verdictClass = 'text-signal-ink'
                  } else if (run.conclusion === 'failure') {
                    verdict = 'failed'
                    verdictClass = 'text-destructive'
                  } else if (typeof run.conclusion === 'string') {
                    verdict = run.conclusion
                  }
                } else if (typeof run.status === 'string') {
                  verdict = run.status
                }
              }
              return (
                <li
                  key={gate.file}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 font-mono text-[13px]"
                >
                  <span className="text-foreground">{gate.name}</span>
                  <span className="text-muted-foreground">
                    {run && typeof run.html_url === 'string' ? (
                      <a
                        href={run.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground ${verdictClass}`}
                      >
                        {verdict}
                      </a>
                    ) : (
                      <span className={verdictClass}>{verdict}</span>
                    )}
                    {when ? ` · ${when}` : ''}
                    {duration ? ` · ${duration}` : ''}
                  </span>
                </li>
              )
            })}
          </ul>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            The verification set
          </h2>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            The CI sweep runs{' '}
            <code className="mt-1 block font-mono text-[13px] text-foreground">
              do-harness verify --set verification --strict
            </code>{' '}
            through{' '}
            <code className="font-mono text-[13px] text-foreground">
              scripts/qa-e2e.sh
            </code>
            . The verification set in do-harness.toml selects nine sensors:
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {VERIFICATION_SET.map((sensor) => (
              <li
                key={sensor}
                className="rounded-full border border-border px-3 py-1 font-mono text-[12px] text-foreground"
              >
                {sensor}
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            Exit 0 publishes. Exit 1 blocks the merge. Two sensors in the set
            stay out of CI and run locally through{' '}
            <code className="font-mono text-[13px] text-foreground">
              --only
            </code>
            : visual (screenshot diff) and perf (Lighthouse CWV, which CI
            still runs on every sweep through the QA_PERF flag).
          </p>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            Hooks and CI run the same checks
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-mono text-[13px] text-foreground">
                pre-commit (fast set)
              </h3>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                {FAST_SET.join(' · ')}. Commit-time checks must not need the
                standalone server or a browser. The managed pre-commit hook
                also runs the upstream hook guard: it refuses a commit on a
                protected branch (main here) before any sensor runs.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="font-mono text-[13px] text-foreground">
                pre-push (full set)
              </h3>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                {VERIFICATION_SET.join(' · ')}. The same set the CI gate
                runs, so a pushed branch arrives pre-verified.
              </p>
            </div>
          </div>

          <p className="mt-10 border-t border-border pt-5 text-[13px] text-muted-foreground">
            Run the sweep yourself:{' '}
            <code className="font-mono text-[13px] text-foreground">
              do-harness verify --set verification --changed --strict
            </code>
            . Recent runs for each gate live in the{' '}
            <a
              href="https://github.com/d-o-hub/do-harness-page/actions"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
            >
              Actions tab
            </a>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  )
}
