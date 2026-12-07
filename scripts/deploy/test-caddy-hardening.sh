#!/usr/bin/env bash
# FE-09 M5: tests deploy/caddy/ on a real Caddy in throwaway Docker containers. Nothing is sent outside this machine.
#   scripts/deploy/test-caddy-hardening.sh
# To test on the files that run on the VPS instead of the built-in copy of their structure, set all three:
#   BASE_CADDYFILE=... BASE_WEBSITE_CADDY=<...with __BASIC_AUTH_USER__ / __BASIC_AUTH_HASH__> BASE_EMAIL_ASSETS=...
# Only the containers and the network this run creates are removed.
# The PMS repository (PMS_REPO, default ../hotel) is read to check that a re-install from its examples keeps M5.
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
IMAGE=${CADDY_IMAGE:-caddy:2.11.7-alpine}
RUN=m5test-$$
SUBNET=10.231.19
CADDY_IP=$SUBNET.2
WEB_IP=$SUBNET.10
OTHER_IP=$SUBNET.11
PMS=pmshotelvietnam.com
SITE=customer.pmshotelvietnam.com
USER_NAME=m5probeuser
PASSWORD=m5-test-password-not-a-secret
TMP=$(mktemp -d)
PASS=0
FAIL=0

cleanup() {
  docker rm -f "$RUN-caddy" "$RUN-app" "$RUN-web" "$RUN-other" >/dev/null 2>&1
  docker network rm "$RUN" >/dev/null 2>&1
  rm -rf "$TMP"
}
trap cleanup EXIT

die() { echo "ERROR: $*" >&2; exit 1; }
ok() { PASS=$((PASS + 1)); }
bad() { FAIL=$((FAIL + 1)); echo "FAIL  $*"; }
eq() { if [ "$2" = "$3" ]; then ok; else bad "$1: expected '$3', got '$2'"; fi; }
has() { case "$2" in *"$3"*) ok ;; *) bad "$1: '$3' not in '$2'" ;; esac; }

# ---- running configuration (before M5) -------------------------------------------------------------
mkdir -p "$TMP/running/caddy-sites" "$TMP/assets/theme-v1" "$TMP/assets/logo"
echo image >"$TMP/assets/theme-v1/hotel-banner.jpg"
HASH=$(docker run --rm --network none "$IMAGE" caddy hash-password --plaintext "$PASSWORD") || die "cannot run $IMAGE"

if [ -n "${BASE_CADDYFILE:-}" ]; then
  cp "$BASE_CADDYFILE" "$TMP/running/Caddyfile"
  cp "$BASE_EMAIL_ASSETS" "$TMP/running/email-assets.caddy"
  cp "$BASE_WEBSITE_CADDY" "$TMP/running/caddy-sites/website.caddy"
