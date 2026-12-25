#!/usr/bin/env bash
# Post-fix verification: SSR/no-JS state assertions + detector re-scan.
# One process (sandbox reaps background servers between tool calls).
set -u
cd "$(dirname "$0")/.." || exit 1
PORT=3102
# Pin the puppeteer cache browser only when it exists; IMPECCABLE_BROWSER
# always wins so another machine can point the detector at its own chrome.
CHROME="${IMPECCABLE_BROWSER:-}"
if [ -z "$CHROME" ]; then
  DEFAULT_CHROME="$HOME/.cache/puppeteer/chrome/linux-156.0.8078.47/chrome-linux64/chrome"
  [ -x "$DEFAULT_CHROME" ] && CHROME="$DEFAULT_CHROME"
fi
[ -n "$CHROME" ] && export IMPECCABLE_BROWSER="$CHROME"
IMPECCABLE=".agents/skills/impeccable/scripts/impeccable"
FAIL=0

# probe URL -> prints the HTTP status code, or 000 when the target does
# not answer. node fetch, not curl (same health-check shape qa-e2e.sh
# uses, so the script also runs where curl is unavailable).
probe() {
  node -e "fetch(process.argv[1],{signal:AbortSignal.timeout(5000)}).then(r=>{console.log(r.status)}).catch(()=>console.log('000'))" "$1" 2>/dev/null || echo "000"
}

PIDFILE=/tmp/do-harness-verify-server.pid
SERVER_PID=""
cleanup() {
  if [ -n "$SERVER_PID" ]; then
    # The pidfile names the session leader, so its process group id is
    # its pid; kill the group, then fall back to the pid alone.
    kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null
  fi
  rm -f "$PIDFILE"
}
trap cleanup EXIT

rm -f "$PIDFILE"
# FORCE_PORT, not PORT: force-server-port.cjs (run by bun run build) pins
# the standalone server to FORCE_PORT || 4000, so a plain PORT is ignored.
setsid nohup sh -c 'echo $$ > "$1"; exec env FORCE_PORT="$2" HOSTNAME=127.0.0.1 NODE_ENV=production bun .next/standalone/server.js' \
  sh "$PIDFILE" "$PORT" </dev/null > /tmp/verify-server.log 2>&1 &
