import { describe, expect, test } from 'bun:test'
import {
  appendHistory,
  parseHistory,
} from '../scripts/metrics-history.mjs'

const baseSnapshot = {
  since: '30d',
  limit: 30,
  fetched_at: 1796833432,
  totals: { prs: 30, green_prs: 27 },
}

describe('metrics history', () => {
  test('append normalizes the epoch timestamp and carries the version', () => {
    const { rows, appended } = appendHistory([], baseSnapshot, '0.10.0')
    expect(appended).toBe(true)
    expect(rows).toHaveLength(1)
    expect(rows[0].fetched_at).toBe('2026-12-09T16:23:52.000Z')
    expect(rows[0].version).toBe('0.10.0')
    expect(rows[0].totals).toEqual(baseSnapshot.totals)
  })

  test('append skips a snapshot already recorded (same fetched_at)', () => {
    const first = appendHistory([], baseSnapshot, '0.10.0')
    const second = appendHistory(first.rows, baseSnapshot, '0.10.0')
    expect(second.appended).toBe(false)
    expect(second.rows).toHaveLength(1)
  })

  test('append accepts an ISO string fetched_at too', () => {
    const { rows, appended } = appendHistory(
      [],
      { ...baseSnapshot, fetched_at: '2026-12-09T00:00:00Z' },
      null,
    )
    expect(appended).toBe(true)
    expect(rows[0].fetched_at).toBe('2026-12-09T00:00:00Z')
    expect(rows[0].version).toBeNull()
  })

  test('append rejects a snapshot without totals or a timestamp', () => {
    expect(appendHistory([], { totals: { prs: 1 } }, null).appended).toBe(false)
    expect(appendHistory([], { fetched_at: 1 }, null).appended).toBe(false)
    expect(appendHistory([], null, null).appended).toBe(false)
  })

  test('the history caps at 200 rows, dropping the oldest', () => {
    let rows: Array<Record<string, unknown>> = []
    for (let i = 0; i < 205; i++) {
      rows = appendHistory(rows, { ...baseSnapshot, fetched_at: 1796833432 + i }, null).rows
    }
    expect(rows).toHaveLength(200)
    expect(rows[0].fetched_at).toBe('2026-12-09T16:23:57.000Z')
    expect(rows[199].fetched_at).toBe('2026-12-09T16:27:16.000Z')
  })

  test('parseHistory skips blank and malformed lines', () => {
    const good = JSON.stringify({
      fetched_at: '2026-12-09T00:00:00Z',
      totals: { prs: 30 },
    })
    const rows = parseHistory(['', good, 'not json', '{"fetched_at":1}'].join('\n'))
    expect(rows).toHaveLength(1)
    expect(rows[0].totals).toEqual({ prs: 30 })
  })
})
