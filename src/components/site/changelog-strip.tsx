import { readFileSync } from 'node:fs'
import path from 'node:path'

/* ----------------------------------------------------------------
   Recently changed, on page. The CHANGELOG.md bullets already carry
   dates, so the strip reads the file once at build time, keeps the
   newest few, and renders them above the footer. Server component:
   the read happens during the static export, never in the browser.
----------------------------------------------------------------- */

type Entry = { date: string; text: string }

const CHANGELOG_URL =
  'https://github.com/d-o-hub/do-harness-page/blob/main/CHANGELOG.md'

function loadRecentEntries(limit: number): Entry[] {
  try {
    const md = readFileSync(path.join(process.cwd(), 'CHANGELOG.md'), 'utf8')
    const unreleased = md.split('## Unreleased')[1]?.split('\n## ')[0] ?? ''
    const bullets: string[] = []
    for (const line of unreleased.split('\n')) {
      if (/^- /.test(line)) bullets.push(line.slice(2).trim())
      else if (line.startsWith('  ') && bullets.length > 0)
        bullets[bullets.length - 1] += ` ${line.trim()}`
    }
    const entries: Entry[] = []
    for (const bullet of bullets) {
      const match = bullet.match(/\((\d{4}-\d{2}-\d{2})\)\.?$/)
      if (!match) continue
      entries.push({ date: match[1], text: bullet.slice(0, match.index).trim() })
    }
    return entries
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, limit)
  } catch {
    return []
  }
}

export function ChangelogStrip() {
  const entries = loadRecentEntries(3)
  if (entries.length === 0) return null

  return (
    <section aria-labelledby="changelog-heading" className="border-t border-border">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="changelog-heading" className="text-sm font-medium">
            Recently changed
          </h2>
          <a
            href={CHANGELOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            Full changelog
          </a>
        </div>
        <ul className="mt-5 space-y-3">
          {entries.map((entry) => (
            <li
              key={`${entry.date}-${entry.text.slice(0, 24)}`}
              className="flex flex-col gap-1 sm:flex-row sm:gap-5"
            >
              <time
                dateTime={entry.date}
                className="shrink-0 font-mono text-[12px] leading-6 text-muted-foreground"
              >
                {entry.date}
              </time>
              <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                {entry.text}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
