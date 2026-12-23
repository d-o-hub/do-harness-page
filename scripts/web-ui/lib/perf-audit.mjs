// perf-audit.mjs — Lighthouse performance sensor for the web-ui pack.
//
// The budget evaluation is pure and headlessly testable; the Lighthouse
// invocation is a thin adapter. `lighthouse` is a PEER DEPENDENCY of the
// adopting repo (like @axe-core/playwright) — when absent the audit returns
// a SKIP-shaped result per the do-harness sensor policy.
//
// Thresholds encode the Core Web Vitals "good" boundaries (web.dev/vitals):
// LCP <= 2500ms, CLS <= 0.1, and Lighthouse's lab proxy for INP, TBT,
// <= 600ms ("poor" boundary) with the overall performance category score at
// the 0.9 "good/needs-improvement" crossover by default.

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const DEFAULT_BUDGETS = Object.freeze({
  performanceScore: 0.9,
  lcpMs: 2500,
  cls: 0.1,
  tbtMs: 600,
});

/**
 * Parse and validate a budgets JSON string (or object). Unknown keys and
 * non-numeric values fail loudly — a typo like `lcpMs: "2500"` must not
 * silently disable a budget.
 * @param {string | Record<string, number>} input
 */
export function parseBudgets(input) {
  let raw = input;
  if (typeof input === "string") {
    try {
      raw = JSON.parse(input);
    } catch {
      throw new TypeError("budgets JSON is not parseable");
    }
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new TypeError("budgets must be an object");
  }
  const merged = { ...DEFAULT_BUDGETS };
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in DEFAULT_BUDGETS)) {
      throw new TypeError(`unknown budget key: ${key}`);
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new TypeError(`budget ${key} must be a finite non-negative number`);
    }
    merged[key] = value;
  }
  return merged;
}

/**
 * Pure comparison of extracted Lighthouse metrics against budgets.
 * @param {{ performanceScore?: number|null, lcpMs?: number|null, cls?: number|null, tbtMs?: number|null }} metrics
 * @param {typeof DEFAULT_BUDGETS} budgets
 * @returns {Array<object>} findings in the shared shape (empty when clean).
 */
export function evaluateBudgets(metrics, budgets = DEFAULT_BUDGETS) {
  const findings = [];
  const checks = [
    {
      key: "performanceScore",
      label: "performance category score",
      actual: metrics.performanceScore,
      limit: budgets.performanceScore,
      worse: (m, limit) => m !== null && m !== undefined && m < limit,
      detail: (m, limit) => `score ${m} < budget ${limit}`,
    },
    {
      key: "lcpMs",
      label: "Largest Contentful Paint",
      actual: metrics.lcpMs,
      limit: budgets.lcpMs,
      worse: (m, limit) => m !== null && m !== undefined && m > limit,
      detail: (m, limit) => `LCP ${Math.round(m)}ms > budget ${limit}ms (good <= 2500ms)`,
    },
    {
      key: "cls",
      label: "Cumulative Layout Shift",
      actual: metrics.cls,
      limit: budgets.cls,
      worse: (m, limit) => m !== null && m !== undefined && m > limit,
      detail: (m, limit) => `CLS ${m} > budget ${limit} (good <= 0.1)`,
    },
    {
      key: "tbtMs",
      label: "Total Blocking Time",
      actual: metrics.tbtMs,
      limit: budgets.tbtMs,
      worse: (m, limit) => m !== null && m !== undefined && m > limit,
      detail: (m, limit) => `TBT ${Math.round(m)}ms > budget ${limit}ms`,
    },
  ];
  for (const check of checks) {
    if (check.worse(check.actual, check.limit)) {
      findings.push({
        stage: "perf",
        selector: "page",
        rule: check.key,
        reason: `${check.label}: ${check.detail(check.actual, check.limit)}`,
        actual: check.actual,
        budget: check.limit,
      });
    }
  }
  return findings;
}

/**
 * Median of each extracted metric across repeated Lighthouse samples.
 * Shared CI runners make a single sample noisy; the median of three runs
 * tracks the page and rejects one stray sample. Non-numeric or missing
 * values are skipped; a metric missing from every sample stays null.
 * @param {Array<{ performanceScore?: number|null, lcpMs?: number|null, cls?: number|null, tbtMs?: number|null }>} samples
 * @returns {{ performanceScore: number|null, lcpMs: number|null, cls: number|null, tbtMs: number|null }}
 */
export function medianMetrics(samples) {
  const metrics = {};
  for (const key of Object.keys(DEFAULT_BUDGETS)) {
    const values = samples
      .map((sample) => sample?.[key])
      .filter((value) => typeof value === "number" && Number.isFinite(value))
      .sort((a, b) => a - b);
    if (values.length === 0) {
      metrics[key] = null;
    } else {
      const mid = Math.floor(values.length / 2);
      metrics[key] = values.length % 2 === 1 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    }
  }
  return metrics;
}

