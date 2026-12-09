#!/usr/bin/env node
// scripts/repo-target-audit.mjs — do-harness "repo-target" sensor runner.
//
// Enforces the naming half of AGENTS.md hard rule 10: this repository
// (d-o-hub/do-harness-page) is only the website for do-harness, so its
// name never appears in rendered site copy. The audit scans src/ and
// public/ for the literal repo name after stripping code comments, so
// a mention in JSX text, a string, or a template literal fails. Two
// site-meta surfaces are sanctioned and scanned raw without failure:
// src/app/verify/page.tsx (the transparency page) and
// public/.well-known/security.txt (the site's own contact record).

import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOTS = ['src', 'public']
const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|css)$/
const ALLOWED = new Set([
  'src/app/verify/page.tsx',
  'public/.well-known/security.txt',
])
const PATTERN = /do-harness-page/g

export function stripComments(code) {
  let out = ''
  let mode = 'code'
  let i = 0
  while (i < code.length) {
    const c = code[i]
    const n = code[i + 1]
    if (mode === 'code') {
      if (c === '/' && n === '/') {
        mode = 'line'
        i += 2
        continue
      }
      if (c === '/' && n === '*') {
        mode = 'block'
        i += 2
        continue
      }
      if (c === "'") mode = 'single'
      else if (c === '"') mode = 'double'
      else if (c === '`') mode = 'template'
      out += c
      i += 1
      continue
    }
    if (mode === 'line') {
      if (c === '\n') {
        mode = 'code'
        out += c
      }
      i += 1
      continue
    }
    if (mode === 'block') {
      if (c === '*' && n === '/') {
        mode = 'code'
        out += ' '
        i += 2
        continue
      }
      if (c === '\n') out += c
      i += 1
      continue
    }
    if (c === '\\') {
      out += code.slice(i, i + 2)
      i += 2
      continue
    }
    const closing = mode === 'single' ? "'" : mode === 'double' ? '"' : '`'
    if (c === closing) mode = 'code'
    out += c
    i += 1
  }
  return out
}

export function auditContent(content, relPath) {
  if (ALLOWED.has(relPath)) return []
  const text = CODE_EXT.test(relPath) ? stripComments(content) : content
  const findings = []
  for (const m of text.matchAll(PATTERN)) {
    const line = text.slice(0, m.index).split('\n').length
    findings.push({ file: relPath, line })
  }
  return findings
}

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

function main() {
  const findings = []
  let scanned = 0
  for (const root of ROOTS) {
    for (const file of walk(root)) {
      const rel = relative('.', file).split(sep).join('/')
      scanned += 1
      findings.push(...auditContent(readFileSync(file, 'utf8'), rel))
    }
  }
  if (findings.length > 0) {
    console.error('repo-target audit failed: this repository is only the')
    console.error('website for do-harness; its name must not appear in')
    console.error('rendered site copy (AGENTS.md hard rule 10). Sanctioned')
    console.error('site-meta surfaces are the verify page and security.txt.')
    for (const f of findings) console.error(`  ${f.file}:${f.line}`)
    process.exit(1)
  }
  console.log(`repo-target audit: ${scanned} files scanned, clean`)
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}
