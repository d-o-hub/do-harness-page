# DESIGN.md

Design tokens for the do-harness landing page. The source of truth
is `src/app/globals.css`; this document is the readable mirror. Change
both in the same commit. The theme is called **"instrument report"**:
warm off-white paper with a soft neutral wash, ink text, mono data, Swiss
editorial headings, hairline instrument panels, and one semantic
signal green tied to the product's own verdict colors. Layout ideas
from Refero Styles (Vercel's typeset terminal, OpenAI's lab notebook,
Notion's paper cards, Cursor's editorial columns, Raycast's floating
nav) are adapted to this token set and its shape lock.

Scope: this website serves humans and agents evaluating
**do-harness** (the CLI at `d-o-hub/do-harness`). The
`d-o-hub/do-harness-page` repository is only the vehicle. Content
that reports product facts (release strips, install commands,
verdict explainers, metrics) names do-harness and sources from its
repository. Surfaces that document the site itself (the atom feed,
the footer "Website changelog" link, the `/verify` page) label
themselves as website meta.

## 1. How tokens flow

```
:root / .dark        raw OKLCH custom properties
@theme inline        maps them to Tailwind v4 theme names
Tailwind utilities   bg-background, text-muted-foreground, rounded-xl...
component classes    .btn, .chip, .cmd, .flow-* (defined in globals.css)
```

- Dark mode is class based: `.dark` on `<html>`, toggled by
  next-themes (system default plus manual toggle). The `@custom-variant
  dark` line makes `dark:` utilities work with that class.
- Components never hardcode colors. The only sanctioned hex escapes
  are the two `themeColor` values in `layout.tsx` (exact sRGB
  conversions of the two backgrounds, so browser chrome matches the
  page) and the OKLCH mirror inside `scripts/og.html` (a static image
  source cannot read CSS variables).

## 2. Color tokens

All values are OKLCH `lightness chroma hue`. The neutral band keeps a
green undertone (hue 130 to 155) so the page reads slightly warm next
to the signal green; pure gray would look dead on this palette.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--background` | `oklch(0.982 0.004 130)` | `oklch(0.168 0.01 155)` | Page paper |
| `--foreground` | `oklch(0.225 0.012 155)` | `oklch(0.936 0.008 140)` | Ink |
| `--card` / `--card-foreground` | `oklch(0.992 0.003 130)` / ink | `oklch(0.205 0.011 155)` / ink | Card surface |
| `--popover` / `--popover-foreground` | same as card | same as card | Menus, tooltips |
| `--primary` / `--primary-foreground` | ink / paper | paper / dark paper | Primary button fill |
| `--secondary` / `--secondary-foreground` | `oklch(0.958 0.007 140)` / ink | `oklch(0.245 0.012 155)` / paper | Secondary fill |
| `--muted` / `--muted-foreground` | `oklch(0.958 0.007 140)` / `oklch(0.43 0.016 152)` | `oklch(0.245 0.012 155)` / `oklch(0.72 0.014 150)` | Quiet fills / secondary text |
| `--accent` / `--accent-foreground` | same as secondary | same as secondary | Hover washes |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Failure states only |
| `--destructive-ink` | `oklch(0.52 0.19 27.325)` | same as `--destructive` | Destructive text on `bg-destructive/10` (4.88:1 on the tint; AA) |
| `--border` / `--input` | `oklch(0.905 0.01 145)` | `oklch(0.3 0.012 152)` | Hairlines / input edges |
| `--ring` | `oklch(0.53 0.115 152)` | `oklch(0.72 0.13 152)` | Focus ring color |
| `--signal` | `oklch(0.53 0.115 152)` | `oklch(0.72 0.13 152)` | The one accent |
| `--signal-ink` | `oklch(0.4 0.095 152)` | `oklch(0.79 0.11 152)` | Signal-colored text |
| `--signal-tint` | `oklch(0.952 0.024 152)` | `oklch(0.26 0.032 152)` | Signal washes, chips, active edges |

### Elevation tokens

Shadow colors are tokens too. `.panel`, `.cmd-deck`, `.cell:hover`, and
`.nav-shell` read these variables instead of inline shadow values.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--shadow-panel` | `0 1px 0 oklch(1 0 0 / 0.82) inset, 0 1px 2px oklch(0.22 0.02 155 / 0.05), 0 22px 44px -32px oklch(0.22 0.02 155 / 0.26)` | `0 1px 0 oklch(1 0 0 / 0.05) inset, 0 1px 0 oklch(0 0 0 / 0.4), 0 24px 48px -30px oklch(0 0 0 / 0.72)` | `.panel`, `.cmd-deck`, `.cell:hover` |
| `--shadow-nav` | `0 1px 0 oklch(1 0 0 / 0.75) inset, 0 10px 28px -20px oklch(0.22 0.02 155 / 0.32)` | `0 1px 0 oklch(1 0 0 / 0.05) inset, 0 12px 32px -18px oklch(0 0 0 / 0.8)` | Floating `.nav-shell` |

