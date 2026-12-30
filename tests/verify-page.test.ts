/// <reference types="bun-types" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'bun:test'

/* Keeps the /verify page lists tied to their sources of truth: the
   sensor sets and hooks in do-harness.toml and every workflow file in
   .github/workflows. Runs against the exported artifact from
   `bun run build:pages`; skips when out/ was not built. */

const hasExport = existsSync('out/verify.html')
const WORKFLOWS_DIR = '.github/workflows'

function readTomlLists(source: string): Record<string, string[]> {
  const lists: Record<string, string[]> = {}
  let inLists = false
  for (const raw of source.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim()
    if (!line) continue
    if (/^\[\[?\s*[\w-]+\s*\]\]?$/.test(line)) {
      inLists = line === '[hooks]' || line === '[signal-sets]'
      continue
    }
    if (!inLists) continue
    const match = /^([\w-]+)\s*=\s*\[(.*)\]$/.exec(line)
    if (!match) continue
    lists[match[1]] = [...match[2].matchAll(/"([^"]+)"/g)].map((m) => m[1])
  }
  return lists
}

function readSensorNames(source: string): string[] {
  const names: string[] = []
  let inSensor = false
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    if (/^\[\[\s*sensors\s*\]\]$/.test(line)) {
      inSensor = true
      continue
    }
    if (/^\[/.test(line)) {
      inSensor = false
      continue
    }
    if (!inSensor) continue
    const match = /^name\s*=\s*"([^"]+)"$/.exec(line)
    if (match) names.push(match[1])
  }
  return names
}

function readPageLists(html: string): Record<string, string[]> {
  const lists: Record<string, string[]> = {}
  for (const match of html.matchAll(
    /<ul[^>]*\bdata-sensor-list="([^"]+)"[^>]*>([\s\S]*?)<\/ul>/g,
  )) {
    lists[match[1]] = [...match[2].matchAll(/\bdata-sensor="([^"]+)"/g)].map(
      (item) => item[1],
    )
  }
  return lists
}

function readPageWorkflows(html: string): Record<string, string> {
  const workflows: Record<string, string> = {}
  for (const match of html.matchAll(
    /<[^>]*\bdata-workflow="([^"]+)"[^>]*\bdata-workflow-name="([^"]+)"[^>]*>/g,
  )) {
    workflows[match[1]] = match[2]
  }
  return workflows
}

