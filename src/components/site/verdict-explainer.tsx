'use client'

import { useState } from 'react'

/* ----------------------------------------------------------------
   The verdict, explorable. Four sensor rows cycle through pass,
   fail, unrunnable, and off, and the panel recomputes the verify
   verdict under the upstream contract. Every rule is checked
   against do-harness sources, not invented:

   - sensors/mod.rs: ok = failed.is_empty(), and an unrunnable
     sensor carries ok=false with exit_code null, so it lands in
     failed too. A pass + unrunnable mix therefore stays at exit 1.
   - verify.rs: exit 2 only when every selected sensor is
     unrunnable; an empty selection returns ok=true with
     vacuous=true and exits 0.

   No timers and no effects: the server renders the all-green
   state, so the static page carries the whole story and a no-JS
   visitor reads the initial verdict.
----------------------------------------------------------------- */

type SensorState = 'pass' | 'fail' | 'unrunnable' | 'off'

const SENSORS = [
  { name: 'fmt', durationMs: 320 },
  { name: 'clippy', durationMs: 4100 },
  { name: 'test', durationMs: 8200 },
  { name: 'typecheck', durationMs: 1200 },
] as const

const CYCLE: SensorState[] = ['pass', 'fail', 'unrunnable', 'off']

type Verdict = {
  exit: string
  tone: 'green' | 'red' | 'muted'
  sentence: string
}

function namesIn(states: SensorState[], match: SensorState[]): string[] {
  return SENSORS.filter((_, i) => match.includes(states[i])).map((s) => s.name)
}

function computeVerdict(states: SensorState[]): Verdict {
  const selected = SENSORS.filter((_, i) => states[i] !== 'off')
  const unrunnable = namesIn(states, ['unrunnable'])
  const failed = namesIn(states, ['fail', 'unrunnable'])

  if (selected.length === 0) {
    return {
      exit: 'exit 0 · VACUOUS',
      tone: 'muted',
      sentence:
        'No sensor is selected, so the run exits 0 without running any command: a vacuous pass, not evidence.',
    }
  }
  if (unrunnable.length === selected.length) {
    return {
      exit: 'exit 2 · usage or config error',
      tone: 'muted',
      sentence:
        'Every selected sensor was unrunnable: no process could be spawned, so verify reports a usage or discovery error, not a sensor failure.',
    }
  }
  if (failed.length === 0) {
    return {
      exit: 'exit 0 · GREEN',
      tone: 'green',
      sentence:
        'Every selected sensor passed. Exit 0 is the only finish the harness accepts.',
    }
  }
  return {
    exit: 'exit 1 · RED',
    tone: 'red',
    sentence:
      unrunnable.length > 0
        ? 'A sensor failed, and an unrunnable sensor counts as failed too, so the mixed run stays at exit 1.'
        : 'A sensor failed. Exit 1: the work is not finished.',
  }
}

function buildReport(states: SensorState[]): string {
  const unrunnable = namesIn(states, ['unrunnable'])
  const failed = namesIn(states, ['fail', 'unrunnable'])
  const selected = SENSORS.filter((_, i) => states[i] !== 'off')
  const lines: string[] = [
    '{',
    `  "ok": ${failed.length === 0},`,
    '  "root": "/workspace/fixture",',
    `  "failed": [${failed.map((n) => `"${n}"`).join(', ')}],`,
    `  "unrunnable": [${unrunnable.map((n) => `"${n}"`).join(', ')}],`,
  ]
  if (selected.length === 0) {
    lines.push('  "sensors": [],', '  "vacuous": true')
  } else {
    const sensorLines = SENSORS.flatMap((s, i): string[] => {
      const state = states[i]
      if (state === 'off') return []
      if (state === 'unrunnable') {
        return [
          `    {"name": "${s.name}", "ok": false, "exit_code": null, "duration_ms": 0}`,
        ]
      }
      return [
        `    {"name": "${s.name}", "ok": ${state === 'pass'}, "exit_code": ${
          state === 'pass' ? 0 : 1
        }, "duration_ms": ${s.durationMs}}`,
      ]
    })
    lines.push('  "sensors": [')
    sensorLines.forEach((l, i) => lines.push(i < sensorLines.length - 1 ? `${l},` : l))
    lines.push('  ]')
  }
  lines.push('}')
  return lines.join('\n')
}

