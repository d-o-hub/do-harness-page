import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { parseChangelog } from '../src/lib/changelog'

test('release notes cannot change dated website feed entries', () => {
  const config = JSON.parse(readFileSync('release-please-config.json', 'utf8'))
  expect(config['changelog-path']).toBe('CHANGELOG.md')
  const source = readFileSync(config['changelog-path'], 'utf8')
  const entries = parseChangelog(source)
  expect(entries.length).toBeGreaterThan(0)
  const release = '## [1.1.0](compare) (2026-12-18)\n\n### Features\n\n- Generated (2026-12-18)\n\n'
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
