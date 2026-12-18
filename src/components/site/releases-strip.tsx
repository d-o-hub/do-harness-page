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
      <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="releases-heading" className="text-sm font-medium">
            {"What's new in do-harness"}
          </h2>
          <a
            href={ALL_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            All releases
          </a>
        </div>
        <ul className="mt-5 space-y-5">
          {releases.map((release, index) => (
            <li
              key={release.tag}
              className="flex flex-col gap-1 sm:flex-row sm:gap-5"
            >
              <div className="flex shrink-0 items-center gap-2 sm:w-44 sm:flex-wrap">
                <a
                  href={release.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 items-center font-mono text-[12px] leading-6 text-foreground transition-colors duration-150 hover:text-muted-foreground"
                >
                  {release.tag}
                </a>
                {index === 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    latest
                  </span>
                )}
                {release.date && (
                  <time
                    dateTime={release.date}
                    className="text-[12px] leading-6 text-muted-foreground"
                  >
                    {formatDate(release.date)}
                  </time>
                )}
              </div>
              {release.features.length > 0 ? (
                <ul className="space-y-1">
                  {release.features.map((feature, featureIndex) => (
                    <li
                      key={`${feature.text.slice(0, 32)}-${featureIndex}`}
                      className="text-sm leading-6 text-muted-foreground"
                    >
                      {feature.scope ? (
                        <>
                          <span className="font-mono text-[12px]">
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
                  className="inline-flex min-h-6 items-center text-sm text-muted-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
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
