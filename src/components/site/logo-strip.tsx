import { siGithubactions, siGit, siNpm, siRust } from 'simple-icons'
import { Reveal } from './reveal'

/**
 * Compatibility ledger. Each cell pairs a logo with a claim that is
 * checkable elsewhere on this page or in the upstream repo (install
 * methods, hook install, CI dogfood). No customer logos, no tooling
 * the repo does not document.
 */
const CLAIMS = [
  {
    icon: siNpm,
    label: 'zero-install via npx, node 18+',
    title: 'npm',
  },
  {
    icon: siRust,
    label: 'prebuilt binary, no runtime to install',
    title: 'Rust',
  },
  {
    icon: siGit,
    label: 'git hooks gate commits and pushes',
    title: 'Git',
  },
  {
    icon: siGithubactions,
    label: 'CI runs the same gates on every push',
    title: 'GitHub Actions',
  },
]

export function LogoStrip() {
  return (
    <section aria-label="Compatible tooling" className="border-y border-border">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <Reveal>
          <p className="py-4 font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-muted-foreground">
            Plugs into the stack you already run
          </p>
        </Reveal>
      </div>
      <div className="mx-auto max-w-[1200px] border-t border-border px-5 md:px-8">
        <ul className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
          {CLAIMS.map((c, i) => (
            <li key={c.title} className="bg-background">
              <Reveal
                delay={Math.min(i * 0.06, 0.3)}
                className="flex h-full flex-col gap-3 bg-background p-5 sm:px-6 sm:py-6"
              >
                <div className="flex items-center gap-2.5">
                  <svg
                    role="img"
                    aria-label={c.title}
                    viewBox="0 0 24 24"
                    className="size-[18px] shrink-0 fill-current text-muted-foreground"
                  >
                    <path d={c.icon.path} />
                  </svg>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
                    {c.title}
                  </span>
                </div>
                <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
                  {c.label}
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
