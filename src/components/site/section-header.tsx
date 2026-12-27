import type { ReactNode } from 'react'

/**
 * Editorial chapter header: a numbered mono running head on a hairline,
 * then the title and optional lead set in an asymmetric 12-column row.
 * Section order is visual indexing only, not a product claim.
 */
export function SectionHeader({
  index,
  label,
  id,
  title,
  lead,
}: {
  index: string
  label: string
  id: string
  title: ReactNode
  lead?: ReactNode
}) {
  return (
    <div>
      <div className="flex items-center gap-3 font-mono text-[11px] uppercase leading-none tracking-[0.14em] text-muted-foreground">
        <span className="text-foreground">{index}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <span>{label}</span>
      </div>
      <div className="mt-7 grid gap-5 lg:grid-cols-12 lg:gap-8">
        <h2
          id={id}
          className={`text-balance text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.05] tracking-[-0.035em] ${
            lead ? 'lg:col-span-7' : 'lg:col-span-10'
          }`}
        >
          {title}
        </h2>
        {lead ? (
          <div className="text-pretty text-[17px] leading-relaxed text-muted-foreground lg:col-span-5 lg:pt-1">
            {lead}
          </div>
        ) : null}
      </div>
    </div>
  )
}
