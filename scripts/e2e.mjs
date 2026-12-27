#!/usr/bin/env node
// scripts/e2e.mjs — flow-level end-to-end suite for the built site.
//
// Playwright drives the real production bundle through the user flows the
// section diagrams only illustrate: navigation, theme switch and persistence,
// mobile menu, copy to clipboard, the branded 404, the overflow matrix
// (1440 / 1024 / 768 / 390 / 320), and the visibility-gated animations —
// including a prefers-reduced-motion pass that asserts the loop diagrams
// stay static. The suite follows the web pack's SKIP policy: with no server
// reachable at E2E_BASE_URL it prints "SKIP:" and exits 0 (verify reports
// WARN; --strict promotes it), and any failed assertion exits 1 with the
// failure printed. E2E_BROWSERS is a comma-separated browser list
// (default "chromium"); every listed browser runs the full flow suite.

import { createRequire } from "node:module";
import { strict as assert } from "node:assert";

const base = process.env.E2E_BASE_URL ?? process.env.WEB_AUDIT_BASE_URL ?? "http://127.0.0.1:3000";
const browserNames = (process.env.E2E_BROWSERS ?? "chromium")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require("playwright");
} catch {
  console.log("SKIP: playwright is not installed in this workspace");
  process.exit(0);
}

async function serverUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

if (!(await serverUp(base))) {
  console.log(`SKIP: no server at ${base} (build first, then point E2E_BASE_URL at it)`);
  process.exit(0);
}

const failures = [];
const check = (name, fn) =>
  fn()
    .then(() => console.log(`ok   ${name}`))
    .catch((e) => {
      failures.push(`${name}: ${e.message}`);
      console.log(`FAIL ${name}: ${e.message}`);
    });

