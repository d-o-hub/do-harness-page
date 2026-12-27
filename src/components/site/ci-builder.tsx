'use client'

import { useState } from 'react'
import {
  CI_FORMATS,
  CI_PROVIDERS,
  ciSnippet,
  type CiFormat,
  type CiProvider,
} from '@/lib/setup'
import { ChoiceGroup } from './choice-group'
import { CopyButton } from './copy-button'

export function CiBuilder({
  installerVersion,
}: {
  installerVersion: string | null
}) {
  const [provider, setProvider] = useState<CiProvider>('github')
  const [format, setFormat] = useState<CiFormat>('json')

  const snippet = installerVersion
    ? ciSnippet({ provider, format, tag: installerVersion })
    : null
  const providerLabel =
    CI_PROVIDERS.find((item) => item.value === provider)?.label ?? provider
  const formatLabel =
    CI_FORMATS.find((item) => item.value === format)?.label ?? format

  return (
    <div
      className="min-w-0 rounded-xl border border-border bg-card p-5 md:p-6"
      data-ci-builder
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 lg:col-span-5">
          <h3 className="text-sm font-medium">Add the CI gate</h3>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
            Install a pinned release and run the same verification set with
            strict rules. Choose the CI system and report format.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <ChoiceGroup<CiProvider>
              legend="CI system"
              name="setup-ci-provider"
              value={provider}
              options={CI_PROVIDERS}
              onChange={setProvider}
              columns="grid-cols-2"
            />
            <ChoiceGroup<CiFormat>
              legend="Report format"
              name="setup-ci-format"
              value={format}
              options={CI_FORMATS}
              onChange={setFormat}
              columns="grid-cols-2"
            />
          </div>

          <p className="mt-4 text-pretty text-[12.5px] leading-relaxed text-muted-foreground">
            The snippet sets{' '}
            <code className="font-mono text-foreground">CI=true</code> and{' '}
            <code className="font-mono text-foreground">
              DO_HARNESS_REQUIRE_TOOLS=1
            </code>{' '}
            so missing tools or skipped checks fail in CI. JUnit adds a test
            report and does not change the exit codes.
          </p>
        </div>

        <div className="min-w-0 lg:col-span-7">
          {snippet ? (
            <div
              className="min-w-0"
              data-copy-row
              data-ci-snippet={`${provider}:${format}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {providerLabel} &middot; {formatLabel}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    pinned to {installerVersion}
                  </span>
                  <CopyButton
                    command={snippet}
                    label={`Copy ${providerLabel} ${formatLabel} snippet`}
                  />
                </div>
              </div>
              <pre
                role="region"
                aria-label={`${providerLabel} ${formatLabel} CI snippet`}
                tabIndex={0}
                className="cmd mt-1 max-w-full whitespace-pre-wrap break-words p-3.5 text-[12px] leading-[1.6]"
              >
                <code data-copy-text>{snippet}</code>
              </pre>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-3.5 text-pretty text-[13px] leading-relaxed text-muted-foreground">
              No release installer asset was resolved at build time. Use an
              install method above and the adoption guide for the CI gate.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
