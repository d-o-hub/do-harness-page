/// <reference types="bun-types" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

const META_TAG_PATTERN = /<meta\b[^>]*?>/g;
const META_NAME_PATTERN = /\b(?:property|name)="([^"]+)"/;
const META_CONTENT_PATTERN = /\bcontent="([^"]*)"/;

function metaContent(html: string, key: string): string | undefined {
  for (const match of html.matchAll(META_TAG_PATTERN)) {
    const [tag] = match;
    const name = tag.match(META_NAME_PATTERN)?.[1];
    if (name === key) {
      return tag.match(META_CONTENT_PATTERN)?.[1];
    }
  }
  return undefined;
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

  test("install command, checksum, and marker pin the resolved release asset", () => {
    const html = readOut("index.html");
    expect(html).not.toContain(
      "raw.githubusercontent.com/d-o-hub/do-harness/main/scripts/install.sh",
    );
    const marker = html.match(/\bdata-install-sha256="([^"]*)"/)?.[1];
    expect(marker).toBeDefined();
    const version = html.match(/data-release-version="([^"]*)"/)?.[1];
    if (!version) {
      expect(marker).toBe("unavailable");
      expect(html).toContain("sha256 unavailable");
      return;
    }
    const releaseBase = `https://github.com/d-o-hub/do-harness/releases/download/${version}`;
    if (!html.includes(`${releaseBase}/install.sh`)) {
      // A release without installer assets links the releases page and shows
      // the explicit degrade row instead of a broken asset URL.
      expect(marker).toBe("unavailable");
      expect(html).toContain("Open the releases page");
      expect(html).toContain("sha256 unavailable");
      return;
    }
    expect(html).toContain(`${releaseBase}/install.sh | sh`);
    expect(html).toContain(`href="${releaseBase}/install.sh"`);
    const digest = html.match(
      /<code[^>]*data-copy-text[^>]*>([0-9a-f]{64})<\/code>/,
    )?.[1];
    if (digest) {
      expect(digest).toMatch(/^[0-9a-f]{64}$/);
      expect(marker).toBe(digest);
    } else {
      expect(marker).toBe("unavailable");
      expect(html).toContain("sha256 unavailable");
    }
  });

  test("data-upstream-commit marker, when rendered, is a 40-hex SHA", () => {
    const html = readOut("index.html");
    const match = html.match(/data-upstream-commit="([^"]*)"/);
    if (!match) return;
    expect(match[1]).toMatch(/^[0-9a-f]{40}$/);
    expect(html).toContain("Latest main:");
    expect(html).toContain(`commit/${match[1]}`);
  });

  test("build-sha marker matches the build commit on every page when set", () => {
    const expected = process.env.BUILD_SHA ?? process.env.GITHUB_SHA;
    if (!expected || !/^[0-9a-f]{40}$/.test(expected)) return;
    for (const page of ["index.html", "metrics.html", "verify.html"]) {
      const tag = readOut(page).match(/<meta[^>]*\bname="build-sha"[^>]*>/)?.[0];
      const value = tag?.match(/\bcontent="([^"]*)"/)?.[1];
      expect(value).toBe(expected);
    }
  });

  test("verdict explainer ships with the interactive fixture", () => {
    const html = readOut("index.html");
    expect(html).toContain("Toggle sensors, read the verdict");
    expect(html).toContain("Reset the fixture");
    expect(html).toContain("a vacuous pass, not evidence");
  });

  test("pack list names all six packs with adoption links", () => {
    const html = readOut("index.html");
    for (const pack of ["rust", "node", "python", "go", "web", "generic"]) {
      expect(html).toContain(`data-pack-link="${pack}"`);
    }
    expect(html).toContain("docs/adoption.md#python");
    expect(html).toContain("docs/adoption.md#go");
  });

  test("setup builder ships all six packs and CI choices", () => {
    const html = readOut("index.html");
    expect(html).toContain("data-setup-builder");
    expect(html).toContain("Set up your repo");
    const packInputs = [
      ...html.matchAll(/<input[^>]*name="setup-pack"[^>]*>/g),
    ].map((match) => match[0].match(/\bvalue="([^"]+)"/)?.[1]);
    expect(packInputs).toEqual(["rust", "node", "python", "go", "web", "generic"]);
    expect(html).toContain("do-harness init --language rust");
    expect(html).toContain("GitHub Actions");
    expect(html).toContain("GitLab CI");
    expect(html).toContain("JUnit");
    expect(html).toContain("data-ci-builder");
  });

  test("upstream releases strip surfaces do-harness features", () => {
    const html = readOut("index.html");
    if (!html.includes("All releases")) return;
    expect(html).toContain('href="https://github.com/d-o-hub/do-harness/releases"');
    expect(html).toContain("new in do-harness");
    expect(html).toMatch(/releases\/tag\/v\d+\.\d+\.\d+/);
    expect(html).toMatch(/<time [dD]ate[Tt]ime="\d{4}-\d{2}-\d{2}T/);
  });

  test("verify page documents the gates this repo runs", () => {
    const html = readOut("verify.html");
    expect(html).toContain("How this site is verified");
    for (const gate of ["ci.yml", "verify.yml", "deploy-pages.yml"]) {
      expect(html).toContain(gate);
    }
    expect(html).toContain("Latest runs");
    expect(html).toContain("fetched at build time");
    expect(html).toContain("most recent completed run");
    // The section fetches completed runs only, so a build renders a
    // conclusion per gate or the explicit unavailable state.
    expect(html).toMatch(/(>green<|>failed<|unavailable at build time)/);
    if (!html.includes("unavailable at build time")) {
      expect(html).toContain("UTC");
    }
    for (const sensor of [
      "web-ui-tests",
      "viewport-ux",
      "a11y",
      "console",
      "e2e",
      "lint",
      "typecheck",
      "test",
    ]) {
      expect(html).toContain(sensor);
    }
    expect(html).toContain('href="https://github.com/d-o-hub/do-harness-page/blob/main/.github/workflows/ci.yml"');
    expect(readOut("index.html")).toContain('href="verify"');
  });

  test("every anchor resolves under the github pages layout", () => {
    /* A browser serves these pages extensionless under the basePath, so
       relative hrefs resolve against /do-harness-page/ (the directory of
       /do-harness-page/metrics), never against the file path. A ../ from
       a subpage escapes to the bare github.io root and 404s. Pages serves
       404.html for unknown paths at any depth, so its home link must
       carry the basePath. This audit resolves every anchor the way that
       browser does and requires the target to exist in the exported
       artifact. */
    const prefix = "/do-harness-page";
    const artifacts = new Set(
      readdirSync("out", { recursive: true }).map((p) => `${p}`),
    );
    const exists = (pathname: string) => {
      if (pathname === prefix || pathname === `${prefix}/`) return true;
      const rel = pathname.slice(prefix.length + 1).replace(/\/$/, "");
      return artifacts.has(rel) || artifacts.has(`${rel}.html`);
    };
    const broken: string[] = [];
    for (const page of [
      "index.html",
      "metrics.html",
      "verify.html",
      "404.html",
    ]) {
      for (const match of readOut(page).matchAll(/<a\s[^>]*href="([^"]+)"/g)) {
        const href = match[1];
        if (href.startsWith("#") || href.startsWith("mailto:")) continue;
        const resolved = new URL(href, `${PAGES_ORIGIN}/`);
        if (resolved.origin !== "https://d-o-hub.github.io") {
          expect(resolved.protocol).toBe("https:");
          continue;
        }
        if (
          resolved.pathname !== prefix &&
          !resolved.pathname.startsWith(`${prefix}/`)
        ) {
          broken.push(
            `${page}: ${href} escapes the basePath (${resolved.pathname})`,
          );
        } else if (!exists(resolved.pathname)) {
          broken.push(
            `${page}: ${href} -> ${resolved.pathname} missing from out/`,
          );
        }
      }
    }
    expect(broken).toEqual([]);
  });

  test("robots.txt carries the Sitemap line", () => {
    const robots = readOut("robots.txt");
    expect(robots).toContain(`Sitemap: ${PAGES_ORIGIN}/sitemap.xml`);
  });

  test("metrics page ships with the build snapshot structure", () => {
    const html = readOut("metrics.html");
    expect(html).toContain("Pull request throughput");
    expect(html).toContain("Deployments and gates");
    expect(html).toContain("Snapshot taken");
    expect(html).not.toContain("http://localhost:3000");
    expect(html).toContain("d-o-hub/do-harness<!-- -->");
    for (const gate of [">verify<", ">release<", ">semver<"]) {
      expect(html).toContain(gate);
    }
    expect(readOut("index.html")).toContain('href="metrics"');
  });

  test("pr loop measures ship the harness snapshot or degrade explicitly", () => {
    const html = readOut("metrics.html");
    expect(html).toContain("PR loop measures");
    const command = "do-harness metrics pr --repo d-o-hub/do-harness --format json";
    expect(html).toContain(command);
    expect(readOut("verify.html")).toContain(command);
    for (const label of [
      "Green heads",
      "Pushes per green",
      "Time to green, p50",
      "Cancelled runs",
    ]) {
      expect(html).toContain(label);
    }
    if (html.includes("metrics pr did not run before this build")) {
      expect(html).toContain("unavailable");
      return;
    }
    expect(html).toContain("PR loop measures from");
  });

  test("pr loop trend ships the recorded history", () => {
    const html = readOut("metrics.html");
    expect(html).toContain("PR loop trend");
    expect(html).toContain("metrics-history");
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
    expect(full).toContain("every selected sensor was unrunnable");
    expect(full).not.toContain("2 VACUOUS");
    expect(full).toContain("agent_state.db");
    expect(full).toContain("NIST AI RMF 1.0");
    expect(full).toContain("Language packs: rust, node, python, go, web, generic.");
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

  test("every page ships a skip link to main", () => {
    for (const page of ["index.html", "metrics.html", "verify.html"]) {
      const html = readOut(page);
      expect(html).toContain('href="#main"');
      expect(html).toContain("Skip to content");
      expect(html).toContain('id="main"');
    }
  });

  test("branded 404.html exists and links home under the base path", () => {
    const notFound = readOut("404.html");
    expect(notFound).toContain("do-harness");
    expect(notFound).toContain('href="/do-harness-page/"');
  });

  test("web manifest ships with relative urls and the icon set", () => {
    const manifest = JSON.parse(readOut("manifest.webmanifest")) as {
      name?: unknown;
      start_url?: unknown;
      icons?: Array<{ src?: unknown; purpose?: unknown }>;
    };
    expect(manifest.name).toContain("do-harness");
    expect(manifest.start_url).toBe(".");
    expect(manifest.icons?.length).toBeGreaterThanOrEqual(3);
    expect(manifest.icons?.some((i) => i.purpose === "maskable")).toBe(true);
    expect(readOut("index.html")).toContain('rel="manifest"');
  });

  test("platform icons ship as committed pngs", () => {
    expect(existsSync("out/icon-192.png")).toBe(true);
    expect(existsSync("out/icon-512.png")).toBe(true);
    expect(existsSync("out/maskable-512.png")).toBe(true);
    expect(existsSync("out/apple-icon.png")).toBe(true);
  });

  test("json-ld blocks parse and carry the page schemas", () => {
    const html = readOut("index.html");
    const blocks = [
      ...html.matchAll(
        /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
      ),
    ].map((m) => JSON.parse(m[1]) as { "@type"?: string });
    expect(blocks.some((o) => o["@type"] === "SoftwareApplication")).toBe(true);
    expect(blocks.some((o) => o["@type"] === "FAQPage")).toBe(true);
  });

  test("social metadata carries dimensions and the twitter image alt", () => {
    const html = readOut("index.html");
    expect(html).toContain('<meta property="og:image:width" content="1200"');
    expect(html).toContain('<meta property="og:image:height" content="630"');
    expect(html).toMatch(/<meta name="twitter:image:alt" content="[^"]+"/);
    expect(html).toContain('<link rel="canonical"');
    expect(html).toContain(`<meta property="og:url" content="${PAGES_ORIGIN}/"/>`);
  });

  test("subpages carry their own social metadata", () => {
    const pages = [
      {
        file: "metrics.html",
        title: "Metrics",
        description:
          "Pull request throughput and gate health for the do-harness repository, computed from the GitHub API at build time.",
        url: `${PAGES_ORIGIN}/metrics`,
      },
      {
        file: "verify.html",
        title: "How this site is verified",
        description:
          "The gates this repository runs on every change: CI checks, the do-harness verification sweep, and the Pages deploy, plus five supporting workflows, the sensor sets in do-harness.toml, and the most recent completed run per gate.",
        url: `${PAGES_ORIGIN}/verify`,
      },
    ];
    for (const page of pages) {
      const html = readOut(page.file);
      expect(metaContent(html, "og:title")).toBe(page.title);
      expect(metaContent(html, "twitter:title")).toBe(page.title);
      expect(metaContent(html, "og:description")).toBe(page.description);
      expect(metaContent(html, "twitter:description")).toBe(page.description);
      expect(metaContent(html, "og:url")).toBe(page.url);
      expect(metaContent(html, "og:image")).toBe(`${PAGES_ORIGIN}/og.png`);
      expect(metaContent(html, "twitter:image")).toBe(`${PAGES_ORIGIN}/og.png`);
      expect(metaContent(html, "twitter:card")).toBe("summary_large_image");
    }
  });

  test("atom changelog feed ships with the live-origin self link", () => {
    const feed = readOut("feed.xml");
    expect(feed).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
    expect(feed).toContain("<entry>");
    expect(feed).toContain(`href="${PAGES_ORIGIN}/feed.xml"`);
    expect(feed).toContain("<title>do-harness website changelog</title>");
    expect(feed).not.toContain("<title>do-harness changelog</title>");
    expect(feed).not.toContain("localhost");
  });

  test("every in-page anchor link has a target id", () => {
    const html = readOut("index.html");
    const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
    const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(ids.has(href)).toBe(true);
  });
});
