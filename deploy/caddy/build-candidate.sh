#!/usr/bin/env bash
# FE-09 M5: builds the candidate Caddy files from the running ones. Reads <pms-dir>, writes only <out-dir>, reloads nothing.
#   build-candidate.sh <pms-dir> <out-dir>        on the VPS: build-candidate.sh /opt/hotel-pms /opt/hotel-pms/m5-candidate/out
# The two snippets are taken from the directory of this script. Exactly one `import` line is added to each of Caddyfile and
# caddy-sites/website.caddy; the Basic Auth hash in website.caddy is copied, never printed.
set -euo pipefail

[ $# -eq 2 ] || { echo "usage: $0 <pms-dir> <out-dir>" >&2; exit 64; }
src=$1
out=$2
here=$(cd "$(dirname "$0")" && pwd)

die() { echo "ERROR: $*" >&2; exit 1; }

for f in "$src/Caddyfile" "$src/caddy-sites/website.caddy" "$here/hardening-pms.snippet" "$here/hardening-website.snippet"; do
  [ -f "$f" ] || die "missing file: $f"
done
[ ! -e "$out" ] || die "$out already exists: remove it or choose another directory"

# insert_after <input> <output> <anchor regex> <line>: adds <line> after the one line that matches <anchor regex>.
insert_after() {
  if grep -qF -- "${4#"${4%%[![:space:]]*}"}" "$1"; then die "$1 already imports the snippet: M5 is already applied"; fi
  [ "$(grep -cE -- "$3" "$1")" = 1 ] || die "$1: expected exactly one line matching $3 (the running file differs from the surveyed one)"
  ANCHOR=$3 LINE=$4 awk '{ print } $0 ~ ENVIRON["ANCHOR"] { print ENVIRON["LINE"] }' "$1" >"$2"
}

mkdir -p -m 700 "$out"
mkdir "$out/caddy-sites"
cp "$src/caddy-sites/"*.caddy "$out/caddy-sites/"
insert_after "$src/Caddyfile" "$out/Caddyfile" \
  '^[[:space:]]*import /etc/caddy/email-assets[.]caddy[[:space:]]*$' '    import sites/hardening-pms.snippet'
insert_after "$src/caddy-sites/website.caddy" "$out/caddy-sites/website.caddy" \
  '^[[:space:]]*encode zstd gzip[[:space:]]*$' "$(printf '\timport hardening-website.snippet')"
cp "$here/hardening-pms.snippet" "$here/hardening-website.snippet" "$out/caddy-sites/"
chmod 755 "$out/caddy-sites"
chmod 644 "$out/Caddyfile" "$out/caddy-sites/"*

echo "candidate written to $out"
