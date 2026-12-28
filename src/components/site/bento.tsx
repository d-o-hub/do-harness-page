import type { ReactNode } from 'react'
import { SETUP_PACKS } from '@/lib/setup'
import { Reveal } from './reveal'
import { SectionHeader } from './section-header'
import { SensorCell } from './sensor-cell'

type Cell = {
  index: string
  title: string
  body: ReactNode
  className: string
  inverted?: boolean
  footer?: string
}

const CELLS: Cell[] = [
  {
    index: '02',
    title: 'Language packs',
    body: (
      <>
        <div className="flex flex-wrap gap-2">
          {SETUP_PACKS.map((pack) => (
            <a
              key={pack.id}
              href={pack.guideHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${pack.guideLabel} in the adoption guide`}
              data-pack-link={pack.id}
              className="chip"
            >
              {pack.id}
            </a>
          ))}
        </div>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
          Six packs cover Rust, Node/TypeScript, Python, Go, Web UI audits,
          and generic hand-declared sensors. Each pack selects the sensors
          that fit the stack. The web pack adds axe accessibility, console
          noise, performance, visual diff, and i18n sensors on top of
          Playwright and Lighthouse.
        </p>
      </>
    ),
    className: 'md:col-span-2',
  },
  {
    index: '03',
    title: 'Git hooks',
    body: (
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        <code className="font-mono text-[13px] text-foreground">pre-commit</code>,{' '}
        <code className="font-mono text-[13px] text-foreground">commit-msg</code>,{' '}
        <code className="font-mono text-[13px] text-foreground">pre-push</code>.
        A fast sensor set on commit, the full suite on push.
      </p>
    ),
    className: 'md:col-span-1',
  },
  {
    index: '04',
    title: 'Compliance mapping',
    body: (
      <p className="max-w-[48ch] text-[15px] leading-relaxed text-background">
        One command prints the mapping to OWASP Agentic Top 10 (2026), NIST AI
        RMF 1.0, the EU AI Act, and SOC 2.
      </p>
    ),
    className: 'md:col-span-2',
    inverted: true,
    footer: 'do-harness compliance',
  },
  {
    index: '05',
    title: 'Evidence and metrics',
    body: (
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        <code className="font-mono text-[13px] text-foreground">
          verify --record
        </code>{' '}
        writes each sensor result into{' '}
        <span className="font-mono text-[12.5px] text-foreground">
          agent_state.db
        </span>
        , append-only, and{' '}
        <code className="font-mono text-[13px] text-foreground">
          audit-chain
        </code>{' '}
        recomputes the hash chain to report the first divergence.{' '}
        <code className="font-mono text-[13px] text-foreground">dora</code>{' '}
        derives deployment metrics straight from git history, deterministic and
        read-only;{' '}
        <code className="font-mono text-[13px] text-foreground">metrics pr</code>{' '}
        reports time-to-green and pushes per green.
      </p>
    ),
    className: 'md:col-span-1',
  },
]

export function Bento() {
  return (
    <section
      id="harness"
      aria-labelledby="harness-heading"
      className="scroll-mt-24 border-t border-border"
    >
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <Reveal>
          <SectionHeader
            index="03"
            label="The scaffold"
            id="harness-heading"
            title="What init scaffolds"
            lead={
              <p>
                One command writes the contract, the skills, the sensors, and
                the state store into your repository. Existing files are left
                untouched unless you pass --force.
              </p>
            }
          />
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-3 md:grid-cols-4">
          <Reveal className="md:col-span-1 md:row-span-2">
            <SensorCell />
          </Reveal>

          {CELLS.map((cell, i) => (
            <Reveal
              key={cell.title}
              delay={Math.min(i * 0.05, 0.25)}
              className={cell.className}
            >
              <div
                className={`cell flex h-full flex-col border p-5 sm:p-6 ${
                  cell.inverted
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-card'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-mono text-[11px] ${
                      cell.inverted ? 'text-background/70' : 'text-muted-foreground'
                    }`}
                  >
                    {cell.index}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`h-px w-4 ${
                      cell.inverted ? 'bg-background/30' : 'bg-border'
                    }`}
                  />
                  <h3 className="text-sm font-medium">{cell.title}</h3>
                </div>
                <div className="mt-4 flex-1">{cell.body}</div>
                {cell.footer ? (
                  <p className="mt-6 whitespace-nowrap border-t border-background/20 pt-4 font-mono text-[12px] text-background/80">
                    $ {cell.footer}
                  </p>
                ) : null}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
