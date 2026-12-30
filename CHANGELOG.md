# Changelog

Release-please inserts versioned notes above the dated website updates.
Engineering history lives in [worklog.md](worklog.md).

## [1.2.1](https://github.com/d-o-hub/do-harness-page/compare/v1.2.0...v1.2.1) (2026-12-30)


### Bug Fixes

* **site:** clear remaining rendered-page detect findings ([628be5d](https://github.com/d-o-hub/do-harness-page/commit/628be5dca4345845daf2ca2d6396e6fb18f662cc))
* **site:** replace overused Space Grotesk with Schibsted Grotesk ([#122](https://github.com/d-o-hub/do-harness-page/issues/122)) ([34ca57d](https://github.com/d-o-hub/do-harness-page/commit/34ca57d17a8a90fd794da252126f89574b16c014))
* **site:** resolve rendered-page detect findings ([7adeaaa](https://github.com/d-o-hub/do-harness-page/commit/7adeaaae6a7dd9a16e3c5c4bc446a8b2fd182f3b))

## [1.2.0](https://github.com/d-o-hub/do-harness-page/compare/v1.1.2...v1.2.0) (2026-12-28)


### Features

* **site:** add stack-aware setup builder for all six packs ([#118](https://github.com/d-o-hub/do-harness-page/issues/118)) ([7079eab](https://github.com/d-o-hub/do-harness-page/commit/7079eab8c7ca04d863fe08a2fe2e99c153179a24))
* **site:** refresh homepage with editorial instrument-report layout ([#121](https://github.com/d-o-hub/do-harness-page/issues/121)) ([9c1c27d](https://github.com/d-o-hub/do-harness-page/commit/9c1c27dbd64133ef774f4abc98c86685d4b2ea95))

## [1.1.2](https://github.com/d-o-hub/do-harness-page/compare/v1.1.1...v1.1.2) (2026-12-26)


### Bug Fixes

* **release:** unblock release PR checks with a release token ([#106](https://github.com/d-o-hub/do-harness-page/issues/106)) ([861ddfe](https://github.com/d-o-hub/do-harness-page/commit/861ddfef8c1e81af07faf3943166c5356c923515))
* **scripts:** refresh verify-ssr checks and exit on failure ([#111](https://github.com/d-o-hub/do-harness-page/issues/111)) ([56cbb72](https://github.com/d-o-hub/do-harness-page/commit/56cbb72173f184202c1a010677003cbdcb0a1afc))
* **scripts:** use release-asset installer flow in QA scripts ([#110](https://github.com/d-o-hub/do-harness-page/issues/110)) ([7c733c8](https://github.com/d-o-hub/do-harness-page/commit/7c733c8c405ebf2432a5a7a64f872396206ece65))
* **site:** pin install command and checksum to release asset ([#108](https://github.com/d-o-hub/do-harness-page/issues/108)) ([34ffd02](https://github.com/d-o-hub/do-harness-page/commit/34ffd02d32aa53b61db017659e0a1b8ac68d10ed)), closes [#97](https://github.com/d-o-hub/do-harness-page/issues/97)
* **site:** verify install checksum marker against release asset ([#109](https://github.com/d-o-hub/do-harness-page/issues/109)) ([a2663d8](https://github.com/d-o-hub/do-harness-page/commit/a2663d85f1e9bd6158e1e4605ad44f857ff385b7))
* **skills:** make the three site skills listed in AGENTS.md discoverable ([#112](https://github.com/d-o-hub/do-harness-page/issues/112)) ([8d7fcbf](https://github.com/d-o-hub/do-harness-page/commit/8d7fcbf78987f624824dc735d96e43a7b12d55af))

## [1.1.1](https://github.com/d-o-hub/do-harness-page/compare/v1.1.0...v1.1.1) (2026-12-25)


### Bug Fixes

* **audit:** cover /metrics and /verify in the browser audits ([#98](https://github.com/d-o-hub/do-harness-page/issues/98)) ([0f1e945](https://github.com/d-o-hub/do-harness-page/commit/0f1e945f4ba169f092bd91c2268b25e68245f09f))
* **ci:** refresh behind Dependabot PRs by reopening them ([#96](https://github.com/d-o-hub/do-harness-page/issues/96)) ([c1a2a08](https://github.com/d-o-hub/do-harness-page/commit/c1a2a0848820b572505195fd5cc28d3de041f77f))
* **ci:** repair Dependabot auto-merge arming, sweep, and triggers ([#93](https://github.com/d-o-hub/do-harness-page/issues/93)) ([8bba1b1](https://github.com/d-o-hub/do-harness-page/commit/8bba1b144b88439cfa6ce1e4be9d12dca6a407eb))
* **ci:** stabilize the Lighthouse performance gate with median sampling ([#99](https://github.com/d-o-hub/do-harness-page/issues/99)) ([a168912](https://github.com/d-o-hub/do-harness-page/commit/a16891264ad572cd0e7b8e297d3adcdc34f2bd64))
* **ci:** wait for mergeability to settle before skipping rebase requests ([#95](https://github.com/d-o-hub/do-harness-page/issues/95)) ([98ee26f](https://github.com/d-o-hub/do-harness-page/commit/98ee26f1225df344ddfa1df3f2edb653c7479cda))
* **pages:** keep the 404 home link under the basePath ([#104](https://github.com/d-o-hub/do-harness-page/issues/104)) ([99c94c8](https://github.com/d-o-hub/do-harness-page/commit/99c94c83890c60a645d10deb22aa3b5bb25c5ea5))
* **pages:** publish security.txt and verify the live build commit ([#102](https://github.com/d-o-hub/do-harness-page/issues/102)) ([7e09c95](https://github.com/d-o-hub/do-harness-page/commit/7e09c95e72cb5559596c7dc906cb98a85afea536))
* **seo:** give subpages their own social metadata ([#103](https://github.com/d-o-hub/do-harness-page/issues/103)) ([1800794](https://github.com/d-o-hub/do-harness-page/commit/1800794c2d9ec3a1e0a431866ec77a8828669744))
* **verify:** match sensor and workflow lists to sources ([#100](https://github.com/d-o-hub/do-harness-page/issues/100)) ([6ca8c22](https://github.com/d-o-hub/do-harness-page/commit/6ca8c22c513bf3d7e9ef297c02b1728025cad81e))

## [1.1.0](https://github.com/d-o-hub/do-harness-page/compare/v1.0.0...v1.1.0) (2026-12-18)


### Features

* adoption and compliance chip links, hero command deck, llms.txt footer link ([#47](https://github.com/d-o-hub/do-harness-page/issues/47)) ([60e9c86](https://github.com/d-o-hub/do-harness-page/commit/60e9c86643634a84348127ec3e695a2b6a970c6c))
* animate nav marker, button arrows, and logo strip reveals ([#80](https://github.com/d-o-hub/do-harness-page/issues/80)) ([ee3c06d](https://github.com/d-o-hub/do-harness-page/commit/ee3c06d9b3915e2e8a70d539df17b3acd9afc6a3))
* CI workflow, JSON-LD, branded 404, security headers; untrack sandbox artifacts ([84b1f56](https://github.com/d-o-hub/do-harness-page/commit/84b1f56c9b66a4ed94536ad39b92c335df27794f))
* dedicated do-harness verify workflow on latest release ([#48](https://github.com/d-o-hub/do-harness-page/issues/48)) ([ebfe741](https://github.com/d-o-hub/do-harness-page/commit/ebfe7414ca2acb6039a916e99e980cc2489b294f))
* FAQ section, expanded e2e coverage, responsive and a11y fixes ([#27](https://github.com/d-o-hub/do-harness-page/issues/27)) ([ddfc2f4](https://github.com/d-o-hub/do-harness-page/commit/ddfc2f4fd9317ef40ffb20606a0c34bfa6aeeb37))
* **hero:** add subtle radial gradient background using signal-tint token ([9b2b9bd](https://github.com/d-o-hub/do-harness-page/commit/9b2b9bdf4f8f3b753e5072b8ffbac442b5664c4a))
* icon set, web manifest, changelog feed, seo sensor, FAQ and scroll-driven motion ([482fa6e](https://github.com/d-o-hub/do-harness-page/commit/482fa6e8d851142535224876253cc163344fb5cf))
* interactive verdict explainer in the thesis section ([#49](https://github.com/d-o-hub/do-harness-page/issues/49)) ([9b615f9](https://github.com/d-o-hub/do-harness-page/commit/9b615f95583dce2da9cbd21f4b2b1edf1187c500))
* label the atom feed and site meta as the website surface ([#57](https://github.com/d-o-hub/do-harness-page/issues/57)) ([20d17ee](https://github.com/d-o-hub/do-harness-page/commit/20d17ee4ac8c2572200d24cee74e95a6f3082449))
* latest run per gate on the verify page ([94af71e](https://github.com/d-o-hub/do-harness-page/commit/94af71e5e794a90e389ff988aa63e048de62f325))
* live install.sh sha256 on the shell install row - the trust loop closes ([68daa8c](https://github.com/d-o-hub/do-harness-page/commit/68daa8c9ca89cdecfe09b8fcec67a4c67ffd4eb7))
* llms.txt, mobile menu focus trap, contrast and forced-colors support ([#29](https://github.com/d-o-hub/do-harness-page/issues/29)) ([6055545](https://github.com/d-o-hub/do-harness-page/commit/605554558eefe22b72b564829c4446654fd3089d))
* metrics dashboard page for pr throughput and gate health ([#51](https://github.com/d-o-hub/do-harness-page/issues/51)) ([2fc7320](https://github.com/d-o-hub/do-harness-page/commit/2fc732075d9fd8e5d9a35e81f61dd0e3e100e935))
* metrics page measures the do-harness repository ([#56](https://github.com/d-o-hub/do-harness-page/issues/56)) ([4377dc8](https://github.com/d-o-hub/do-harness-page/commit/4377dc82a22043a73ae6ad6571c058deae4818eb))
* performance budgets in CI via QA_PERF=1 ([#32](https://github.com/d-o-hub/do-harness-page/issues/32)) ([6b58f08](https://github.com/d-o-hub/do-harness-page/commit/6b58f084b6d805968cc5aec69fa9e78ee4fb88dc))
* polish releases and add scroll progress ([#86](https://github.com/d-o-hub/do-harness-page/issues/86)) ([13a4773](https://github.com/d-o-hub/do-harness-page/commit/13a477320dad9e5f942df9058e81cdaa95b8d1d4))
* pr loop measures from do-harness metrics pr on the metrics page ([#54](https://github.com/d-o-hub/do-harness-page/issues/54)) ([1985632](https://github.com/d-o-hub/do-harness-page/commit/1985632ec529d0cf14e3943b06389cb590fd9f80))
* pr loop trend recorded across deploy pages runs ([#60](https://github.com/d-o-hub/do-harness-page/issues/60)) ([60bac9c](https://github.com/d-o-hub/do-harness-page/commit/60bac9cedf0505d7a644d9bc3b3231b2739f8b24))
* product release feed link plus a repo-target naming gate ([#58](https://github.com/d-o-hub/do-harness-page/issues/58)) ([9c22049](https://github.com/d-o-hub/do-harness-page/commit/9c2204923f239f60ce2f5e8b10c2ba5585e568d7))
* release line in Install section; CHANGELOG; archive one-off scripts ([#16](https://github.com/d-o-hub/do-harness-page/issues/16)) ([9c9568c](https://github.com/d-o-hub/do-harness-page/commit/9c9568c377a79b1b508b1c1579fa9796efd8e9ab))
* schema enrichment, llms-full.txt, AI crawler entries, security.txt ([#30](https://github.com/d-o-hub/do-harness-page/issues/30)) ([5353b09](https://github.com/d-o-hub/do-harness-page/commit/5353b09af58f3a02b2f9e0c66cc3bf4bb26d67dc))
* scrollspy nav, three state theme toggle, on page changelog strip ([#50](https://github.com/d-o-hub/do-harness-page/issues/50)) ([906923b](https://github.com/d-o-hub/do-harness-page/commit/906923b12e47320f4b11c332653616cf295b925a))
* static export target for GitHub Pages ([813c021](https://github.com/d-o-hub/do-harness-page/commit/813c021a65d7252a051890e4e4aa5c6e11bd0745))
* surface upstream do-harness releases in the homepage strip ([#52](https://github.com/d-o-hub/do-harness-page/issues/52)) ([47961ed](https://github.com/d-o-hub/do-harness-page/commit/47961edba46ac4cb5b160cda3f2cb7839a8623fb))
* track the latest do-harness release on the page ([7b13692](https://github.com/d-o-hub/do-harness-page/commit/7b13692340d63e180740c606b3eaa8afb87f8b14))
* track upstream main and redeploy the page within one 15-minute poll cycle ([#36](https://github.com/d-o-hub/do-harness-page/issues/36)) ([ab6e362](https://github.com/d-o-hub/do-harness-page/commit/ab6e362be1159271f7f02079fb3d37874354ff87))
* verdict-tinted compliance cell spans two columns in the bento grid ([#44](https://github.com/d-o-hub/do-harness-page/issues/44)) ([0855ebc](https://github.com/d-o-hub/do-harness-page/commit/0855ebcc69af2abe8a55e0d30ae620b3ade1572e))
* verify page documenting the gates this repo runs ([#53](https://github.com/d-o-hub/do-harness-page/issues/53)) ([9060542](https://github.com/d-o-hub/do-harness-page/commit/906054209471890f6f1b5d5f5a933ab4dc27a5ad))
* windows install row; unify exit code 2 copy with upstream readme ([#46](https://github.com/d-o-hub/do-harness-page/issues/46)) ([26adcbd](https://github.com/d-o-hub/do-harness-page/commit/26adcbd233254d08fbc244c3033508aaac645d6f))
* wire local hook gate to sensor pack; pin CI do-harness to v0.8.0 ([#45](https://github.com/d-o-hub/do-harness-page/issues/45)) ([ff0a138](https://github.com/d-o-hub/do-harness-page/commit/ff0a138f4488a407535412cec105b08444957ae0))


### Bug Fixes

* **a11y:** destructive-ink token for AA contrast on destructive tints ([9137f2e](https://github.com/d-o-hub/do-harness-page/commit/9137f2e15b412a381531ce4d1dd3c60899058a81))
* align page claims with do-harness reality ([463efed](https://github.com/d-o-hub/do-harness-page/commit/463efed81ea70bfef3b90522185e5b875391a769))
* archived Task 18 probe runs again, import path corrected ([#28](https://github.com/d-o-hub/do-harness-page/issues/28)) ([1b3b721](https://github.com/d-o-hub/do-harness-page/commit/1b3b7212fb0f22aff453b3b5ad6ed3ca731c9cef))
* **ci:** bun ecosystem for dependabot, drop unused sharp, react-hooks rule pin ([040c882](https://github.com/d-o-hub/do-harness-page/commit/040c882ad9b959965a74e4b81a7cd6584c476b8b))
* **ci:** retry the do-harness CLI install in the gate ([#75](https://github.com/d-o-hub/do-harness-page/issues/75)) ([061ca8f](https://github.com/d-o-hub/do-harness-page/commit/061ca8fd69e2db06c9caa43670223083b83caf91))
* critique pass - install trust, SSR proof states, exit-code vocabulary, play-once motion, 11px kickers ([0462f5d](https://github.com/d-o-hub/do-harness-page/commit/0462f5d1e373734e28cdc29e54caabc3cc89023b))
* hand Lighthouse a real DevTools port in the perf sensor ([#33](https://github.com/d-o-hub/do-harness-page/issues/33)) ([729a5b5](https://github.com/d-o-hub/do-harness-page/commit/729a5b59a9eabd7f38745af28fefc9cd0b2e3373))
* latest runs shows the most recent completed run per gate ([01f34c8](https://github.com/d-o-hub/do-harness-page/commit/01f34c865b70007378a64f483ac19342a27e5fbc))
* make the port pin non-fatal + worklog task 24 (sandbox green, deploy gateway is the failure) ([ba8a1a2](https://github.com/d-o-hub/do-harness-page/commit/ba8a1a2642ac83fdda446bdbf50c879b919124b0))
* **metrics:** cap PR fetch at 30 items to stay under Next.js cache limit ([#84](https://github.com/d-o-hub/do-harness-page/issues/84)) ([9b2b9bd](https://github.com/d-o-hub/do-harness-page/commit/9b2b9bdf4f8f3b753e5072b8ffbac442b5664c4a))
* move the deploy runtime off :3000 (FORCE_PORT=4000 + Caddyfile pair) - FC EADDRINUSE defense ([b2fac04](https://github.com/d-o-hub/do-harness-page/commit/b2fac041c3e38cfc253e252ed2cdfde04d1d332d))
* nav current-page marker and the metrics-history restore gate ([#76](https://github.com/d-o-hub/do-harness-page/issues/76)) ([35653bd](https://github.com/d-o-hub/do-harness-page/commit/35653bd7931fbaa9373172779c417f5e82bb875a))
* **pages:** serve assets from the c/ prefix to dodge poisoned 404 cache ([25ef96c](https://github.com/d-o-hub/do-harness-page/commit/25ef96cac394b1928139253e622f0a1ea24bdff8))
* perf audit cleanup waits for chromium exit before removing its profile ([#73](https://github.com/d-o-hub/do-harness-page/issues/73)) ([a5f7b04](https://github.com/d-o-hub/do-harness-page/commit/a5f7b04f372642f212df019182ea87a4ed2195e9))
* polish pass - text-pretty on flagged prose, 65ch compliance measure, claim-bearing trust bar, theme-toggle label ([07be341](https://github.com/d-o-hub/do-harness-page/commit/07be3414083ebcc2ff7c55573e7b1377e41194ef))
* pr-loop history on a branch and gh repo scoping in upstream-release ([187214e](https://github.com/d-o-hub/do-harness-page/commit/187214eec4a7fb3cd48078ed5d8ba9cd8142c110))
* publish.sh pkill must match both standalone invocation styles ([1b7bd49](https://github.com/d-o-hub/do-harness-page/commit/1b7bd49852f18c874fd941b4ccfc11c74384ba35))
* **qa:** require the full verification set and an owned, ready preview server ([#72](https://github.com/d-o-hub/do-harness-page/issues/72)) ([#74](https://github.com/d-o-hub/do-harness-page/issues/74)) ([ef78f34](https://github.com/d-o-hub/do-harness-page/commit/ef78f346a8a4020e5312dd98486125a22afa6c39))
* **release:** share CHANGELOG.md with the feed and retry actionlint downloads ([32632cd](https://github.com/d-o-hub/do-harness-page/commit/32632cd7559354bdcbded139d9489e8a3d27b929))
* restore the db:push contract the deploy pipeline requires ([28d2d32](https://github.com/d-o-hub/do-harness-page/commit/28d2d32bfc0965a6e4eea454bc1ed8333881b29d))
* restore typecheck baseline after manifest-pruned node_modules ([4407dbb](https://github.com/d-o-hub/do-harness-page/commit/4407dbb727745437d98c3eb160f8e9214c4b7d77))
* single-source the e2e sweep port from do-harness.toml, scope server cleanup to its own process group ([#22](https://github.com/d-o-hub/do-harness-page/issues/22)) ([93df003](https://github.com/d-o-hub/do-harness-page/commit/93df003673d36369c37344e50560f84231e0e904))
* split pages build/deploy jobs and retry the deploy step ([#35](https://github.com/d-o-hub/do-harness-page/issues/35)) ([7d826ae](https://github.com/d-o-hub/do-harness-page/commit/7d826aeb3549b2054d6655b12174b4fa427c85df))
* subpage home links under the pages basePath plus a full link audit ([#55](https://github.com/d-o-hub/do-harness-page/issues/55)) ([98aa22d](https://github.com/d-o-hub/do-harness-page/commit/98aa22de0fc272791990efdb7bbab2cacae5df4a))
* wait for pages artifact listing before deploy-pages ([#34](https://github.com/d-o-hub/do-harness-page/issues/34)) ([b851b74](https://github.com/d-o-hub/do-harness-page/commit/b851b74c201adb6d4f3ece0f5bb8e11bfec94848))


### Performance Improvements

* optimize pass - remove framer-motion, flow-dot rides transform - page JS -17% (208.7 to 172.5 KB gzip) ([aa55b24](https://github.com/d-o-hub/do-harness-page/commit/aa55b24bb0b852758b6f39fc63c3df70782b1c4b))


### Reverts

* drop the c/ assetPrefix mirror - the 404s were a probe bug ([2c1749d](https://github.com/d-o-hub/do-harness-page/commit/2c1749dbd040b68a322c8e1306baaf365dc22f03))

## [Website updates](https://d-o-hub.github.io/do-harness-page/feed.xml)

### Added

- The Install section now has a stack-aware setup builder for all six language packs (`rust`, `node`, `python`, `go`, `web`, `generic`). It shows the matching `init --language` step, the web pack follow-up, hooks, diagnostics, a local strict verify step, and pinned GitHub Actions or GitLab CI snippets in JSON or JUnit form. The language-pack list now names all six packs, and `llms-full.txt` matches (2026-12-27).

### Changed

- The homepage now uses an editorial "instrument report" layout: a floating glass navigation bar, a ruled-paper hero with the install command above the buttons, numbered section headers, a four-cell compatibility ledger, hairline instrument panels with 12px card corners, an inverted compliance card, ledger-style install rows, and a large typographic footer wordmark. Signal green stays limited to verdict states (2026-12-27).

### Fixed

- The viewport text audit now checks focus-visibility bounds after scrolling
  a tab stop into view, so a tab stop in a shorter side column is not reported
  as offscreen. The e2e flow scrolls the loop diagram into view before
  checking that it advances and checks the CI install URL by parsing its host
  and release path (2026-12-27).

- The three site skills (`site-design`, `site-motion`, `site-verify`) now carry
  YAML frontmatter with `name` and `description`, so clients can catalog them
  from metadata alone per the Agent Skills format. A new
  `scripts/skills-metadata-audit.mjs` sensor validates frontmatter on every
  skill and runs in CI, pre-commit, and pre-push hooks (2026-12-26).

- The local SSR check script now uses the current exit-code copy in its thesis
  and how-it-works assertions, exits nonzero when an assertion fails, and
  compares the `data-install-sha256` marker with the latest release's
  `install.sh.sha256` asset so a stale digest fails locally (2026-12-25).

- The local SSR check script now asserts the release-asset install URL and the
  `data-install-sha256` marker instead of the old raw-main install checksum,
  and the `qa-e2e.sh` missing-CLI hint installs from the latest release asset
  (2026-12-25).

- The home page now carries a `data-install-sha256` marker: the digest from the
  resolved release's `install.sh.sha256` asset, or `unavailable` for the
  degrade row. The Deploy Pages live smoke check and `upstream-release.yml`
  compare that marker with the latest release's asset, so a stale digest or an
  unexpected degrade row fails the deploy or triggers a redeploy (2026-12-25).

- The install section now pins the shell command and its displayed SHA-256 to
  the resolved latest release asset (`releases/download/<tag>/install.sh` and
  its `install.sh.sha256` companion) instead of piping and hashing the mutable
  `main` branch. `llms.txt` and `llms-full.txt` point at the release asset
  too, and a missing asset keeps the explicit "verify after download" row
  (2026-12-25).

- Release pull requests can now receive the required CI check without manual
  approval: the release-please workflow authenticates with the
  `RELEASE_PLEASE_TOKEN` secret when it is set, because GitHub holds the
  workflow runs of a pull request opened with `GITHUB_TOKEN` in
  `action_required`. The job summary names the missing secret, and the deploy
  guide has the setup steps (2026-12-25).

- The branded 404 page's home link now points to `/do-harness-page/` on the
  Pages export instead of `/`, which left the base path and landed on the bare
  github.io root. The export anchor audit now resolves `404.html` links too, and
  the Deploy Pages live smoke check fetches an unknown path and requires the 404
  page with its home link under the base path (2026-12-25).

- The subpage social metadata export test reads meta tags through a top-level
  helper with static regular expressions instead of a closure arrow building a
  `RegExp` from a template string, clearing the two Codacy findings on the
  previous commit (2026-12-24).

- `/metrics` and `/verify` now carry their own Open Graph and Twitter title,
  description, and `og:url` instead of inheriting the homepage values, and the
  Deploy Pages smoke check now requires the exact per-route `og:url`
  (2026-12-24).

- The live `/.well-known/security.txt` now returns 200: `Upload artifact` sets
  `include-hidden-files: true` on `actions/upload-pages-artifact`, which drops
  dot directories by default, so the file had been missing from every Pages
  deploy even though the export test passed (2026-12-24).

- The verify page now lists all three sensor signal sets and both hook sets from
  `do-harness.toml`, documents all seven GitHub Actions workflows, and states the
  median-of-three Lighthouse rule for a route that breaches a perf budget; a new
  test checks the exported page against the TOML file and every workflow file so
  the lists cannot drift (2026-12-23).

- The Lighthouse performance gate no longer fails on one noisy sample:
  when a route breaches a budget, `scripts/perf-audit.mjs` takes two more
  Lighthouse samples and judges the route by the median of the three runs,
  so a one-point score dip on an unchanged page under shared CI runner
  load does not fail the sweep while a real regression still breaches the
  median (2026-12-23).

- Browser audits and keyboard access cover the whole site: `WEB_AUDIT_ROUTES`
  in `do-harness.toml` now names all three routes (`/`, `/metrics`, `/verify`)
  so the viewport, accessibility, console, and performance sensors audit every
  page, `scripts/qa-e2e.sh` reads that list from the same table, and both
  subpages gained the home page's skip link. The `/verify` workflow card link
  and the wrapped command line were also fixed so the audit passes on the
  subpages, and the export test plus the e2e flow suite pin the skip link on
  every page (2026-12-22).

- Dependabot auto-merge: both jobs now request `contents: write`, which
  `gh pr merge --auto` needs (with only `pull-requests: write` it failed
  with "Resource not accessible by integration"). The sweep now sets
  `GH_REPO` instead of failing on a missing git checkout, exits nonzero
  when a PR cannot be armed or refreshed instead of hiding the error, and
  also runs on every push to `main` instead of waiting on the delayed
  schedule. PRs that are already mergeable squash-merge directly
  (2026-12-21).

- Dependabot auto-merge sweep: waits for GitHub to finish recomputing
  mergeability after a push to `main` (mergeStateStatus `UNKNOWN`) before
  deciding a PR is `BEHIND` (2026-12-21).

- Dependabot auto-merge sweep: refreshes a PR that is behind by closing
  and reopening it, which makes Dependabot rebuild the branch on the
  latest `main` (its push then runs CI, CodeQL, and the arm job), and
  re-arms auto-merge after the reopen. A `@dependabot rebase` comment
  cannot do this from Actions: the author is github-actions[bot], and
  Dependabot refuses it with "only users with push access can use that
  command" (2026-12-21).

### Added

- The Deploy Pages smoke check now also fetches the discovery files
  (`security.txt`, `robots.txt`, `sitemap.xml`, `feed.xml`, `llms.txt`,
  `llms-full.txt`, `manifest.webmanifest`, `og.png`), checks their content
  markers and types, and compares the new `build-sha` page marker with
  `GITHUB_SHA` so a stale deploy cannot pass (2026-12-24).

- Deploy Pages now runs a post-deploy smoke check over the live `/`, `/metrics`,
  and `/verify` pages: it retries while GitHub Pages catches up, then fails
  unless each page returns 200 with its route markers, its canonical URL, and
  `og:url`, `og:image`, and `twitter:image` on the Pages origin (2026-12-23).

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
  (package.json version, v-prefixed tag, GitHub Release) by merging a reviewed release pull request, and a PR-title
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
