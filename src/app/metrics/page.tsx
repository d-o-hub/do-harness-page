import type { Metadata } from 'next'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Nav } from '@/components/site/nav'
import { Footer } from '@/components/site/footer'
import { socialMetadata } from '@/lib/social'

const TITLE = 'Metrics'
const DESCRIPTION =
  'Pull request throughput and gate health for the do-harness repository, computed from the GitHub API at build time.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: './' },
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, url: './' }),
}

/* ----------------------------------------------------------------
   Metrics dashboard. Every number is a build time snapshot from the
   GitHub REST API for the do-harness repository, following the same
   contract
   as the homepage fetches: GITHUB_TOKEN lifts the anonymous quota,
   revalidate 3600, and any failure degrades to an explicit
   "unavailable" state instead of a stale or invented value.

   Sources: the 30 most recently created pull requests (merged ones
   feed the throughput numbers) and the last 30 completed runs of
   each gate workflow. Wall clock durations include queue time,
   because the runs API exposes started and updated timestamps only.
   per_page is capped at 30 because the full PR object payload exceeds
   the 2MB Next.js data cache limit at 100 items.
----------------------------------------------------------------- */

const REPO = 'd-o-hub/do-harness'
const CLOSED_PRS_API = `https://api.github.com/repos/${REPO}/pulls?state=closed&per_page=30`
const RUNS_API = (workflow: string) =>
  `https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/runs?per_page=30`

const DAY_MS = 86_400_000

function apiHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

/* ----------------------------------------------------------------
   PR-loop measures, computed by the do-harness CLI itself. The
   Deploy Pages workflow runs `do-harness metrics pr --format json`
   before the export and writes pr-loop.json (gitignored); this page
   reads it at build time. A missing file is the expected state for
   local and CI builds, so every consumer renders the explicit
   unavailable state instead of inventing numbers.
----------------------------------------------------------------- */

type PrLoopTotals = {
  prs?: unknown
  green_prs?: unknown
  prs_ci_unobserved?: unknown
  pushes?: unknown
  pushes_per_green?: unknown
  time_to_green_p50_secs?: unknown
  time_to_green_p95_secs?: unknown
  actionable_comments?: unknown
  informational_comments?: unknown
  runs?: unknown
  cancelled_runs?: unknown
  cancelled_rate?: unknown
  reruns?: unknown
}

type PrLoopSnapshot = {
  since?: unknown
  limit?: unknown
  fetched_at?: unknown
  totals?: PrLoopTotals
}

function readPrLoop(): PrLoopSnapshot | null {
  try {
    const raw = readFileSync(path.join(process.cwd(), 'pr-loop.json'), 'utf8')
    const data = JSON.parse(raw) as PrLoopSnapshot
    return data && typeof data === 'object' && data.totals ? data : null
  } catch {
    return null
  }
}

/* ----------------------------------------------------------------
   The trend behind the cards above: deploy-pages.yml appends every
   metrics pr snapshot to metrics-history.jsonl on the repository's
   metrics-history branch (main is protected) and restores that file
   before the export, so the history survives builds (CI, local) that
   cannot run the CLI.
----------------------------------------------------------------- */

type HistoryRow = {
  version?: unknown
  fetched_at?: unknown
  totals?: PrLoopTotals
}

function readHistory(): HistoryRow[] {
  try {
    const raw = readFileSync(
      path.join(process.cwd(), 'metrics-history.jsonl'),
      'utf8',
    )
    const rows: HistoryRow[] = []
    for (const line of raw.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const row = JSON.parse(trimmed) as HistoryRow
        if (
          row &&
          typeof row === 'object' &&
          typeof row.fetched_at === 'string' &&
          row.totals &&
          typeof row.totals === 'object'
        ) {
          rows.push(row)
        }
      } catch {
        // Skip malformed lines instead of failing the whole history.
      }
    }
    return rows
  } catch {
    return []
  }
}

function intOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function formatSecs(secs: number): string {
  if (secs >= 3600) {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    return `${h}h ${m}m`
  }
  if (secs >= 60) {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return s > 0 ? `${m}m ${s}s` : `${m}m`
  }
  return `${secs}s`
}

type MergedPr = { createdAt: Date; mergedAt: Date }

async function getMergedPrs(): Promise<MergedPr[] | null> {
  try {
    const res = await fetch(CLOSED_PRS_API, {
      headers: apiHeaders(),
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const data = (await res.json()) as Array<{
      created_at?: unknown
      merged_at?: unknown
    }>
    const prs: MergedPr[] = []
    for (const item of data) {
      if (
        typeof item.created_at !== 'string' ||
        typeof item.merged_at !== 'string'
      )
        continue
      const createdAt = new Date(item.created_at)
      const mergedAt = new Date(item.merged_at)
      if (Number.isNaN(createdAt.getTime()) || Number.isNaN(mergedAt.getTime()))
        continue
      prs.push({ createdAt, mergedAt })
    }
    return prs
  } catch {
    return null
  }
}

type RunStats = {
  completed: number
  success: number
  medianMinutes: number
  lastSuccess: Date | null
}

async function getRunStats(workflow: string): Promise<RunStats | null> {
  try {
    const res = await fetch(RUNS_API(workflow), {
      headers: apiHeaders(),
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      workflow_runs?: Array<{
        conclusion?: unknown
        run_started_at?: unknown
        updated_at?: unknown
      }>
    }
    const minutes: number[] = []
    let success = 0
    let lastSuccess: Date | null = null
    for (const run of data.workflow_runs ?? []) {
      if (
        typeof run.conclusion !== 'string' ||
        typeof run.run_started_at !== 'string' ||
        typeof run.updated_at !== 'string'
      )
        continue
      const started = new Date(run.run_started_at).getTime()
      const updated = new Date(run.updated_at).getTime()
      if (Number.isNaN(started) || Number.isNaN(updated) || updated < started)
        continue
      minutes.push((updated - started) / 60_000)
      if (run.conclusion === 'success') {
        success += 1
        if (lastSuccess === null) lastSuccess = new Date(updated)
      }
    }
    if (minutes.length === 0) return null
    return {
      completed: minutes.length,
      success,
      medianMinutes: median(minutes),
      lastSuccess,
    }
  } catch {
    return null
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

type Throughput = {
  merged30: number
  medianHours90: number | null
  weeks: { label: string; count: number }[]
}

function computeThroughput(prs: MergedPr[], now: Date): Throughput {
  const merged30 = prs.filter(
    (p) => now.getTime() - p.mergedAt.getTime() <= 30 * DAY_MS,
  ).length
  const hours = prs
    .filter((p) => now.getTime() - p.mergedAt.getTime() <= 90 * DAY_MS)
    .map((p) => (p.mergedAt.getTime() - p.createdAt.getTime()) / 3_600_000)
  const monday = (d: Date) => {
    const date = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
    )
    return new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY_MS)
  }
  const thisWeek = monday(now)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = new Date(thisWeek.getTime() - (7 - i) * 7 * DAY_MS)
    const end = new Date(start.getTime() + 7 * DAY_MS)
    const count = prs.filter((p) => p.mergedAt >= start && p.mergedAt < end)
      .length
    const label = start.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
    return { label, count }
  })
  return {
    merged30,
    medianHours90: hours.length > 0 ? median(hours) : null,
    weeks,
  }
}

function formatHours(hours: number): string {
  return hours < 48 ? `${Math.round(hours)}h` : `${(hours / 24).toFixed(1)}d`
}

function formatMinutes(minutes: number): string {
  return minutes < 90
    ? `${Math.round(minutes)} min`
    : `${(minutes / 60).toFixed(1)} h`
}

function formatDate(date: Date | null): string {
  return date
    ? date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : 'none yet'
}

function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium tracking-[-0.01em] text-foreground">
        {value}
      </p>
      {note && <p className="mt-1 text-[12px] text-muted-foreground">{note}</p>}
    </div>
  )
}

