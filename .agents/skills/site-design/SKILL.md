---
name: site-design
description: "Design system, copy rules, and brand-asset regeneration for the do-harness landing page. Use when adding or editing any section, writing copy, touching design tokens, or regenerating the social card."
---

# Skill: site-design

Design system, copy rules, and brand-asset regeneration for the
do-harness landing page. Use when adding or editing any section,
writing copy, touching tokens, or regenerating the social card.

## Website vs product

This repository is only the website for do-harness (the CLI at
`d-o-hub/do-harness`). Everything that reports product facts (news,
releases, metrics, install data) names do-harness and sources from
its repository. Surfaces that document the site itself (the atom
feed, the footer "Website changelog" link, the `/verify` page) say
so explicitly. Enforcement: the repo-target sensor and a CI step
fail the build when site copy names this repository outside the
verify page, so never add `do-harness-page` to rendered copy.

## Theme: "instrument report"

Light-first engineering-instrument language: warm off-white paper,
ink text, one signal green tied to the product's verdict colors. The
layout is Swiss editorial: a floating glass nav, a soft-wash hero,
numbered section running heads, hairline instrument panels, a
four-cell compatibility ledger, an inverted compliance card, and a
large typographic footer wordmark. All colors are OKLCH CSS variables
defined in `src/app/globals.css` (`:root` light, `.dark` dark). Never
hardcode a hex; use tokens. Shadow values come from `--shadow-panel`
and `--shadow-nav`, never inline.

**The complete token reference lives in `DESIGN.md`** (repo root):
full light+dark color tables, typography scale with measured usage,
shape, spacing, z-index, motion, and the extension checklist. Read
it before touching any visual change; the table below is the
fast-moving subset.

### Token inventory

| Token | Light | Role |
| --- | --- | --- |
| `--background` | 0.982 0.004 130 | Page paper |
| `--foreground` | 0.225 0.012 155 | Ink |
| `--card` | 0.992 0.003 130 | Card surface |
| `--muted` / `--muted-foreground` | 0.958 / 0.43 | Quiet fills / secondary text |
| `--border` | 0.905 0.01 145 | Hairlines |
| `--signal` | 0.53 0.115 152 | The one accent — product verdict GREEN |
| `--signal-ink` | 0.4 0.095 152 | Signal-colored text |
| `--signal-tint` | 0.952 0.024 152 | Signal washes, chips, active edges |
| `--destructive` | 0.577 0.245 27 | Failure states only (RED, ✗, halt) |
| `--shadow-panel` | shadow token | `.panel`, `.cmd-deck`, `.cell:hover`; dark value in `.dark` |
| `--shadow-nav` | shadow token | Floating `.nav-shell`; dark value in `.dark` |

- `--signal` is **semantic**: it is the color of `exit 0 · GREEN`.
  Never use it decoratively (no green buttons-for-contrast, no green
  links, no green decorative band). `--destructive` appears only for
  failure. Inverted surfaces use `bg-foreground text-background`, not
  green.
- Shape lock: cards, panels, images, and `.nav-shell` 12px
  (`--radius`); buttons, stage nodes, and radio options 10px; chips
  full-pill. Z-index scale 40 (nav) / 50 (overlay) / 60 (toast).
- Fonts: Schibsted Grotesk (`--font-sans`) for display + body,
  JetBrains Mono (`--font-mono`) for data, commands, verdicts, labels,
  and running heads. Display and section headings are `font-medium`;
  hero tracking is `-0.045em`, section tracking `-0.035em`. Both load
  via `next/font` in `layout.tsx`.
- Layout primitives: `SectionHeader` (numbered running head + title +
  optional lead) for numbered sections; `.panel` for instrument
  panels; `.hero-field` for the hero's neutral wash; `.cell` for hover
  cards; `/components/site/section-header.tsx` for chapter headers.
- Motion tokens: `--ease-out-strong` cubic-bezier(0.23,1,0.32,1),
  `--ease-swing`. Easing is never `ease-in`.

## Copy rules

- No em dashes (U+2014) or en dashes (U+2013) anywhere. Use commas,
  colons, or split the sentence.
- No buzzwords: seamless, robust, leverage, elevate, unlock,
  streamline, empower, supercharge, "game-changing", "cutting-edge".
- Buttons: verb + object ("Run the verification pass", not "Learn
  more").
- Every sentence makes a checkable claim, sourced from the
  do-harness README. If it can't be checked, cut it. Concrete over
  abstract: `exit 0 · GREEN` beats "reliable outcomes".
- Kickers (mono, uppercase, tracked) exist to label diagrams — at
  most two per page region.
- Product news (feature lists, release strips, "what's new"
  sections) sources from upstream do-harness releases, never from
  this repo's CHANGELOG.md. Metrics and stats surfaces report the
  do-harness repository, not this site. The site changelog documents
  site work and ships only via `feed.xml` and the footer feed link.

## Regenerating the OG image

`public/og.png` (1200×630) is rendered from `scripts/og.html`, which
hardcodes the light-theme token values and pulls Schibsted Grotesk /
JetBrains Mono from Google Fonts.

1. Edit `scripts/og.html` (headline, subline, loop stages, chips).
   Layout is fixed: top wordmark row, 88px headline, mono subline,
   bottom stage row + verdict chips.
2. Render:
   ```sh
   agent-browser set viewport 1200 630
   agent-browser open "$(pwd)/scripts/og.html"
   agent-browser screenshot "$(pwd)/public/og.png"
   ```
3. Verify: PNG is exactly 1200×630 (`file public/og.png`), no wrapped
   chips (all chips are `white-space: nowrap` for a reason), text
   legible at ~600px wide.
4. Keep the file under ~150 KB.

`layout.tsx` carries the matching `og:image:alt`; update it in the
same change if the image's story changes.
