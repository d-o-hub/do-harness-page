#!/usr/bin/env bash
# qa-e2e.sh - end-to-end QA sweep in one process: boots the standalone
# production server, then runs the do-harness verification set (lint,
# typecheck, tests, and the web sensors including scripts/e2e.mjs) against
# it. One process because background servers are reaped between tool calls.
# Rebuild first: bun run build.
#
# The do-harness CLI is required for the advertised verification command:
# without it the sweep exits before starting the server instead of silently
# running a subset that can look like a full pass. A browser-only shortcut
# exists separately as `qa-e2e.sh --browser-only`; its output is labeled
# partial because it omits lint, typecheck, test, and repo-target.
#
# Each invocation gets its own temporary directory (pid and log live there
# and are removed with it), refuses an already-occupied endpoint, requires
# the launched server to stay alive until it answers, and bounds the
# readiness wait (QA_E2E_READY_TIMEOUT, default 30s). On any server failure
# the log tail is printed and the sweep stops before sensors or perf.
#
# The port and the audited route list are single-sourced from
# WEB_AUDIT_BASE_URL and WEB_AUDIT_ROUTES in the do-harness.toml [env]
# table: the harness applies [env] over the caller's environment for every
# sensor process, so a port or route list chosen anywhere else would be
# silently split between sensors. To sweep on another port or route set,
# change them in do-harness.toml.
set -u

MODE="verify"
case "${1:-}" in
  "") ;;
  --browser-only) MODE="browser-only" ;;
  *)
    echo "qa-e2e.sh: unknown option '${1}' (supported: --browser-only)" >&2
    exit 2
    ;;
esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)"
cd "$ROOT" || exit 2

TOML_URL="$(sed -n 's/^WEB_AUDIT_BASE_URL[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' do-harness.toml | head -n 1)"
if [ -z "$TOML_URL" ]; then
  echo "qa-e2e.sh: WEB_AUDIT_BASE_URL not found in do-harness.toml [env]" >&2
  exit 2
fi
TOML_ROUTES="$(sed -n 's/^WEB_AUDIT_ROUTES[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' do-harness.toml | head -n 1)"
if [ -z "$TOML_ROUTES" ]; then
  echo "qa-e2e.sh: WEB_AUDIT_ROUTES not found in do-harness.toml [env]" >&2
  exit 2
fi
PORT="${TOML_URL##*:}"
case "$PORT" in
  ''|*[!0-9]*)
    echo "qa-e2e.sh: cannot parse a port from WEB_AUDIT_BASE_URL '$TOML_URL'" >&2
    exit 2
    ;;
esac

DO_HARNESS_BIN="${DO_HARNESS_BIN:-do-harness}"
if [ "$MODE" = "verify" ] && ! command -v "$DO_HARNESS_BIN" > /dev/null 2>&1; then
  echo "qa-e2e.sh: the do-harness CLI ('$DO_HARNESS_BIN') is not on PATH; refusing to run a partial sweep under the full-verification name." >&2
  echo "  install it: curl -fsSL https://raw.githubusercontent.com/d-o-hub/do-harness/main/scripts/install.sh | sh" >&2
  echo "  or: npx do-harness init (see the repo README)" >&2
  echo "  browser-only partial sweep: bash scripts/qa-e2e.sh --browser-only" >&2
  exit 2
fi

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/qa-e2e.XXXXXXXX")" || exit 2
PIDFILE="$WORK_DIR/server.pid"
LOGFILE="$WORK_DIR/server.log"
SERVER_PID=""

