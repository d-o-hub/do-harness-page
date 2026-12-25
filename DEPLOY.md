# Deploy checklist — do-harness landing page

Everything environment-specific is driven by one variable. No code
changes are needed between environments.

## 1. Set the site URL

```
NEXT_PUBLIC_SITE_URL=https://<production-origin>
```

This single variable drives, at build/run time:

| Consumer | File | What it produces |
| --- | --- | --- |
| `metadataBase` | `src/app/layout.tsx` | Absolute `og:image` / `twitter:image` URLs and the canonical link |
| Sitemap | `src/app/sitemap.ts` | `<loc>` in `/sitemap.xml` |
| Robots | `src/app/robots.ts` | `Sitemap:` line in `/robots.txt` |

Unset, everything falls back to `http://localhost:3000` — fine for
dev, wrong for production shares.

## 2. Build and run

Output mode is `standalone` (`next.config.ts`), so the build produces
a self-contained server:

```sh
bun run build      # next build + copies .next/static and public/ into .next/standalone/
bun run start      # NODE_ENV=production bun .next/standalone/server.js
```

`FORCE_PORT` selects the listen port (default 4000 — chosen because the
deploy runtime environment may already hold :3000 with its own agent;
the repo Caddyfile upstream matches). `scripts/publish.sh` and
`bun run start` set `FORCE_PORT=3000` for the sandbox front proxy,
which is hardwired to that port. Any Node 18+ runtime
or container can run `.next/standalone/server.js` directly — no bun
requirement at runtime, `bunx next start` also works.

## 3. GitHub Pages (static export, no server)

GitHub Pages serves files only, so this target builds with
`output: "export"` instead of `standalone`. The switch is
environment-driven in `next.config.ts` (`PAGES_EXPORT=1`), which also
pins `basePath: /do-harness-page` (Pages serves from a repo subpath)
and drops the `headers()` block (Pages cannot set custom headers).

```sh
bun run build:pages   # static export into out/ (NEXT_PUBLIC_SITE_URL
                      # defaults to https://d-o-hub.github.io/do-harness-page)
```

Publishing is handled by `.github/workflows/deploy-pages.yml`: every
push to main runs `build:pages`, uploads `out/` as a Pages artifact,
and publishes it atomically through `actions/deploy-pages`. The Pages
source is "GitHub Actions" (`build_type: workflow` in the Pages API);
there is no deploy branch. A manual redeploy is a `workflow_dispatch`
of that workflow, and `upstream-release.yml` dispatches it on a 15
minute schedule whenever the rendered release tag, the installer
checksum marker, or the rendered upstream main commit lags what the
GitHub API reports. The Deploy Pages live smoke check compares the
home page's `data-install-sha256` marker with the latest release's
`install.sh.sha256` asset, or with the explicit `unavailable` degrade
marker when that release carries no installer assets, so a stale
digest or an unexpected degrade row fails the deploy.
The export includes a `.nojekyll` so the `_next/` tree is served
untouched.

Export-mode differences to know about:

- The page is fully prerendered at build time — the star count and the
  install-script checksum are frozen at the moment of the build; they
  refresh on the next `build:pages` run, not hourly.
- `src/app/api/route.ts` is exported as a static file; the route is a
  dead scaffold, nothing on the page calls it.
- Metadata (canonical, og:image, sitemap, robots) resolves against the
  Pages origin through the same `NEXT_PUBLIC_SITE_URL` variable — the
  robots sitemap join is subpath-safe (`/do-harness-page/sitemap.xml`).
- The platform deploy (`standalone`) and this target are independent;
  building one never disturbs the other.

## 4. What the page needs at runtime

- `/` is statically prerendered and revalidates every hour (it fetch
  the GitHub star count; on API failure it silently renders without
  stars — no token required).
- Static assets: `/og.png` (1200×630, ~88 KB), `/logo.svg`,
  `/icon.svg`, `/robots.txt`, `/sitemap.xml`.
- No database, no secrets, no server-side state.

## 5. Post-deploy verification (2 minutes)

```sh
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" https://<origin>/og.png        # 200 image/png
curl -s https://<origin>/ | rg 'og:image|canonical|data-install-sha256'                 # absolute prod URLs and release checksum marker
curl -s https://<origin>/robots.txt                                                     # Sitemap: https://<origin>/sitemap.xml
curl -s https://<origin>/sitemap.xml | rg '<loc>'                                       # https://<origin>
curl -sI https://<origin>/ | rg 'X-Content-Type|Referrer-Policy|X-Frame'                # security headers (next.config.ts, standalone only)
```

Then paste the URL into the Twitter/Slack/LinkedIn composer once and
confirm the card renders the OG image.

## 6. Release pull request checks

Release-please opens its release pull request with `GITHUB_TOKEN` when the
`RELEASE_PLEASE_TOKEN` repository secret is absent. That makes the pull
request author `github-actions[bot]`, and GitHub holds its `pull_request`
workflow runs in `action_required` until a user with write access approves
them, so the required CI check never reports and auto-merge waits.

Add a fine-grained personal access token as the `RELEASE_PLEASE_TOKEN`
repository secret to skip the approval gate:

1. Create a fine-grained token limited to `d-o-hub/do-harness-page` with
   read and write access to Contents, Pull requests, and Issues.
2. Save it under Settings, Secrets and variables, Actions as
   `RELEASE_PLEASE_TOKEN`.
3. The next push to `main` runs release-please as the token owner; its
   pull request and updates start CI, do-harness verify, and PR title on
   their own.

Until the secret is set, approve the held runs from the release pull
request's Checks tab. The release-please job summary repeats this note
with the secret name.