### Semantic rules

- `--signal` is the color of `exit 0 · GREEN`, the product's own
  verdict. It never appears decoratively: no green buttons, no green
  links, no green section headings. Legitimate uses: verdict chips,
  pass marks, the focus ring, selection background, the loop-back
  connector in diagrams, active stage highlights.
- `--destructive` appears only for failure states: exit 1, ✗ marks,
  halt strips, the 404 chip. Destructive **text** on a
  `bg-destructive/10` surface uses `--destructive-ink` instead: the
  base token on its own tint falls below 4.5:1 in light theme.
  On plain card or paper backgrounds `--destructive` still passes
  (4.8:1) and stays the right choice for ✗ marks and exit 1.
- `--primary` is ink, not green. The primary button is black on paper
  (paper on dark), which keeps green exclusive to verdicts.
- Inverted surfaces use `bg-foreground text-background` (the bento
  compliance cell). Children on that surface use `text-background` or
  `text-background/70` to `text-background/80`, never `muted-foreground`,
  because the muted tokens belong to the page scheme, not the inverted
  card.

## 3. Typography

| Family | Variable | Stack | Used for |
| --- | --- | --- | --- |
| Schibsted Grotesk | `--font-schibsted` | `--font-sans` | Display, body, UI |
| JetBrains Mono | `--font-jb` | `--font-mono` | Commands, data, verdicts, kickers |

Both load via `next/font` in `layout.tsx` with `display: swap`. Body
uses each family's default glyphs.

### Scale (measured usage, not aspirations)

| Role | Size | Tracking | Notes |
| --- | --- | --- | --- |
| Hero display | `clamp(2.75rem, 7.6vw, 5.25rem)` | `-0.045em` | `font-medium`, `leading` 0.98, line broken into two spans |
| CTA display | `clamp(2.5rem, 4.8vw, 4rem)` | `-0.045em` | `font-medium`, `leading` 1, closing statement |
| Section heading | `clamp(2rem, 3.4vw, 2.9rem)` | `-0.035em` | `font-medium`, `leading` 1.05, `SectionHeader` |
| Footer wordmark | `clamp(3.25rem, 12.5vw, 9.5rem)` | `-0.07em` | `font-semibold`, `leading` 0.8, foreground at 6%, decorative `aria-hidden` |
| Card heading | `text-[17px]` / `text-xl` / `text-3xl` | `-0.02em` | Stage, bento, CTA, and 404 headings |
| Lead / body | `text-[17px]` to `text-lg`, `leading-relaxed` | default | `text-muted-foreground` for prose; section leads are 17px |
| Kicker label | mono `text-[11px]`, `uppercase` | `0.14em` | Compatibility caption, diagram labels, mini kickers; 11px floor, max two per region |
| Mini kicker | mono `text-[11px]`, `uppercase` | `0.14em` | Cell-level labels inside diagram panels (same 11px floor) |
| Mono annotation | mono `text-[11.5px]` to `text-[12px]`, `leading-relaxed` | default | Multi-line notes that read as prose, e.g. the how-it-works "enforced at" footer |
| Mono data | mono `text-[13px]` | default | Terminal lines, cmd rows, node labels |
| Flow label | mono `text-[11px]` | `0.01em` | `.flow-label`, masks the line it interrupts |

Display and section headings use `font-medium` with `text-balance`;
card titles use `font-medium` or `font-semibold`. Body paragraphs get
`text-pretty`. Body-copy mono labels use 12px (`text-xs`) or larger;
11px is reserved for uppercase tracked labels and diagram chrome.

