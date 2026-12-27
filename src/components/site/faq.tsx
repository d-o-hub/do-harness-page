import { ChevronDown } from 'lucide-react'
import { Reveal } from './reveal'
import { SectionHeader } from './section-header'

/* Every answer must stay checkable against the upstream repo and the
   page itself (PRODUCT.md principle 1): no benchmark numbers, no
   adoption claims, no testimonial language. The JSON-LD at the bottom
   is generated from this same list, so the two can never drift. */
const FAQS = [
  {
    q: 'What is do-harness?',
    a: 'A compiled agent-execution harness CLI. Feedforward guides shape what the agent writes; feedback sensors verify what shipped. One command (init) scaffolds the contract, the skills, the sensors, and the workspace, and success answers "done?" with an exit code.',
  },
  {
    q: 'What do the exit codes mean?',
    a: '0 is GREEN (all sensors passed), 1 is RED (a sensor failed), 2 is a usage, config, or discovery error, or every selected sensor was unrunnable. A run with zero sensors exits 0 without running any command: a vacuous pass, not evidence.',
  },
  {
    q: 'Which platforms run it?',
    a: 'Prebuilt binaries for Linux, macOS, and Windows. The install script checks the SHA-256 checksum before anything lands on PATH, and the page shows the checksum it fetched.',
  },
  {
    q: 'Does it work with my coding agent?',
    a: 'It wraps the workspace loop, so it works with coding agents like Claude Code and Codex. Guides and sensors are files the agent reads; the verdict is an exit code any tool can read.',
  },
  {
    q: 'How does CI run the same gates?',
    a: 'The hook gates commits and pushes through the sensors; the pipeline runs do-harness verify --format json --evidence .do-harness/evidence.json --strict and reads the evidence artifact. This site\'s own repo is verified the same way on every push.',
  },
  {
    q: 'Can it map results to compliance frameworks?',
    a: 'One command prints the mapping to OWASP Agentic Top 10 (2026), NIST AI RMF 1.0, the EU AI Act, and SOC 2. It claims build-loop assurance, not runtime policy.',
  },
]

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 border-t border-border"
    >
      <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-8 md:py-28">
        <Reveal>
          <SectionHeader
            index="06"
            label="Before you run"
            id="faq-heading"
            title="Questions"
          />
        </Reveal>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 lg:gap-8">
          <Reveal delay={0.06} className="lg:col-span-8 lg:col-start-5">
            <div className="max-w-[46rem] space-y-3">
              {FAQS.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-lg border border-border bg-card px-5 py-4 transition-colors duration-150 hover:border-foreground/20 motion-reduce:transition-none"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[15px] font-medium text-foreground">
                      {f.q}
                    </h3>
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="faq-answer mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                    {f.a}
                  </p>
                </details>
              ))}
            </div>

            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