/**
 * Evaluate one Lighthouse result against budgets.
 * @param {{ lhr: { audits: Record<string, { numericValue?: number } | undefined>, categories: { performance?: { score?: number | null } | undefined } } }} result
 * @param {{ url: string }} options
 * @param {typeof DEFAULT_BUDGETS} budgets
 */
function evaluateResult(result, options, budgets) {
  const audits = result.lhr.audits;
  const metrics = {
    performanceScore: result.lhr.categories.performance?.score ?? null,
    lcpMs: audits["largest-contentful-paint"]?.numericValue ?? null,
    cls: audits["cumulative-layout-shift"]?.numericValue ?? null,
    tbtMs: audits["total-blocking-time"]?.numericValue ?? null,
  };
  const findings = evaluateBudgets(metrics, budgets).map((f) => ({
    ...f,
    route: options.url,
  }));
  return { findings, metrics };
}

/**
 * Spawn Chromium with a real DevTools CDP server on an ephemeral port and
 * resolve with its "DevTools listening on ws://..." endpoint parsed from
 * stderr. Lighthouse probes the DevTools HTTP API (/json/version) on the
 * port it is given, so the endpoint must be a genuine CDP socket:
 * chrome-launcher's standalone spawn proved flaky in CI (it never saw the
 * DevTools line and died connecting to its 9222 fallback), and Playwright's
 * launchServer endpoint speaks the Playwright wire protocol, not the
 * DevTools HTTP API, so /json/version never answers there. Spawning the
 * Playwright chromium binary directly keeps the same binary the rest of the
 * sensor pack uses while surfacing the DevTools line deterministically.
 * @param {string} chromePath
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{ child: import("node:child_process").ChildProcess, wsEndpoint: string, userDataDir: string, cleanup: () => Promise<void> }>} resolves
 *   once the DevTools endpoint is known; rejects (after killing the child)
 *   when Chromium exits early, cannot spawn, or stays silent past the
 *   timeout.
 */
export async function launchChromeForLighthouse(chromePath, options = {}) {
  const timeoutMs = options.timeoutMs ?? 30_000;
  const userDataDir = mkdtempSync(join(tmpdir(), "do-harness-lighthouse-"));
  const child = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--user-data-dir=${userDataDir}`,
      "--remote-debugging-port=0",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const cleanup = async () => {
    child.kill("SIGKILL");
    await new Promise((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) {
        resolve();
      } else {
        child.once("exit", resolve);
      }
    });
    rmSync(userDataDir, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    });
  };
  try {
    const wsEndpoint = await new Promise((resolve, reject) => {
      let stderr = "";
      const timer = setTimeout(() => {
        reject(new Error(`Chromium did not report a DevTools endpoint within ${Math.round(timeoutMs / 1000)}s`));
      }, timeoutMs);
      child.stderr?.on("data", (chunk) => {
        stderr += chunk;
        const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      child.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on("exit", (code, signal) => {
        clearTimeout(timer);
        reject(new Error(`Chromium exited before reporting a DevTools endpoint (code ${code}, signal ${signal})`));
      });
    });
    return { child, wsEndpoint, userDataDir, cleanup };
  } catch (err) {
    await cleanup();
    throw err;
  }
}

/**
 * Run Lighthouse against one URL and evaluate budgets. Chromium is spawned
 * directly (see launchChromeForLighthouse) and its real DevTools port is
 * handed to Lighthouse. When Playwright is absent, falls back to the
 * CHROME_PATH chrome-launcher flow.
 * @param {{ url: string, budgets?: string | Record<string, number>, chromePath?: string }} options
 * @returns {Promise<{ findings: Array<object>, metrics: object } | { skipped: string }>}
 */
export async function auditPerformance(options) {
  let lighthouse;
  try {
    lighthouse = (await import("lighthouse")).default;
  } catch {
    return { skipped: "lighthouse is not installed in this workspace" };
  }
  const budgets = parseBudgets(options.budgets ?? {});

  let playwright;
  try {
    playwright = await import("playwright");
  } catch {
    playwright = null;
  }

  if (playwright) {
    const chromePath = options.chromePath || playwright.chromium.executablePath();
    const { wsEndpoint, cleanup } = await launchChromeForLighthouse(chromePath);
    try {
      const port = Number(new URL(wsEndpoint).port);
      const result = await lighthouse(options.url, {
        port,
        hostname: "127.0.0.1",
        onlyCategories: ["performance"],
      });
      return evaluateResult(result, options, budgets);
    } finally {
      await cleanup();
    }
  }

  if (options.chromePath) {
    process.env.CHROME_PATH = options.chromePath;
  }
  const result = await lighthouse(options.url, {
    onlyCategories: ["performance"],
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
  });
  return evaluateResult(result, options, budgets);
}
