# Changelog

User-visible changes to the site. Engineering history lives in
worklog.md. The site deploys continuously to GitHub Pages on every push
to main; the version record is cut by release-please, which tags
vMAJOR.MINOR.PATCH and publishes a GitHub Release when the reviewed
release pull request merges (its machine-generated notes live in
RELEASES.md). This file stays the hand-curated, dated record the Atom
feed parses.

## Unreleased

### Added

- Releases: the homepage shares one upstream release fetch between the
  install version and the releases strip, labels the newest release, and
  links releases without parsed features to their notes (2026-12-18).

- Navigation: the sticky nav now has a CSS-only scroll progress hairline.
  It uses a neutral foreground token and stays hidden in no-JS sessions,
  unsupported browsers, and reduced-motion sessions (2026-12-18).

- Motion polish: the desktop nav's active section link carries a hairline
  underline that scales in as the scroll spy moves between sections, the
  primary button's arrow nudges right on hover, and the logo strip's four
  claims reveal one after another with a 60ms stagger. All of it rides the
  existing easing tokens, hover-pointer gates, and reduced-motion kills
  (2026-12-16).

- CI hardening: the verify job now runs with `contents: read` and no
  persisted checkout credentials, and actionlint is installed from a
  tarball whose sha256 is checked against a reviewed digest before the
  binary is extracted (2026-12-16).

### Added

- Release automation: a release-please workflow cuts the version record
  (package.json version, v-prefixed tag, GitHub Release with notes in
  RELEASES.md) by merging a reviewed release pull request, and a PR-title
  workflow enforces conventional titles because squash merges make the
  title the commit that release-please reads (2026-12-15).

### Added

- The install section's Source row names crates.io: since the do-harness
  v0.11.0 release the harness crates and the maintained libSQL fork are
  published there, so `cargo install do-harness --locked` compiles a
  registry release on a Rust 1.85+ toolchain (2026-12-11).

- The verify page's pre-commit card documents the upstream hook guard:
  the managed pre-commit hook refuses a commit on a protected branch
  (main here) before any sensor runs, from the do-harness v0.10.0
  release and its README (2026-12-11).

- A "Latest runs" section on the verify page: the newest run of each
  gate (CI, do-harness verify, Deploy Pages), fetched at build time
  from the Actions API and refreshed on each deploy, showing the
  verdict, UTC start time, and duration, linked to the run; a failed
  call renders the explicit unavailable state (2026-12-11).

- A "Release feed (Atom)" footer link to the do-harness releases feed
  and a repo-target gate (sensor, CI step, and tests) that fails the
  build when site copy names this repository outside the verify page
  (2026-12-09).
- A "PR loop trend" section on the metrics page: each Deploy Pages run
  appends its `do-harness metrics pr` snapshot to the committed
  metrics-history.jsonl (a bot commit with [skip ci]), and the page
  lists the last ten rows (green heads, time-to-green p50, pushes per
  green, do-harness version), so the trend keeps building even on CI
  builds that cannot run the CLI themselves (2026-12-09).

### Changed

- The verify page's "Latest runs" section shows the most recent
  completed run of each gate instead of the latest run of any status:
  a deploy-triggered build can never see its own Deploy Pages run as
  green, so the latest-run snapshot rendered in_progress on every
  refresh and never settled (2026-12-11).

- The PR-loop trend history is recorded on the repository's
  metrics-history branch instead of a bot commit to main: branch
  protection rejects direct pushes to main, so the original recording
  never landed and the trend showed only the committed seed plus the
  current deploy's row. Every build now restores the branch's file
  before the export and appends the fresh snapshot to the branch after
  the artifact upload (2026-12-10).

