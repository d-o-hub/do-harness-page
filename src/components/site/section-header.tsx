import type { ReactNode } from 'react'

/**
 * Editorial chapter header: the title and optional lead set in an
 * asymmetric 12-column row. No kicker label sits above the heading.
 */
export function SectionHeader({
  id,
  title,
  lead,
}: {
  id: string
  title: ReactNode
  lead?: ReactNode
}) {
  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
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
  )
}
