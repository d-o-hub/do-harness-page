import { parseChangelog, type Entry } from './changelog'

/* Build-time Atom feed derived from CHANGELOG.md. One entry per dated
   bullet; bullets without a trailing (YYYY-MM-DD) stamp are excluded
   rather than given an invented date. Every dated bullet must carry a
   permanent feed key in its stamp (see the CHANGELOG.md header): the
   entry ID is the feed URL plus that key, so IDs stay stable across
   prepends, same-day insertions, reorders, and wording corrections
   (RFC 4287 section 4.2.6). The build fails on a dated bullet without
   a key or on duplicate keys instead of publishing an unstable ID.
   Same URL convention as robots.ts and sitemap.ts: the base (Pages
   origin in the export) is joined as a relative path so the
   /do-harness-page/ subpath is preserved. */

export function originUrl(base: string, path: string): string {
  return new URL(path, base.endsWith('/') ? base : `${base}/`).toString()
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

type Registered = Entry & { key: string }

function register(entries: Entry[]): Registered[] {
  const seen = new Set<string>()
  return entries.map((entry) => {
    if (!entry.key) throw new Error(`Dated bullet without a feed key: ${entry.title}`)
    if (seen.has(entry.key)) throw new Error(`Duplicate feed key: ${entry.key}`)
    seen.add(entry.key)
    return { ...entry, key: entry.key }
  })
}

function entryXml(base: string, entry: Registered): string {
  const id = `${originUrl(base, 'feed.xml')}#${entry.key}`
  return [
    '  <entry>',
    `    <id>${escapeXml(id)}</id>`,
    `    <title>${escapeXml(entry.title)}</title>`,
    `    <link href="${escapeXml(originUrl(base, './'))}"/>`,
    `    <updated>${entry.date}T00:00:00Z</updated>`,
    '    <content type="html">',
    `      ${escapeXml(entry.text)}`,
    '    </content>',
    '  </entry>',
  ].join('\n')
}

export function buildFeed(markdown: string, base: string): string {
  const entries = register(parseChangelog(markdown))
  const updated =
    entries.map((e) => e.date).sort().at(-1) ??
    new Date().toISOString().slice(0, 10)
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <title>do-harness website changelog</title>',
    '  <subtitle>Changes to the do-harness website; the product releases it documents live at github.com/d-o-hub/do-harness/releases</subtitle>',
    `  <id>${escapeXml(originUrl(base, './'))}</id>`,
    `  <link rel="self" href="${escapeXml(originUrl(base, 'feed.xml'))}"/>`,
    `  <link rel="alternate" href="${escapeXml(originUrl(base, './'))}"/>`,
    `  <updated>${updated}T00:00:00Z</updated>`,
    '  <author>',
    '    <name>d-o-hub contributors</name>',
    '  </author>',
    ...entries.map((entry) => entryXml(base, entry)),
    '</feed>',
    '',
  ].join('\n')
}
