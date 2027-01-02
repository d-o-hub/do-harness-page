import { expect, test } from 'bun:test'
import { buildFeed } from '../src/lib/feed'

const BASE = 'https://d-o-hub.github.io/do-harness-page'

function markdown(bullets: string[]): string {
  return `# Changelog\n\n## [Website updates](https://d-o-hub.github.io/do-harness-page/feed.xml)\n\n${bullets.join('\n\n')}\n`
}

function bullet(text: string, date: string, key: string): string {
  return `- ${text} (${date}, ${key}).`
}

function entryIds(feed: string): string[] {
  return [...feed.matchAll(/<entry>\s*<id>([^<]+)<\/id>/g)].map((match) => match[1]!)
}

function expectStablePrepend(before: string, after: string) {
  const beforeIds = entryIds(buildFeed(before, BASE))
  const afterIds = entryIds(buildFeed(after, BASE))
  expect(beforeIds.length).toBeGreaterThan(0)
  for (const id of beforeIds) expect(afterIds).toContain(id)
  expect(afterIds.filter((id) => !beforeIds.includes(id)).length).toBe(1)
  expect(new Set(afterIds).size).toBe(afterIds.length)
}

test('prepend keeps every published id and adds exactly one', () => {
  const first = bullet('First change.', '2026-12-01', 'first-change')
  const second = bullet('Second change.', '2026-12-02', 'second-change')
  const newest = bullet('Newest change.', '2026-12-03', 'newest-change')
  expectStablePrepend(markdown([first, second]), markdown([newest, first, second]))
})

test('same-day insertion cannot reuse an existing id', () => {
  const first = bullet('First change.', '2026-12-01', 'first-change')
  const second = bullet('Second change.', '2026-12-01', 'second-change')
  const inserted = bullet('Same day change.', '2026-12-01', 'same-day-change')
  expectStablePrepend(markdown([first, second]), markdown([first, inserted, second]))
})

test('reorder keeps the same id set', () => {
  const bullets = [
    bullet('First change.', '2026-12-01', 'first-change'),
    bullet('Second change.', '2026-12-02', 'second-change'),
    bullet('Third change.', '2026-12-03', 'third-change'),
  ]
  const before = entryIds(buildFeed(markdown(bullets), BASE))
  const after = entryIds(buildFeed(markdown([...bullets].reverse()), BASE))
  expect([...after].sort()).toEqual([...before].sort())
})

test('wording correction keeps the ids', () => {
  const before = markdown([bullet('Original wording.', '2026-12-01', 'first-change')])
  const after = markdown([bullet('Corrected wording, same entry.', '2026-12-01', 'first-change')])
  expect(entryIds(buildFeed(after, BASE))).toEqual(entryIds(buildFeed(before, BASE)))
  expect(buildFeed(after, BASE)).toContain('Corrected wording, same entry')
})

test('the build fails on a dated bullet without a key', () => {
  expect(() => buildFeed(markdown(['- No key here (2026-12-01).']), BASE)).toThrow('without a feed key')
})

test('the build fails on duplicate keys', () => {
  const duplicate = markdown([
    bullet('First change.', '2026-12-01', 'shared-key'),
    bullet('Second change.', '2026-12-02', 'shared-key'),
  ])
  expect(() => buildFeed(duplicate, BASE)).toThrow('Duplicate feed key: shared-key')
})

test('ids keep the Pages base path and the XML escaping', () => {
  const feed = buildFeed(markdown([bullet('Fish & chips <today> "quoted".', '2026-12-01', 'fish')]), BASE)
  expect(feed).toContain('<id>https://d-o-hub.github.io/do-harness-page/feed.xml#fish</id>')
  expect(feed).toContain('href="https://d-o-hub.github.io/do-harness-page/feed.xml"')
  expect(feed).toContain('href="https://d-o-hub.github.io/do-harness-page/"')
  expect(feed).toContain('Fish &amp; chips &lt;today&gt; &quot;quoted&quot;')
  expect(feed).not.toContain('Fish & chips')
})
