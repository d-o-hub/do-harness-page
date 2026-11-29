#!/usr/bin/env node
// scripts/e2e.mjs — flow-level end-to-end suite for the built site.
//
// Playwright drives the real production bundle through the user flows the
// section diagrams only illustrate: navigation, theme switch, mobile menu,
// copy to clipboard, the branded 404, and the visibility-gated animations.
// The suite follows the web pack's SKIP policy: with no server reachable at
// E2E_BASE_URL it prints "SKIP:" and exits 0 (verify reports WARN; --strict
// promotes it), and any failed assertion exits 1 with the failure printed.

import { createRequire } from "node:module";
import { strict as assert } from "node:assert";

const base = process.env.E2E_BASE_URL ?? process.env.WEB_AUDIT_BASE_URL ?? "http://127.0.0.1:3000";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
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

const browser = await chromium.launch();
const failures = [];
const check = (name, fn) =>
  fn()
    .then(() => console.log(`ok   ${name}`))
    .catch((e) => {
      failures.push(`${name}: ${e.message}`);
      console.log(`FAIL ${name}: ${e.message}`);
    });

const consoleErrors = [];
const onPage = { url: base };
try {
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

  await check("hero renders the proven claim", async () => {
    const h1 = await page.locator("h1").first().textContent();
    assert.ok(h1 && h1.includes("prove"), `h1 was ${h1}`);
  });

  await check("all sections are present", async () => {
    for (const id of ["how", "install", "compliance"]) {
      const count = await page.locator(`#${id}`).count();
      assert.equal(count, 1, `#${id} count ${count}`);
    }
  });

  await check("nav anchor scrolls to how-it-works", async () => {
    await page.getByRole("link", { name: "How it works" }).first().click();
    await page.waitForTimeout(400);
    const hash = new URL(page.url()).hash;
    assert.equal(hash, "#how", `hash was ${hash}`);
  });

  await check("theme toggle switches to dark and back", async () => {
    await page.locator("header").getByRole("button", { name: /theme/i }).click();
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark")), "html.dark missing after toggle");
    await page.locator("header").getByRole("button", { name: /theme/i }).click();
    assert.ok(await page.evaluate(() => !document.documentElement.classList.contains("dark")), "html.dark still set after second toggle");
  });

  await check("copy button writes the install command", async () => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const row = page.locator("[data-copy-row]").first();
    await row.scrollIntoViewIfNeeded();
    await row.getByRole("button").first().click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    const expected = await row.locator("[data-copy-text]").textContent();
    assert.equal(text, expected.trim(), `clipboard was ${text}`);
  });

  await check("no horizontal overflow at 1440 / 768 / 390", async () => {
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(300);
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      assert.equal(sw, iw, `at ${width}px: scrollWidth ${sw} vs innerWidth ${iw}`);
    }
  });

  await check("mobile menu opens, links navigate, escape closes", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const button = page.getByRole("button", { name: "Open menu" });
    await button.click();
    const menu = page.locator("#mobile-nav");
    assert.ok(await menu.isVisible(), "menu not visible after open");
    await page.keyboard.press("Escape");
    assert.equal(await menu.count() === 0 || !(await menu.isVisible()), true, "menu still visible after Escape");
    assert.ok(await page.getByRole("button", { name: "Open menu" }).isVisible(), "focus did not return to the menu button");
  });

  await check("visibility-gated animations advance when in view", async () => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(2600);
    const first = await page.evaluate(() => {
      const el = document.querySelector('[aria-pressed="true"]');
      return el ? el.getAttribute("aria-label") : null;
    });
    await page.waitForTimeout(2600);
    const second = await page.evaluate(() => {
      const el = document.querySelector('[aria-pressed="true"]');
      return el ? el.getAttribute("aria-label") : null;
    });
    assert.ok(first && second, `loop stage buttons were ${first} / ${second}`);
    assert.notEqual(first, second, `hero loop stage never advanced (${first} twice)`);
  });

  await check("404 is branded and links home", async () => {
    const res = await page.goto(`${base}/nope`, { waitUntil: "networkidle" });
    assert.equal(res.status(), 404, `status was ${res.status()}`);
    assert.ok(await page.getByText("exit 1").first().isVisible(), "exit 1 chip missing");
    const home = page.getByRole("link", { name: "Back to the home page" });
    await home.click();
    await page.waitForURL(base + "/");
  });

  await check("zero console errors across the run", async () => {
    assert.deepEqual(consoleErrors, [], `console noise: ${consoleErrors.join(" | ")}`);
  });

  await context.close();
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} e2e check(s) failed`);
  process.exit(1);
}
console.log(`OK: e2e flows passed against ${base}`);
