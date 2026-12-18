export type Entry = { title: string; text: string; date: string }

/* Collect one entry per top-level "- " bullet in the changelog,
   continuation lines folded in, the trailing date stamp extracted. */
export function parseChangelog(markdown: string): Entry[] {
  // Generated notes can contain dated commit subjects too.
  const heading = /^## \[Website updates\]\(.+\)\s*$/m.exec(markdown)
  if (!heading) throw new Error('Missing Website updates heading in CHANGELOG.md')
  const updates = markdown.slice(heading.index + heading[0].length)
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
  for (const rawLine of updates.split('\n')) {
    const line = rawLine.trimEnd()
    if (line.startsWith('## ')) break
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
