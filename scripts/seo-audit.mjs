#!/usr/bin/env node
// scripts/seo-audit.mjs — do-harness "seo" sensor runner.
//
// Audits the static export in out/ (run `bun run build:pages` first) for
// the structured-data and discovery surface: JSON-LD parses and carries
// the expected schema types, social/canonical metadata is present with
// dimensions, robots.txt/sitemap.xml resolve to the live origin, the web
// manifest is well formed, and every in-page anchor link has a target id.
// Missing artifact prints "SKIP:"; a real finding fails closed.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const OUT = 'out'
if (!existsSync(join(OUT, 'index.html'))) {
  console.log('SKIP: no static export found (run `bun run build:pages`)')
  process.exit(0)
}

const ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://d-o-hub.github.io/do-harness-page'

const failures = []
const check = (name, ok, detail = '') => {
  if (!ok) failures.push(detail ? `${name}: ${detail}` : name)
}

const html = readFileSync(join(OUT, 'index.html'), 'utf8')
const read = (path) => readFileSync(join(OUT, path), 'utf8')

/* JSON-LD: every block must parse; SoftwareApplication and FAQPage must
   both be present, with the FAQ list non-empty. */
const ldBlocks = [...html.matchAll(
  /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
)].map((m) => m[1])
check('jsonld blocks present', ldBlocks.length >= 2, `found ${ldBlocks.length}`)
const parsed = []
for (const [i, block] of ldBlocks.entries()) {
  try {
    parsed.push(JSON.parse(block))
  } catch (err) {
    check(`jsonld block ${i} parses`, false, String(err.message))
  }
}
check(
  'SoftwareApplication schema present',
  parsed.some((o) => o['@type'] === 'SoftwareApplication'),
)
check('FAQPage schema present', parsed.some((o) => o['@type'] === 'FAQPage'))
const faq = parsed.find((o) => o['@type'] === 'FAQPage')
check(
  'FAQPage has questions',
  Array.isArray(faq?.mainEntity) && faq.mainEntity.length > 0,
)

/* Metadata: canonical, description, Open Graph with dimensions, Twitter
   card with image alt. */
check('canonical link present', /<link rel="canonical"/.test(html))
check('meta description present', /<meta name="description"/.test(html))
check('og:title present', /<meta property="og:title"/.test(html))
check('og:image present', /<meta property="og:image"/.test(html))
check(
  'og:image is 1200x630',
  /<meta property="og:image:width" content="1200"/.test(html) &&
    /<meta property="og:image:height" content="630"/.test(html),
)
check('twitter:card present', /<meta name="twitter:card"/.test(html))
check(
  'twitter:image:alt present',
  /<meta name="twitter:image:alt" content="[^"]+"/.test(html),
)

/* Robots and sitemap must carry the live origin, never localhost. */
const robots = read('robots.txt')
check('robots.txt sitemap line', robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`))
check('robots.txt has no localhost', !robots.includes('localhost'))
const sitemap = read('sitemap.xml')
check(
  'sitemap.xml lists the canonical URL',
  sitemap.includes(`<loc>${ORIGIN}</loc>`),
)
check('sitemap.xml has no localhost', !sitemap.includes('localhost'))

/* Manifest: parses, relative icon and start_url, no localhost. */
check('manifest.webmanifest exists', existsSync(join(OUT, 'manifest.webmanifest')))
try {
  const manifest = JSON.parse(read('manifest.webmanifest'))
  check('manifest name', typeof manifest.name === 'string' && manifest.name.length > 0)
  check('manifest start_url is relative', manifest.start_url === '.' || manifest.start_url === './')
  check('manifest icons non-empty', Array.isArray(manifest.icons) && manifest.icons.length >= 2)
  check('manifest has maskable icon', JSON.stringify(manifest).includes('maskable'))
} catch (err) {
  check('manifest.webmanifest parses', false, String(err.message))
}

/* Feed: parses as Atom, has entries, self link carries the subpath. */
if (existsSync(join(OUT, 'feed.xml'))) {
  const feed = read('feed.xml')
  check('feed.xml is Atom', feed.includes('<feed xmlns="http://www.w3.org/2005/Atom">'))
  check('feed.xml has entries', feed.includes('<entry>'))
  check(
    'feed.xml self link uses the live origin',
    feed.includes(`href="${ORIGIN}/feed.xml"`),
  )
  check('feed.xml has no localhost', !feed.includes('localhost'))
} else {
  check('feed.xml exists', false)
}

/* Anchors: every in-page hash link must have a matching id. */
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]))
for (const href of [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1])) {
  check(`anchor target #${href}`, ids.has(href))
}

if (failures.length > 0) {
  console.error(failures.map((f) => `FAIL: ${f}`).join('\n'))
  console.error(`FAIL: ${failures.length} seo finding(s) in the static export`)
  process.exit(1)
}
console.log('OK: seo surface clean on the static export')