## 4. Shape

`--radius: 0.75rem` (12px) drives the whole scale through `@theme`:

| Derived token | Value | Used by |
| --- | --- | --- |
| `--radius-sm` | 8px | `.cmd` rows (via `calc(--radius - 4px)`) |
| `--radius-md` | 10px | Buttons, `.icon-btn` (via `calc(--radius - 2px)`) |
| `--radius-lg` | 12px | `rounded-lg`, cards |
| `--radius-xl` | 12px (Tailwind default) | `rounded-xl`; the old 16px override is removed so both names hit the shape lock |
| pill | `9999px` | `.chip`, verdict chips, the `.flow-dot` |

Cards, panels, images, and the floating nav are 12px (`--radius`),
buttons and stage nodes are 10px, chips are full pill. `.panel` owns
the hairline plus `--shadow-panel` treatment; `.cell` adds the hover
lift; `.nav-shell` uses `--shadow-nav`. No card uses 16px.

## 5. Spacing and layout

| Convention | Value |
| --- | --- |
| Container | `max-w-[1200px]`, `px-5 md:px-8` |
| Section rhythm | `border-t border-border` and `py-20 md:py-28` |
| Section header | `SectionHeader`: 12-column title (7) and optional lead (5); no kicker label above the heading |
| Grid gutters | `gap-8` on 12-column grids, `gap-3` in the bento, `gap-px` in the compatibility ledger |
| Hero field | `.hero-field`: one soft neutral radial wash at the top right, fading to transparent; no grid |
| Compatibility ledger | Caption row, then a 4-up cell grid (2-up at `sm`, 1-up on mobile) separated by 1px `--border` gaps |
| Bento | 4 columns: sensor cell 1x2, cells 2/1/2/1, compliance cell inverted with `bg-foreground text-background` |
| FAQ | Accordion offset to columns 5 to 12, `max-w-[46rem]` |
| Floating nav | `sticky top-0 z-40 px-3 pt-3 md:px-5 md:pt-4`; `.nav-shell` is `h-16` at `max-w-[1200px]` |
| Anchor offset | `scroll-mt-24` on every `aria-labelledby` section (clears the 80px floating nav) |
| Page frame | `min-h-svh flex flex-col`, footer pushed naturally |
| Touch targets | 44px minimum (`.btn`, `.icon-btn`, nav links, footer links `min-h-11`; how-it-works stage badges stay 24px visually and reach 44px through an `after:-inset-2.5` hit-slop) |
| Mobile nav | Under 768px: brand, GitHub, theme, menu. The menu carries Install; the top-bar `Install do-harness` button shows from `lg` |

## 6. Z-index scale

Three rungs, nothing else:

| Value | Owner |
| --- | --- |
| 40 | Sticky nav |
| 50 | Overlays (mobile menu, skip link) |
| 60 | Toasts |

The traveling `.flow-dot` uses `z-index: 1`, scoped inside its
diagram, and never collides with page chrome.

## 7. Motion

### Tokens

| Token | Value |
| --- | --- |
| `--ease-out-strong` | `cubic-bezier(0.23, 1, 0.32, 1)` |
| `--ease-swing` | `cubic-bezier(0.77, 0, 0.175, 1)` |

`ease-in` and `transition: all` are banned. Component transitions use
`150ms var(--ease-out-strong)`.

### Durations in play

| Duration | Owner |
| --- | --- |
| 150ms | Button and icon-button transitions |
| 300ms | `animate-in fade-in` row entrances (init tree) |
| 300ms (staggered 70ms) | Hero entrance (`.enter`, CSS keyframe on first paint) |
| 400ms | Scroll reveals (`Reveal`, IntersectionObserver release) |
| 400ms (staggered 60ms) | Logo strip claim reveals (one `Reveal` per item) |
| 1.4s + 0.25s delay | `.flow-dot` edge travel |
| 9s / 24s linear, infinite | `spin-continuous` rotations (loop badges / verdict ring) |
| 200ms | FAQ answer entrance and `::details-content` height transition |
| 2200ms | `STAGE_MS` stage advance (use-loop-stage.ts) |
| 6000ms | `RESUME_MS` pinned-stage resume |
| scroll-linked | `#how` connector draw-in (`animation-timeline: view()`, `entry 10%` to `entry 60%`) |
| scroll-linked | nav scroll progress (`animation-timeline: scroll(root)`); hidden for no-JS, unsupported browsers, and reduced motion |

