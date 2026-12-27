'use client'

import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { SETUP_PACKS, setupSteps, type PackId } from '@/lib/setup'
import { ChoiceGroup } from './choice-group'
import { CopyButton } from './copy-button'

const PACK_OPTIONS = SETUP_PACKS.map(({ id, label }) => ({ value: id, label }))

export function SetupBuilder() {
  const [packId, setPackId] = useState<PackId>('rust')

  const pack = SETUP_PACKS.find((item) => item.id === packId) ?? SETUP_PACKS[0]
  const steps = setupSteps(pack.id)

  return (
    <div
      className="min-w-0 rounded-xl border border-border bg-card p-5 md:p-6"
      data-setup-builder
    >
      <h3 className="text-sm font-medium">Set up your repo</h3>
      <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
        Pick a language pack. The steps follow your choice.
      </p>

      <div className="mt-5">
        <ChoiceGroup<PackId>
          legend="Language pack"
          name="setup-pack"
          value={pack.id}
          options={PACK_OPTIONS}
          onChange={setPackId}
          columns="grid-cols-3"
        />
      </div>

      <div
        className="mt-4 rounded-lg border border-border bg-background p-3.5"
        aria-live="polite"
      >
        <p className="font-mono text-[13px] text-foreground">
          {pack.label} pack
        </p>
        <p className="mt-1.5 text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {pack.summary}
        </p>
        <p className="mt-2 text-pretty text-[13px] leading-relaxed text-muted-foreground">
          {pack.note}
        </p>
        <a
          href={pack.guideHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
        >
          {pack.guideLabel}
          <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>

      <ol className="mt-5 space-y-4" data-setup-steps>
        {steps.map((step, index) => (
          <li key={step.command}>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[11px] text-muted-foreground">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="text-[13px] font-medium">{step.label}</span>
            </div>
            <div
              className="cmd mt-1.5 flex min-w-0 items-center gap-1 py-1.5 pl-3.5 pr-1.5"
              data-copy-row
            >
              <code
                data-copy-text
                className="min-w-0 flex-1 break-words text-foreground"
              >
                {step.command}
              </code>
              <CopyButton
                command={step.command}
                label={`Copy ${step.label} command`}
              />
            </div>
            <p className="mt-1.5 text-pretty text-[13px] leading-relaxed text-muted-foreground">
              {step.note}
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
