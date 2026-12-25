export type Feature = { scope: string | null; text: string }

export type Release = {
  tag: string
  url: string
  date: string
  features: Feature[]
  installerAssets: boolean
}

type ApiRelease = {
  tag_name?: unknown
  html_url?: unknown
  published_at?: unknown
  body?: unknown
  prerelease?: unknown
  draft?: unknown
  assets?: unknown
}

const RELEASES_API =
  'https://api.github.com/repos/d-o-hub/do-harness/releases?per_page=3'
const TAG_URL_BASE = 'https://github.com/d-o-hub/do-harness/releases/tag/'
const RELEASE_DOWNLOAD_BASE =
  'https://github.com/d-o-hub/do-harness/releases/download/'

export function releaseAssetUrl(tag: string, asset: string): string {
  return `${RELEASE_DOWNLOAD_BASE}${encodeURIComponent(tag)}/${encodeURIComponent(asset)}`
}

/** The release's install.sh.sha256 is one line: "<64 hex>  install.sh". */
export function parseInstallSha256(text: string): string | null {
  const match = /^([0-9a-f]{64})\s+\*?install\.sh\s*$/i.exec(text.trim())
  return match ? match[1].toLowerCase() : null
}

export function hasInstallerAssets(assets: unknown): boolean {
  if (!Array.isArray(assets)) return false
  const names = new Set<string>()
  for (const asset of assets) {
    if (!asset || typeof asset !== 'object') continue
    const name = (asset as { name?: unknown }).name
    if (typeof name === 'string') names.add(name)
  }
  return names.has('install.sh') && names.has('install.sh.sha256')
}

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

export async function getReleases(): Promise<Release[]> {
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
      if (typeof rel.tag_name !== 'string') continue
      if (!/^v\d+\.\d+\.\d+$/.test(rel.tag_name)) continue
      if (rel.prerelease === true || rel.draft === true) continue
      const body = typeof rel.body === 'string' ? rel.body : ''
      const features = extractFeatureLines(body)
        .map(toFeature)
        .filter((f): f is Feature => f !== null)
        .slice(0, 3)
      releases.push({
        tag: rel.tag_name,
        url:
          typeof rel.html_url === 'string'
            ? rel.html_url
            : `${TAG_URL_BASE}${rel.tag_name}`,
        date: typeof rel.published_at === 'string' ? rel.published_at : '',
        features,
        installerAssets: hasInstallerAssets(rel.assets),
      })
    }
    return releases.slice(0, 3)
  } catch {
    return []
  }
}
