export type Entry = { title: string; text: string; date: string; key: string | null }

/* Collect one entry per top-level "- " bullet in the changelog,
   continuation lines folded in, the trailing date stamp extracted.
   The stamp is (YYYY-MM-DD) with optional comma-separated tokens: a
   #PR ref and one permanent feed key. The key starts with a letter and
   uses only letters, digits, ".", "_", and "-"; it names the entry's
   Atom ID fragment and never depends on the bullet's wording or
   position, so editors can reword or reorder bullets freely. */
const STAMP = /\((\d{4}-\d{2}-\d{2})((?:,\s*(?:#\d+|[A-Za-z][\w.-]*))*)\)\s*\.?$/
const TOKEN = /#\d+|[A-Za-z][\w.-]*/g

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
    const match = text.match(STAMP)
    if (match) {
      const body = text.slice(0, match.index).trim().replace(/\.$/, '')
      const title = body.split(/(?<=[.!?])\s/)[0] ?? body
      const tokens = match[2].match(TOKEN) ?? []
      const keys = tokens.filter((token) => !token.startsWith('#'))
      if (keys.length > 1) throw new Error(`Multiple feed keys in one stamp: ${match[0]}`)
      entries.push({ title, text: body, date: match[1], key: keys[0] ?? null })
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