- The atom feed is labeled as website meta, not product news: the feed
  title becomes "do-harness website changelog" (it read "do-harness
  changelog", which misread as the product's changelog), the subtitle
  points readers at the product releases it does not carry
  (github.com/d-o-hub/do-harness/releases), and the footer link reads
  "Website changelog" beside the product-facing navigation. The
  website-vs-product rule is now stated in DESIGN.md's scope note and
  in the site-design and site-verify skills (2026-12-09).

### Fixed

- The nav's current-page marker names the page actually served: the
  Metrics link set `aria-current="page"` on every subpage, so the verify
  page announced Metrics as the current page to screen readers. The nav
  now reads the route with `usePathname()` and marks the link current
  only on the metrics page; the exported verify page carries no
  current-page marker (2026-12-15).

- The PR-loop snapshot is recorded only from a restored history: the
  Deploy Pages workflow treated "no metrics-history branch yet" and
  "could not fetch the branch" the same, so after a failed restore the
  record step force-pushed the committed (stale) snapshot over the
  branch and wiped every row recorded since the last commit to main.
  The restore step now distinguishes the missing branch from a failed
  fetch, and the record step runs only when it holds the history; a
  failed restore skips the snapshot and the next successful deploy
  records it (2026-12-15).

- The e2e sweep (`scripts/qa-e2e.sh`) no longer accepts a partial pass
  under the full-verification name: a missing do-harness CLI now exits
  before the server starts with an install diagnostic (a labeled
  `--browser-only` partial sweep remains available separately), each
  invocation gets its own temporary directory instead of shared /tmp pid
  and log paths, an already-occupied endpoint is rejected instead of
  letting a pre-existing listener satisfy the readiness probe, the
  launched server must stay alive until it answers within a bounded
  readiness timeout (`QA_E2E_READY_TIMEOUT`, default 30s), and any server
  failure prints the log tail and stops the sweep before sensors or perf
  (2026-12-14).

- The Lighthouse perf phase no longer crashes intermittently with an
  "ENOTEMPTY ... rmdir" error after measuring: the sensor's Chromium
  cleanup now waits for the browser process to exit before removing its
  user-data dir and retries the removal, so a lingering renderer
  subprocess can no longer race the deletion and mask a completed
  measurement as a sensor crash (2026-12-13).

- Broken home links on the subpages: the metrics and verify pages linked
  the brand and the nav Metrics item with "../", which a browser resolves
  against the extensionless subpage URL and lands on the bare github.io
  root (a 404); both now resolve to the site root (".") and the Metrics
  item to "metrics", which are correct on both subpages. A new export
  audit resolves every anchor on every page the way the Pages layout
  does and fails when a link escapes the basePath or misses the
  artifact, and the e2e sweep fetches every same-origin link on every
  audited route and fails on a non-2xx response (2026-12-09).

### Changed

- The metrics page measures the do-harness repository, not this site:
  pull request throughput reads the do-harness pull requests, the
  do-harness metrics pr step in the Deploy Pages workflow targets
  d-o-hub/do-harness, and the gate health cards report the upstream
  gates (verify on every push and pull request, release on tags,
  semver API-compatibility on every push and pull request) instead of
  this site's CI, verify, and Deploy Pages workflows; recent runs for
  this site's own gates link from the verify page to the Actions tab
  (2026-12-09).
- Homepage news strip now surfaces the do-harness product, not the
  site: the "Recently changed" strip reading this repo's CHANGELOG.md
  is replaced by a "What's new in do-harness" strip built from the
  three newest do-harness releases, listing each release tag (linked
  to its release page), its date, and up to three feature bullets
  parsed from the release notes; a failed or unparseable fetch renders
  nothing instead of stale site meta-news (2026-12-09).

### Added

- PR loop measures on the metrics page: the Deploy Pages workflow now
  runs `do-harness metrics pr --format json` before the export and the
  page renders the snapshot at build time, showing green heads (of the
  30 newest pull requests in the last 30 days), pushes per green,
  time-to-green p50 with p95 in the note, and the cancelled run and
  rerun share; the numbers come from the harness itself rather than a
  reimplementation in the page, the do-harness version that computed
  them is printed in the footnote, and a build without the snapshot
  renders the explicit unavailable state (2026-12-09).
- "How this site is verified" page at /verify: documents the three
  gates this repository runs on every change (CI, the do-harness
  verification sweep, Deploy Pages) with the exact steps from the
  committed workflow files, the eight sensor verification set from
  do-harness.toml, and the pre-commit and pre-push hook sets; every
  claim maps to a committed file, so the page ships with zero fetches
  and changes in the same commit as the pipeline (2026-12-09).
- Metrics dashboard page: a new /metrics route surfaces pull request
  throughput (merged in the last 30 days, median time from opened to
  merged over the last 90 days, an eight week merged per week bar
  chart) and gate health for Deploy Pages, do-harness verify, and CI
  (success rate over the last 30 completed runs, median wall clock,
  last success date); every number is a build time snapshot from the
  GitHub API that recomputes on each deploy, and a failed call
  degrades to an explicit unavailable state instead of a stale value
  (2026-12-09).
- Interactive verdict explainer in the thesis section: four sensor rows
  (fmt, clippy, test, typecheck) cycle pass, fail, unrunnable, and off,
  and the panel recomputes the verify verdict under the upstream
  contract (exit 0 green; exit 1 with unrunnable sensors counted as
  failed in a mixed run; exit 2 when every selected sensor is
  unrunnable; a vacuous exit 0 when none is selected), rendering a
  README-shaped JSON report beside a plain language verdict (2026-12-08).
- On-page changelog strip above the footer: the three newest dated
  entries from CHANGELOG.md render at build time with a "Full
  changelog" link, so returning visitors can see the site evolving
  without leaving the page (2026-12-08).
- Scrollspy in the main nav: desktop and mobile section links carry
  aria-current and a foreground color while their section intersects
  the reading band, so the nav always answers "where am I"
  (2026-12-08).
- Three state theme toggle: the nav button now cycles system, light,
  and dark (monitor, sun, moon icons with a label that names the
  current theme and the next one), so the system preference is
  reachable again after any manual override (2026-12-08).
- Checkable chip links: the language-pack chips (rust, node, web,
  generic) in the bento grid now link to the matching upstream adoption
  guide sections (cross-stack command recipes, web pack configuration,
  hand-declared sensor contract), and the compliance framework chips
  link to the matching sections of the upstream compliance mapping;
  chips rendered as anchors gain a fine-pointer hover border, and the
  pack chips carry descriptive accessible names (2026-12-08).
- Hero command deck: the hero CTA row gains a copyable
  `$ npx do-harness init` deck matching the closing CTA's, so the
  install command is one copy away without scrolling (2026-12-08).
- Footer: a "Page text for AI agents" link to the relative llms.txt
  beside the changelog feed, surfacing the agent-discovery file to
  human visitors (2026-12-08).
- Windows install row in the Install section: Windows moves from a
  footnote paragraph into its own method row (npx, Windows, Shell, Cargo,
  Source) linking the release zip, with the reason stated in the row
  (npm cannot carry the win32 package name, so the zip is the canonical
  Windows artifact); the npx row now states that on Windows x64 the
  wrapper fetches the release binary on first use, checksum-verified
  (2026-12-08).
- Upstream main tracking on the Install section: the build now also
  resolves the HEAD commit of `do-harness` main and renders it as a
  "Latest main" link carrying a `data-upstream-commit` marker, and
  `upstream-release.yml` polls every 15 minutes and redeploys when the
  deployed page lags either the latest release tag or the latest main
  commit, so upstream changes reach the site without a release and
  without any cross-repo credential (2026-12-04).
- Performance budgets in CI: the e2e job now sets `QA_PERF=1` so
  `scripts/qa-e2e.sh` runs the Lighthouse CWV audit
  (`scripts/perf-audit.mjs`) against the sweep's own server before it
  is torn down; the sensor stays out of the local verification signal
  set, and budgets keep the web.dev defaults (score 0.9, LCP 2500ms,
  CLS 0.1, TBT 600ms) unless `WEB_PERF_BUDGETS` overrides them
  (2026-12-02).
- Platform icon set and web app manifest: `manifest.ts` emits a
  manifest with relative `start_url`/icon paths (correct on both the
  standalone origin and the Pages subpath), the app dir gains a 180px
  apple touch icon (`apple-icon.png`), and `public/` ships 192/512
  icons plus a maskable variant. All four PNGs are rendered from the
  `icon.svg` geometry by `scripts/generate-icons.mjs`, a dependency-free
  rasterizer; the page itself still ships zero images (2026-12-02).
- `public/logo.svg` replaced with the real brand mark: the previous
  file was a stale third-party glyph with a baked-in breathing
  animation; the new file matches `icon.svg` and the inline `BrandMark`
  (2026-12-02).
- Atom changelog feed at `/feed.xml`: generated from `CHANGELOG.md` at
  build time, one entry per dated bullet, linked from the footer and
  declared through the `alternates.types` metadata so readers discover
  it (2026-12-02).
- Twitter card `imageAlt` (mirroring the Open Graph image alt),
  asserted by export smoke tests alongside a new `seo` sensor
  (`scripts/seo-audit.mjs`, local-only over the static export) that
  validates JSON-LD, social metadata dimensions, robots/sitemap/
  manifest/feed origins, and anchor targets (2026-12-02).
- FAQ answer motion: a 200ms entrance on open plus a smooth height
  collapse via `details::details-content` in browsers with
  `interpolate-size`; closed answers still leave no layout boxes and
  reduced motion keeps open/close instant (2026-12-02).
- Scroll-linked connector draw-in on the how-it-works diagram: pure CSS
  `animation-timeline: view()`, progressive enhancement only, the base
  and reduced-motion state is the fully drawn diagram (2026-12-02).
- Expanded agent-discovery surface: `public/llms-full.txt` carries the
  full claims of the page in text form, linked from `llms.txt`; robots.txt
  explicitly allows the AI retrieval crawlers (GPTBot, ClaudeBot,
  PerplexityBot, Google-Extended, CCBot, Amazonbot); and
  `.well-known/security.txt` points at the advisory channel. All three
  asserted by export smoke tests (2026-11-30).
- `SoftwareApplication` JSON-LD enrichment: `offers` (price 0),
  `downloadUrl`, `license`, `softwareRequirements`, and a `featureList`
  stating only facts checkable against the upstream README (2026-11-30).
- Open Graph `siteName` and `url` metadata (2026-11-30).
- `public/llms.txt` for agent discovery: repo and install links, the
  exit-code contract, and the CI gate, asserted by an export smoke
  test (2026-11-29).
- `prefers-contrast: more` border hardening and a `forced-colors`
  (Windows High Contrast) edge for the fill-only controls, both
  documented in DESIGN.md (2026-11-29).

- FAQ section with a `FAQPage` JSON-LD block generated from the same
  question list, nav and mobile-menu link included; answers state only
  claims checkable against the upstream repo (2026-11-29).
- e2e suite coverage: overflow matrix extended to 1024 and 320 px,
  theme persistence across reload, a `prefers-reduced-motion` pass that
  asserts the loop diagrams stay static, and an `E2E_BROWSERS` variable
  (CI runs the suite on chromium and firefox; the clipboard read-back
  check runs on chromium only — Firefox cannot grant clipboard
  permissions) (2026-11-29).

- do-harness web sensor pack adopted in this repo: `do-harness.toml` with
  the Playwright viewport, axe accessibility, console, and bundled web-ui
  suites plus the repo's own lint, typecheck, test, and e2e sensors;
  `bun run qa:e2e` runs the whole verification set strict against the
  built site (2026-11-29, #19).
- Flow-level e2e suite (`scripts/e2e.mjs`) in a new CI `e2e` job with a
  pinned do-harness install: navigation, theme switch, mobile menu,
  clipboard copy, branded 404, overflow matrix at 1440/768/390, and
  visibility-gated animation advancement (2026-11-29, #19).

- Release line in the Install section linking the latest do-harness
  release tag resolved at build time (2026-11-28).
- Export smoke tests in CI: `bun test` verifies the static export in
  `out/` (basePath URLs, robots, sitemap, branded 404, release marker
  format) (2026-11-28).
- actionlint check on the workflow YAMLs in CI (2026-11-28).
- MIT LICENSE and SECURITY.md (2026-11-28).

### Changed

- Dedicated do-harness verification workflow: the e2e sweep job moves
  from ci.yml into its own `.github/workflows/verify.yml`, making the
  harness verdict a first-class check with its own workflow file;
  job name, gates, and browsers are unchanged so branch-protection
  required checks keep matching (2026-12-08).
- The do-harness CLI installs from the latest upstream release on every
  verification run instead of the pinned v0.8.0, so the gate always
  exercises the version the page advertises; the resolved version
  prints in the job log, and a `DO_HARNESS_VERSION` repo variable pins
  an override while a release misbehaves (2026-12-08).
- Exit code 2 copy unified with the upstream README exit-code table
  across the thesis exit-codes card, the how-it-works feedback chip, the
  FAQ, the SoftwareApplication JSON-LD feature list, llms.txt, and
  llms-full.txt: 2 is a usage, config, or discovery error, or every
  selected sensor was unrunnable; a run with zero sensors exits 0
  flagged vacuous in the JSON report, it is not verification evidence;
  init reports GREEN, INCOMPLETE, RED, or VACUOUS. PRODUCT.md's
  capability line updated to match; the export smoke test now asserts
  the corrected llms-full.txt wording (2026-12-08).
- The Compliance mapping cell in the bento grid now spans two columns and
  leads its row, so the verdict-tinted cell is the widest object in the
  section and hierarchy comes from structure rather than tint alone;
  Evidence and metrics takes the single column beside it (2026-12-07).

- Mobile menu locks body scroll while open and traps Tab focus inside
  the header; GitHub star count announced
  via visually-hidden text instead of an `aria-label` on a non-interactive
  span (2026-11-29).

- Removed the always-on pulsing status dots from the loop panel and
  how-it-works diagrams; the sensor-grid running dot keeps its
  state-bound pulse (2026-11-29, #19).
- Mono annotation in the how-it-works footer raised from 11px to 12px
  (2026-11-27).
- Static export reduced from 1.7 MB to 1.3 MB by removing unused
  scaffold, Prisma, and dead assets (2026-11-27).

### Fixed

- Horizontal reflow overflow at 320px: the nav action cluster pushed the
  document to 342px; the mobile Install shortcut now appears only from
  640px up (the menu carries it below that) (2026-11-29, #19).
- WCAG 2.5.8 target size on the desktop nav links, the how-it-works
  quickstart link, and the CTA adoption link (now at least 24px tall)
  (2026-11-29, #19).
- WCAG 2.5.3 label-content-name-mismatch on the four loop-stage buttons:
  JSX strips the whitespace between the number and label spans, so the
  visible text did not appear in the accessible name (2026-11-29, #19).
- The axe sensor runner now creates an explicit browser context, as
  @axe-core/playwright requires, instead of crashing on analyze
  (2026-11-29, #19).
- The e2e sweep (`scripts/qa-e2e.sh`) takes its port from
  `WEB_AUDIT_BASE_URL` in `do-harness.toml` instead of an `E2E_PORT`
  variable, so the e2e and web audit sensors can no longer be split
  across two ports by the harness `[env]` table overriding the caller's
  environment, and the cleanup trap kills only the server process group
  it launched instead of every matching standalone server (2026-11-29,
  #22).
- Destructive text on its own tint now passes WCAG AA in both themes
  through the new --destructive-ink token (2026-11-27).

### Internal

- Removed the deprecated branch-based deploy path: `deploy-gh-pages.sh`,
  its `deploy:pages` npm script, and the origin `gh-pages` branch; the
  Actions artifact pipeline is the sole publisher (2026-11-29, #18).
- Harness skill (`.agents/skills/harness/SKILL.md`) documents the GitHub
  delivery fallback: `github_app` connector tools take over a blocked
  `gh` operation, repository feature toggles stay owner actions in the
  web UI, and while issues are disabled findings are recorded in the
  worklog instead of being dropped (2026-11-29, #20).
- `AGENTS.md` and the harness skill state that this repository, as the
  CLI's continuously deployed website, is never archived: archiving
  disables Actions and freezes the live Pages deploy (2026-11-29).
- `README.md` added at the repo root, and the two referenced one-off
  scripts (`scripts/publish.sh`, `scripts/verify-ssr.sh`) made portable
  again: repo-relative paths, pidfile-scoped server cleanup, node-fetch
  health checks, and `FORCE_PORT` where the standalone pin reads it
  (2026-11-30, #25).
- The archived Task 18 probe (`scripts/archive/probe-install-states.tsx`)
  is runnable again: its import path was broken one level by the archive
  move (2026-11-30).
