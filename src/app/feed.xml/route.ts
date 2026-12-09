import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/* Build-time Atom feed derived from CHANGELOG.md. One entry per dated
   bullet; bullets without a trailing (YYYY-MM-DD) stamp are excluded
   rather than given an invented date. Same URL convention as robots.ts
   and sitemap.ts: NEXT_PUBLIC_SITE_URL (Pages origin in the export) is
   the base, joined as a relative path so the /do-harness-page/ subpath
   is preserved. */

export const dynamic = 'force-static'

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

function originUrl(path: string): string {
  return new URL(path, BASE.endsWith('/') ? BASE : `${BASE}/`).toString()
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

type Entry = { title: string; text: string; date: string }

/* Collect one entry per top-level "- " bullet in the changelog,
   continuation lines folded in, the trailing date stamp extracted. */
function parseChangelog(markdown: string): Entry[] {
  const entries: Entry[] = []
  let current: string[] | null = null
  const flush = () => {
    if (!current) return
    const text = current.join(' ').trim()
    const match = text.match(/\((\d{4}-\d{2}-\d{2})(?:,\s*#\d+)?\)\s*\.?$/)
    if (match) {
      const body = text.slice(0, match.index).trim().replace(/\.$/, '')
      const title = body.split(/(?<=[.!?])\s/)[0] ?? body
      entries.push({ title, text: body, date: match[1] })
    }
    current = null
  }
  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trimEnd()
    if (line.startsWith('- ')) {
      flush()
      current = [line.slice(2)]
    } else if (current && line.trim() !== '' && !line.startsWith('#')) {
      current.push(line.trim())
    } else {
      flush()
    }
  }
  flush()
  return entries
}

function entryXml(entry: Entry, index: number): string {
  const id = `${originUrl('feed.xml')}#e-${entry.date}-${index}`
  return [
    '  <entry>',
    `    <id>${escapeXml(id)}</id>`,
    `    <title>${escapeXml(entry.title)}</title>`,
    `    <link href="${escapeXml(originUrl('./'))}"/>`,
    `    <updated>${entry.date}T00:00:00Z</updated>`,
    '    <content type="html">',
    `      ${escapeXml(entry.text)}`,
    '    </content>',
    '  </entry>',
  ].join('\n')
}

function buildFeed(): string {
  const markdown = readFileSync(join(process.cwd(), 'CHANGELOG.md'), 'utf8')
  const entries = parseChangelog(markdown)
  const updated =
    entries.map((e) => e.date).sort().at(-1) ??
    new Date().toISOString().slice(0, 10)
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <title>do-harness website changelog</title>',
    '  <subtitle>Changes to the do-harness website; the product releases it documents live at github.com/d-o-hub/do-harness/releases</subtitle>',
    `  <id>${escapeXml(originUrl('./'))}</id>`,
    `  <link rel="self" href="${escapeXml(originUrl('feed.xml'))}"/>`,
    `  <link rel="alternate" href="${escapeXml(originUrl('./'))}"/>`,
    `  <updated>${updated}T00:00:00Z</updated>`,
    '  <author>',
    '    <name>d-o-hub contributors</name>',
    '  </author>',
    ...entries.map(entryXml),
    '</feed>',
    '',
  ].join('\n')
}

export function GET(): Response {
  return new Response(buildFeed(), {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  })
}