cleanup() {
  trap - EXIT INT TERM
  if [ -n "$SERVER_PID" ]; then
    # The pidfile names the session leader, so its process group id is its
    # pid; kill the group, then fall back to the pid alone. Only this
    # invocation's server and its WORK_DIR are touched.
    kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null
    i=0
    while kill -0 "$SERVER_PID" 2>/dev/null && [ "$i" -lt 20 ]; do
      sleep 0.1
      i=$((i + 1))
    done
    kill -9 -- "-$SERVER_PID" 2>/dev/null
  fi
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# Reject an occupied endpoint before launching: a pre-existing listener
# would otherwise satisfy the readiness probe while the new server dies.
if node -e '
  const net = require("net");
  const port = parseInt(process.argv[1], 10);
  const s = net.connect({ host: "127.0.0.1", port, timeout: 1000 }, () => { s.destroy(); process.exit(0); });
  s.on("error", () => process.exit(1));
  s.on("timeout", () => { s.destroy(); process.exit(1); });
' "$PORT" 2> /dev/null; then
  echo "qa-e2e.sh: endpoint 127.0.0.1:$PORT is already in use; refusing to start a second server there." >&2
  echo "  free the endpoint, or change WEB_AUDIT_BASE_URL in do-harness.toml" >&2
  exit 2
fi

rm -f "$PIDFILE"
# setsid may fork, which would make $! the short-lived parent and not the
# server; the inner sh records its own pid (the session leader) instead.
setsid nohup sh -c 'echo $$ > "$1"; exec env FORCE_PORT="$2" HOSTNAME=127.0.0.1 NODE_ENV=production bun .next/standalone/server.js' sh "$PIDFILE" "$PORT" </dev/null > "$LOGFILE" 2>&1 &
i=0
while [ ! -s "$PIDFILE" ] && [ "$i" -lt 50 ]; do
  sleep 0.1
  i=$((i + 1))
done
SERVER_PID="$(cat "$PIDFILE" 2>/dev/null || true)"
if [ -z "$SERVER_PID" ]; then
  echo "qa-e2e.sh: server never recorded its pid; log tail:" >&2
  tail -n 40 "$LOGFILE" >&2 || true
  exit 1
fi

READY_TIMEOUT="${QA_E2E_READY_TIMEOUT:-30}"
READY_DEADLINE=$(( $(date +%s) + READY_TIMEOUT ))
while :; do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    wait "$SERVER_PID" 2> /dev/null
    echo "qa-e2e.sh: preview server (pid $SERVER_PID) exited before becoming ready; log tail:" >&2
    tail -n 40 "$LOGFILE" >&2 || true
    exit 1
  fi
  if node -e "fetch('http://127.0.0.1:$PORT').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    break
  fi
  if [ "$(date +%s)" -ge "$READY_DEADLINE" ]; then
    echo "qa-e2e.sh: preview server not ready on 127.0.0.1:$PORT within ${READY_TIMEOUT}s; log tail:" >&2
    tail -n 40 "$LOGFILE" >&2 || true
    exit 1
  fi
  sleep 0.5
done

export E2E_BASE_URL="$TOML_URL"
export WEB_AUDIT_BASE_URL="$TOML_URL"
export WEB_AUDIT_ROUTES="$TOML_ROUTES"

FAIL=0
if [ "$MODE" = "verify" ]; then
  echo "== do-harness verify --set verification --strict =="
  "$DO_HARNESS_BIN" verify --set verification --strict || FAIL=1
else
  echo "== PARTIAL browser sweep (--browser-only: no lint, typecheck, test, or repo-target) =="
  node scripts/e2e.mjs || FAIL=1
  node scripts/viewport-audit.mjs || FAIL=1
  node scripts/a11y-audit.mjs || FAIL=1
  node scripts/console-audit.mjs || FAIL=1
  node --test scripts/web-ui/audit.test.mjs scripts/web-ui/audit.browser.test.mjs > /dev/null 2>&1 || FAIL=1
fi

# Opt-in performance phase (QA_PERF=1): the Lighthouse CWV budget audit
# against the same server while it is still up. CI sets QA_PERF=1 on its
# sweep step; the sensor stays out of the do-harness verification signal
# set because Lighthouse is too slow for every local verify run. Budgets
# come from WEB_PERF_BUDGETS when set, else the web.dev CWV defaults in
# scripts/web-ui/lib/perf-audit.mjs. A route that breaches a budget is
# re-sampled twice and judged by the median of the three samples.
if [ "${QA_PERF:-0}" = "1" ]; then
  echo "== performance budgets (Lighthouse CWV) =="
  node scripts/perf-audit.mjs || FAIL=1
fi

echo "== done (FAIL=$FAIL) =="
exit $FAIL
