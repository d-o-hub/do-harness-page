#!/usr/bin/env node
// scripts/metrics-history.mjs — records the Deploy Pages PR-loop snapshot.
//
// `append` reads pr-loop.json (written by `do-harness metrics pr` in
// deploy-pages.yml), skips it when invalid or already recorded (same
// fetched_at as the newest line), appends one JSON line carrying the
// do-harness version, and caps the file at 200 lines, newest last.
// The committed metrics-history.jsonl is what /metrics renders as the
// PR loop trend, so the trend keeps building even on CI builds that
// cannot run metrics pr themselves.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const FILE = 'metrics-history.jsonl'
const CAP = 200

export function parseHistory(text) {
  const rows = []
  for (const line of String(text).split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const row = JSON.parse(trimmed)
      if (isValidRow(row)) rows.push(row)
    } catch {
      // Skip malformed lines instead of failing the whole history.
    }
  }
  return rows
}

function isValidRow(row) {
  return (
    !!row &&
    typeof row === 'object' &&
    typeof row.fetched_at === 'string' &&
    !!row.totals &&
    typeof row.totals === 'object'
  )
}

/* `metrics pr` writes fetched_at as epoch seconds; history rows carry
   it as an ISO string so the page renders dates without conversions. */
function isoFetchedAt(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value * 1000).toISOString()
  }
  return typeof value === 'string' ? value : null
}

export function appendHistory(rows, snapshot, version) {
  const fetchedAt =
    !!snapshot && typeof snapshot === 'object'
      ? isoFetchedAt(snapshot.fetched_at)
      : null
  if (
    !fetchedAt ||
    !snapshot ||
    typeof snapshot !== 'object' ||
    !snapshot.totals ||
    typeof snapshot.totals !== 'object'
  ) {
    return { rows, appended: false }
  }
  const last = rows[rows.length - 1]
  if (last && last.fetched_at === fetchedAt) {
    return { rows, appended: false }
  }
  const next = [
    ...rows,
    {
      version: typeof version === 'string' ? version : null,
      fetched_at: fetchedAt,
      since: snapshot.since ?? null,
      limit: snapshot.limit ?? null,
      totals: snapshot.totals,
    },
  ]
  return { rows: next.slice(-CAP), appended: true }
}

function main() {
  const [command, arg] = process.argv.slice(2)
  const input = command === 'append' ? (arg ?? 'pr-loop.json') : (command ?? 'pr-loop.json')
  let snapshot = null
  try {
    snapshot = JSON.parse(readFileSync(input, 'utf8'))
  } catch {
    console.log(`metrics-history: no readable snapshot at ${input}, nothing recorded`)
    return
  }
  const existing = existsSync(FILE)
    ? parseHistory(readFileSync(FILE, 'utf8'))
    : []
  const { rows, appended } = appendHistory(
    existing,
    snapshot,
    process.env.DO_HARNESS_METRICS_VERSION ?? null,
  )
  if (!appended) {
    console.log('metrics-history: snapshot invalid or already recorded')
    return
  }
  writeFileSync(FILE, rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  console.log(
    `metrics-history: recorded ${rows[rows.length - 1].fetched_at} (${rows.length} snapshots)`,
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}
