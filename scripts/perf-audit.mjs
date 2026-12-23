#!/usr/bin/env node
// scripts/perf-audit.mjs — do-harness "perf" sensor runner (Lighthouse CWV).
//
// Runs Lighthouse (peer dependency; "SKIP:" when absent) against each route
// and evaluates the extracted Core Web Vitals against budgets. Budgets come
// from WEB_PERF_BUDGETS (JSON, keys: performanceScore/lcpMs/cls/tbtMs) with
// defaults LCP<=2500ms, CLS<=0.1, TBT<=600ms, score>=0.9. CHROME_PATH is set
// to the workspace's Playwright chromium so no separate Chrome install is
// needed.
//
// Shared CI runners add noise to a single Lighthouse sample: an unchanged
// page can score below the budget on one run and pass on the next. When a
// route breaches a budget, the runner takes two more samples and judges the
// route by the median of the three runs, so one stray sample does not fail
// the gate while a real regression still breaches the median.

const routes = (process.env.WEB_AUDIT_ROUTES ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
if (routes.length === 0) {
  console.log("SKIP: WEB_AUDIT_ROUTES is not set (comma-separated app routes)");
  process.exit(0);
}
const base = process.env.WEB_AUDIT_BASE_URL ?? "http://127.0.0.1:3000";
const budgets = process.env.WEB_PERF_BUDGETS;

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.log("SKIP: playwright is not installed in this workspace");
  process.exit(0);
}

const { auditPerformance, evaluateBudgets, medianMetrics, parseBudgets } =
  await import("./web-ui/lib/perf-audit.mjs");
const chromePath = chromium.executablePath();

let parsedBudgets;
try {
  parsedBudgets = parseBudgets(budgets ?? {});
} catch (err) {
  console.error(`FAIL: perf audit budget config is invalid: ${err.message}`);
  process.exit(1);
}

// A route gets one sample. Only a breach triggers two more samples, so the
// clean path stays one Lighthouse run per route.
const SAMPLES = 3;
const findings = [];

async function takeSample(route, url) {
  try {
    return await auditPerformance({ url, budgets, chromePath });
  } catch (err) {
    // Fail closed with the reason instead of a bare stack: a crashed
    // Lighthouse run is a gate failure, not a pass.
    console.error(`FAIL: perf audit crashed on ${route}: ${err.message}`);
    process.exit(1);
  }
}

for (const route of routes) {
  const url = new URL(route, base).toString();

  let result = await takeSample(route, url);
  if (result.skipped) {
    console.log(`SKIP: ${result.skipped}`);
    process.exit(0);
  }
  let routeFindings = result.findings;
  if (routeFindings.length > 0) {
    const samples = [result.metrics];
    const firstReasons = routeFindings.map((f) => f.reason).join("; ");
    console.log(
      `perf audit: ${route} breached sample 1 (${firstReasons}); taking ${SAMPLES - 1} more samples and judging the median`,
    );
    for (let i = 1; i < SAMPLES; i++) {
      result = await takeSample(route, url);
      if (result.skipped) {
        console.log(`SKIP: ${result.skipped}`);
        process.exit(0);
      }
      samples.push(result.metrics);
    }
    const median = medianMetrics(samples);
    routeFindings = evaluateBudgets(median, parsedBudgets).map((f) => ({
      ...f,
      route: url,
    }));
    const scores = samples.map((m) => m.performanceScore ?? "n/a").join(", ");
    if (routeFindings.length === 0) {
      console.log(`OK: ${route} passed on the median of ${samples.length} samples (scores: ${scores})`);
    } else {
      console.error(
        `perf audit: ${route} still breached on the median of ${samples.length} samples (scores: ${scores})`,
      );
    }
  }
  findings.push(...routeFindings);
}
if (findings.length > 0) {
  console.error(JSON.stringify(findings, null, 2));
  console.error(`FAIL: ${findings.length} performance budget breach(es)`);
  process.exit(1);
}
console.log(`OK: performance budgets met on ${routes.length} route(s)`);
