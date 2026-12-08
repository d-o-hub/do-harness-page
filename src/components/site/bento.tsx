import { Reveal } from './reveal'
import { SensorCell } from './sensor-cell'

const ADOPTION_URL =
  'https://github.com/d-o-hub/do-harness/blob/main/docs/adoption.md'

/* Anchors resolve against the upstream adoption guide headings at main:
   Cross-stack command recipes (Rust, Node/TypeScript), Web pack
   configuration, and the hand-declared sensor contract generic packs
   start from. */
const PACK_LINKS = [
  {
    label: 'rust',
    href: `${ADOPTION_URL}#rust`,
    title: 'Rust pack recipes',
  },
  {
    label: 'node',
    href: `${ADOPTION_URL}#nodetypescript`,
    title: 'Node and TypeScript pack recipes',
  },
  {
    label: 'web',
    href: `${ADOPTION_URL}#web-pack-configuration`,
    title: 'Web pack configuration',
  },
  {
    label: 'generic',
    href: `${ADOPTION_URL}#configure-sensors-for-your-stack`,
    title: 'Hand-declared sensor configuration',
  },
]

const CELLS = [
  {
    title: 'Language packs',
    body: (
      <>
        <div className="flex flex-wrap gap-2">
          {PACK_LINKS.map((p) => (
            <a
              key={p.label}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${p.title} in the adoption guide`}
              className="chip"
            >
              {p.label}
            </a>
          ))}
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          Each pack selects the sensors that fit the stack. The web pack adds
          axe accessibility, console noise, performance, visual diff, and i18n
          sensors on top of Playwright and Lighthouse.
        </p>
      </>
    ),
    className: 'md:col-span-2',
  },
  {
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
    title: 'Compliance mapping',
    body: (
      <p className="text-[15px] leading-relaxed text-signal-ink">
        One command prints the mapping to OWASP Agentic Top 10 (2026), NIST AI
        RMF 1.0, the EU AI Act, and SOC 2.
      </p>
    ),
    className: 'md:col-span-2 bg-signal-tint border-transparent',
  },
  {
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
          <h2
            id="harness-heading"
            className="max-w-[24ch] text-balance text-[clamp(1.9rem,3.4vw,2.9rem)] font-semibold leading-[1.12] tracking-[-0.02em]"
          >
            What init scaffolds
          </h2>
          <p className="mt-5 max-w-[60ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            One command writes the contract, the skills, the sensors, and the
            state store into your repository. Existing files are left untouched
            unless you pass --force.
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Reveal className="md:col-span-1 md:row-span-2">
            <SensorCell />
          </Reveal>

          {CELLS.map((cell, i) => (
            <Reveal
              key={cell.title}
              delay={Math.min(i * 0.05, 0.25)}
              className={cell.className}
            >
              <div className="cell h-full rounded-xl border border-border bg-card p-6">
                <h3 className="text-sm font-medium">{cell.title}</h3>
                <div className="mt-4">{cell.body}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
