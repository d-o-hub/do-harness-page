/* ----------------------------------------------------------------
   What's new in do-harness, from upstream releases. The site's own
   CHANGELOG.md documents site work and never renders as product
   news (AGENTS.md hard rule 10); this strip surfaces the upstream
   do-harness release notes instead. The homepage fetches the release
   list once and passes it here.
----------------------------------------------------------------- */

import type { Release } from '@/lib/releases'

const ALL_RELEASES_URL = 'https://github.com/d-o-hub/do-harness/releases'

function formatDate(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function ReleasesStrip({ releases }: { releases: Release[] }) {
  if (releases.length === 0) return null

  return (
    <section aria-labelledby="releases-heading" className="border-t border-border">
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
        <div className="flex items-center gap-3 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-muted-foreground">
          <span className="text-foreground">releases</span>
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
          <a
            href={ALL_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center tracking-[0.14em] transition-colors duration-150 hover:text-foreground"
          >
            All releases
          </a>
        </div>

        <h2
          id="releases-heading"
          className="mt-1 text-balance text-xl font-medium tracking-[-0.02em]"
        >
          {"What's new in do-harness"}
        </h2>

        <ul className="mt-6 divide-y divide-border border-y border-border">
          {releases.map((release, index) => (
            <li
              key={release.tag}
              className="grid gap-1.5 py-4 sm:grid-cols-[11.5rem_minmax(0,1fr)] sm:gap-6"
            >
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:flex-col sm:items-start">
                <div className="flex items-center gap-2">
                  <a
                    href={release.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 items-center font-mono text-[12px] leading-6 text-foreground underline-offset-4 transition-colors duration-150 hover:underline"
                  >
                    {release.tag}
                  </a>
                  {index === 0 && (
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      latest
                    </span>
                  )}
                </div>
                {release.date && (
                  <time
                    dateTime={release.date}
                    className="font-mono text-[11px] leading-6 text-muted-foreground"
                  >
                    {formatDate(release.date)}
                  </time>
                )}
              </div>

              {release.features.length > 0 ? (
                <ul className="space-y-1">
                  {release.features.map((feature) => (
                    <li
                      key={`${feature.scope ?? 'general'}:${feature.text}`}
                      className="text-pretty text-sm leading-6 text-muted-foreground"
                    >
                      {feature.scope ? (
                        <>
                          <span className="font-mono text-[12px] text-foreground">
                            {feature.scope}
                          </span>
                          {': '}
                          {feature.text}
                        </>
                      ) : (
                        feature.text
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <a
                  href={release.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
                >
                  Read release notes
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