### Non-negotiable guards

- Every timer sits behind `useVisibilityGate()`: nothing ticks
  offscreen or in a hidden tab.
- Every continuous animation is CSS on compositor-only properties:
  the `.flow-dot` wrapper translates with `transform` (the span is a
  `calc(100% - 8px)` invisible wrapper; the dot is its `::after`, so
  translating 100% reproduces the old `left: calc(100% - 8px)`
  endpoint without animating layout), and the `spin-continuous`
  keyframes rotate the loop badges and the verdict ring. No JS-driven
  animation remains: framer-motion was removed from the dependency
  tree in the optimize pass.
- `prefers-reduced-motion`: the `.flow-dot` is `display: none`,
  keyframe classes get `motion-reduce:animate-none`, scroll behavior
  goes `auto`, diagrams render their completed static state, pinning
  still works (color flips only). The reduced-motion flag in JS
  (use-reduced-motion.ts, a 1:1 matchMedia replacement for framer's
  `useReducedMotion`) only stops replay state machines from starting.
- No-JS parity: the bootstrap script in `layout.tsx` adds `html.js`
  before first paint; every initial-hidden style (`.enter`,
  `[data-reveal]`) is scoped under it. Without JS the page renders
  fully visible, proof panels included.
- Proof panels server-render their completed state (terminal
  transcript, scaffold tree, sensor verdict). With JS they rewind and
  play exactly once, then hold. Only the hero loop cycles.
- Scroll reveals (`Reveal` in reveal.tsx) release once, 80px inside
  the viewport, via IntersectionObserver; content is
  opacity-animated, never conditionally rendered.
- Animated transcript heights are reserved up front so nothing jumps.
- Scroll-driven connector draw-in (`flow-line-x` / `flow-line-y` in the
  how-it-works section): pure CSS with `animation-timeline: view()`,
  scoped to `.js #how`, base state is the fully drawn line, so browsers
  without scroll-driven animation support and no-JS visitors render the
  static diagram. Reduced motion skips it. Because the animation is
  scroll-position-based, the visual sensor's full-page captures may
  catch connectors mid-draw; re-bless with `WEB_VISUAL_UPDATE=1` after
  changing the range.
- FAQ open/close: closed answers stay `display: none` (no layout boxes
  for the overlap sensor). Opening plays a 200ms entrance on the answer
  body; browsers with `interpolate-size` support (Chromium 131+) also
  transition `details::details-content` height so the accordion body
  collapses smoothly on close. Both are reduced-motion gated.

## 8. Component classes

Defined in `globals.css` under `@layer components`:

| Class | Spec |
| --- | --- |
| `.panel` | Hairline `--border`, `--radius` 12px, `--card` fill, `--shadow-panel`; base for instrument panels |
| `.nav-shell` | Hairline `--border`, 12px radius, 86% background + 20px backdrop blur, `--shadow-nav`; owns the floating nav and mobile dropdown |
| `.skip-link` | Fixed top-left skip link, 44px tall, radius 10px, `0 1rem` padding, paper fill, `--shadow-nav`; hidden at rest with `clip-path: inset(50%)` and parked above the viewport with `translateY`, then revealed on `:focus` with the same box size in both states |
| `.hero-field` | Soft neutral wash behind the hero: one radial gradient of `--muted` at 82% top right, fading to transparent at 70%; no grid lines and no mask |
| `.btn` | `h-11`, `px-5`, radius 10px, `text-[15px] font-medium`, gap 0.5rem, `scale(0.97)` on press |
| `.btn-primary` | ink fill, paper text; hover mixes 86% primary with background (hover-capable pointers only) |
| `.btn-secondary` | paper fill, hairline border; hover: muted fill, border darkened 26% toward foreground |
| `.icon-btn` | 44px square, radius 10px, muted hover wash |
| `.chip` | 28px pill, hairline border, mono 12px. Every chip instance is `h-7`; there is no 24px chip variant |
| `.chip-tinted` | signal-tint fill, signal-ink text, no border |
| `.cell` | card lift lock: 12px radius, border mixes 30% toward foreground plus `--shadow-panel` on hover (hover-capable pointers only); color/shadow transition, no transform |
| `.cmd` | mono 13px command row, muted fill, hairline border, radius 8px |
| `.flow-line` / `.flow-arrow` | diagram connectors at 34% muted-foreground |
| `.faq-answer` | FAQ answer body; `display: none` while its `<details>` is closed (closed content must leave no layout boxes) |
| `.flow-label` | mono 11px label on background, masks the line it interrupts |
| `.flow-signal` | modifier: the loop-back edge renders in signal colors |
| `.flow-dot-*` | 7px signal dot with a 3px background halo, travels an edge once per activation; the span is an invisible transform-animated wrapper, the dot is `::after` |
| `.spin-continuous-9` / `-24` | linear infinite `rotate(360deg)`; badge gated on `stage >= 0`, verdict ring always on; both `motion-reduce:animate-none` |
| `.nav-link` | desktop nav section link (`h-11`, `px-3`); a 2px foreground hairline at `inset-inline: 0.75rem`, `bottom: 0.5rem` scales in from the left under the link the scroll observer marks `aria-current` (150ms, transform only, `transition: none` under reduced motion) |
| `.scroll-progress` | floating-nav 2px foreground hairline at `inset-inline: 0.75rem`, `bottom: 0`, pill ends; CSS root scroll progress, hidden without JS, scroll-timeline support, or when reduced motion is requested |

