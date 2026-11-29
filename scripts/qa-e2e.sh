#!/usr/bin/env bash
# qa-e2e.sh — end-to-end QA sweep in one process: boots the standalone
# production server, then runs the do-harness verification set (lint,
# typecheck, tests, and the web sensors including scripts/e2e.mjs) against
# it. One process because background servers are reaped between tool calls.
# Rebuild first: bun run build.
set -u

PORT="${E2E_PORT:-3000}"
FAIL=0

cleanup() { pkill -f "standalone/server.js" 2>/dev/null; }
trap cleanup EXIT

setsid nohup env FORCE_PORT=$PORT HOSTNAME=127.0.0.1 NODE_ENV=production bun .next/standalone/server.js </dev/null > /tmp/do-harness-e2e-server.log 2>&1 &
for i in $(seq 1 30); do
  sleep 1
  if node -e "fetch('http://127.0.0.1:$PORT').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
    break
  fi
done

export E2E_BASE_URL="http://127.0.0.1:$PORT"
export WEB_AUDIT_BASE_URL="http://127.0.0.1:$PORT"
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

echo "== done (FAIL=$FAIL) =="
exit $FAIL