async function runSuite(browserName) {
  const browser = await playwright[browserName].launch();
  try {
    const consoleErrors = [];
    const onPage = { url: base };
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      /* The intentional 404 navigation logs its own resource error; the
         status is asserted separately, so that line is not noise. */
      if (m.text().includes("Failed to load resource") && onPage.url.endsWith("/nope")) return;
      consoleErrors.push(`console: ${m.text()}`);
    });
    page.on("framenavigated", (f) => {
      if (f === page.mainFrame()) onPage.url = f.url();
    });

    await page.goto(base, { waitUntil: "networkidle" });

    await check(`${browserName}: hero renders the proven claim`, async () => {
      const h1 = await page.locator("h1").first().textContent();
      assert.ok(h1 && h1.includes("prove"), `h1 was ${h1}`);
    });

    await check(`${browserName}: all sections are present`, async () => {
      for (const id of ["how", "install", "compliance", "faq"]) {
        const count = await page.locator(`#${id}`).count();
        assert.equal(count, 1, `#${id} count ${count}`);
      }
    });

    await check(`${browserName}: nav anchor scrolls to how-it-works`, async () => {
      await page.getByRole("link", { name: "How it works" }).first().click();
      await page.waitForTimeout(400);
      const hash = new URL(page.url()).hash;
      assert.equal(hash, "#how", `hash was ${hash}`);
    });

    await check(`${browserName}: theme toggle cycles to dark and survives reload`, async () => {
      const toggle = page.locator("header").getByRole("button", { name: /theme/i });
      await toggle.click();
      assert.ok(await page.evaluate(() => !document.documentElement.classList.contains("dark")), "html.dark set after first toggle (expected light)");
      await toggle.click();
      assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark")), "html.dark missing after second toggle");
      await page.reload({ waitUntil: "networkidle" });
      assert.ok(
        await page.evaluate(() => document.documentElement.classList.contains("dark")),
        "html.dark lost after reload (theme not persisted)",
      );
      await toggle.click();
      assert.ok(await page.evaluate(() => !document.documentElement.classList.contains("dark")), "html.dark still set after third toggle (expected system)");
    });

    if (browserName === "chromium") {
      /* Playwright cannot grant clipboard permissions outside Chromium, so
         the read-back assertion runs there only; the button still fires on
         the other engines and its write path is exercised by the click. */
      await check(`${browserName}: copy button writes the install command`, async () => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        const row = page.locator("[data-copy-row]").first();
        await row.scrollIntoViewIfNeeded();
        await row.getByRole("button").first().click();
        const text = await page.evaluate(() => navigator.clipboard.readText());
        const expected = await row.locator("[data-copy-text]").textContent();
        assert.equal(text, expected.trim(), `clipboard was ${text}`);
      });
    }

    await check(`${browserName}: setup builder switches packs and CI snippets`, async () => {
      await page.locator("#install").scrollIntoViewIfNeeded();
      for (const pack of ["rust", "node", "python", "go", "web", "generic"]) {
        await page.locator(`label:has(input[name="setup-pack"][value="${pack}"])`).click();
        const steps = page.locator("[data-setup-steps]", { hasText: `do-harness init --language ${pack}` });
        await steps.waitFor();
        if (pack === "web") {
          assert.ok((await steps.textContent())?.includes("do-harness setup web"), "web setup step missing");
        }
        if (pack === "generic") {
          const builderText = await page.locator("[data-setup-builder]").textContent();
          assert.ok(builderText?.includes("VACUOUS"), "generic VACUOUS warning missing");
        }
      }

      if ((await page.locator("[data-ci-snippet]").count()) === 0) {
        const ciText = await page.locator("[data-ci-builder]").textContent();
        assert.ok(ciText?.includes("No release installer asset"), "CI builder has no snippet and no degraded notice");
        return;
      }

      for (const [provider, format, marker] of [
        ["github", "json", "run: do-harness verify --set verification --format json --strict"],
        ["github", "junit", "actions/upload-artifact@v4"],
        ["gitlab", "json", "verify:\n  script:"],
        ["gitlab", "junit", "junit: junit.xml"],
      ]) {
        await page.locator(`label:has(input[name="setup-ci-provider"][value="${provider}"])`).click();
        await page.locator(`label:has(input[name="setup-ci-format"][value="${format}"])`).click();
        const snippet = page.locator(`[data-ci-snippet="${provider}:${format}"]`);
        await snippet.waitFor();
        const text = (await snippet.textContent()) ?? "";
        assert.ok(text.includes(marker), `${provider} ${format} missing ${marker}`);
        assert.ok(text.includes(`--format ${format}`), `${provider} ${format} verify flag missing`);
        const assetUrl = text.match(/https:\/\/\S+/)?.[0];
        assert.ok(assetUrl, `${provider} ${format} has no install URL`);
        const asset = new URL(assetUrl);
        assert.equal(asset.hostname, "github.com", `${provider} ${format} install URL host`);
        assert.ok(
          asset.pathname.startsWith("/d-o-hub/do-harness/releases/download/") &&
            text.includes("--version"),
          `${provider} ${format} is not pinned to a release asset`,
        );
      }
    });

    await check(`${browserName}: no horizontal overflow at 1440 / 1024 / 768 / 390 / 320`, async () => {
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(300);
        const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
        assert.equal(sw, iw, `at ${width}px: scrollWidth ${sw} vs innerWidth ${iw}`);
      }
    });

    await check(`${browserName}: mobile menu opens, links navigate, escape closes`, async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      const button = page.getByRole("button", { name: "Open menu" });
      await button.click();
      const menu = page.locator("#mobile-nav");
      assert.ok(await menu.isVisible(), "menu not visible after open");
      await page.evaluate(() => {
        const els = document.querySelector("header").querySelectorAll("a[href], button:not([disabled])");
        els[els.length - 1].focus();
      });
      await page.keyboard.press("Tab");
      assert.ok(
        await page.evaluate(() => !!document.activeElement.closest("header")),
        "Tab from the last header element escaped the menu trap",
      );
      await page.keyboard.press("Escape");
      assert.equal(await menu.count() === 0 || !(await menu.isVisible()), true, "menu still visible after Escape");
      assert.ok(await page.getByRole("button", { name: "Open menu" }).isVisible(), "focus did not return to the menu button");
    });

    await check(`${browserName}: visibility-gated animations advance when in view`, async () => {
      await page.setViewportSize({ width: 1440, height: 900 });
      // Bring the loop diagram back on screen: earlier steps leave the page
      // scrolled into Install, where the visibility gate stops the clock.
      await page.locator('[aria-pressed]').first().scrollIntoViewIfNeeded();
      /* Poll instead of sleeping a fixed time: the clock starts when the
         visibility gate reports the diagram back in view, which can land
         a frame or more after the scroll. */
      await page.waitForFunction(
        () => document.querySelector('[aria-pressed="true"]') !== null,
        null,
        { timeout: 6000 },
      );
      const first = await page.evaluate(() => {
        const el = document.querySelector('[aria-pressed="true"]');
        return el ? el.getAttribute("aria-label") : null;
      });
      await page.waitForFunction(
        (prev) => {
          const el = document.querySelector('[aria-pressed="true"]');
          return el !== null && el.getAttribute("aria-label") !== prev;
        },
        first,
        { timeout: 6000 },
      );
      const second = await page.evaluate(() => {
        const el = document.querySelector('[aria-pressed="true"]');
        return el ? el.getAttribute("aria-label") : null;
      });
      assert.ok(first && second, `loop stage buttons were ${first} / ${second}`);
      assert.notEqual(first, second, `hero loop stage never advanced (${first} twice)`);
    });

    await check(`${browserName}: skip link reaches main on every route`, async () => {
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const route of ["/", "/metrics", "/verify"]) {
        await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
        await page.keyboard.press("Tab");
        const focused = await page.evaluate(() => {
          const el = document.activeElement;
          const rect = el?.getBoundingClientRect();
          return {
            text: el?.textContent?.trim() ?? "",
            href: el?.getAttribute("href") ?? "",
            width: Math.round(rect?.width ?? 0),
            height: Math.round(rect?.height ?? 0),
            visible: !!rect && rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== "hidden",
          };
        });
        assert.equal(focused.href, "#main", `${route}: first Tab focused ${JSON.stringify(focused)}`);
        assert.equal(focused.text, "Skip to content", `${route}: skip link text was ${focused.text}`);
        assert.ok(
          focused.visible && focused.width >= 24 && focused.height >= 24,
          `${route}: focused skip link not visible at a usable size (${focused.width}x${focused.height})`,
        );
        await page.keyboard.press("Enter");
        await page.waitForTimeout(150);
        assert.equal(new URL(page.url()).hash, "#main", `${route}: Enter on the skip link did not move to #main`);
      }
    });

    await check(`${browserName}: every same-origin link on every route resolves`, async () => {
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const route of ["/", "/metrics", "/verify"]) {
        await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
        const broken = await page.evaluate(async () => {
          const bad = [];
          for (const a of document.querySelectorAll("a[href]")) {
            const href = a.getAttribute("href");
            if (!href || href.startsWith("#")) continue;
            const target = new URL(a.href, location.href);
            if (target.origin !== location.origin) continue;
            try {
              const res = await fetch(target.href);
              if (!res.ok) bad.push(`${href} -> ${res.status}`);
            } catch {
              bad.push(`${href} -> network error`);
            }
          }
          return bad;
        });
        assert.deepEqual(broken, [], `broken links on ${route}: ${broken.join(", ")}`);
      }
    });

    await check(`${browserName}: 404 is branded and links home`, async () => {
      const res = await page.goto(`${base}/nope`, { waitUntil: "networkidle" });
      assert.equal(res.status(), 404, `status was ${res.status()}`);
      assert.ok(await page.getByText("exit 1").first().isVisible(), "exit 1 chip missing");
      const home = page.getByRole("link", { name: "Back to the home page" });
      await home.click();
      await page.waitForURL(base + "/");
    });

    await check(`${browserName}: zero console errors across the run`, async () => {
      assert.deepEqual(consoleErrors, [], `console noise: ${consoleErrors.join(" | ")}`);
    });

    await context.close();
  } finally {
    await browser.close();
  }
}

await check(`${browserNames.join("+")}: reduced motion keeps the loop diagrams static`, async () => {
  const browser = await playwright.chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(5200);
    const active = await page.evaluate(() => {
      const el = document.querySelector('[aria-pressed="true"]');
      return el ? el.getAttribute("aria-label") : null;
    });
    assert.equal(active, null, `loop stage auto-advanced under reduced motion (${active})`);
    await context.close();
  } finally {
    await browser.close();
  }
});

for (const browserName of browserNames) {
  assert.ok(playwright[browserName], `unknown browser "${browserName}" (use chromium, firefox, webkit)`);
  await runSuite(browserName);
}

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} e2e check(s) failed`);
  process.exit(1);
}
console.log(`OK: e2e flows passed against ${base}`);
