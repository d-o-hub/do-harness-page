import { BrandMark } from './nav'

const PROJECT_LINKS = [
  { href: 'https://github.com/d-o-hub/do-harness', label: 'Source on GitHub' },
  { href: 'https://github.com/d-o-hub/do-harness/releases', label: 'Releases' },
  {
    href: 'https://github.com/d-o-hub/do-harness/releases.atom',
    label: 'Release feed (Atom)',
  },
  {
    href: 'https://github.com/d-o-hub/do-harness/blob/main/LICENSE',
    label: 'MIT license',
  },
]

const DOC_LINKS = [
  {
    href: 'https://github.com/d-o-hub/do-harness/blob/main/docs/adoption.md',
    label: 'Adoption guide',
  },
  {
    href: 'https://github.com/d-o-hub/do-harness/blob/main/docs/skills.md',
    label: 'Skills catalog',
  },
  {
    href: 'https://github.com/d-o-hub/do-harness/blob/main/docs/compliance.md',
    label: 'Compliance mapping',
  },
]

/* Relative on purpose: it resolves against the page URL, so the link
   lands on /feed.xml standalone and /do-harness-page/feed.xml on Pages. */
const FEED_HREF = 'feed.xml'

const linkClass =
  'inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground'

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-x-8 gap-y-10 px-5 pb-12 pt-14 md:grid-cols-12 md:px-8 md:pt-16">
        <div className="md:col-span-4">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">
              do-harness
            </span>
          </div>
          <p className="mt-4 max-w-[36ch] text-pretty text-sm leading-relaxed text-muted-foreground">
            Feedforward guides plus feedback sensors for agent-driven
            development. MIT licensed, built in the open.
          </p>
        </div>

        <nav aria-label="Project" className="md:col-span-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
            Project
          </h3>
          <ul className="mt-2">
            {PROJECT_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Documentation" className="md:col-span-2">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
            Documentation
          </h3>
          <ul className="mt-2">
            {DOC_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Site" className="md:col-span-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground">
            Site
          </h3>
          <ul className="mt-2">
            <li>
              <a href={FEED_HREF} type="application/atom+xml" className={linkClass}>
                Website changelog
              </a>
            </li>
            <li>
              <a href="llms.txt" className={linkClass}>
                Page text for AI agents
              </a>
            </li>
            <li>
              <a href="metrics" className={linkClass}>
                Metrics dashboard
              </a>
            </li>
            <li>
              <a href="verify" className={linkClass}>
                How this site is verified
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div aria-hidden="true" className="select-none overflow-hidden">
        <p
          data-wordmark="do-harness"
          className="footer-wordmark mx-auto max-w-[1200px] px-5 pb-2 text-[clamp(3.25rem,12.5vw,9.5rem)] font-semibold leading-[0.8] tracking-[-0.07em] text-foreground/[0.06] md:px-8 md:pb-3"
        />
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-5 py-5 md:px-8">
          <p className="text-xs text-muted-foreground">
            Copyright 2026 d-o-hub contributors
          </p>
          <p className="text-xs text-muted-foreground">
            Rust and libSQL under the hood
          </p>
        </div>
      </div>
    </footer>
  )
}
