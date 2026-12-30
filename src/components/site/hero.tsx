import { ArrowRight } from 'lucide-react'
import { siGithub } from 'simple-icons'
import { CopyButton } from './copy-button'
import { LoopPanel } from './loop-panel'

const REPO_URL = 'https://github.com/d-o-hub/do-harness'

/**
 * Hero entrance is CSS, not framer: the `.enter` class hides content
 * only under html.js and runs its animation on first paint, so the
 * no-JS page renders the full hero and the staggered entrance does
 * not wait for hydration. Delays mirror the old stagger (0 / 0.07 /
 * 0.14s left column, 0.15s right panel).
 */
const DELAY = (s: number) => ({ '--enter-delay': `${s}s` }) as React.CSSProperties

export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border"
    >
      <div aria-hidden="true" className="hero-field pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-[1200px] px-5 pb-14 pt-10 md:px-8 md:pb-20 md:pt-16 lg:pb-24 lg:pt-20">
        <p className="enter flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-muted-foreground">
          <span className="text-foreground">compiled CLI</span>
          <span aria-hidden="true">/</span>
          <span>feedforward + feedback</span>
          <span aria-hidden="true">/</span>
          <span>Linux &middot; macOS &middot; Windows</span>
        </p>

        <div className="mt-10 grid grid-cols-1 items-center gap-12 md:mt-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <h1
              id="hero-heading"
              className="max-w-[11ch] text-balance text-[clamp(2.75rem,7.6vw,5.25rem)] font-medium leading-[0.98] tracking-[-0.045em]"
            >
              <span className="block">Agents that</span>
              <span className="block">
                <span className="inline-block text-signal-ink">prove</span> their work.
              </span>
            </h1>

            <p
              style={DELAY(0.07)}
              className="enter mt-6 max-w-[50ch] text-pretty text-lg leading-relaxed text-muted-foreground"
            >
              A compiled CLI pairing feedforward guides with feedback sensors.
              Agents and CI pass the same checks before code ships.
            </p>

            <div style={DELAY(0.14)} className="enter mt-8 max-w-[30rem]">
              <div
                className="cmd cmd-deck flex w-full items-center gap-3 py-2.5 pl-4 pr-2.5"
                data-copy-row
              >
                <span
                  aria-hidden="true"
                  className="select-none font-mono text-[13px] text-muted-foreground"
                >
                  $
                </span>
                <code
                  data-copy-text
                  className="min-w-0 flex-1 truncate font-mono text-sm font-medium text-foreground"
                >
                  npx do-harness init
                </code>
                <CopyButton command="npx do-harness init" variant="ink" />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a href="#install" className="btn btn-primary">
                  Install do-harness
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </a>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4 fill-current"
                    aria-hidden="true"
                  >
                    <path d={siGithub.path} />
                  </svg>
                  View on GitHub
                </a>
              </div>
            </div>
          </div>

          <div
            style={
              { ...DELAY(0.15), '--enter-duration': '0.45s' } as React.CSSProperties
            }
            className="enter lg:col-span-5"
          >
            <LoopPanel />
          </div>
        </div>
      </div>
    </section>
  )
}
