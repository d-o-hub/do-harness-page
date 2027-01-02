# AGENTS.md

Routing and completion contract for any agent working in this
repository. The product this site documents is itself an agent
harness — hold the repo to the standard it sells.

## What this is

The single-page marketing site for
[github.com/d-o-hub/do-harness](https://github.com/d-o-hub/do-harness):
Next.js 16 (App Router, Turbopack, standalone output) and Tailwind
v4. One page, ten sections, no CMS, no database, no
server state beyond a cached GitHub star fetch. This repository is
the CLI's live, continuously deployed website and is **never
archived**: archiving disables Actions and freezes the GitHub Pages
deploy at its last build. If the site is ever superseded, hand over
to a replacement through a documented pull request instead.

## Commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Dev server on `:3000` |
| `bun run build` | Production build (standalone; copies static + public into `.next/standalone/`) |
| `bun run start` | Run the standalone production server (`PORT` env selects the port) |
| `bun run lint` | ESLint — must exit with **zero warnings** |
| `bunx tsc --noEmit` | Typecheck — must exit with **zero errors** (no filters; `skills/` is excluded in tsconfig) |
| `bun run qa:e2e` | Build, boot the standalone server, and run the full do-harness verification set (lint, typecheck, tests, e2e flows, web sensors) under `--strict` |
| `do-harness hook install` | One-time local setup: write the managed pre-commit/pre-push git hooks from `do-harness.toml [hooks]` (fast set on commit, full verification set on push) |

## Repository map

- `src/app/` — `layout.tsx` (metadata, fonts, theme provider),
  `page.tsx` (section composition + GitHub star fetch with 1h
  revalidate + JSON-LD SoftwareApplication), `globals.css` (**all
  design tokens**), `not-found.tsx` (branded 404, same tokens),
  `robots.ts`, `sitemap.ts`, `manifest.ts` (web app manifest with
  relative icon/start urls), `feed.xml/route.ts` (Atom feed generated
  from CHANGELOG.md at build time; entry IDs are the permanent feed
  keys in the dated bullet stamps, never array indexes),
  `icon.svg`, `apple-icon.png`
  (generated, see `scripts/generate-icons.mjs`).
- `src/components/site/` — one file per section or diagram; no
  shared UI kit. `use-loop-stage.ts` is the shared animation
  infrastructure.
- `scripts/og.html` — source of truth for `public/og.png`.
- `scripts/qa-prod.sh` — one-shot production QA sweep.
- `scripts/qa-e2e.sh` — one-shot e2e sweep: requires the do-harness CLI (exits with an install diagnostic before starting the server when it is missing), boots the standalone server in a per-invocation temp directory (occupied endpoints are rejected, the readiness wait is bounded via `QA_E2E_READY_TIMEOUT`, and a server that dies or stalls prints its log tail and stops the sweep), then runs `do-harness verify --set verification --strict`. `--browser-only` is a separate partial fallback that runs only the web sensors and says so in its output. Requires `bun run build` first; `bun run qa:e2e` chains both. `QA_PERF=1` adds the Lighthouse CWV budget audit (`scripts/perf-audit.mjs`) against the same server before it is torn down; CI sets it on the e2e job. Shell behavior is covered by `tests/qa-e2e.test.ts` (fixture shims for the CLI, server, and audit runners).
- `scripts/e2e.mjs` — flow-level e2e suite (navigation, theme switch + reload persistence, mobile menu, clipboard, setup builder (packs and CI snippets), branded 404, overflow matrix at 1440/1024/768/390/320, visibility-gated animation, reduced-motion pass, `#faq` presence). Prints `SKIP:` and exits 0 with no server at `E2E_BASE_URL`; fails closed on any failed check. `E2E_BROWSERS` (comma list, default `chromium`) runs the suite once per browser; CI sets `chromium,firefox`.
- `do-harness.toml` + `scripts/web-ui/` + the `scripts/*-audit.mjs` runners — the do-harness web sensor pack (viewport text audit, axe a11y, console noise, plus local-only perf/visual runners). `do-harness verify --set verification --changed` is the change gate; the repo's own `lint`/`typecheck`/`test`/`e2e` sensors wrap the same commands CI runs.
- `scripts/archive/` — one-off evidence scripts referenced by
  historical worklog entries; kept for history, not current tooling.
- `DESIGN.md` — the design token reference: full color/typography/
  shape/motion inventory with values, semantic rules, and the
  extension checklist. Keep it in sync with `globals.css`.
- `PRODUCT.md` — the captured product record (impeccable
  product-schema 1): confirmed primary users, purpose, positioning,
  operating context, and the evidence-discipline absences future work
  must not fabricate. Owned by the impeccable init flow; update it
  when product truth changes, never silently.
- `DEPLOY.md` — deploy checklist and post-deploy verification.
- `.impeccable/config.json` — impeccable workflow default captured by
  init: `"buildPath": "code"` (landing/showcase surfaces build
  code-first; design comps are not generated). `.impeccable/live/` is
  gitignored machine-local state.
- `.github/workflows/ci.yml` — CI on push/PR runs the definition-of-done
  gates (lint, typecheck) plus the static export
  (`bun run build:pages`), an actionlint check on the workflow YAMLs,
  and `bun test tests/` over `tests/export.test.ts`, which smoke-checks the
  exported artifact in `out/`   (basePath URLs, robots/sitemap, llms.txt +
  llms-full.txt, .well-known/security.txt, branded 404 home link under
  the basePath, release marker format). The smoke suite also asserts the web manifest, the platform
  icon PNGs, both JSON-LD schema types, the social metadata dimensions
  and twitter image alt, the Atom changelog feed, and that every in-page
  anchor link has a target id. Keep it in sync when a gate changes.
- `.github/workflows/verify.yml` — the do-harness gate as a first-class
  workflow: installs the CLI from the latest upstream release through
  `scripts/install-cli.sh`, which verifies the downloaded installer
  against a pinned SHA-256 before executing it, retries a transient
  download or install failure a bounded number of times and prints the
  resolved version (the `DO_HARNESS_VERSION` repo variable pins an
  override while a release misbehaves), then runs `scripts/qa-e2e.sh` — the strict verification
  set plus the Lighthouse CWV budget audit (`QA_PERF=1`) — against the
  standalone build. A route that breaches a budget in that audit is
  re-sampled twice and judged by the median of three runs, so one noisy
  Lighthouse sample on a shared runner cannot fail the gate on an
  unchanged page. The
  job name is unchanged from its ci.yml days so branch-protection
  required checks keep matching.
- `.github/workflows/auto-release.yml` + `.github/workflows/release.yml`
  + `plans/release-workflow.md` — the release train, the same approach
  as the do-harness repository: after a successful `do-harness verify`
  run on `main`, auto-release derives the next version from the
  conventional squash-merge titles with `do-harness release next` and
  `release eligible` (batch threshold: three release-worthy commits; a
  manual dispatch can force), applies it to `package.json` with
  `release prepare` (the `[release]` table in `do-harness.toml` declares
  the target), and opens a `chore(release): v<version>` pull request on
  `release/v<version>`. GitHub holds the pull request runs of a
  bot-authored pull request in `action_required`, so a maintainer
  approves the held runs and merges the proposal; no token secret is
  needed. Pushing the `v<version>` tag runs `release.yml`, which checks
  the tag against `package.json` and `main` and publishes the GitHub
  Release with generated notes. `CHANGELOG.md` stays the hand-curated
  feed source; only dated bullets under `Website updates` supply
  `feed.xml`, and each dated bullet stamp carries a permanent unique
  feed key (authoring rule in the `CHANGELOG.md` header): never reuse,
  rename, or derive it from wording or position, or published entry
  IDs shift.
- `.github/workflows/pr-title.yml` — conventional PR-title check
  (squash merges make the title the commit the release derivation reads;
  the local do-harness commitlint hooks cover the commits themselves).
- `scripts/generate-icons.mjs` + `public/icon-*.png`,
  `public/maskable-512.png`, `src/app/apple-icon.png` — the platform
  icon set, rendered from the `icon.svg` geometry by a dependency-free
  rasterizer; rerun after changing `icon.svg`.
- `scripts/seo-audit.mjs` — the `seo` sensor: structured data, social
  metadata, robots/sitemap/manifest/feed origins, and anchor targets,
  audited over the static export (local-only, needs `build:pages`).
- `.agents/skills/impeccable/` — external design skill pack
  (impeccable v4.8.0): 24 design commands plus a 62-rule slop
  detector. Copilot integration lives in `.github/` (agents, hooks,
  a second skill copy), a Codex hook in `.codex/`. The 21MB engine
  binaries are gitignored; the launcher re-downloads them
  checksum-verified on first run, or restore with
  `npx impeccable install`. Detector:
  `.agents/skills/impeccable/scripts/impeccable detect <target>`.
  It reads `PRODUCT.md` and `DESIGN.md` as brand context, so keep both
  files current.
- `worklog.md` — append-only task log; every finished task appends
  a `Task ID` entry (Agent, Task, Work Log, Stage Summary).

## Hard rules (breaking any of these fails review)

1. **Facts come from the README only.** Never invent commands,
   numbers, or behavior. README facts in play: exit codes 0 / 1 / 2,
   3-strike sensor halt, `verify --record` writes beats to
   `agent_state.db`, VACUOUS beats an empty pass, and the pre-commit
   hook carries the hook guard that refuses commits on protected
   branches (`[hooks] protected-branches`, default main and master).
2. **Copy rules.** No em/en dashes anywhere. No buzzwords
   (seamless, robust, leverage, elevate, unlock, streamline…).
   Buttons are verb + object. Every sentence makes a checkable
   claim; if it can't be checked against the README, cut it.
3. **One accent, semantic only.** `--signal` green is the product's
   own verdict color (exit 0 GREEN). It never appears decoratively.
   `--destructive` red appears only for failure states.
4. **Shape lock.** Cards/images 12px radius (`--radius`), buttons
   10px, chips full-pill. Z-index scale is 40 (nav) / 50 (overlay) /
   60 (toast) and nothing else.
5. **Motion rules.** Every timer and interval sits behind
   `useVisibilityGate()` — nothing ticks offscreen or in a hidden
   tab. Under reduced motion every diagram renders its completed
   static state, never a blank. Animated transcript heights are
   reserved up front (rows × line-height + padding) so nothing
   jumps. Scroll reveals are `once: true`.
6. **Accessibility.** Animated diagrams are `role="img"` with a
   descriptive `aria-label`; their moving transcript is
   `aria-hidden` and the same facts exist in visible prose. Keep
   the skip link, `:focus-visible` rings, and 44px touch targets.
7. **The page ships zero images.** No `<img>`, no `next/image`, no
   `url()` bitmaps. Diagrams are DOM + CSS; the logo is inline SVG.
   The only bitmaps in the repo are `public/og.png` (social card)
   and `src/app/icon.svg` — both outside the page flow.
8. **Tokens only.** Colors come from the OKLCH variables in
   `globals.css`; never hardcode a hex. Both light and dark themes
   must be verified for any visual change.
9. **Never archive this repository.** It hosts the CLI's live
   website; archiving disables Actions, so CI and the continuous
   GitHub Pages deploy stop and the published site freezes at its
   last build. Cleanup of stray branches, issues, or PRs is fine;
   archiving the repo is not.
10. **Product news and dashboards measure the do-harness repository.**
   Anything the page presents as "what's new in do-harness" (feature
   lists, release strips, highlights) is sourced from the do-harness
   releases API or release pages, never from this repo's
   CHANGELOG.md, and any metrics or stats surface (throughput, gate
   health, PR-loop measures) reports the do-harness repository, not
   this site. The site's own changelog documents site work only; it
   ships via `feed.xml` and the footer changelog feed link and must
   not render on the page as product news. Site-meta data ships only
   where it documents the site itself (the verify page). Enforced: the
   repo-target sensor (do-harness.toml) and a CI step fail the build
   when site copy names this repository outside the verify page.

## Definition of done

- `bun run lint` and `bunx tsc --noEmit` exit 0.
- `bun run build` succeeds.
- Browser sweep (see the site-verify skill): zero console errors,
  `scrollWidth === innerWidth` at 1440 / 768 / 390, animations
  verified cycling in light **and** dark.
- `worklog.md` has the new Task ID entry.
- CI (`.github/workflows/ci.yml` and `.github/workflows/verify.yml`)
  runs the same gates on push; a change that breaks it locally breaks it
  there too.

## Skills

- `.agents/skills/site-design/` — token inventory, copy rules, OG
  image regeneration.
- `.agents/skills/site-motion/` — the animation and diagram system.
- `.agents/skills/site-verify/` — verification workflow, browser
  recipes, and known screenshot gotchas.
