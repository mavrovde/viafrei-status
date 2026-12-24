#!/usr/bin/env bash
# Starts the image as production does (not root, read-only, no capabilities)
# and asks it for every path.
#   scripts/image-smoke.sh <image> [version]
# With a version, the image's label has to name it. Exit 1: wrong. Exit 2: could not check.
set -uo pipefail
IMAGE="${1:-}"
VERSION="${2:-}"
[ -n "$IMAGE" ] || { echo "usage: image-smoke.sh <image> [version]" >&2; exit 2; }
SITE="$(cd "$(dirname "$0")/../site" && pwd)"
T="$(mktemp -d)" || exit 2
CID=""
trap '[ -n "$CID" ] && docker rm -f "$CID" > /dev/null 2>&1; rm -rf "$T"' EXIT
fails=0
check() { if [ "$2" -eq 0 ]; then echo "  ok  $1"; else echo "  BAD $1"; fails=$((fails + 1)); fi; }

CID="$(docker run -d --read-only --tmpfs /tmp:rw,size=16m --cap-drop ALL --security-opt no-new-privileges \
  -p 127.0.0.1::8080 "$IMAGE")" || { echo "the image did not start" >&2; exit 2; }
ADDR="$(docker port "$CID" 8080/tcp | head -n 1)"
[ -n "$ADDR" ] || { docker logs "$CID" >&2; exit 2; }

get() { curl -s -m 5 -D "$T/head" -o "$T/body" -w '%{http_code}' "http://$ADDR$1"; }
code=000
for _ in $(seq 1 20); do
  code="$(get /healthz)"
  [ "$code" = 200 ] && break
  sleep 0.5
done
[ "$code" = 200 ] || { docker logs "$CID" >&2; echo "no answer in 10 s" >&2; exit 2; }

[ "$(docker inspect -f '{{.Config.User}}' "$CID")" = 101:101 ]; check "does not run as root" $?
if [ -n "$VERSION" ]; then
  [ "$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$CID")" = "$VERSION" ]
  check "the label names version $VERSION" $?
fi

page() { # page <path> <file> <type>
  [ "$(get "$1")" = 200 ] && cmp -s "$T/body" "$SITE/$2" && grep -qiE "^content-type: $3" "$T/head"
  check "$1 answers 200 with $2, byte for byte, as $3" $?
  grep -qi '^x-content-type-options: nosniff' "$T/head" && grep -qi '^cache-control: public, max-age=3600' "$T/head"
  check "$1 carries nosniff and one hour of cache" $?
}
page / index.html text/html
page /robots.txt robots.txt text/plain
page /sitemap.xml sitemap.xml text/xml

for p in /index.html /status.json /de/fuel /mcp /nginx.conf /.git/config /robots.txt/; do
  [ "$(get "$p")" = 404 ]
  check "$p is a 404" $?
done
! grep -qiE '^server: nginx/' "$T/head"; check "the server's version is not named" $?

echo "image-smoke: $fails wrong"
[ "$fails" -eq 0 ]
