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
# Supply chain: the default installer URL is a full upstream commit, and
# the downloaded shell file is verified against a pinned SHA-256 BEFORE it
# is executed, so a moved or tampered installer cannot run here. The
# binary itself still comes from the newest published release tag by
# default (or from DO_HARNESS_VERSION when it is set), and the download
# retries stay bounded — an integrity mismatch is just another retryable
# attempt failure, and a failed check never appends to GITHUB_PATH.
#
# DO_HARNESS_VERSION pins a release (empty means the newest published tag,
# the installer's own default). DO_HARNESS_INSTALL_URL overrides the
# installer location for tests and MUST be paired with
# DO_HARNESS_INSTALL_SHA256, because the pinned digest only describes the
# pinned URL. DO_HARNESS_INSTALL_SHA256 without a URL override re-pins the
# digest (the tests use it to trust their fixture installer).
#
# Updating the installer independently of the binary: review the new
# upstream commit, then set both values in this file together —
#
#   INSTALL_COMMIT=<full sha of d-o-hub/do-harness>
#   curl -fsSL "https://raw.githubusercontent.com/d-o-hub/do-harness/$INSTALL_COMMIT/scripts/install.sh" | sha256sum
#
# and copy the URL (with the new commit) and the digest into
# INSTALL_PINNED_URL / INSTALL_PINNED_SHA256 below. Never update one
# without the other: a URL whose digest was not recomputed, or a digest
# for a URL that changed, fails closed on the integrity check.
set -u

INSTALL_COMMIT="f3197b5885ee3fe7fe3c1e8aca88d01587d699b8"
INSTALL_PINNED_URL="https://raw.githubusercontent.com/d-o-hub/do-harness/$INSTALL_COMMIT/scripts/install.sh"
INSTALL_PINNED_SHA256="6d0ba39e9954632609663d3d47d6188df5c61050cbd281625ffadbe2f509d811"
INSTALL_URL="${DO_HARNESS_INSTALL_URL:-$INSTALL_PINNED_URL}"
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

EXPECTED_SHA256="${DO_HARNESS_INSTALL_SHA256:-}"
if [ -z "$EXPECTED_SHA256" ]; then
  if [ "$INSTALL_URL" != "$INSTALL_PINNED_URL" ]; then
    echo "install-cli.sh: DO_HARNESS_INSTALL_URL was overridden; pair it with DO_HARNESS_INSTALL_SHA256, because the pinned digest only describes the pinned URL" >&2
    exit 2
  fi
  EXPECTED_SHA256="$INSTALL_PINNED_SHA256"
fi
if [ "${#EXPECTED_SHA256}" -ne 64 ] || [ -n "$(printf '%s' "$EXPECTED_SHA256" | tr -d '0-9a-f')" ]; then
  echo "install-cli.sh: DO_HARNESS_INSTALL_SHA256 must be 64 lowercase hex digits" >&2
  exit 2
fi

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
  elif ! ACTUAL_SHA256="$(sha256sum "$TMP" 2>/dev/null)"; then
    REASON="the installer SHA-256 could not be computed"
  else
    ACTUAL_SHA256="${ACTUAL_SHA256%%[!0-9a-f]*}"
    if [ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]; then
      REASON="the installer download failed its SHA-256 check (got ${ACTUAL_SHA256:-none}, expected $EXPECTED_SHA256)"
    elif [ -n "${DO_HARNESS_VERSION:-}" ]; then
      DO_HARNESS_VERSION="$DO_HARNESS_VERSION" sh "$TMP" ||
        REASON="the installer exited nonzero"
    else
      sh "$TMP" || REASON="the installer exited nonzero"
    fi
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
