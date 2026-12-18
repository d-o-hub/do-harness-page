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
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -20%, var(--signal-tint) 0%, transparent 70%)',
          opacity: 0.6,
        }}
      />
      <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-5 pb-16 pt-14 md:px-8 md:pt-20 lg:grid-cols-12 lg:gap-8 lg:pb-24">
        <div className="enter lg:col-span-7">
          <h1
            id="hero-heading"
            className="max-w-[13ch] text-balance text-[clamp(2.75rem,7vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]"
          >
            Agents that <span className="text-signal-ink">prove</span> their
            work.
          </h1>

          <p
            style={DELAY(0.07)}
            className="enter mt-6 max-w-[52ch] text-pretty text-lg leading-relaxed text-muted-foreground"
          >
            A compiled CLI pairing feedforward guides with feedback sensors.
            Agents and CI pass the same checks before code ships.
          </p>

          <div
            style={DELAY(0.14)}
            className="enter mt-8 flex flex-wrap items-center gap-3"
          >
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
            <div
              className="cmd cmd-deck flex w-full items-center gap-3 py-2.5 pl-4 pr-2.5 sm:w-auto"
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
          </div>
        </div>

        <div
          style={{ ...DELAY(0.15), '--enter-duration': '0.45s' } as React.CSSProperties}
          className="enter lg:col-span-5 lg:mt-10"
        >
          <LoopPanel />
        </div>
      </div>
    </section>
  )
}
