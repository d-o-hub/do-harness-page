#!/usr/bin/env bash
# install-cli.sh - install the do-harness CLI with a bounded retry.
#
# CI installed the CLI with `curl ... | sh`, but a transient network failure
# in either hop (the installer download or the release asset it fetches)
# aborted the whole gate before any sensor ran: run 49141826007 attempt 1
# failed exactly there and only a manual rerun passed. This wrapper keeps
# the same installer and URL, and adds what the pipe cannot:
#
# - the download is saved to a file first, so a failed download cannot look
#   like an empty script that exits 0;
# - the whole install is retried up to DO_HARNESS_INSTALL_ATTEMPTS times
#   (default 3) with a bounded, doubling backoff;
# - success means the binary answers `--version`, not just that a script
#   exited 0;
# - when DO_HARNESS_VERSION is set, that answer must name the pinned
#   version (a leading v is ignored), so a broken override cannot
#   silently run another release.
#
# DO_HARNESS_VERSION pins a release (empty means the newest published tag,
# the installer's own default). DO_HARNESS_INSTALL_URL overrides the
# installer location for tests.
set -u

INSTALL_URL="${DO_HARNESS_INSTALL_URL:-https://raw.githubusercontent.com/d-o-hub/do-harness/main/scripts/install.sh}"
ATTEMPTS="${DO_HARNESS_INSTALL_ATTEMPTS:-3}"
DELAY="${DO_HARNESS_INSTALL_DELAY:-5}"
BIN="$HOME/.local/bin/do-harness"

case "$ATTEMPTS" in
  ''|*[!0-9]*)
    echo "install-cli.sh: DO_HARNESS_INSTALL_ATTEMPTS must be a positive integer" >&2
    exit 2
    ;;
esac
if [ "$ATTEMPTS" -lt 1 ]; then
  echo "install-cli.sh: DO_HARNESS_INSTALL_ATTEMPTS must be at least 1" >&2
  exit 2
fi
case "$DELAY" in
  ''|*[!0-9]*)
    echo "install-cli.sh: DO_HARNESS_INSTALL_DELAY must be a whole number of seconds" >&2
    exit 2
    ;;
esac

TMP="$(mktemp)" || exit 2
trap 'rm -f "$TMP"' EXIT

ATTEMPT=1
WAIT="$DELAY"
while [ "$ATTEMPT" -le "$ATTEMPTS" ]; do
  echo "install-cli.sh: attempt $ATTEMPT/$ATTEMPTS"
  REASON=""

  if ! curl -fsSL --retry 2 --retry-delay 2 --retry-connrefused \
      --connect-timeout 10 --max-time 120 -o "$TMP" "$INSTALL_URL"; then
    REASON="downloading $INSTALL_URL failed"
  elif [ ! -s "$TMP" ]; then
    REASON="the installer download was empty"
  elif [ -n "${DO_HARNESS_VERSION:-}" ]; then
    DO_HARNESS_VERSION="$DO_HARNESS_VERSION" sh "$TMP" ||
      REASON="the installer exited nonzero"
  else
    sh "$TMP" || REASON="the installer exited nonzero"
  fi

  VERSION_OUTPUT=""
  if [ -z "$REASON" ]; then
    if ! VERSION_OUTPUT="$("$BIN" --version)"; then
      REASON="the installed binary did not answer --version"
    elif [ -n "${DO_HARNESS_VERSION:-}" ]; then
      WANT="${DO_HARNESS_VERSION#v}"
      case " $VERSION_OUTPUT " in
        *" $WANT "*) ;;
        *)
          REASON="the installed binary reports '$VERSION_OUTPUT', not the pinned $DO_HARNESS_VERSION"
          ;;
      esac
    fi
  fi

  if [ -z "$REASON" ]; then
    echo "$VERSION_OUTPUT"
    if [ -n "${GITHUB_PATH:-}" ]; then
      echo "$HOME/.local/bin" >> "$GITHUB_PATH"
    fi
    exit 0
  fi

  echo "install-cli.sh: attempt $ATTEMPT/$ATTEMPTS failed: $REASON" >&2
  ATTEMPT=$((ATTEMPT + 1))
  if [ "$ATTEMPT" -le "$ATTEMPTS" ]; then
    echo "install-cli.sh: retrying in ${WAIT}s" >&2
    sleep "$WAIT"
    WAIT=$((WAIT * 2))
  fi
done

echo "install-cli.sh: the do-harness CLI could not be installed after $ATTEMPTS attempt(s); refusing to run the gate without it." >&2
exit 1
