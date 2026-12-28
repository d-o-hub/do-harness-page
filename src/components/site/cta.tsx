import { ArrowUpRight } from 'lucide-react'
import { Reveal } from './reveal'
import { CopyButton } from './copy-button'
import { VerdictPanel } from './verdict-panel'

const ADOPTION_URL =
  'https://github.com/d-o-hub/do-harness/blob/main/docs/adoption.md'

export function Cta() {
  return (
    <section aria-labelledby="cta-heading" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-12 lg:gap-8">
        <Reveal className="lg:col-span-7">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-muted-foreground">
            <span className="text-foreground">07</span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span>First run</span>
          </div>

          <h2
            id="cta-heading"
            className="mt-7 max-w-[12ch] text-balance text-[clamp(2.5rem,4.8vw,4rem)] font-medium leading-[1] tracking-[-0.045em]"
          >
            Run init. Read the verdict.
          </h2>
          <p className="mt-5 max-w-[46ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            One command scaffolds the workspace and reports GREEN, RED, or
            VACUOUS on the spot.
          </p>
          <div className="mt-8 flex w-full max-w-[30rem] flex-col gap-3.5">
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
            <a
              href={ADOPTION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-6 w-fit items-center gap-1 text-[15px] font-medium text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline"
            >
              Read the adoption guide
              <ArrowUpRight
                className="size-4"
                strokeWidth={2}
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-5">
          <VerdictPanel />
        </Reveal>
      </div>
    </section>
  )
}
