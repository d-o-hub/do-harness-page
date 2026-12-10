import type { Metadata } from 'next'
import { Nav } from '@/components/site/nav'
import { Footer } from '@/components/site/footer'

export const metadata: Metadata = {
  title: 'How this site is verified',
  description:
    'The gates this repository runs on every change: CI checks, the do-harness verification sweep, and the Pages deploy, with the exact commands and sensor sets.',
  alternates: { canonical: './' },
}

/* ----------------------------------------------------------------
   Dogfood transparency page. Every claim maps to a committed file
   (.github/workflows/*.yml, do-harness.toml, scripts/qa-e2e.sh), so
   the page is a plain server component with zero fetches: if the
   pipeline changes, this page changes in the same commit.
----------------------------------------------------------------- */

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

export default function VerifyPage() {
  return (
    <div className="flex min-h-svh flex-col">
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
                  className="inline-flex min-h-6 items-center font-mono text-[13px] text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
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
            The verification set
          </h2>
          <p className="mt-3 max-w-[70ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">
            The CI sweep runs{' '}
            <code className="font-mono text-[13px] text-foreground">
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
                standalone server or a browser.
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
