import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { auditContent, stripComments } from '../scripts/repo-target-audit.mjs'

describe('repo-target audit', () => {
  test('the committed tree passes the audit', () => {
    const run = spawnSync(process.execPath, ['scripts/repo-target-audit.mjs'])
    expect(run.status).toBe(0)
    expect(new TextDecoder().decode(run.stdout)).toContain('clean')
  })

  test('a mention in rendered copy fails', () => {
    const findings = auditContent(
      'export const blurb = "docs live on do-harness-page"',
      'src/app/_probe.ts',
    )
    expect(findings).toHaveLength(1)
    expect(findings[0].file).toBe('src/app/_probe.ts')
    expect(findings[0].line).toBe(1)
  })

  test('a mention in raw public text fails', () => {
    const findings = auditContent('<p>visit do-harness-page</p>', 'public/_probe.html')
    expect(findings).toHaveLength(1)
  })

  test('a mention inside a code comment passes', () => {
    const findings = auditContent(
      '/* resolves against /do-harness-page/ on Pages */\nexport const x = 1',
      'src/app/_probe.ts',
    )
    expect(findings).toHaveLength(0)
  })

  test('a sanctioned site-meta surface passes', () => {
    const findings = auditContent(
      'href="https://github.com/d-o-hub/do-harness-page/actions"',
      'src/app/verify/page.tsx',
    )
    expect(findings).toHaveLength(0)
  })

  test('comment stripping keeps string contents and drops both comment kinds', () => {
    const code = [
      '// see do-harness-page docs',
      'const a = "do-harness-page in a string"',
      '/* do-harness-page in a block */',
      'const b = `tpl`',
    ].join('\n')
    const stripped = stripComments(code)
    expect(stripped).toContain('"do-harness-page in a string"')
    expect(stripped).not.toContain('// see')
    expect(stripped).not.toContain('in a block')
    expect(stripped).toContain('const b = `tpl`')
  })
})