const GATES = [
  { workflow: 'verify.yml', label: 'verify' },
  { workflow: 'release.yml', label: 'release' },
  { workflow: 'semver.yml', label: 'semver' },
]

export default async function MetricsPage() {
  const now = new Date()
  const prLoop = readPrLoop()
  const totals = prLoop?.totals
  const prLoopVersion = process.env.DO_HARNESS_METRICS_VERSION ?? null
  const history = readHistory()
  const [prs, ...gateStats] = await Promise.all([
    getMergedPrs(),
    ...GATES.map((g) => getRunStats(g.workflow)),
  ])
  const throughput = prs ? computeThroughput(prs, now) : null
  const snapshot = `${now.toISOString().slice(0, 10)} ${now
    .toISOString()
    .slice(11, 16)} UTC`
  const maxCount = throughput
    ? Math.max(...throughput.weeks.map((w) => w.count), 1)
    : 1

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
            Metrics
          </h1>
          <p className="mt-5 max-w-[70ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            Pull request throughput and gate health for the do-harness
            repository,
            computed from the GitHub API at build time. Every deploy
            recomputes the numbers, and a failed API call shows as
            unavailable instead of a stale value.
          </p>

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            Pull request throughput
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Merged in the last 30 days"
              value={throughput ? `${throughput.merged30}` : 'unavailable'}
              note={throughput ? undefined : 'GitHub API call failed at build'}
            />
            <StatCard
              label="Median time from opened to merged"
              value={
                throughput?.medianHours90 != null
                  ? formatHours(throughput.medianHours90)
                  : 'unavailable'
              }
              note="over pull requests merged in the last 90 days"
            />
            <StatCard
              label="Window"
              value="30 PRs"
              note="the 30 most recently created pull requests"
            />
          </div>
          {throughput && (
            <div
              role="img"
              aria-label={`Merged pull requests per week, oldest to newest: ${throughput.weeks
                .map((w) => `${w.label}: ${w.count}`)
                .join(', ')}`}
              className="mt-8 flex items-end gap-3 rounded-xl border border-border bg-card p-5"
            >
              {throughput.weeks.map((w) => (
                <div
                  key={w.label}
                  className="flex min-w-0 flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {w.count}
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      className="w-full rounded-t-sm bg-signal-tint"
                      style={{
                        height: `${Math.max((w.count / maxCount) * 100, 4)}%`,
                      }}
                    />
                  </div>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {w.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            PR loop measures
          </h2>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            Computed by the harness itself:{' '}
            <code className="font-mono text-[13px] text-foreground">
              do-harness metrics pr
            </code>{' '}
            runs before the export and measures the {intOf(prLoop?.limit) ?? 30}{' '}
            newest pull requests updated in the last 30 days. Time-to-green
            runs from the first push to the moment every check on the head
            commit is complete and non-failing.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Green heads"
              value={
                totals ? `${intOf(totals.green_prs) ?? 0} of ${intOf(totals.prs) ?? 0}` : 'unavailable'
              }
              note={
                totals
                  ? `${intOf(totals.prs_ci_unobserved) ?? 0} with no observable check run`
                  : 'metrics pr did not run before this build'
              }
            />
            <StatCard
              label="Pushes per green"
              value={
                totals && typeof totals.pushes_per_green === 'number'
                  ? totals.pushes_per_green.toFixed(1)
                  : 'unavailable'
              }
              note={
                totals
                  ? `${intOf(totals.pushes) ?? 0} commits summed over the window`
                  : undefined
              }
            />
            <StatCard
              label="Time to green, p50"
              value={
                totals && typeof totals.time_to_green_p50_secs === 'number'
                  ? formatSecs(totals.time_to_green_p50_secs)
                  : 'unavailable'
              }
              note={
                totals && typeof totals.time_to_green_p95_secs === 'number'
                  ? `p95 ${formatSecs(totals.time_to_green_p95_secs)}`
                  : undefined
              }
            />
            <StatCard
              label="Cancelled runs"
              value={
                totals && typeof totals.cancelled_rate === 'number'
                  ? `${Math.round(totals.cancelled_rate * 100)}%`
                  : 'unavailable'
              }
              note={
                totals
                  ? `${intOf(totals.cancelled_runs) ?? 0} of ${intOf(totals.runs) ?? 0} runs, ${intOf(totals.reruns) ?? 0} reruns`
                  : undefined
              }
            />
          </div>

          {history.length > 0 && (
            <>
              <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
                PR loop trend
              </h2>
              <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
                One row per Deploy Pages run: the{' '}
                <code className="font-mono text-[13px] text-foreground">
                  metrics pr
                </code>{' '}
                snapshot over the same 30-day window, recorded on the
                repository's{' '}
                <code className="font-mono text-[13px] text-foreground">
                  metrics-history
                </code>{' '}
                branch and restored before every build. Newest first, at
                most ten shown.
              </p>
              <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {[...history]
                  .reverse()
                  .slice(0, 10)
                  .map((row) => {
                    const rowTotals = row.totals
                    const fetchedAt =
                      typeof row.fetched_at === 'string'
                        ? row.fetched_at
                        : null
                    const label = fetchedAt
                      ? `${fetchedAt.slice(0, 10)} ${fetchedAt.slice(11, 16)} UTC`
                      : 'unknown time'
                    const measures = [
                      rowTotals &&
                      intOf(rowTotals.green_prs) !== null &&
                      intOf(rowTotals.prs) !== null
                        ? `${intOf(rowTotals.green_prs)}/${intOf(rowTotals.prs)} green heads`
                        : null,
                      rowTotals &&
                      typeof rowTotals.time_to_green_p50_secs === 'number'
                        ? `p50 ${formatSecs(rowTotals.time_to_green_p50_secs)}`
                        : null,
                      rowTotals &&
                      typeof rowTotals.pushes_per_green === 'number'
                        ? `${rowTotals.pushes_per_green.toFixed(1)} pushes per green`
                        : null,
                      typeof row.version === 'string' ? row.version : null,
                    ].filter(Boolean)
                    return (
                      <li
                        key={fetchedAt ?? label}
                        className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-3 font-mono text-[13px]"
                      >
                        <span className="text-foreground">{label}</span>
                        <span className="text-muted-foreground">
                          {measures.join(' · ')}
                        </span>
                      </li>
                    )
                  })}
              </ul>
            </>
          )}

          <h2 className="mt-14 text-lg font-semibold tracking-[-0.01em]">
            Deployments and gates
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {GATES.map((gate, i) => {
              const stats = gateStats[i]
              return (
                <div
                  key={gate.workflow}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <h3 className="font-mono text-[13px] text-foreground">
                    {gate.label}
                  </h3>
                  {stats ? (
                    <>
                      <p className="mt-3 font-mono text-2xl font-medium tracking-[-0.01em] text-foreground">
                        {Math.round((stats.success / stats.completed) * 100)}
                        <span className="text-base text-muted-foreground">
                          % green
                        </span>
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                        {stats.success} of {stats.completed} completed runs,
                        median wall clock {formatMinutes(stats.medianMinutes)},
                        last success {formatDate(stats.lastSuccess)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">
                      Run data unavailable at build time.
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <p className="mt-10 border-t border-border pt-5 text-[13px] text-muted-foreground">
            Snapshot taken {snapshot}. Wall clock durations include queue time;
            the runs API exposes started and updated timestamps only. Source:
            the GitHub REST API for {REPO}
            {prLoop && (
              <>
                ; PR loop measures from{' '}
                <code className="font-mono text-[12px]">
                  {prLoopVersion ? `${prLoopVersion} metrics pr` : 'do-harness metrics pr'}
                </code>
              </>
            )}
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  )
}
