import type { Metadata } from 'next'
import { Nav } from '@/components/site/nav'
import { Footer } from '@/components/site/footer'
import { socialMetadata } from '@/lib/social'

const TITLE = 'How this site is verified'
const DESCRIPTION =
  'The gates this repository runs on every change: CI checks, the do-harness verification sweep, and the Pages deploy, plus five supporting workflows, the sensor sets in do-harness.toml, and the most recent completed run per gate.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: './' },
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, url: './' }),
}

/* ----------------------------------------------------------------
   Dogfood transparency page. Every claim maps to a committed file
   (.github/workflows/*.yml, do-harness.toml, scripts/qa-e2e.sh): if
   the pipeline changes, this page changes in the same commit.
   tests/verify-page.test.ts pins the sensor lists to do-harness.toml
   and the workflow cards to every file in .github/workflows. The one
   dynamic element is the latest run per gate, fetched at build time
   from the Actions API for this repository under the standard fetch
   contract (token lift, revalidate 3600, explicit unavailable state
   on failure).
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

type WorkflowDoc = {
  file: string
  name: string
  trigger: string
  details: string[]
}

const GATES: WorkflowDoc[] = [
  {
    file: 'ci.yml',
    name: 'CI',
    trigger: 'pull requests, pushes to main, and manual dispatch',
    details: [
      'actionlint lints the workflow files (pinned v1.7.7)',
      'eslint with zero warnings allowed',
      'the repo-target audit fails when site copy names this repository outside the verify page (AGENTS.md hard rule 10)',
      'the skills-metadata audit validates SKILL.md frontmatter on every skill',
      'tsc --noEmit over the whole repo',
      'bun run build:pages produces the static export',
      'bun test smoke-tests the exported artifact',
    ],
  },
  {
    file: 'verify.yml',
    name: 'do-harness verify',
    trigger: 'pull requests, pushes to main, and manual dispatch',
    details: [
      'installs the latest do-harness release and prints the resolved version',
      'builds the standalone bundle',
      'runs the e2e sweep twice, once per browser (chromium, firefox)',
      'audits axe accessibility, target sizes and text, and console noise',
      'runs a Lighthouse CWV budget audit (LCP budget 3200 ms on CI)',
      'takes two more Lighthouse samples when a route breaches a budget, then judges the route by the median of three so one noisy sample cannot fail an unchanged page',
    ],
  },
  {
    file: 'deploy-pages.yml',
    name: 'Deploy Pages',
    trigger:
      'pushes to main, manual dispatch, and dispatches from upstream-release; pull requests are covered by the other gates',
    details: [
      'runs do-harness metrics pr --repo d-o-hub/do-harness --format json and records the snapshot on the metrics-history branch, which the next build restores',
      'runs the static export with a GITHUB_TOKEN lift for the API fetches',
      'uploads the export as the github-pages artifact',
      'deploys the artifact atomically, with listing-lag retries',
      'after deploy, retries a live smoke check on /, /metrics, /verify, and an unknown path that must return the branded 404 page (status 404) with its home link under the Pages base path, plus the discovery files (security.txt, robots.txt, sitemap.xml, feed.xml, llms.txt, llms-full.txt, manifest.webmanifest, og.png), requiring 200 status for the pages, matching build-sha markers, route markers, canonical URLs, exact per-route og:url values, og and twitter image origins on the Pages origin, and a data-install-sha256 marker equal to the latest release\'s install.sh.sha256 digest or the explicit unavailable degrade marker when the release carries no installer assets',
    ],
  },
]

const SUPPORTING_WORKFLOWS: WorkflowDoc[] = [
  {
    file: 'pr-title.yml',
    name: 'PR title',
    trigger: 'pull requests on open, edit, reopen, and new commits',
    details: [
      'checks the title against the conventional types: feat, fix, docs, test, build, ci, chore, refactor, perf',
      'requires a subject, because a squash merge makes the title the commit message the release derivation reads',
    ],
  },
  {
    file: 'auto-release.yml',
    name: 'auto-release',
    trigger:
      'a successful do-harness verify run on main, plus manual dispatch',
    details: [
      'starts only after the strict main gate is green for the exact current main commit',
      'derives the next version from conventional commits with do-harness release next and applies the batch threshold (three release-worthy commits; manual dispatch can force)',
      'applies the version to package.json with do-harness release prepare "$NEXT" and opens a chore(release) pull request for vX.Y.Z on release/vX.Y.Z',
      'GitHub holds that bot-authored pull request runs in action_required, so a maintainer approves the held runs and merges it; no release token secret is needed',
    ],
  },
  {
    file: 'release.yml',
    name: 'release',
    trigger: 'pushes of v*.*.* tags',
    details: [
      'asserts the tag matches the package.json version and points at a commit on main',
      'publishes the GitHub Release with generated notes; the site itself deploys separately on every push to main',
    ],
  },
  {
    file: 'upstream-release.yml',
    name: 'upstream-release',
    trigger: 'every 15 minutes, plus manual dispatch',
    details: [
      'reads the latest do-harness release tag, the install.sh.sha256 digest or the no-installer-assets state, and the head of upstream main',
      'compares all three against the release, checksum, and main markers on the deployed page',
      'dispatches Deploy Pages when the page lags any value, then watches that run to its exit code',
      'a manual dispatch with force skips the comparison and redeploys',
    ],
  },
  {
    file: 'dependabot-automerge.yml',
    name: 'dependabot-automerge',
    trigger:
      'Dependabot pull requests, pushes to main, a 15-minute schedule, and manual dispatch',
    details: [
      'arms squash auto-merge on new Dependabot pull requests',
      'a sweep refreshes pull requests that are behind main or in conflict by closing and reopening them, then re-arms auto-merge',
      'squash-merges a pull request directly when it is already mergeable',
      'a merge still waits for every required check; the schedule is only a backstop because GitHub delays scheduled runs',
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
  'skills-metadata',
]

const FAST_SET = ['lint', 'typecheck', 'test', 'repo-target', 'skills-metadata']

const ALL_SENSORS = [
  'web-ui-tests',
  'viewport-ux',
  'a11y',
  'console',
  'perf',
  'visual',
  'i18n',
  'seo',
  'repo-target',
  'skills-metadata',
  'lint',
  'typecheck',
  'test',
  'e2e',
]

const OUTSIDE_SENSORS = ALL_SENSORS.filter(
  (sensor) => !VERIFICATION_SET.includes(sensor),
)

type SensorList = {
  id: string
  kind: 'signal set' | 'hook'
  sensors: string[]
  note?: string
}

const SIGNAL_SETS: SensorList[] = [
  {
    id: 'feedback',
    kind: 'signal set',
    sensors: ['web-ui-tests'],
  },
  {
    id: 'verification',
    kind: 'signal set',
    sensors: VERIFICATION_SET,
    note: 'The set the CI sweep runs through scripts/qa-e2e.sh.',
  },
  {
    id: 'main',
    kind: 'signal set',
    sensors: VERIFICATION_SET,
  },
]

const HOOKS: SensorList[] = [
  {
    id: 'pre-commit',
    kind: 'hook',
    sensors: FAST_SET,
    note: 'The fast set. Commit-time checks must not need the standalone server or a browser. The managed pre-commit hook also runs the hook guard: it refuses a commit on a protected branch (main here) before any sensor runs.',
  },
  {
    id: 'pre-push',
    kind: 'hook',
    sensors: VERIFICATION_SET,
    note: 'Carries the full verification set, matching the CI gate, so a pushed branch arrives pre-verified.',
  },
]

function WorkflowCard({ workflow }: { workflow: WorkflowDoc }) {
  return (
    <div
      data-workflow={workflow.file}
      data-workflow-name={workflow.name}
      className="rounded-xl border border-border bg-card p-5"
    >
      <a
        href={`${WORKFLOW_BASE}/${workflow.file}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-6 min-w-6 items-center font-mono text-[13px] text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
      >
        {workflow.name}
      </a>
      <p className="mt-2 text-pretty text-[13px] leading-relaxed text-muted-foreground">
        {workflow.trigger}
      </p>
      <ul className="mt-3 space-y-2">
        {workflow.details.map((step) => (
          <li
            key={step}
            className="text-[13px] leading-relaxed text-muted-foreground"
          >
            {step}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SensorListCard({ list }: { list: SensorList }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-mono text-[13px] text-foreground">{list.id}</h3>
        <span className="font-mono text-[11px] text-muted-foreground">
          {list.kind}, {list.sensors.length}{' '}
          {list.sensors.length === 1 ? 'sensor' : 'sensors'}
        </span>
      </div>
      {list.note ? (
        <p className="mt-2 text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {list.note}
        </p>
      ) : null}
      <ul data-sensor-list={list.id} className="mt-3 flex flex-wrap gap-2">
        {list.sensors.map((sensor) => (
          <li
            key={sensor}
            data-sensor={sensor}
            className="rounded-full border border-border px-3 py-1 font-mono text-[12px] text-foreground"
          >
            {sensor}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default async function VerifyPage() {
  const latestRuns = await Promise.all(GATES.map((g) => getLatestRun(g.file)))
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="skip-link">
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
            page advertises gates every change here: eight GitHub Actions
            workflows (three gates and five supporting workflows) and the
            do-harness sensor sets in{' '}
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
              <WorkflowCard key={gate.file} workflow={gate} />
            ))}
          </div>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            Latest runs
          </h2>
          <p className="mt-3 max-w-[60ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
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
            Supporting workflows
          </h2>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            Five more workflows keep pull requests, releases, upstream sync,
            and dependency updates moving. All eight workflow files live in{' '}
            <code className="font-mono text-[13px] text-foreground">
              .github/workflows
            </code>
            .
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SUPPORTING_WORKFLOWS.map((workflow) => (
              <WorkflowCard key={workflow.file} workflow={workflow} />
            ))}
          </div>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            The sensor sets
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
            . Exit 0 publishes. Exit 1 blocks the merge.
          </p>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            do-harness.toml defines five lists: three signal sets and two
            hook sets. The lists below mirror that file, and a test keeps
            them in sync.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SIGNAL_SETS.map((list) => (
              <SensorListCard key={list.id} list={list} />
            ))}
            {HOOKS.map((list) => (
              <SensorListCard key={list.id} list={list} />
            ))}
          </div>

          <h3 className="mt-8 text-[15px] font-semibold tracking-[-0.01em]">
            Sensors outside the signal sets
          </h3>
          <p className="mt-3 max-w-[60ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            These sensors are in do-harness.toml but in none of the three
            signal sets. perf runs in CI on every sweep through QA_PERF=1: a
            route that breaches a budget is sampled twice more and judged by
            the median of three Lighthouse samples, so one noisy sample
            cannot fail an unchanged page while a consistent regression
            still fails.
          </p>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            visual (screenshot diff), i18n, and seo run locally through the
            --only option; seo needs the export from{' '}
            <code className="font-mono text-[13px] text-foreground">
              bun run build:pages
            </code>
            .
          </p>
          <ul data-sensor-list="outside" className="mt-4 flex flex-wrap gap-2">
            {OUTSIDE_SENSORS.map((sensor) => (
              <li
                key={sensor}
                data-sensor={sensor}
                className="rounded-full border border-border px-3 py-1 font-mono text-[12px] text-foreground"
              >
                {sensor}
              </li>
            ))}
          </ul>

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