Hover transforms exist only behind `@media (hover: hover) and
(pointer: fine)`.

Interaction feedback beyond the classes:

- **CopyButton** holds three states — `Copy`, `Copied` (1.6s), and `Copy
  failed` (4s). The failed state selects the row's `[data-copy-text]`
  content so a clipboard-blocked user can finish with Ctrl-C / Cmd-C, and
  announces that fallback through the same polite live region.
- **Install trust row** carries `fetched HH:MM UTC` in its kicker — the
  moment the server hashed the piped bytes. On fetch failure it renders an
  explicit `sha256 unavailable` line pointing at `shasum -a 256`, never a
  stale or invented hash.
- **Primary button arrow** nudges 2px right on hover (fine pointers only,
  150ms transform, `transition: none` under reduced motion).
- **Nav active marker**: the `.nav-link` underline rides the existing
  scroll-spy `aria-current` state; it adds no observer and no timer.

## 9. Base layer

- `*` gets `border-border`, so hairlines theme automatically.
- `:focus-visible`: 2px `--signal` outline, 2px offset.
- `::selection`: signal-tint background, foreground text.
- `html` scrolls smooth; under reduced motion it switches to `auto`.
- `color-scheme` follows the active theme (`light` on `html`, `dark` on
  `html.dark`), so UA scrollbars and form widgets match the page scheme.
- Under `prefers-contrast: more`, `--border`/`--input` pull 50% toward the
  scheme's foreground in both light and dark; no other token changes.
- Under `forced-colors: active`, the fill-only controls (`.btn`,
  `.icon-btn`, `.copy-ink`) gain an explicit `ButtonBorder` edge because
  the browser strips their fills; bordered classes need no override.

## 10. Dark theme parity

Every visual change is verified in both themes before it ships; a
token edit that only looks right in light is not done. Both elevation
tokens have dark values, and the inverted bento cell flips to a light
card with dark text through `bg-foreground text-background`. `layout.tsx`
declares `themeColor` per scheme: `#f8faf7` light, `#0c100d` dark —
the exact sRGB conversions of `oklch(0.982 0.004 130)` and
`oklch(0.168 0.01 155)`, so the browser chrome tint equals the page
background in both schemes. `scripts/og.html` hardcodes
the exact light-theme OKLCH values, so the social card stays on-palette.

## 11. Extending the tokens

1. Add the raw property to `:root` **and** `.dark` in globals.css.
   A token missing a dark value ships broken.
2. Register it in `@theme inline` if it needs a Tailwind utility
   (`--color-x` for `bg-x`/`text-x`).
3. Use it; never inline a hex or raw `oklch()` in a component.
4. Update this document and the token table in
   `.agents/skills/site-design/SKILL.md` in the same commit.
5. If the token encodes a semantic (success, failure), say so in its
   comment; semantics outlive implementations.