else
  cat >"$TMP/running/Caddyfile" <<'EOF'
{
	servers {
		trusted_proxies static 172.19.0.10/32
	}
	log default {
		format filter {
			wrap json
			fields {
				request>headers delete
				request>remote_ip delete
				request>remote_port delete
				request>client_ip delete
				request>uri regexp \?.* ?REDACTED
				resp_headers delete
			}
		}
	}
}
import sites/*.caddy
pmshotelvietnam.com, www.pmshotelvietnam.com {
    encode zstd gzip
    @not_email_assets not path /email-assets/*
    log_skip @not_email_assets
    log email_assets {
        output stdout
        format filter {
            wrap json
            fields {
                request>remote_ip delete
                request>client_ip delete
                request>remote_port delete
                request>headers delete
                request>tls delete
                request>uri regexp \?.* ""
                user_id delete
                resp_headers delete
            }
        }
    }
    import /etc/caddy/email-assets.caddy
    reverse_proxy app:8080
}
EOF
  cat >"$TMP/running/email-assets.caddy" <<'EOF'
handle /email-assets/* {
	respond "image" 200
}
EOF
  cat >"$TMP/running/caddy-sites/website.caddy" <<'EOF'
customer.pmshotelvietnam.com {
	header X-Robots-Tag "noindex, nofollow"
	header >X-Robots-Tag "noindex, nofollow"
	basic_auth {
		__BASIC_AUTH_USER__ __BASIC_AUTH_HASH__
	}
	encode zstd gzip
	reverse_proxy hotel-website:3000 {
		header_up X-Client-IP {remote_host}
		header_up -Authorization
	}
}
EOF
fi
sed -i.bak -e "s|__BASIC_AUTH_USER__|$USER_NAME|" -e "s|__BASIC_AUTH_HASH__|$HASH|" "$TMP/running/caddy-sites/website.caddy"
rm -f "$TMP/running/caddy-sites/website.caddy.bak"

# ---- candidate, built by the same script the VPS runs ----------------------------------------------
bash "$ROOT/deploy/caddy/build-candidate.sh" "$TMP/running" "$TMP/candidate" >/dev/null || die "build-candidate.sh failed"
added=$(diff "$TMP/running/Caddyfile" "$TMP/candidate/Caddyfile" | grep -c '^[<>]')
eq "Caddyfile: exactly one line added" "$added" 1
added=$(diff "$TMP/running/caddy-sites/website.caddy" "$TMP/candidate/caddy-sites/website.caddy" | grep -c '^[<>]')
eq "website.caddy: exactly one line added" "$added" 1
if bash "$ROOT/deploy/caddy/build-candidate.sh" "$TMP/candidate" "$TMP/twice" >/dev/null 2>&1; then
  bad "build-candidate.sh must refuse files that already carry M5"
else ok; fi

# The PMS repository holds the files a re-install of the proxy starts from: they must produce exactly what M5 installs.
PMS_CADDY=${PMS_REPO:-$ROOT/../hotel}/scripts/deploy/caddy
if [ -d "$PMS_CADDY" ]; then
  for f in hardening-pms.snippet hardening-website.snippet; do
    if cmp -s "$ROOT/deploy/caddy/$f" "$PMS_CADDY/$f"; then ok; else bad "$f differs between the two repositories"; fi
  done
  mkdir -p "$TMP/example/caddy-sites" "$TMP/stripped/caddy-sites"
  cat "$PMS_CADDY/website.Caddyfile.example" "$PMS_CADDY/pms-site.Caddyfile.example" >"$TMP/example/Caddyfile"
  cp "$PMS_CADDY/website-site.caddy.example" "$TMP/example/caddy-sites/website.caddy"
  grep -v 'import sites/hardening-pms.snippet' "$TMP/example/Caddyfile" >"$TMP/stripped/Caddyfile"
  grep -v 'import hardening-website.snippet' "$TMP/example/caddy-sites/website.caddy" >"$TMP/stripped/caddy-sites/website.caddy"
  bash "$ROOT/deploy/caddy/build-candidate.sh" "$TMP/stripped" "$TMP/rebuilt" >/dev/null || bad "build-candidate.sh on the PMS examples"
  for f in Caddyfile caddy-sites/website.caddy; do
    if cmp -s "$TMP/rebuilt/$f" "$TMP/example/$f"; then ok; else bad "PMS example of $f does not carry M5 as it is installed"; fi
  done
else
  echo "NOT VERIFIED: PMS repository not found at $PMS_CADDY"
fi

# Test-only adjustments: the test network's addresses and Caddy's local CA instead of public certificates.
localise() {
  sed -i.bak "s|172\.19\.0\.10|$WEB_IP|g" "$@"
  for f in "$@"; do rm -f "$f.bak"; done
}
with_local_certs() { awk '!done && /^\{$/ { print; print "\tlocal_certs\n\tskip_install_trust"; done = 1; next } { print }' "$1" >"$1.new" && cat "$1.new" >"$1" && rm "$1.new"; }
localise "$TMP/running/Caddyfile" "$TMP/candidate/Caddyfile" "$TMP/candidate/caddy-sites/hardening-pms.snippet"
with_local_certs "$TMP/running/Caddyfile"
with_local_certs "$TMP/candidate/Caddyfile"

# The live files are mounted like on the VPS; applying and rolling back is `cp` in place plus `caddy reload`.
mkdir -p "$TMP/live/caddy-sites"
cp "$TMP/running/Caddyfile" "$TMP/live/Caddyfile"
cp "$TMP/running/caddy-sites/website.caddy" "$TMP/live/caddy-sites/website.caddy"
cp "$TMP/running/email-assets.caddy" "$TMP/live/email-assets.caddy"

cat >"$TMP/app.Caddyfile" <<'EOF'
:8080 {
	header Strict-Transport-Security "max-age=31536000 ; includeSubDomains"
	respond "APP xff=[{header.X-Forwarded-For}] fwd=[{header.Forwarded}] port=[{header.X-Forwarded-Port}] prefix=[{header.X-Forwarded-Prefix}] ssl=[{header.X-Forwarded-Ssl}] real=[{header.X-Real-IP}] host=[{header.X-Forwarded-Host}] proto=[{header.X-Forwarded-Proto}]" 200
}
EOF
cat >"$TMP/web.Caddyfile" <<'EOF'
:3000 {
	respond "WEB xcip=[{header.X-Client-IP}] auth=[{header.Authorization}] xff=[{header.X-Forwarded-For}] fwd=[{header.Forwarded}] port=[{header.X-Forwarded-Port}] real=[{header.X-Real-IP}]" 200
}
EOF

docker network create --subnet "$SUBNET.0/24" "$RUN" >/dev/null || die "cannot create the test network"
docker run -d --name "$RUN-app" --network "$RUN" --ip "$SUBNET.20" --network-alias app -v "$TMP/app.Caddyfile":/etc/caddy/Caddyfile:ro "$IMAGE" >/dev/null || die app
docker run -d --name "$RUN-web" --network "$RUN" --ip "$WEB_IP" --network-alias hotel-website -v "$TMP/web.Caddyfile":/etc/caddy/Caddyfile:ro "$IMAGE" >/dev/null || die web
docker run -d --name "$RUN-other" --network "$RUN" --ip "$OTHER_IP" "$IMAGE" sleep 3600 >/dev/null || die other
docker run -d --name "$RUN-caddy" --network "$RUN" --ip "$CADDY_IP" -p 127.0.0.1::443 \
  -v "$TMP/live/Caddyfile":/etc/caddy/Caddyfile:ro -v "$TMP/live/caddy-sites":/etc/caddy/sites:ro \
  -v "$TMP/live/email-assets.caddy":/etc/caddy/email-assets.caddy:ro -v "$TMP/assets":/srv/email-assets:ro "$IMAGE" >/dev/null || die caddy
HOST_PORT=$(docker port "$RUN-caddy" 443/tcp | head -n1 | sed 's/.*://')

# from <web|other> <host> <path> [curl options]: prints the body, then the status on the last line.
from() {
  local c=$1 host=$2 path=$3
  shift 3
  docker exec "$RUN-$c" curl -sk -m 10 --path-as-is --resolve "$host:443:$CADDY_IP" -w '\n%{http_code}' "$@" "https://$host$path"
}
# internet <host> <path> [curl options]: from this machine through the published port (Caddy sees a Docker gateway address).
internet() {
  local host=$1 path=$2
  shift 2
  curl -sk -m 10 --path-as-is --resolve "$host:$HOST_PORT:127.0.0.1" -w '\n%{http_code}' "$@" "https://$host:$HOST_PORT$path"
}
status() { tail -n1; }
headers_of() { local c=$1 host=$2 path=$3; shift 3; from "$c" "$host" "$path" -D - -o /dev/null "$@" | tr -d '\r'; }

for _ in $(seq 1 40); do
  [ "$(from other "$PMS" /login | status)" = 200 ] && break
  sleep 0.5
done

AUTH=(-u "$USER_NAME:$PASSWORD")
reload() { docker exec "$RUN-caddy" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; }

# hsts <from> <host> <path> [curl options]: the Strict-Transport-Security lines of the answer, lower case.
hsts() { headers_of "$@" | grep -i '^strict-transport-security:' | tr 'A-Z' 'a-z'; }
EMAIL_IMAGE=/email-assets/theme/v1/hotel-banner.jpg

# ---- before ----------------------------------------------------------------------------------------
before_login=$(hsts other "$PMS" /login)
before_www=$(hsts other "www.$PMS" /login)
before_image=$(hsts other "$PMS" "$EMAIL_IMAGE")
before_api=$(hsts web "$PMS" /api/public/v1/site-config)
eq "before: public API reachable from another address" "$(from other "$PMS" /api/public/v1/site-config | status)" 200

# ---- apply -----------------------------------------------------------------------------------------
cp "$TMP/candidate/caddy-sites/"*.snippet "$TMP/live/caddy-sites/"
cp "$TMP/candidate/caddy-sites/website.caddy" "$TMP/live/caddy-sites/website.caddy"
cp "$TMP/candidate/Caddyfile" "$TMP/live/Caddyfile"
reload || die "caddy reload of the candidate failed"
sleep 1

# A. public API restriction
for p in /api/public/v1 /api/public/v1/site-config '/bookings/../api/public/v1/site-config'; do
  eq "website container reaches $p" "$(from web "$PMS" "$p" | status)" 200
done
out=$(from web "$PMS" /api/public/v1/site-config -H 'X-Forwarded-For: 203.0.113.9')
has "website calls keep the guest address" "$out" "xff=[203.0.113.9, $WEB_IP]"

for p in /api/public/v1 /api/public/v1/ /api/public/v1/site-config '/api/public/v1/bookings/reconcile?idempotencyKey=x' \
  /API/Public/V1/site-config //api//public/v1/site-config /login/../api/public/v1/site-config /api/./public/v1/site-config \
  /api/%70ublic/v1/site-config /api%2Fpublic%2Fv1%2Fsite-config /api/public/%2e%2e/public/v1/site-config \
  '/api;x/public/v1/site-config' '/x/..;/api/public/v1/site-config' '/api/public/v1;x/site-config' '/api/public/v1/site-config%3Bx'; do
  eq "other address blocked: $p" "$(from other "$PMS" "$p" | status)" 404
done
eq "blocked on www" "$(from other "www.$PMS" /api/public/v1/site-config | status)" 404
eq "blocked: POST" "$(from other "$PMS" /api/public/v1/bookings -X POST -d x=1 | status)" 404
eq "blocked: HEAD" "$(from other "$PMS" /api/public/v1/site-config -I -o /dev/null | status)" 404
eq "blocked: spoofed forwarding headers" "$(from other "$PMS" /api/public/v1/site-config -H "X-Forwarded-For: $WEB_IP" \
  -H "X-Client-IP: $WEB_IP" -H "X-Real-IP: $WEB_IP" -H "Forwarded: for=$WEB_IP" | status)" 404
eq "blocked: through the published port" "$(internet "$PMS" /api/public/v1/site-config | status)" 404
eq "blocked answer carries nothing of the PMS" "$(from other "$PMS" /api/public/v1/site-config | sed '$d')" ""

eq "website domain: no credentials" "$(from other "$SITE" /api/public/v1/site-config | status)" 401
eq "website domain: with credentials" "$(from other "$SITE" /api/public/v1/site-config "${AUTH[@]}" | status)" 404
eq "website domain: exact prefix" "$(from other "$SITE" /api/public/v1 "${AUTH[@]}" | status)" 404
eq "website domain: page still served" "$(from other "$SITE" /en "${AUTH[@]}" | status)" 200
eq "website domain: health still served" "$(from other "$SITE" /api/health "${AUTH[@]}" | status)" 200

for p in /login /api/public /api/public/v10/x /api/reservations; do
  eq "PMS unaffected: $p" "$(from other "$PMS" "$p" | status)" 200
done
eq "PMS unaffected: SePay webhook POST" "$(from other "$PMS" /api/integrations/sepay/abc/webhook -X POST -d '{}' | status)" 200
eq "PMS unaffected: e-mail image" "$(from other "$PMS" /email-assets/theme/v1/hotel-banner.jpg | status)" 200

# B. forged forwarding headers
FORGED=(-H 'X-Forwarded-For: 203.0.113.9' -H 'Forwarded: for=203.0.113.9;host=evil.example' -H 'X-Forwarded-Port: 1'
  -H 'X-Forwarded-Prefix: /evil' -H 'X-Forwarded-Ssl: off' -H 'X-Real-IP: 203.0.113.9' -H 'X-Forwarded-Host: evil.example'
  -H 'X-Forwarded-Proto: http' -H 'X-Client-IP: 203.0.113.9')
eq "PMS sees only the real address and no forged header" "$(from other "$PMS" /login "${FORGED[@]}" | sed '$d')" \
  "APP xff=[$OTHER_IP] fwd=[] port=[] prefix=[] ssl=[] real=[] host=[$PMS] proto=[https]"
eq "website sees only the real address and no forged header" "$(from other "$SITE" / "${AUTH[@]}" "${FORGED[@]}" | sed '$d')" \
  "WEB xcip=[$OTHER_IP] auth=[] xff=[$OTHER_IP] fwd=[] port=[] real=[]"

# C. HSTS: the PMS domains keep exactly what they sent before; the website sends the short value, also on answers of Caddy.
APP_HSTS="strict-transport-security: max-age=31536000 ; includesubdomains"
SITE_HSTS="strict-transport-security: max-age=300"
eq "HSTS PMS before M5 is the application's" "$before_login" "$APP_HSTS"
eq "HSTS PMS page unchanged" "$(hsts other "$PMS" /login)" "$before_login"
eq "HSTS www unchanged" "$(hsts other "www.$PMS" /login)" "$before_www"
eq "HSTS PMS API from the website unchanged" "$(hsts web "$PMS" /api/public/v1/site-config)" "$before_api"
eq "HSTS e-mail image unchanged" "$(hsts other "$PMS" "$EMAIL_IMAGE")" "$before_image"
eq "HSTS PMS blocked API: Caddy adds none" "$(hsts other "$PMS" /api/public/v1/site-config)" ""
eq "HSTS website 401" "$(hsts other "$SITE" /)" "$SITE_HSTS"
eq "HSTS website 200" "$(hsts other "$SITE" / "${AUTH[@]}")" "$SITE_HSTS"
eq "HSTS website 404" "$(hsts other "$SITE" /api/public/v1 "${AUTH[@]}")" "$SITE_HSTS"
has "website 401 keeps noindex" "$(headers_of other "$SITE" /)" "noindex, nofollow"

# D. access log and error log
PROBE=(-H 'Cookie: s=PROBESECRET' -H 'Referer: https://PROBESECRET.invalid/' -A PROBESECRET -H 'X-Manage-Session: PROBESECRET'
  -H 'X-PMS-Service-Key: PROBESECRET' -H 'Idempotency-Key: PROBESECRET')
from other "$SITE" '/probe?token=PROBESECRET&email=PROBESECRET@example.invalid' "${AUTH[@]}" "${PROBE[@]}" >/dev/null
from other "$SITE" /probe-body "${AUTH[@]}" -X POST -d 'guest=PROBESECRET' >/dev/null
from other "$SITE" /probe-denied -u 'PROBESECRET:PROBESECRET' >/dev/null
from other "$PMS" '/pms-only-path?x=PROBESECRET' "${PROBE[@]}" >/dev/null
docker stop -t 1 "$RUN-web" "$RUN-app" >/dev/null
eq "website down: 502" "$(from other "$SITE" '/probe-502?token=PROBESECRET' "${AUTH[@]}" "${PROBE[@]}" | status)" 502
eq "HSTS website 502" "$(hsts other "$SITE" / "${AUTH[@]}")" "$SITE_HSTS"
eq "HSTS PMS 502: Caddy adds none" "$(hsts other "$PMS" /login)" ""
sleep 1

docker exec "$RUN-caddy" cat /data/access-logs/website.log >"$TMP/access.log" 2>/dev/null || bad "access log file missing"
docker logs "$RUN-caddy" >"$TMP/stdout.log" 2>&1
python3 -I - "$TMP/access.log" "$USER_NAME" <<'PY'
import json, sys
path, user = sys.argv[1], sys.argv[2]
top = {"level", "ts", "logger", "msg", "request", "bytes_read", "duration", "size", "status"}
inner = {"client_ip", "proto", "method", "host", "uri"}
text = open(path, encoding="utf-8").read()
lines = [json.loads(line) for line in text.splitlines() if line.strip()]
problems = []
if not lines:
    problems.append("no access line")
for e in lines:
    if set(e) - top or set(e["request"]) - inner:
        problems.append("unexpected field: %s" % sorted((set(e) - top) | (set(e["request"]) - inner)))
    if not {"status", "duration"} <= set(e) or not inner <= set(e["request"]):
        problems.append("missing field")
    if "?" in e["request"]["uri"]:
        problems.append("query string kept")
    if not e["request"]["client_ip"].endswith(".0"):
        problems.append("address not masked: %s" % e["request"]["client_ip"])
    if e["request"]["host"] != "customer.pmshotelvietnam.com":
        problems.append("another site in the log: %s" % e["request"]["host"])
for needle in ("PROBESECRET", user):
    if needle in text:
        problems.append("log contains %s" % needle)
for wanted in ("/probe", "/probe-body", "/probe-denied", "/probe-502"):
    if not any(e["request"]["uri"] == wanted for e in lines):
        problems.append("no line for %s" % wanted)
for p in sorted(set(problems)):
    print("FAIL  access log: " + p)
sys.exit(1 if problems else 0)
PY
if [ $? -eq 0 ]; then ok; else bad "access log"; fi
eq "container log: no secret, header, address or user name" \
  "$(grep -v '"logger":"admin' "$TMP/stdout.log" | grep -cE "PROBESECRET|$USER_NAME|\"headers\"|\"remote_ip\"|\"client_ip\"")" 0
eq "container log: no website access line" "$(grep -c 'http.log.access.website_access' "$TMP/stdout.log")" 0
eq "PMS pages are still not access logged" "$(grep -c 'pms-only-path.*"status":200' "$TMP/stdout.log")" 0
adapted=$(docker exec "$RUN-caddy" caddy adapt --config /etc/caddy/Caddyfile --adapter caddyfile 2>/dev/null)
has "rotation and retention are set" "$adapted" '"roll_interval":86400000000000,"roll_keep":14,"roll_keep_days":14,"roll_size_mb":10'

# ---- rollback --------------------------------------------------------------------------------------
docker start "$RUN-web" "$RUN-app" >/dev/null
cp "$TMP/running/Caddyfile" "$TMP/live/Caddyfile"
cp "$TMP/running/caddy-sites/website.caddy" "$TMP/live/caddy-sites/website.caddy"
reload || bad "caddy reload of the rollback failed"
sleep 2
eq "rollback: previous behaviour" "$(from other "$PMS" /api/public/v1/site-config | status)" 200

echo "passed=$PASS failed=$FAIL"
[ "$FAIL" -eq 0 ]