function readWorkflowFiles(): Record<string, string> {
  const workflows: Record<string, string> = {}
  for (const file of readdirSync(WORKFLOWS_DIR).sort()) {
    if (!/\.ya?ml$/.test(file)) continue
    const source = readFileSync(`${WORKFLOWS_DIR}/${file}`, 'utf8')
    const match = /^name:\s*(.+?)\s*$/m.exec(source)
    if (!match) throw new Error(`${file} has no top-level name`)
    workflows[file] = match[1].replace(/^['"]|['"]$/g, '')
  }
  return workflows
}

const tomlSource = readFileSync('do-harness.toml', 'utf8')
const tomlLists = readTomlLists(tomlSource)
const allSensors = readSensorNames(tomlSource)

test('release-please is gone', () => {
  expect(existsSync('.github/workflows/release-please.yml')).toBe(false)
  expect(existsSync('release-please-config.json')).toBe(false)
  expect(existsSync('.release-please-manifest.json')).toBe(false)
})

test('auto-release derives with the do-harness CLI and needs no token secret', () => {
  const workflow = readFileSync('.github/workflows/auto-release.yml', 'utf8')
  expect(workflow).toContain('workflows: ["do-harness verify"]')
  expect(workflow).toContain('bash scripts/install-cli.sh')
  expect(workflow).toContain('do-harness release next --format json')
  expect(workflow).toContain('do-harness release eligible')
  expect(workflow).toContain('do-harness release prepare')
  expect(workflow).toContain('chore(release): v${NEXT}')
  expect(workflow).not.toContain('RELEASE_PLEASE_TOKEN')
})

test('release workflow checks the tag against package.json and main', () => {
  const workflow = readFileSync('.github/workflows/release.yml', 'utf8')
  expect(workflow).toContain('v*.*.*')
  expect(workflow).toContain("require('./package.json').version")
  expect(workflow).toContain('git merge-base --is-ancestor')
  expect(workflow).toContain(
    'gh release create "${GITHUB_REF_NAME}" --generate-notes --verify-tag',
  )
})

test('deploy workflow keeps hidden files and checks the build commit', () => {
  const workflow = readFileSync('.github/workflows/deploy-pages.yml', 'utf8')
  expect(workflow).toMatch(
    /uses:\s+actions\/upload-pages-artifact@\S+[\s\S]*?with:\s*\n\s*path:\s*out\s*(?:\n\s*#[^\n]*)*\n\s*include-hidden-files:\s*true/,
  )
  expect(workflow).toContain('BUILD_SHA: ${{ github.sha }}')
  expect(workflow).toContain('EXPECTED_SHA: ${{ github.sha }}')
})

test('live smoke compares the install checksum marker with the release asset', () => {
  const workflow = readFileSync('.github/workflows/deploy-pages.yml', 'utf8')
  expect(workflow).toContain(
    'https://api.github.com/repos/d-o-hub/do-harness/releases/latest',
  )
  expect(workflow).toContain('install.sh.sha256')
  expect(workflow).toContain('data-install-sha256')
  expect(workflow).toContain("checksum: 'unavailable'")
})

test('upstream-release compares the install checksum marker with the release asset', () => {
  const workflow = readFileSync('.github/workflows/upstream-release.yml', 'utf8')
  expect(workflow).toContain('releases/download/$tag/install.sh.sha256')
  expect(workflow).toContain('EXPECTED_CHECKSUM')
  expect(workflow).toContain('data-install-sha256')
  expect(workflow).toContain('checksum=$checksum')
})

;(hasExport ? describe : describe.skip)(
  'verify page stays in sync with its sources',
  () => {
    test('sensor lists and hooks match do-harness.toml', () => {
      const html = readFileSync('out/verify.html', 'utf8')
      const pageLists = readPageLists(html)
      const expectedLists = Object.keys(tomlLists).sort()
      expect(expectedLists).toEqual([
        'feedback',
        'main',
        'pre-commit',
        'pre-push',
        'verification',
      ])
      expect(
        Object.keys(pageLists)
          .filter((id) => id !== 'outside')
          .sort(),
      ).toEqual(expectedLists)
      for (const [id, sensors] of Object.entries(tomlLists)) {
        expect(pageLists[id]).toEqual(sensors)
      }
      const outside = allSensors.filter(
        (sensor) => !tomlLists.verification.includes(sensor),
      )
      expect(outside.length).toBeGreaterThan(0)
      expect(pageLists.outside).toEqual(outside)
    })

    test('workflow cards match every workflow file and its name', () => {
      const html = readFileSync('out/verify.html', 'utf8')
      const expected = readWorkflowFiles()
      const rendered = readPageWorkflows(html)
      expect(Object.keys(expected)).toEqual([
        'auto-release.yml',
        'ci.yml',
        'dependabot-automerge.yml',
        'deploy-pages.yml',
        'pr-title.yml',
        'release.yml',
        'upstream-release.yml',
        'verify.yml',
      ])
      expect(Object.keys(rendered).sort()).toEqual(Object.keys(expected))
      for (const [file, name] of Object.entries(expected)) {
        expect(rendered[file]).toBe(name)
        expect(html).toContain(`/blob/main/${WORKFLOWS_DIR}/${file}`)
      }
    })

    test('perf card and notes state the median-of-three rule', () => {
      const html = readFileSync('out/verify.html', 'utf8')
      expect(html).toContain('median of three')
      expect(html).toContain('QA_PERF=1')
    })
  },
)
