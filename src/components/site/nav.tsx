'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { siGithub } from 'simple-icons'
import { ArrowRight, Menu, Monitor, Moon, Sun, X } from 'lucide-react'

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#install', label: 'Install' },
  { href: '#compliance', label: 'Compliance' },
  { href: '#faq', label: 'FAQ' },
]

const REPO_URL = 'https://github.com/d-o-hub/do-harness'

/** Brand mark: four open gate brackets around a verdict tick. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M9 3H5a2 2 0 0 0-2 2v4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="m8.2 12.4 2.6 2.6 5-6.2"
        fill="none"
        stroke="var(--signal)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

type ThemeChoice = 'system' | 'light' | 'dark'

const THEME_ORDER: ThemeChoice[] = ['system', 'light', 'dark']

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const current: ThemeChoice =
    mounted && (theme === 'light' || theme === 'dark') ? theme : 'system'
  const next = THEME_ORDER[(THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length]
  const Icon = current === 'system' ? Monitor : current === 'light' ? Sun : Moon

  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={`Theme: ${current}. Switch to ${next}`}
      onClick={() => setTheme(next)}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
    </button>
  )
}

export function Nav({
  stars,
  showSections = true,
  homeHref = '#top',
}: {
  stars: number | null
  /** Subpages set false: the section anchors only exist on the homepage. */
  showSections?: boolean
  /** Subpages link the brand back to the site root (".", which resolves
      against the extensionless subpage URL the Pages layout serves). */
  homeHref?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  /* usePathname returns the route without the basePath, so it reads
     "/metrics" on the Pages subpath too. The Metrics link is the only
     subpage link the nav renders, and aria-current must name the page
     actually being served, not just "any subpage". */
  const onMetricsPage = usePathname() === '/metrics'
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const sectionIds = LINKS.map((l) => l.href.slice(1))
    const inBand = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.set(entry.target.id, true)
          else inBand.delete(entry.target.id)
        }
        setActive(sectionIds.find((id) => inBand.has(id)) ?? null)
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    for (const id of sectionIds) {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
        return
      }
      /* Tab cycles inside the header while the menu is open: the rest of
         the page is locked behind the body scroll lock, so focus that
         escapes the header would land on unreachable content. */
      if (e.key === 'Tab' && headerRef.current) {
        const focusables = headerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const starLabel =
    stars === null
      ? null
      : stars >= 1000
        ? `${(stars / 1000).toFixed(1)}k`
        : `${stars}`

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 px-3 pt-3 md:px-5 md:pt-4"
    >
      <div className="relative mx-auto max-w-[1200px]">
        <nav
          aria-label="Main"
          className="nav-shell relative flex h-16 items-center justify-between gap-3 px-2 md:px-3"
        >
          <a
            href={homeHref}
            className="-ml-0.5 flex h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-2 font-semibold tracking-[-0.02em]"
            aria-label="do-harness, back to top"
          >
            <BrandMark />
            <span className="text-[16px]">do-harness</span>
          </a>

          <div className="hidden items-center gap-0.5 md:flex">
            {!showSections && (
              <a
                href="metrics"
                className="inline-flex h-11 items-center rounded-md px-3 text-sm text-foreground transition-colors duration-150 hover:text-foreground"
                aria-current={onMetricsPage ? 'page' : undefined}
              >
                Metrics
              </a>
            )}
            {showSections &&
              LINKS.map((l) => {
                const id = l.href.slice(1)
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    aria-current={active === id ? 'true' : undefined}
                    className={`nav-link inline-flex h-11 items-center px-3 text-sm transition-colors duration-150 hover:text-foreground ${
                      active === id ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {l.label}
                  </a>
                )
              })}
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn"
              aria-label="do-harness on GitHub"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-[18px] shrink-0 fill-current"
                aria-hidden="true"
              >
                <path d={siGithub.path} />
              </svg>
            </a>
            {starLabel && (
              <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                {starLabel}
                <span className="sr-only">GitHub stars</span>
              </span>
            )}
            <ThemeToggle />
            {showSections && (
              <a
                href="#install"
                className="btn btn-primary ml-2 hidden lg:inline-flex"
              >
                Install do-harness
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </a>
            )}
            {showSections && (
              <button
                ref={menuButtonRef}
                type="button"
                className="icon-btn md:hidden"
                aria-expanded={open}
                aria-controls="mobile-nav"
                aria-label={open ? 'Close menu' : 'Open menu'}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? (
                  <X className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Menu className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          <span className="scroll-progress" aria-hidden="true" />
        </nav>

        {open && showSections && (
          <div id="mobile-nav" className="nav-shell mt-2 p-2 md:hidden">
            <div className="flex flex-col">
              {LINKS.map((l) => {
                const id = l.href.slice(1)
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    aria-current={active === id ? 'true' : undefined}
                    className={`flex min-h-11 items-center rounded-md px-3 text-[15px] ${
                      active === id ? 'bg-muted font-medium' : 'text-foreground'
                    }`}
                    onClick={() => setOpen(false)}
                  >
                    {l.label}
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
