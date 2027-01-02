import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildFeed } from '../../lib/feed'

/* Build-time Atom feed generated from CHANGELOG.md. Entry IDs are the
   permanent feed keys authored in each dated bullet stamp, so they
   survive prepends, reorders, and wording corrections. */

export const dynamic = 'force-static'

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export function GET(): Response {
  const markdown = readFileSync(join(process.cwd(), 'CHANGELOG.md'), 'utf8')
  return new Response(buildFeed(markdown, BASE), {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  })
}
