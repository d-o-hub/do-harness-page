#!/usr/bin/env bash
# Publish: run the production standalone server on :3000 - the upstream
# the sandbox front proxy (:81) routes to. Idempotent: replaces the
# instance recorded in the pidfile, then verifies the direct path, and
# the front-door path when something listens on :81. Intentionally NO
# trap: the server must outlive this script.
set -u
cd "$(dirname "$0")/.." || exit 1

PORT="${FORCE_PORT:-3000}"
PIDFILE=/tmp/do-harness-publish-server.pid

# probe URL -> prints the HTTP status code, or 000 when the target does
# not answer. node fetch, not curl: the sweep must run where curl is
# unavailable (the same health-check shape qa-e2e.sh uses).
probe() {
  node -e "fetch(process.argv[1],{signal:AbortSignal.timeout(5000)}).then(r=>{console.log(r.status)}).catch(()=>console.log('000'))" "$1" 2>/dev/null || echo "000"
}

# Kill only the instance this script started last time: the pidfile names
# the session leader, so its process group id is its pid. A bare pkill
# over "standalone/server.js" would reach standalone servers it did not
# start (the qa-e2e.sh defect fixed in Task 39).
if [ -f "$PIDFILE" ]; then
  OLD_PID="$(cat "$PIDFILE" 2>/dev/null || true)"
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    kill -- "-$OLD_PID" 2>/dev/null || kill "$OLD_PID" 2>/dev/null
    sleep 0.5
  fi
  rm -f "$PIDFILE"
fi

setsid nohup sh -c 'echo $$ > "$1"; exec env HOSTNAME=127.0.0.1 NODE_ENV=production FORCE_PORT="$2" bun .next/standalone/server.js' \
  sh "$PIDFILE" "$PORT" </dev/null > /tmp/publish-server.log 2>&1 &
for i in $(seq 1 20); do
  [ "$(probe "http://127.0.0.1:$PORT/")" != "000" ] && break
  sleep 0.5
done

OK=0
DIRECT=$(probe "http://127.0.0.1:$PORT/")
echo "direct :$PORT -> $DIRECT"
[ "$DIRECT" = "200" ] && OK=1

# The :81 front proxy is sandbox-owned config, not part of the site.
# Require a 200 from it only when it is listening; on a machine without
# it the direct path alone is the verdict.
FRONT=$(probe "http://localhost:81/")
if [ "$FRONT" != "000" ]; then
  echo "front  :81   -> $FRONT"
  [ "$FRONT" = "200" ] || OK=0
else
  echo "front  :81   -> not listening; skipped"
fi

if [ "$OK" = "1" ]; then
  echo "PUBLISHED: production server live on :$PORT (pid $(cat "$PIDFILE" 2>/dev/null || echo '?'))"
else
  echo "PUBLISH FAILED - server log:"; tail -20 /tmp/publish-server.log
  exit 1
fi
