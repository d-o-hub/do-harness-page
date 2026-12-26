import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { auditSkill } from '../scripts/skills-metadata-audit.mjs'

describe('skills-metadata audit', () => {
  test('the committed tree passes the audit', () => {
    const run = spawnSync(process.execPath, ['scripts/skills-metadata-audit.mjs'])
    expect(run.status).toBe(0)
    expect(new TextDecoder().decode(run.stdout)).toContain('clean')
  })

  test('a skill with valid frontmatter passes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    writeFileSync(
      join(dir, 'SKILL.md'),
      '---\nname: my-skill\ndescription: "Does things."\n---\n\n# Body\n',
    )
    const findings = auditSkill(dir, 'my-skill')
    expect(findings).toHaveLength(0)
  })

  test('missing frontmatter fails with the path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    writeFileSync(join(dir, 'SKILL.md'), '# No frontmatter\n')
    const findings = auditSkill(dir, 'my-skill')
    expect(findings).toHaveLength(1)
    expect(findings[0].error).toContain('frontmatter')
    expect(findings[0].file).toContain('SKILL.md')
  })

  test('empty description fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    writeFileSync(
      join(dir, 'SKILL.md'),
      '---\nname: my-skill\ndescription: ""\n---\n\n# Body\n',
    )
    const findings = auditSkill(dir, 'my-skill')
    expect(findings.length).toBeGreaterThan(0)
    expect(findings.some((f) => f.error.includes('description'))).toBe(true)
  })

  test('name/directory mismatch fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    writeFileSync(
      join(dir, 'SKILL.md'),
      '---\nname: wrong-name\ndescription: "Does things."\n---\n\n# Body\n',
    )
    const findings = auditSkill(dir, 'my-skill')
    expect(findings.length).toBeGreaterThan(0)
    expect(findings.some((f) => f.error.includes('does not match'))).toBe(true)
  })

  test('missing name fails', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    writeFileSync(
      join(dir, 'SKILL.md'),
      '---\ndescription: "Does things."\n---\n\n# Body\n',
    )
    const findings = auditSkill(dir, 'my-skill')
    expect(findings.length).toBeGreaterThan(0)
    expect(findings.some((f) => f.error.includes("'name'"))).toBe(true)
  })

  test('missing SKILL.md fails with the path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'skill-test-'))
    const findings = auditSkill(dir, 'my-skill')
    expect(findings).toHaveLength(1)
    expect(findings[0].error).toContain('not found')
  })
})
