# Changelog

User-visible changes to the site. Engineering history lives in
worklog.md. The site deploys continuously to GitHub Pages on every push
to main; there are no site release tags.

## Unreleased

### Added

- Release line in the Install section linking the latest do-harness
  release tag resolved at build time (2026-11-28).
- Export smoke tests in CI: `bun test` verifies the static export in
  `out/` (basePath URLs, robots, sitemap, branded 404, release marker
  format) (2026-11-28).
- actionlint check on the workflow YAMLs in CI (2026-11-28).
- MIT LICENSE and SECURITY.md (2026-11-28).

### Changed

- Mono annotation in the how-it-works footer raised from 11px to 12px
  (2026-11-27).
- Static export reduced from 1.7 MB to 1.3 MB by removing unused
  scaffold, Prisma, and dead assets (2026-11-27).

### Fixed

- Destructive text on its own tint now passes WCAG AA in both themes
  through the new --destructive-ink token (2026-11-27).
