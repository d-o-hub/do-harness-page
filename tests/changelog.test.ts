import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { parseChangelog } from '../src/lib/changelog'

test('the committed changelog parses dated website feed entries', () => {
  const source = readFileSync('CHANGELOG.md', 'utf8')
  const entries = parseChangelog(source)
  expect(entries.length).toBeGreaterThan(0)
  expect(entries[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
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
    { title: 'First sentence.', text: 'First sentence. More detail', date: '2026-12-17' },
  ])
  expect(() => parseChangelog('# Changelog')).toThrow('Website updates')
})
