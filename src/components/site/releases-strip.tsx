/* ----------------------------------------------------------------
   What's new in do-harness, from upstream releases. The site's own
   CHANGELOG.md documents site work and never renders as product
   news (AGENTS.md hard rule 10); this strip surfaces the upstream
   do-harness release notes instead. Server component: the fetch
   happens during the static export, never in the browser.
----------------------------------------------------------------- */

type Feature = { scope: string | null; text: string }

type Release = {
  tag: string
  url: string
  date: string
  features: Feature[]
}

type ApiRelease = {
  tag_name?: unknown
  html_url?: unknown
  published_at?: unknown
  body?: unknown
}

const RELEASES_API =
  'https://api.github.com/repos/d-o-hub/do-harness/releases?per_page=3'
const ALL_RELEASES_URL = 'https://github.com/d-o-hub/do-harness/releases'
const TAG_URL_BASE = 'https://github.com/d-o-hub/do-harness/releases/tag/'

/* Release bodies are README-shaped: the feature bullets live under
   "## Changes" -> "### Features" and end at the next heading. */
function extractFeatureLines(body: string): string[] {
  const afterChanges = body.split('## Changes')[1]
  if (!afterChanges) return []
  const afterFeatures = afterChanges.split('### Features')[1]
  if (!afterFeatures) return []
  const section = afterFeatures.split(/\n## /)[0].split(/\n### /)[0]
  return section
    .split('\n')
    .filter((line) => line.startsWith('* '))
    .map((line) => line.slice(2).trim())
}

function toFeature(line: string): Feature | null {
  const text = line.replace(/\s+by @\S+ in \S+$/, '').trim()
  if (!text) return null
  const match = text.match(/^feat(?:\(([^)]*)\))?:\s*/i)
  if (match)
    return { scope: match[1] ?? null, text: text.slice(match[0].length).trim() }
  return { scope: null, text }
}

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

async function getReleases(): Promise<Release[]> {
  try {
    const token = process.env.GITHUB_TOKEN
    const res = await fetch(RELEASES_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 3600 },
    })
    if (!res.ok) return []
    const data = (await res.json()) as unknown
    if (!Array.isArray(data)) return []
    const releases: Release[] = []
    for (const raw of data) {
      const rel = raw as ApiRelease
      if (typeof rel.tag_name !== 'string' || typeof rel.body !== 'string')
        continue
      if (!/^v\d+\.\d+\.\d+$/.test(rel.tag_name)) continue
      const features = extractFeatureLines(rel.body)
        .map(toFeature)
        .filter((f): f is Feature => f !== null)
        .slice(0, 3)
      if (features.length === 0) continue
      releases.push({
        tag: rel.tag_name,
        url:
          typeof rel.html_url === 'string'
            ? rel.html_url
            : `${TAG_URL_BASE}${rel.tag_name}`,
        date: typeof rel.published_at === 'string' ? rel.published_at : '',
        features,
      })
    }
    return releases.slice(0, 3)
  } catch {
    return []
  }
}

export async function ReleasesStrip() {
  const releases = await getReleases()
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
          {releases.map((release) => (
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
                {release.date && (
                  <time
                    dateTime={release.date}
                    className="text-[12px] leading-6 text-muted-foreground"
                  >
                    {formatDate(release.date)}
                  </time>
                )}
              </div>
              <ul className="space-y-1">
                {release.features.map((feature, index) => (
                  <li
                    key={`${feature.text.slice(0, 32)}-${index}`}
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
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
