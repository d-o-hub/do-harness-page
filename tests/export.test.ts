/// <reference types="bun-types" />
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";

/* Smoke gate over the static export in out/ (produced by
   `bun run build:pages`). These checks verify the artifact GitHub Pages
   serves, not the source: basePath-pinned asset URLs, SEO files, the
   branded 404, and the fail-closed data-release-version marker. Without
   the artifact (local runs that never built pages) the suite skips. */

const hasExport = existsSync("out/index.html");

const PAGES_ORIGIN = "https://d-o-hub.github.io/do-harness-page";

function readOut(path: string): string {
  return readFileSync(`out/${path}`, "utf8");
}

(hasExport ? describe : describe.skip)("static export", () => {
  test("index.html exists and is branded", () => {
    const html = readOut("index.html");
    expect(html).toContain("do-harness");
    expect(html).toContain('href="/do-harness-page/_next/');
  });

  test("index.html leaks no localhost URLs", () => {
    const html = readOut("index.html");
    expect(html).not.toContain("http://localhost:3000");
  });

  test("data-release-version marker, when rendered, is a version tag", () => {
    const html = readOut("index.html");
    const match = html.match(/data-release-version="([^"]*)"/);
    if (!match) return;
    expect(match[1]).toMatch(/^v\d+\.\d+\.\d+/);
    expect(html).toContain("Latest release:");
    expect(html).toContain(`releases/tag/${match[1]}`);
  });

  test("robots.txt carries the Sitemap line", () => {
    const robots = readOut("robots.txt");
    expect(robots).toContain(`Sitemap: ${PAGES_ORIGIN}/sitemap.xml`);
  });

  test("llms.txt ships with the repo and install links", () => {
    const llms = readOut("llms.txt");
    expect(llms).toContain("# do-harness");
    expect(llms).toContain("https://github.com/d-o-hub/do-harness");
    expect(llms).toContain("npx do-harness init");
    expect(llms).toContain("llms-full.txt");
  });

  test("llms-full.txt ships the expanded agent text", () => {
    const full = readOut("llms-full.txt");
    expect(full).toContain("# do-harness");
    expect(full).toContain("npx do-harness init");
    expect(full).toContain("2 VACUOUS");
    expect(full).toContain("agent_state.db");
    expect(full).toContain("NIST AI RMF 1.0");
  });

  test("security.txt is published under .well-known", () => {
    const security = readOut(".well-known/security.txt");
    expect(security).toContain(
      "Contact: https://github.com/d-o-hub/do-harness/security/advisories/new",
    );
    expect(security).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T/m);
  });

  test("sitemap.xml lists the canonical page URL", () => {
    const sitemap = readOut("sitemap.xml");
    expect(sitemap).toContain(`<loc>${PAGES_ORIGIN}</loc>`);
  });

  test("branded 404.html exists", () => {
    const notFound = readOut("404.html");
    expect(notFound).toContain("do-harness");
  });
});
