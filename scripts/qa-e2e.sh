#!/usr/bin/env bash
# qa-e2e.sh - end-to-end QA sweep in one process: boots the standalone
# production server, then runs the do-harness verification set (lint,
# typecheck, tests, and the web sensors including scripts/e2e.mjs) against
# it. One process because background servers are reaped between tool calls.
# Rebuild first: bun run build.
#
# The port is single-sourced from WEB_AUDIT_BASE_URL in the do-harness.toml
# [env] table: the harness applies [env] over the caller's environment for
# every sensor process, so a port chosen anywhere else would be silently
# split between sensors. To sweep on another port, change WEB_AUDIT_BASE_URL
# in do-harness.toml.
set -u

TOML_URL="$(sed -n 's/^WEB_AUDIT_BASE_URL[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' do-harness.toml | head -n 1)"
if [ -z "$TOML_URL" ]; then
  echo "qa-e2e.sh: WEB_AUDIT_BASE_URL not found in do-harness.toml [env]" >&2
  exit 2
fi
PORT="${TOML_URL##*:}"
case "$PORT" in
  ''|*[!0-9]*)
    echo "qa-e2e.sh: cannot parse a port from WEB_AUDIT_BASE_URL '$TOML_URL'" >&2
    exit 2
    ;;
esac

SERVER_PID=""
PIDFILE=/tmp/do-harness-e2e-server.pid
FAIL=0

cleanup() {
  if [ -n "$SERVER_PID" ]; then
    # The pidfile names the session leader, so its process group id is its
    # pid; kill the group, then fall back to the pid alone.
    kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null
  fi
  rm -f "$PIDFILE"
}
trap cleanup EXIT

rm -f "$PIDFILE"
# setsid may fork, which would make $! the short-lived parent and not the
# server; the inner sh records its own pid (the session leader) instead.
setsid nohup sh -c 'echo $$ > "$1"; exec env FORCE_PORT="$2" HOSTNAME=127.0.0.1 NODE_ENV=production bun .next/standalone/server.js' sh "$PIDFILE" "$PORT" </dev/null > /tmp/do-harness-e2e-server.log 2>&1 &
i=0
while [ ! -s "$PIDFILE" ] && [ "$i" -lt 50 ]; do
  sleep 0.1
  i=$((i + 1))
done
SERVER_PID="$(cat "$PIDFILE" 2>/dev/null || true)"
for i in $(seq 1 30); do
  sleep 1
  if node -e "fetch('http://127.0.0.1:$PORT').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    break
  fi
done

export E2E_BASE_URL="$TOML_URL"
export WEB_AUDIT_BASE_URL="$TOML_URL"
export WEB_AUDIT_ROUTES="/"

if command -v do-harness > /dev/null 2>&1; then
  echo "== do-harness verify --set verification --strict =="
  do-harness verify --set verification --strict || FAIL=1
else
  echo "== do-harness not on PATH; running the web sensors directly =="
  echo "(install it with: npx do-harness init, or see the repo README)"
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
# scripts/web-ui/lib/perf-audit.mjs.
if [ "${QA_PERF:-0}" = "1" ]; then
  echo "== performance budgets (Lighthouse CWV) =="
  node scripts/perf-audit.mjs || FAIL=1
fi

echo "== done (FAIL=$FAIL) =="
exit $FAIL
