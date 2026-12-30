# do-harness-page

The website for [do-harness](https://github.com/d-o-hub/do-harness),
published at <https://d-o-hub.github.io/do-harness-page/>.

do-harness is a compiled agent-execution harness CLI: feedforward guides
shape what the agent writes, feedback sensors verify what shipped, and a
workspace answers "done?" with an exit code. This repository holds that
CLI's marketing site: one page, no CMS, no database, no server state. At
build time the page fetches the star count, the latest release tag, and
the resolved release's install.sh.sha256 asset, and degrades silently to
versionless or unhashed wording when a fetch fails.

## Stack

- Next.js 16 (App Router, Turbopack, standalone output) and Tailwind v4
- OKLCH design tokens in `src/app/globals.css`, documented in `DESIGN.md`
- Bun for install, scripts, and tests
- Static export to GitHub Pages on every push to `main`
  (`.github/workflows/deploy-pages.yml`)

## Commands

| Command | Purpose |
| --- | --- |
| `bun install` | Install dependencies |
| `bun run dev` | Dev server on :3000 |
| `bun run build` | Production build (standalone) |
| `bun run start` | Run the standalone production server |
| `bun run lint` | ESLint, must exit with zero warnings |
| `bunx tsc --noEmit` | Typecheck, must exit with zero errors |
| `bun run build:pages` | Static export into `out/` |
| `bun run qa:e2e` | Build, boot the server, run the full verification set strict |
| `do-harness hook install` | One-time local setup: write the managed pre-commit/pre-push git hooks (see `do-harness.toml [hooks]`) |

## Working in this repo

[`AGENTS.md`](AGENTS.md) is the operating contract: repository map, hard
rules (facts, copy, tokens, motion, accessibility), and the definition
of done. Read it before changing anything. Finished tasks append an
entry to `worklog.md`. `PRODUCT.md` and `DESIGN.md` are the product and
design records; keep both in sync with the page.

## Deploy

- GitHub Pages: automatic on every push to `main`; `DEPLOY.md` holds the
  checklist and the post-deploy verification.
- Releases: `.github/workflows/auto-release.yml` follows the do-harness
  repository's release train. After a green `do-harness verify` run on
  `main`, it derives the next version from merged conventional PR titles
  with `do-harness release next`, opens a reviewed release pull request
  on `release/v<version>` that bumps `package.json`, and a maintainer
  approves the held runs and merges it. Pushing the matching `v<version>`
  tag runs `.github/workflows/release.yml` and publishes the GitHub
  Release with generated notes. No release token secret is needed.
  `CHANGELOG.md` stays the hand-curated record; dated site updates under
  Website updates supply the Atom feed. See [DEPLOY.md](DEPLOY.md)
  section 6.
- Standalone server: `bun run build && bun run start`. Works on any
  Node 18+ runtime; bun is not required to serve.

## Never archive this repository

This repo hosts the CLI's live website. Archiving disables GitHub
Actions, which stops CI and freezes the published site at its last
build. Cleanup of stray branches, issues, and pull requests is fine;
archiving the repository is not.

## License

[MIT](LICENSE).
