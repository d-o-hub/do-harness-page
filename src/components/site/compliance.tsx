import { ArrowUpRight } from 'lucide-react'
import { Reveal } from './reveal'
import { SectionHeader } from './section-header'

const COMPLIANCE_URL =
  'https://github.com/d-o-hub/do-harness/blob/main/docs/compliance.md'

/* Anchors resolve against the upstream compliance mapping headings at
   main, one section per framework. */
const FRAMEWORKS = [
  {
    label: 'OWASP Agentic Top 10 (2026)',
    href: `${COMPLIANCE_URL}#owasp-agentic-top-10-asi-2026-taxonomy`,
  },
  {
    label: 'NIST AI RMF 1.0',
    href: `${COMPLIANCE_URL}#nist-ai-risk-management-framework-ai-rmf-10`,
  },
  {
    label: 'EU AI Act',
    href: `${COMPLIANCE_URL}#eu-ai-act-alignment-dev-loop-scope-only`,
  },
  {
    label: 'SOC 2',
    href: `${COMPLIANCE_URL}#soc-2-trust-services-criteria-dev-loop-scope`,
  },
]

export function Compliance() {
  return (
    <section
      id="compliance"
      aria-labelledby="compliance-heading"
      className="scroll-mt-24 border-t border-border"
    >
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <Reveal>
          <SectionHeader
            index="05"
            label="Compliance mapping"
            id="compliance-heading"
            title="Built for regulated loops"
            lead={
              <p>
                do-harness enforces deterministic, computational controls over
                the agent development loop: build-time verification sensors,
                workflow gates, tamper-evident logs, and machine-readable
                evidence artifacts. It claims build-loop assurance, not runtime
                policy.
              </p>
            }
          />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-7">
            <p className="max-w-[65ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
              The green path is dogfooded rather than assumed. CI runs init and
              verify on every push, and the test suite drives the real binary
              on fresh workspaces, asserting the pack goes green, then red once
              the crate is removed.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-4 lg:col-start-9">
            <div className="panel p-5 sm:p-6">
              <h3 className="text-sm font-medium">Mapped frameworks</h3>
              <ul className="mt-3 divide-y divide-border" aria-label="Compliance frameworks">
                {FRAMEWORKS.map((f, i) => (
                  <li key={f.label}>
                    <a
                      href={f.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-11 items-center justify-between gap-4 py-3 text-sm text-foreground"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="text-pretty underline-offset-4 group-hover:underline">
                          {f.label}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="size-3.5 shrink-0 text-muted-foreground"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-border pt-4 text-pretty text-sm leading-relaxed text-muted-foreground">
                Run{' '}
                <code className="font-mono text-[13px] text-foreground">
                  do-harness compliance
                </code>{' '}
                to print the full mapping.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
