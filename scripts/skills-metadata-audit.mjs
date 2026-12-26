#!/usr/bin/env node
// scripts/skills-metadata-audit.mjs — validates SKILL.md frontmatter metadata.
//
// Every skill in .agents/skills/ must have YAML frontmatter with a `name`
// matching its directory and a non-empty `description`, so clients can
// catalog skills from metadata alone (Agent Skills format,
// https://agentskills.io/specification). The three site skills
// (site-design, site-motion, site-verify) are routed from AGENTS.md.

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const SKILLS_DIR = '.agents/skills'
const REQUIRED_SKILLS = ['site-design', 'site-motion', 'site-verify']

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/)
  if (!match) return null
  const text = match[1]
  const result = {}
  for (const line of text.split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) {
      let value = kv[2].trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      result[kv[1]] = value
    }
  }
  return result
}

export function auditSkill(skillDir, dirName) {
  const findings = []
  const skillMd = join(skillDir, 'SKILL.md')
  let content
  try {
    content = readFileSync(skillMd, 'utf8')
  } catch {
    return [{ file: relative('.', skillMd).split(sep).join('/'), error: 'SKILL.md not found' }]
  }
  const fm = parseFrontmatter(content)
  if (!fm) {
    findings.push({
      file: relative('.', skillMd).split(sep).join('/'),
      error: 'missing YAML frontmatter',
    })
    return findings
  }
  if (!fm.name) {
    findings.push({
      file: relative('.', skillMd).split(sep).join('/'),
      error: "missing 'name' in frontmatter",
    })
  } else if (fm.name !== dirName) {
    findings.push({
      file: relative('.', skillMd).split(sep).join('/'),
      error: `name '${fm.name}' does not match directory '${dirName}'`,
    })
  }
  if (!fm.description || !fm.description.trim()) {
    findings.push({
      file: relative('.', skillMd).split(sep).join('/'),
      error: "missing or empty 'description' in frontmatter",
    })
  }
  return findings
}

function main() {
  const findings = []
  let scanned = 0

  let entries
  try {
    entries = readdirSync(SKILLS_DIR, { withFileTypes: true })
  } catch {
    console.error(`skills-metadata audit: ${SKILLS_DIR}/ not found`)
    process.exit(1)
  }

  const dirNames = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()

  for (const name of REQUIRED_SKILLS) {
    if (!dirNames.includes(name)) {
      findings.push({ file: `${SKILLS_DIR}/${name}/`, error: 'required skill directory missing' })
    }
  }

  for (const dirName of dirNames) {
    const skillDir = join(SKILLS_DIR, dirName)
    try {
      readFileSync(join(skillDir, 'SKILL.md'))
    } catch {
      continue
    }
    scanned += 1
    findings.push(...auditSkill(skillDir, dirName))
  }

  if (findings.length > 0) {
    console.error('skills-metadata audit failed: every SKILL.md needs YAML')
    console.error('frontmatter with a name matching its directory and a')
    console.error('non-empty description (Agent Skills format).')
    for (const f of findings) console.error(`  ${f.file}: ${f.error}`)
    process.exit(1)
  }
  console.log(`skills-metadata audit: ${scanned} skills scanned, clean`)
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}