for i in $(seq 1 50); do [ -s "$PIDFILE" ] && break; sleep 0.1; done
SERVER_PID="$(cat "$PIDFILE" 2>/dev/null || true)"
for i in $(seq 1 20); do [ "$(probe "http://127.0.0.1:$PORT/")" != "000" ] && break; sleep 0.5; done
[ "$(probe "http://127.0.0.1:$PORT/")" != "000" ] || { echo "FATAL: server not up"; exit 1; }
echo "== server up on $PORT =="

HTML=$(node -e "fetch(process.argv[1],{signal:AbortSignal.timeout(10000)}).then(r=>r.text()).then(t=>process.stdout.write(t)).catch(()=>process.exit(1))" "http://127.0.0.1:$PORT/")
assert() { # name, haystack
  if echo "$1" | rg -q "$2"; then echo "PASS: $3"; else echo "FAIL: $3"; FAIL=1; fi
}
assert "$HTML" "classList.add\('js'\)" "bootstrap script adds html.js"
assert "$HTML" "halted: test skipped until the fix lands" "terminal SSR: halt line present"
assert "$HTML" "exit 0 · GREEN" "terminal SSR: GREEN verdict present"
assert "$HTML" "agent_state.db" "init tree SSR: last row present"
assert "$HTML" "plans/invariants.json" "init tree SSR: row 4 present"
assert "$HTML" "typecheck" "sensor cell SSR: full suite listed"
assert "$HTML" "Read install.sh before running it." "install: read-the-script link"
assert "$HTML" "install.sh · sha256" "install: checksum label (SSR-rendered)"
assert "$HTML" 'data-install-sha256="([0-9a-f]{64}|unavailable)"' "install: checksum marker present"
assert "$HTML" "https://github.com/d-o-hub/do-harness/releases/download/v[0-9]+\.[0-9]+\.[0-9]+/install\.sh" "install: release asset URL present"
if echo "$HTML" | rg -q "raw\.githubusercontent\.com/d-o-hub/do-harness"; then echo "FAIL: stale raw-main installer URL present"; FAIL=1; else echo "PASS: no raw-main installer URL"; fi

# Compare the rendered marker with the latest release's install.sh.sha256
# asset, so a stale digest fails locally as it does in the live smoke check.
MARKER=$(printf '%s' "$HTML" | rg -o 'data-install-sha256="[^"]*"' | head -n 1 | cut -d'"' -f2)
if INSTALL_MARKER="$MARKER" node --input-type=module - <<'NODE'
const marker = process.env.INSTALL_MARKER ?? ''
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'do-harness-page-verify-ssr',
}
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
const fail = (message) => {
  console.error(message)
  process.exit(1)
}
let releaseRes
try {
  releaseRes = await fetch(
    'https://api.github.com/repos/d-o-hub/do-harness/releases/latest',
    { headers, signal: AbortSignal.timeout(15000) },
  )
} catch (error) {
  fail(`latest upstream release lookup failed: ${error.message}`)
}
if (!releaseRes.ok) fail(`latest upstream release lookup returned ${releaseRes.status}`)
const release = await releaseRes.json()
const tag = typeof release?.tag_name === 'string' ? release.tag_name : ''
if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
  fail(`latest upstream release tag is not a version: ${tag || '(missing)'}`)
}
const assets = new Set(
  (Array.isArray(release?.assets) ? release.assets : [])
    .map((asset) => asset?.name)
    .filter((name) => typeof name === 'string'),
)
if (!assets.has('install.sh') || !assets.has('install.sh.sha256')) {
  if (marker !== 'unavailable') {
    fail(
      `latest release ${tag} has no installer assets, but data-install-sha256 is "${marker || '(missing)'}"`,
    )
  }
  process.exit(0)
}
let assetRes
try {
  assetRes = await fetch(
    `https://github.com/d-o-hub/do-harness/releases/download/${tag}/install.sh.sha256`,
    {
      headers: { 'User-Agent': 'do-harness-page-verify-ssr' },
      signal: AbortSignal.timeout(15000),
    },
  )
} catch (error) {
  fail(`install.sh.sha256 fetch for ${tag} failed: ${error.message}`)
}
if (!assetRes.ok) fail(`install.sh.sha256 fetch for ${tag} returned ${assetRes.status}`)
const body = await assetRes.text()
const match = /^([0-9a-f]{64})\s+\*?install\.sh\s*$/i.exec(body.trim())
if (!match) fail(`install.sh.sha256 for ${tag} is malformed`)
const expected = match[1].toLowerCase()
if (marker !== expected) {
  fail(`data-install-sha256 "${marker || '(missing)'}" != ${expected} (${tag})`)
}
NODE
then
  echo "PASS: install: checksum marker matches latest release install.sh.sha256"
else
  echo "FAIL: install: checksum marker matches latest release install.sh.sha256"
  FAIL=1
fi

assert "$HTML" "reports VACUOUS rather than green" "install: VACUOUS exit copy"
assert "$HTML" "RED · a sensor failed" "thesis: RED label"
assert "$HTML" "usage or config error · or every selected sensor was unrunnable" "thesis: exit-2 label"
assert "$HTML" "2 usage/config" "how-it-works: exit-2 chip"
if echo "$HTML" | rg -q "2 config error"; then echo "FAIL: old '2 config error' still present"; FAIL=1; else echo "PASS: old exit-2 copy gone"; fi
N=$(echo "$HTML" | rg -o 'style="opacity:0' | wc -l)
if [ "$N" -eq 0 ]; then echo "PASS: no inline opacity:0 in SSR HTML (no-JS renders visible)"; else echo "FAIL: $N inline opacity:0 styles in SSR HTML"; FAIL=1; fi
N=$(echo "$HTML" | rg -o 'data-reveal' | wc -l)
echo "INFO: $N data-reveal blocks (CSS-gated, no inline styles)"

echo "== detector re-scan: source =="
$IMPECCABLE detect --json src/app src/components > /tmp/verify-source.json; echo "source exit=$?"
echo "== detector re-scan: rendered desktop =="
$IMPECCABLE detect --json --viewport 1440x900 http://127.0.0.1:$PORT > /tmp/verify-desktop.json; echo "desktop exit=$?"

python3 - << 'EOF'
import json
for name in ("verify-source", "verify-desktop"):
    with open(f"/tmp/{name}.json") as f:
        data = json.load(f)
    findings = data if isinstance(data, list) else data.get("findings", [])
    from collections import Counter
    counts = Counter(x.get("rule", x.get("id", "?")) for x in findings)
    print(name, "->", sum(counts.values()), "findings:", dict(counts))
EOF

echo "== done (FAIL=$FAIL) =="
exit $FAIL
