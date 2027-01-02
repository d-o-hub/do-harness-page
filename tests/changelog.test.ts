import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { parseChangelog } from '../src/lib/changelog'

test('the committed changelog parses dated website feed entries', () => {
  const source = readFileSync('CHANGELOG.md', 'utf8')
  const entries = parseChangelog(source)
  expect(entries.length).toBeGreaterThan(0)
  expect(entries[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
})

test('every committed feed entry carries a unique permanent key', () => {
  const source = readFileSync('CHANGELOG.md', 'utf8')
  const entries = parseChangelog(source)
  const keys = entries.map((entry) => entry.key)
  expect(keys.every((key) => key !== null)).toBe(true)
  expect(new Set(keys).size).toBe(entries.length)
})

test('versioned release notes cannot change dated website feed entries', () => {
  const source = readFileSync('CHANGELOG.md', 'utf8')
  const entries = parseChangelog(source)
  const release = '## [1.2.1](compare) (2026-12-30)\n\n### Bug Fixes\n\n- Generated (2026-12-30)\n\n'
  expect(parseChangelog(source.replace('## [Website updates]', release + '## [Website updates]'))).toEqual(entries)
})

test('folds dated bullets and ignores other sections', () => {
  expect(parseChangelog(`## [Website updates](feed.xml)
### Fixed
- First sentence.
  More detail (2026-12-17, #12).
- Undated
## Archive
- Older (2026-12-16)`)).toEqual([
    { title: 'First sentence.', text: 'First sentence. More detail', date: '2026-12-17', key: null },
  ])
  expect(() => parseChangelog('# Changelog')).toThrow('Website updates')
})

test('parses the permanent feed key from the stamp', () => {
  expect(parseChangelog(`## [Website updates](feed.xml)
- Keyed bullet (2026-12-17, setup-builder).
- Keyed with PR ref (2026-12-16, #12, e-2026-12-16-1).
- Wrapped stamp (2026-12-15,
  #13, e-2026-12-15-2).
- No key (2026-12-14).`)).toEqual([
    { title: 'Keyed bullet', text: 'Keyed bullet', date: '2026-12-17', key: 'setup-builder' },
    { title: 'Keyed with PR ref', text: 'Keyed with PR ref', date: '2026-12-16', key: 'e-2026-12-16-1' },
    { title: 'Wrapped stamp', text: 'Wrapped stamp', date: '2026-12-15', key: 'e-2026-12-15-2' },
    { title: 'No key', text: 'No key', date: '2026-12-14', key: null },
  ])
})

test('rejects a stamp with two feed keys', () => {
  expect(() =>
    parseChangelog(`## [Website updates](feed.xml)
- Double keyed (2026-12-17, first, second).`),
  ).toThrow('Multiple feed keys')
})
