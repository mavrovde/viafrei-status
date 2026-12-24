#!/usr/bin/env bash
# Does the registry refuse a pull without sign-in?
#   scripts/ghcr-private.sh ghcr.io/<owner>/<name> sha256:<digest>
# Call it only for an image that was pushed: a package that does not exist is
# refused in the same way. Exit 0: refused. 1: readable by anyone. 2: could not tell.
set -uo pipefail
IMAGE="${1:-}"
DIGEST="${2:-}"
CURL="${CURL:-curl}"
[[ $IMAGE =~ ^ghcr\.io/[a-z0-9-]+/[a-z0-9._-]+$ && $DIGEST =~ ^sha256:[0-9a-f]{64}$ ]] \
  || { echo "usage: ghcr-private.sh ghcr.io/<owner>/<name> sha256:<digest>" >&2; exit 2; }
name="${IMAGE#ghcr.io/}"
ask() { "$CURL" -q -s -o /dev/null -w '%{http_code}' --max-time 15 "$1"; }
token="$(ask "https://ghcr.io/token?scope=repository:$name:pull")"
manifest="$(ask "https://ghcr.io/v2/$name/manifests/$DIGEST")"
case "$token:$manifest" in
  200:* | *:200)
    echo "::error::$IMAGE is readable without sign-in (token $token, manifest $manifest)"
    exit 1
    ;;
  40[13]:40[134]) echo "$IMAGE refuses a pull without sign-in (token $token, manifest $manifest)" ;;
  *)
    echo "::error::cannot tell whether $IMAGE is private (token $token, manifest $manifest)"
    exit 2
    ;;
esac