const ROW_CLASS: Record<SensorState, string> = {
  pass: 'border-signal/50 bg-signal-tint',
  fail: 'border-destructive/40 bg-background',
  unrunnable: 'border-border bg-background',
  off: 'border-dashed border-border bg-background',
}

const STATE_CLASS: Record<SensorState, string> = {
  pass: 'text-signal-ink',
  fail: 'text-destructive',
  unrunnable: 'text-muted-foreground',
  off: 'text-muted-foreground',
}

const CHIP_CLASS: Record<Verdict['tone'], string> = {
  green: 'chip chip-tinted h-7',
  red: 'chip h-7 border-destructive/40 text-destructive',
  muted: 'chip h-7 text-muted-foreground',
}

export function VerdictExplainer() {
  const [states, setStates] = useState<SensorState[]>(SENSORS.map(() => 'pass'))
  const verdict = computeVerdict(states)
  const report = buildReport(states)

  const cycle = (index: number) => {
    setStates((prev) =>
      prev.map((state, i) =>
        i === index ? CYCLE[(CYCLE.indexOf(state) + 1) % CYCLE.length] : state,
      ),
    )
  }

  return (
    <div
      id="verdict-explainer"
      className="scroll-mt-24 rounded-xl border border-border bg-card p-5 md:p-8"
    >
      <h3 className="text-base font-semibold tracking-[-0.01em]">
        Toggle sensors, read the verdict
      </h3>
      <p className="mt-2 max-w-[70ch] text-pretty text-sm leading-relaxed text-muted-foreground">
        A sensor is unrunnable when its program cannot be spawned, its argv is
        empty, or a declared argv path is missing. Unrunnable sensors are named
        in the JSON report and keep a mixed run at exit 1; every selected
        sensor unrunnable exits 2 as a usage or discovery error. Zero selected
        sensors exits 0 without running any command: a vacuous pass, not
        evidence.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <p className="text-[13px] text-muted-foreground">
            Each row cycles pass, fail, unrunnable, off.
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            {SENSORS.map((s, i) => {
              const state = states[i]
              const next = CYCLE[(CYCLE.indexOf(state) + 1) % CYCLE.length]
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => cycle(i)}
                  aria-label={`${s.name} sensor is ${state}. Activate to switch it to ${next}.`}
                  className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-lg border px-4 text-left transition-colors duration-150 motion-reduce:transition-none ${ROW_CLASS[state]}`}
                >
                  <span className="font-mono text-[13px] text-foreground">
                    {s.name}
                  </span>
                  <span className={`font-mono text-[12px] ${STATE_CLASS[state]}`}>
                    {state}
                  </span>
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setStates(SENSORS.map(() => 'pass'))}
            className="mt-4 inline-flex h-11 items-center rounded-md border border-border px-4 font-mono text-[13px] text-muted-foreground transition-colors duration-150 hover:text-foreground motion-reduce:transition-none"
          >
            Reset the fixture
          </button>
        </div>

        <div>
          <div
            aria-live="polite"
            className="rounded-xl border border-border bg-background p-4"
          >
            <span className={`inline-flex items-center ${CHIP_CLASS[verdict.tone]}`}>
              {verdict.exit}
            </span>
            <p className="mt-3 min-h-[92px] text-pretty text-sm leading-relaxed text-muted-foreground">
              {verdict.sentence}
            </p>
          </div>
          <pre
            role="region"
            aria-label="Simulated verify JSON report"
            tabIndex={0}
            className="cmd mt-3 h-[252px] overflow-x-auto p-4 text-[12px] leading-[20px]"
          >
            <code>{report}</code>
          </pre>
        </div>
      </div>

      <p className="mt-5 text-sm italic text-muted-foreground">
        Illustrative fixture: the panel computes the verdict from the switches;
        nothing here executes.
      </p>
    </div>
  )
}
