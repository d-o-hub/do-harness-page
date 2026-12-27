# [bug] web-ui viewport probe reports visible tab stops as outside the viewport

Issue template: Bug report (`labels: bug, needs-triage`).
Upstream checked: `d-o-hub/do-harness` `main` at `f8fb425` (2026-12-27). The probe file was last changed in `78a235a`.
Found while adopting the web pack in `d-o-hub/do-harness-page` (PR #118, merged as `7079eab`).

## What happened?

In `integrations/web-ui/lib/page-probe.mjs`, stage 5 (`focusAndTargetFindings`, line 330) focuses each non-inline tab stop and checks focus visibility with the rect measured before focus (line 360). It never scrolls the tab stop into view, so `document.elementsFromPoint` runs on a point outside the viewport for any tab stop below the fold. Those stops are reported as `focus-visibility: focused element is outside the viewport or invisible`, even though they are visible when the user tabs to them.

The adopted copy in `do-harness-page` (`scripts/web-ui/lib/page-probe.mjs`) already scrolls each candidate into view and restores the scroll position. That fixes the below-the-fold case but still compares the pre-scroll `rect` for the bounds check. A second false positive remains for a tab stop that sits above the viewport before its own `scrollIntoView`, such as a link at the top of a shorter side column after the previous tab stop scrolled the page. `do-harness-page` PR #118 changed the bounds check to the post-scroll `focusedRect`.

`fixtures/clean.html` does not catch this: its only focusable element is `display:inline`, which the probe skips.

## Expected behavior

Stage 5 scrolls each tab stop into view, focuses it, and judges visibility with the rect measured after that scroll. The page returns to its original scroll position after the traversal. The fixture below produces no findings.

## Steps to reproduce

1. Add `integrations/web-ui/fixtures/focus-columns.html` with the content below.
2. Audit it at 1280x720 (for example with the test assertion in the patch below), then run `node --test integrations/web-ui/audit.browser.test.mjs`.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>web-ui audit side-column focus fixture</title>
<style>
  body { margin: 0; padding: 24px; background: #fff; color: #111;
         font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  h1 { margin: 0 0 16px; font-size: 28px; }
  /* The left column's tab stop sits at the bottom of a tall column; the
     right column's tab stop is at its top but later in DOM order, so the
     previous stop scrolls it above the viewport before its own focus step. */
  .columns { display: flex; gap: 24px; align-items: flex-start; }
  .column { flex: 1 1 0; min-width: 0; }
  .spacer { height: 1400px; }
  .target { display: flex; align-items: center; min-height: 44px; color: #111; }
</style>
</head>
<body>
  <main>
    <h1>Side-column focus fixture</h1>
    <div class="columns">
      <div class="column">
        <div class="spacer"></div>
        <a class="target" href="#left">Left column link</a>
      </div>
      <div class="column">
        <a class="target" href="#right">Right column link</a>
        <div class="spacer"></div>
      </div>
    </div>
  </main>
</body>
</html>
```

Results on `focus-columns.html` at 1280x720 in Chromium:

- Upstream `main` (`f8fb425`): 1 finding, `focus-visibility` on the left column link (`main > div > div:nth-of-type(1) > a`), which is below the fold.
- Adopted copy before `do-harness-page` PR #118 (scroll into view, pre-scroll bounds): 1 finding, `focus-visibility` on the right column link (`main > div > div:nth-of-type(2) > a`), which sits above the viewport before its own scroll.
- With the patch below: 0 findings.

## Proposed fix

Apply the two diffs. The patched `page-probe.mjs` then matches `do-harness-page` `scripts/web-ui/lib/page-probe.mjs` byte for byte.

### `integrations/web-ui/lib/page-probe.mjs`

```diff
--- a/integrations/web-ui/lib/page-probe.mjs
+++ b/integrations/web-ui/lib/page-probe.mjs
@@ -335,6 +335,8 @@
       ),
     ).slice(0, MAX_TABBABLES);
     const previousFocus = document.activeElement;
+    const scrollX = window.scrollX;
+    const scrollY = window.scrollY;
     for (const el of tabbables) {
       // sr-only / clip-pattern elements are hidden-by-design until focused.
       if (el.classList.contains("sr-only")) continue;
@@ -355,11 +357,19 @@
         });
       }
       if (options.checkFocusVisibility === false) continue;
+      /* elementsFromPoint only sees the current viewport, so bring the
+         element into it first or everything below the fold reads as
+         invisible. 'instant' bypasses the page's smooth scrolling, which
+         animates asynchronously and would race the probe. */
+      el.scrollIntoView({ behavior: "instant", block: "center" });
+      const focusedRect = rectOf(el);
       el.focus({ preventScroll: true });
-      const top = document.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)[0];
+      const top = document.elementsFromPoint(focusedRect.x + focusedRect.width / 2, focusedRect.y + focusedRect.height / 2)[0];
+      /* Bounds come from the post-scroll rect: a tab stop in a shorter side
+         column can sit above the viewport before its own scrollIntoView. */
       const visibleAfterFocus =
-        rect.y >= 0 &&
-        rect.x >= 0 &&
+        focusedRect.y >= 0 &&
+        focusedRect.x >= 0 &&
         style.visibility !== "hidden" &&
         style.opacity !== "0" &&
         top !== undefined &&
@@ -376,6 +386,7 @@
       }
     }
     if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
+    window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" });
     return findings;
   }
 
```

### `integrations/web-ui/audit.browser.test.mjs`

```diff
--- a/integrations/web-ui/audit.browser.test.mjs
+++ b/integrations/web-ui/audit.browser.test.mjs
@@ -93,6 +93,12 @@
     assert.deepEqual(clean.schemes, DEFAULT_SCHEME_MATRIX);
     assert.equal(clean.cells.length, matrix.length * DEFAULT_SCHEME_MATRIX.length);
 
+    // A tab stop in a shorter side column must not read as offscreen after
+    // the previous stop scrolled the page past it.
+    const columnsUrl = route(fixtureServer.baseUrl, "focus-columns.html");
+    const columns = await auditMatrix(page, { routes: [columnsUrl], matrix: [matrix[1]] });
+    assert.equal(columns.findingCount, 0, JSON.stringify(columns, null, 2));
+
     const overlap = await auditMatrix(page, {
       routes: [overlapUrl],
       matrix,
```

## Environment

- OS: Ubuntu 24.04
- do-harness: `main` at `f8fb425` (2026-12-27)
- Node 24.22.1, Playwright 1.65.2 (Chromium 159)
- Adopter: `do-harness-page`, PR #118

## Triage checklist

- [x] This is a bug report, not a feature request.
- [ ] I searched open issues and this is not a duplicate. Confirm before posting. A web search found no matching issue, but the GitHub issue list was not checked from here.
