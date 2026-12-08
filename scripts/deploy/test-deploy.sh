#!/usr/bin/env bash
# Local test of deploy-production.sh (STG-WEB-03; Basic Auth modes STG-WEB-BUG-02). No SSH, no real VPS, no GHCR, no real PMS.
#
#   scripts/deploy/test-deploy.sh [existing linux/amd64 website image]     (default hotel-website:stg-web-02)
#
# The "VPS" is this machine: a fake `ssh` runs the remote snippets locally, the real Docker runs them against a fixture
# directory, a throwaway registry, an --internal network named hotel-web and a stand-in Caddy container that holds the
# PMS alias (so nothing can reach the real PMS). `docker buildx build` is replaced by a thin layer on the existing image.
# It refuses to start if any resource with these names already exists, and removes only what it created.
set -uo pipefail

BASE_IMAGE="${1:-hotel-website:stg-web-02}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
REAL_DOCKER="$(command -v docker)"
REAL_CURL="$(command -v curl)"
HELPER_IMAGE="$BASE_IMAGE"
REGISTRY_NAME="hotel-website-test-registry"
REGISTRY="127.0.0.1:5055"

"$REAL_DOCKER" image inspect "$BASE_IMAGE" >/dev/null 2>&1 || { echo "Image not found: $BASE_IMAGE (build it first)." >&2; exit 1; }
for c in hotel-website hotel-pms-caddy "$REGISTRY_NAME"; do
  "$REAL_DOCKER" container inspect "$c" >/dev/null 2>&1 && { echo "A container named $c already exists; not touching it." >&2; exit 1; }
done
"$REAL_DOCKER" network inspect hotel-web >/dev/null 2>&1 && { echo "A network named hotel-web already exists; not touching it." >&2; exit 1; }

T="$(mktemp -d "${TEST_BASE:-/tmp}/hotel-website-deploy-test.XXXXXX")"
T="$(cd "$T" && pwd -P)"
PASSED=0; FAILED=0; CREATED_NET=0

cleanup() {
  "$REAL_DOCKER" rm -f hotel-website hotel-pms-caddy "$REGISTRY_NAME" >/dev/null 2>&1
  if [ "$CREATED_NET" = "1" ]; then "$REAL_DOCKER" network rm hotel-web >/dev/null 2>&1; fi
  for i in $("$REAL_DOCKER" image ls --format '{{.Repository}}:{{.Tag}}' | grep -E "^($REGISTRY|ghcr.io/test-owner)/hotel-website:"); do
    "$REAL_DOCKER" image rm "$i" >/dev/null 2>&1
  done
  if [ "${KEEP:-0}" = "1" ]; then echo "Kept: $T"; else rm -rf "$T"; fi
}
trap cleanup EXIT

pass() { PASSED=$((PASSED + 1)); echo "  PASS  $1"; }
fail() { FAILED=$((FAILED + 1)); echo "  FAIL  $1"; }
is() { if [ "$2" = "$3" ]; then pass "$1"; else fail "$1 (expected '$3', got '$2')"; fi; }
says() { if grep -qE -- "$2" "$T/out.log"; then pass "$1"; else fail "$1 (not in output: $2)"; fi; }
lacks() { if grep -qE -- "$2" "$T/out.log"; then fail "$1 (found in output: $2)"; else pass "$1"; fi; }

# --- fake tools ---------------------------------------------------------------------------------------------------
mkdir -p "$T/bin" "$T/tmp" "$T/state" "$T/empty-context"
cat >"$T/bin/ssh" <<'SH'
#!/bin/bash
cmd="${@: -1}"
[ "$cmd" = "true" ] && exit 0
FAKE_REMOTE=1 exec /bin/bash -c "$cmd"
SH
cat >"$T/bin/uname" <<'SH'
#!/bin/bash
if [ "${1:-}" = "-m" ] && [ -n "${FAKE_REMOTE:-}" ]; then echo x86_64; else exec /usr/bin/uname "$@"; fi
SH
# The public site. Defaults: Basic Auth disabled (200 with noindex, nofollow). Switches:
#   FAKE_PUBLIC=<code>            status of every public URL (401 for the Basic Auth mode)
#   FAKE_PATH_CODE=<path>:<code>  status of one path only (a failure after the deployment, the preflight reads /api/health)
#   FAKE_AFTER_PUBLIC=<code>      status once WEBSITE_IMAGE differs from FAKE_BASE_IMAGE, i.e. after the VPS switched
#   FAKE_NOINDEX=0                no X-Robots-Tag anywhere;  FAKE_NO_ROBOTS_PATH=<path>: none on that path
#   FAKE_ROUTE=<code>             status of the request made with the netrc file
cat >"$T/bin/curl" <<SH
#!/bin/bash
args="\$*"
url="\${@: -1}"
path="\${url#https://customer.pmshotelvietnam.com}"
echo "\$args" >>"$T/curl.log"
code="\${FAKE_PUBLIC:-200}"
case "\$path" in "\${FAKE_PATH_CODE%%:*}") code="\${FAKE_PATH_CODE#*:}" ;; esac
if [ -n "\${FAKE_AFTER_PUBLIC:-}" ] && [ "\$(sed -n 's/^WEBSITE_IMAGE=//p' "$T/vps/hotel-website/.env")" != "\${FAKE_BASE_IMAGE:-}" ]; then code="\$FAKE_AFTER_PUBLIC"; fi
case "\$args" in
  *"https://ghcr.io/token"*) echo '{"token":"test"}' ;;
  *"https://ghcr.io/v2/"*) printf '%s' "\${FAKE_GHCR:-401}" ;;
  *"--netrc-file"*"https://customer.pmshotelvietnam.com"*) printf 'HTTP/2 %s\r\nx-robots-tag: noindex, nofollow, noarchive\r\n\r\n' "\${FAKE_ROUTE:-200}" ;;
  *" -D -"*"https://customer.pmshotelvietnam.com"*)
    printf 'HTTP/2 %s\r\ncontent-type: text/plain\r\n' "\$code"
    if [ "\${FAKE_NOINDEX:-1}" = 1 ] && [ "\$path" != "\${FAKE_NO_ROBOTS_PATH:-none}" ]; then printf 'x-robots-tag: noindex, nofollow\r\n'; fi
    printf '\r\n' ;;
  *"https://customer.pmshotelvietnam.com"*) printf '%s' "\$code" ;;
  *"http://"*"127.0.0.1"*) exec "$REAL_CURL" "\$@" ;;
  *) echo "fake curl refuses: \$args" >&2; exit 7 ;;
esac
SH
cat >"$T/bin/docker" <<SH
#!/bin/bash
[ -n "\${FAKE_REMOTE:-}" ] && printf '%s\n' "\$*" | head -n1 >>"$T/remote-docker.log"
case "\$*" in
  "push ghcr.io/"*) echo "latest: digest: sha256:\$(printf 'a%.0s' {1..64}) size: 1"; exit 0 ;;
  "pull -q ghcr.io/"*) echo "fake registry: unauthorized" >&2; exit 1 ;;
  "buildx build "*)
    echo build >>"$T/build.log"
    shift 2; extra=(); tag=""; ctx=""
    while [ \$# -gt 0 ]; do
      case "\$1" in
        --label) extra+=(--label "\$2"); shift 2 ;;
        -t) tag="\$2"; shift 2 ;;
        --platform) shift 2 ;;
        --*) shift ;;
        *) ctx="\$1"; shift ;;
      esac
    done
    [ -f "\$ctx/Dockerfile" ] && [ -f "\$ctx/public/instance/hero/hero.json" ] && [ -z "\$(find "\$ctx/public/instance" -type l)" ] && echo context-ok >>"$T/build.log"
    {
      echo "FROM $BASE_IMAGE"
      case "\${FAKE_BUILD:-good}" in
        crash) echo 'CMD ["node","-e","process.exit(1)"]' ;;
        badpages) echo 'CMD ["node","-e","require(\"http\").createServer((q,s)=>{s.statusCode=q.url===\"/api/health\"?200:500;s.end()}).listen(3000)"]' ;;
        badkey) echo 'COPY badkey.js /app/badkey.js'; echo 'CMD ["node","/app/badkey.js"]' ;;
      esac
    } | "$REAL_DOCKER" build --platform linux/amd64 --provenance=false "\${extra[@]}" -t "\$tag" -f - "$T/empty-context"
    exit \$? ;;
esac
exec "$REAL_DOCKER" "\$@"
SH
chmod +x "$T/bin/"*
# A website whose PMS calls are refused (wrong service key): it logs the adapter's record and then serves normally.
cat >"$T/empty-context/badkey.js" <<'JS'
console.log(JSON.stringify({ event: 'pms_call', operation: 'getSiteConfig', outcome: 'pms-error:UNAUTHENTICATED' }))
require('/app/server.js')
JS

# --- repository and VPS fixtures ----------------------------------------------------------------------------------
mkdir -p "$T/repo/deploy" "$T/vps/hotel-website/backups" "$T/vps/hotel-pms"
cp "$REPO/deploy-production.sh" "$REPO/Dockerfile" "$REPO/.dockerignore" "$REPO/.gitignore" "$T/repo/"
cp "$REPO/deploy/compose.yaml" "$T/repo/deploy/"
cp -R "$REPO/public" "$T/repo/public"
git_repo() { git -C "$T/repo" -c user.name=test -c user.email=test@example.invalid -c commit.gpgsign=false "$@"; }
git_repo init -q && git_repo add -A && git_repo commit -qm fixture || { echo "cannot create the fixture repository" >&2; exit 1; }
: >"$T/key"; chmod 600 "$T/key"
VPS="$T/vps/hotel-website"
cp "$REPO/deploy/compose.yaml" "$VPS/compose.yaml"
KEY="$(openssl rand -hex 32)"; SECRET="$(openssl rand -hex 32)"
TS_SITE="0x4$(openssl rand -hex 10)"; TS_SECRET="0x4$(openssl rand -hex 16)"
reset_env() {
  printf '# fixture\nWEBSITE_IMAGE=%s/hotel-website:not-deployed\nWEBSITE_INTERNAL_IP=172.30.77.10\nPMS_PUBLIC_SERVICE_KEY=%s\nBOOKING_ATTEMPT_SECRET=%s\nTURNSTILE_SITE_KEY=%s\nTURNSTILE_SECRET_KEY=%s\n' "$REGISTRY" "$KEY" "$SECRET" "$TS_SITE" "$TS_SECRET" >"$VPS/.env"
  chmod 600 "$VPS/.env"
}
reset_env
echo "pms file" >"$T/vps/hotel-pms/compose.yaml"
: >"$T/remote-docker.log"; : >"$T/build.log"

deploy() {
  (cd "$T/repo" && PATH="$T/bin:$PATH" TMPDIR="$T/tmp" \
    WEB_SSH_KEY="$T/key" WEB_SSH_HOST=vps.invalid WEB_REMOTE_DIR="$VPS" WEB_PMS_DIR="$T/vps/hotel-pms" WEB_REMOTE_DOCKER=docker \
    WEB_IMAGE_REPO="${REPO_OVERRIDE:-$REGISTRY/hotel-website}" WEB_DEPLOY_STATE_DIR="$T/state" WEB_HEALTH_TIMEOUT=90 WEB_MIN_FREE_MB=100 \
    ./deploy-production.sh "$@") >"$T/out.log" 2>&1
  RC=$?
  # the next run needs a new timestamp, hence a new image tag
  sleep 1
}
fingerprint() { { cat "$VPS/.env" "$VPS/compose.yaml"; ls -A "$VPS" "$VPS/backups" "$T/vps/hotel-pms"; cat "$T/vps/hotel-pms/"*; } | shasum | cut -d' ' -f1; }
website() { "$REAL_DOCKER" container inspect -f "$1" hotel-website 2>/dev/null; }
pms_state() { "$REAL_DOCKER" container inspect -f '{{.Id}} {{.State.StartedAt}} {{.State.Status}}' hotel-pms-caddy; }
env_image() { sed -n 's/^WEBSITE_IMAGE=//p' "$VPS/.env"; }
no_locks() { if [ ! -e "$VPS/.deploy.lock" ] && [ -z "$(ls "$T/tmp" | grep 'deploy.lock')" ]; then pass "$1: locks released"; else fail "$1: a lock remains"; fi; }

echo "== 1. Infrastructure not ready (dry run)"
before="$(fingerprint)"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "exit code 2" "$RC" 2
says "reports the missing network" "network 'hotel-web' does not exist"
says "reports the missing Caddy" "Caddy container 'hotel-pms-caddy' not found"
is "nothing written on the VPS" "$(fingerprint)" "$before"

"$REAL_DOCKER" network create --internal --subnet 172.30.77.0/24 hotel-web >/dev/null || { echo "cannot create the test network" >&2; exit 1; }
CREATED_NET=1
"$REAL_DOCKER" run -d --name hotel-pms-caddy --platform linux/amd64 --network hotel-web --network-alias pmshotelvietnam.com \
  --label com.docker.compose.project=hotel-pms --entrypoint sleep "$HELPER_IMAGE" 3600 >/dev/null || exit 1
"$REAL_DOCKER" run -d --name "$REGISTRY_NAME" -p "$REGISTRY:5000" registry:2 >/dev/null || exit 1
PMS_BEFORE="$(pms_state)"
sleep 2

echo "== 2. Dry run with an existing image, infrastructure ready"
before="$(fingerprint)"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "exit code 0" "$RC" 0
says "status" "DRY-RUN OK"
is "nothing written on the VPS" "$(fingerprint)" "$before"
is "no website container" "$(website '{{.Id}}')" ""
is "nothing built" "$(grep -c . "$T/build.log")" 0

echo "== 3. Dry run with a build"
deploy --dry-run --first-deploy
is "exit code 0" "$RC" 0
is "build context holds the real instance files" "$(grep -c context-ok "$T/build.log")" 1
is "dry-run image removed" "$("$REAL_DOCKER" image ls --format '{{.Repository}}' | grep -c "^$REGISTRY/hotel-website")" 0
is "nothing written on the VPS" "$(fingerprint)" "$before"

echo "== 4. Preflight refusals"
: >"$T/build.log"
sed -i.bak 's/HOTEL_DEPLOYMENT_ENVIRONMENT: STAGING/HOTEL_DEPLOYMENT_ENVIRONMENT: PRODUCTION/' "$VPS/compose.yaml"
deploy --dry-run --first-deploy
is "PRODUCTION: exit code 1" "$RC" 1
says "PRODUCTION refused" "HOTEL_DEPLOYMENT_ENVIRONMENT .*must be exactly 'STAGING'"
mv "$VPS/compose.yaml.bak" "$VPS/compose.yaml"
sed -i.bak 's/^BOOKING_ATTEMPT_SECRET=.*/BOOKING_ATTEMPT_SECRET=/' "$VPS/.env"
deploy --first-deploy
is "missing secret: exit code 1" "$RC" 1
says "missing secret named" "required variable BOOKING_ATTEMPT_SECRET is missing"
rm -f "$VPS/.env.bak"; reset_env
sed -i.bak 's/^TURNSTILE_SECRET_KEY=.*/TURNSTILE_SECRET_KEY=/' "$VPS/.env"
deploy --first-deploy
is "missing Turnstile secret: exit code 1" "$RC" 1
says "missing Turnstile secret named" "required variable TURNSTILE_SECRET_KEY is missing"
rm -f "$VPS/.env.bak"; reset_env
sed -i.bak -e 's/^TURNSTILE_SITE_KEY=.*/TURNSTILE_SITE_KEY=1x00000000000000000000AA/' -e 's/^TURNSTILE_SECRET_KEY=.*/TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA/' "$VPS/.env"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "Turnstile test key: blocked" "$RC" 2
says "Turnstile test key refused" "Cloudflare TEST key"
rm -f "$VPS/.env.bak"; reset_env
printf 'services:\n  website:\n    ports: ["3000:3000"]\n' >"$VPS/compose.override.yaml"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "published port: blocked" "$RC" 2
says "published port refused" "publishes a port"
rm "$VPS/compose.override.yaml"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "no multilingual settings: accepted" "$RC" 0
says "defaults reported" "locales vi,en \(default\); PMS contract 1 \(default\)"
printf 'PUBLISHED_LOCALES=vi,en,ja,zh-CN,ko\nPMS_LOCALIZATION_VERSION=2\n' >>"$VPS/.env"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "multilingual settings passed: accepted" "$RC" 0
says "multilingual settings reported" "locales vi,en,ja,zh-CN,ko; PMS contract 2"
cp "$VPS/compose.yaml" "$T/compose.current"
sed -i.bak -e '/PUBLISHED_LOCALES:/d' -e '/PMS_LOCALIZATION_VERSION:/d' "$VPS/compose.yaml"; rm "$VPS/compose.yaml.bak"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "old compose.yaml drops the settings: blocked" "$RC" 2
says "dropped locales named" "PUBLISHED_LOCALES is set in .* but compose.yaml does not pass it"
says "dropped contract version named" "PMS_LOCALIZATION_VERSION is set in .* but compose.yaml does not pass it"
reset_env
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "old compose.yaml without the settings: still accepted" "$RC" 0
cp "$T/compose.current" "$VPS/compose.yaml"
printf 'PUBLISHED_LOCALES=vi,ja\nPMS_LOCALIZATION_VERSION=3\n' >>"$VPS/.env"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "invalid multilingual settings: blocked" "$RC" 2
says "invalid locale list named" "PUBLISHED_LOCALES must be a comma separated list"
says "invalid contract version named" "PMS_LOCALIZATION_VERSION must be 1 or 2"
reset_env
mkdir "$T/vps/hotel-pms/.deploy.lock"
deploy --first-deploy
is "PMS lock: exit code 1" "$RC" 1
says "PMS lock reported" "PMS deployment lock exists"
rmdir "$T/vps/hotel-pms/.deploy.lock"
mkdir "$VPS/.deploy.lock"
deploy --first-deploy
is "website lock: exit code 1" "$RC" 1
says "website lock reported" "website deployment lock exists"
if [ -d "$VPS/.deploy.lock" ]; then pass "a lock of another run is not removed"; else fail "a lock of another run was removed"; fi
rmdir "$VPS/.deploy.lock"
FAKE_PUBLIC=200 deploy --basic-auth --first-deploy
is "Basic Auth mode, site open: exit code 1" "$RC" 1
says "open site reported" "with --basic-auth STAGING must answer 401"
FAKE_PUBLIC=000 deploy --basic-auth --first-deploy
says "Basic Auth mode, site unreachable reported" "is not reachable"
FAKE_PUBLIC=401 deploy --first-deploy
is "open mode, site asks a password: exit code 1" "$RC" 1
says "password asked reported, with the way out" "Basic Auth is enabled in Caddy. Run ./deploy-production.sh --basic-auth"
FAKE_PUBLIC=000 deploy --first-deploy
is "open mode, site unreachable: exit code 1" "$RC" 1
says "open mode, site unreachable reported" "is not reachable"
FAKE_PUBLIC=418 deploy --first-deploy
is "open mode, unexpected status: exit code 1" "$RC" 1
says "unexpected status reported" "answered 418"
FAKE_NOINDEX=0 deploy --first-deploy
is "open mode, no noindex: exit code 1" "$RC" 1
says "missing noindex reported" "without X-Robots-Tag 'noindex, nofollow'"
deploy --basic-auth --no-basic-auth --first-deploy
is "both modes requested: exit code 64" "$RC" 64
WEB_BASIC_AUTH=maybe deploy --first-deploy
is "invalid WEB_BASIC_AUTH: exit code 64" "$RC" 64
mv "$T/repo/public/instance" "$T/instance.away"
deploy --first-deploy
is "no instance assets: exit code 1" "$RC" 1
says "instance assets reported" "Missing public/instance/hero/hero.json"
mv "$T/instance.away" "$T/repo/public/instance"
echo change >"$T/repo/untracked.txt"
deploy --first-deploy
is "dirty tree: exit code 1" "$RC" 1
says "dirty tree reported" "Working tree is not clean"
rm "$T/repo/untracked.txt"
deploy
is "no container without --first-deploy: exit code 1" "$RC" 1
says "asks for --first-deploy" "run: ./deploy-production.sh --first-deploy"
is "none of the refusals built an image" "$(grep -c . "$T/build.log")" 0
is "none of the refusals created a container" "$(website '{{.Id}}')" ""

echo "== 5. First deployment that crashes"
placeholder="$(env_image)"
FAKE_BUILD=crash deploy --first-deploy
is "exit code 1" "$RC" 1
says "failure detected" "failed to start|did not become healthy"
says "first deployment undone" "first deployment undone"
is "website container removed" "$(website '{{.Id}}')" ""
is ".env restored" "$(env_image)" "$placeholder"
no_locks "failed first deployment"

echo "== 6. First deployment"
others_before="$(grep -v '^WEBSITE_IMAGE=' "$VPS/.env")"
deploy --first-deploy
is "exit code 0" "$RC" 0
says "status does not claim the PMS integration" "Status +: DEPLOYED, PMS INTEGRATION NOT VERIFIED"
lacks "never reported as a plain success" "Status +: SUCCESS"
says "all page checks" "OK +page /rooms \(200\)"
says "Basic Auth disabled is the default" "Basic Auth +: disabled"
says "open mode: public health through HTTPS" "OK +Public https://customer.pmshotelvietnam.com/api/health: 200 and X-Robots-Tag noindex, nofollow"
says "open mode: public home through HTTPS" "OK +Public https://customer.pmshotelvietnam.com/: 200 and X-Robots-Tag"
says "open mode: public English home through HTTPS" "OK +Public https://customer.pmshotelvietnam.com/en: 200 and X-Robots-Tag"
says "open mode: public robots.txt through HTTPS" "OK +Public https://customer.pmshotelvietnam.com/robots.txt: 200 and X-Robots-Tag"
is "open mode needs no netrc file" "$(ls "$T/state" | grep -c '^netrc$')" 0
is "open mode never sent a password" "$(grep -c -- '--netrc-file' "$T/curl.log")" 0
says "banner check" "OK +instance banner"
says "PMS outage is a warning, not a failure" "PMS integration is NOT verified"
is "healthy" "$(website '{{.State.Health.Status}}')" healthy
is "multilingual variables reach the container, empty by default" "$(website '{{range .Config.Env}}{{println .}}{{end}}' | grep -cE '^(PUBLISHED_LOCALES|PMS_LOCALIZATION_VERSION)=$')" 2
is "WEBSITE_IMAGE is the running image" "$(env_image)" "$(website '{{.Config.Image}}')"
is "other .env lines untouched" "$(grep -v '^WEBSITE_IMAGE=' "$VPS/.env")" "$others_before"
is ".env mode kept" "$(stat -f '%Lp' "$VPS/.env" 2>/dev/null || stat -c '%a' "$VPS/.env")" 600
is "no published port" "$(website '{{range $p, $b := .NetworkSettings.Ports}}{{range $b}}x{{end}}{{end}}')" ""
is "limits applied" "$(website '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}} {{.HostConfig.NanoCpus}}')" "805306368 805306368 1000000000"
if grep -qF -e "$KEY" -e "$SECRET" -e "$TS_SECRET" "$T/out.log" "$T"/state/logs/*; then fail "a secret appears in the output"; else pass "no secret in output or logs"; fi
no_locks "first deployment"
GOOD_IMAGE="$(env_image)"; GOOD_ID="$(website '{{.Image}}')"

echo "== 7. Update that crashes: rollback"
FAKE_BUILD=crash deploy
is "exit code 1" "$RC" 1
says "rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"
is ".env points to it" "$(env_image)" "$GOOD_IMAGE"
is "healthy" "$(website '{{.State.Health.Status}}')" healthy
if ls "$VPS"/backups/*/failed-website.log >/dev/null 2>&1; then pass "failed log saved"; else fail "failed log not saved"; fi
no_locks "rollback"

echo "== 8. Update that is healthy but fails the smoke tests: rollback"
FAKE_BUILD=badpages deploy
is "exit code 1" "$RC" 1
says "health passed first" "Health check +: OK"
says "smoke failed" "Smoke tests +: FAILED"
says "rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"

echo "== 8b. PMS refuses the website (configuration error): rollback"
FAKE_BUILD=badkey deploy
is "exit code 1" "$RC" 1
says "refused call detected" "FAIL +No PMS call refused .*refused: 1"
says "rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"

echo "== 9. Private package guard and a failed pull"
if grep -q '"ghcr.io"' "$HOME/.docker/config.json" 2>/dev/null; then
  before_env="$(cat "$VPS/.env")"
  REPO_OVERRIDE=ghcr.io/test-owner/hotel-website FAKE_GHCR=200 deploy
  is "public package: exit code 1" "$RC" 1
  says "public package refused" "is PUBLIC"
  REPO_OVERRIDE=ghcr.io/test-owner/hotel-website deploy
  is "pull failure: exit code 1" "$RC" 1
  says "pull failure reported" "could not pull and verify"
  lacks "no rollback needed" "Phase J"
  is "website unchanged" "$(website '{{.Image}}') $(cat "$VPS/.env")" "$GOOD_ID $before_env"
  no_locks "failed pull"
else
  echo "  SKIP  no stored ghcr.io credential on this machine"
fi

echo "== 9b. Basic Auth disabled (default): checks after the switch"
export FAKE_BASE_IMAGE="$(env_image)"
FAKE_PATH_CODE=/en:503 deploy
is "Caddy cannot reach the website: exit code 1" "$RC" 1
says "public route failure reported" "FAIL +Public https://customer.pmshotelvietnam.com/en: 503, Caddy cannot reach the website"
says "route failure rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"
is ".env points to it" "$(env_image)" "$GOOD_IMAGE"
FAKE_PATH_CODE=/en:000 deploy
is "public site unreachable after the switch: exit code 1" "$RC" 1
says "unreachable reported" "FAIL +Public https://customer.pmshotelvietnam.com/en is not reachable"
says "unreachable rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again (unreachable)" "$(website '{{.Image}}')" "$GOOD_ID"
FAKE_AFTER_PUBLIC=401 deploy
is "password asked after the switch: exit code 0 (not a website failure)" "$RC" 0
says "mode mismatch is a warning with the way out" "WARN +Public https://customer.pmshotelvietnam.com/api/health answered 401: Basic Auth is enabled in Caddy"
lacks "no rollback for a mode mismatch" "Phase J"
GOOD_IMAGE="$(env_image)"; GOOD_ID="$(website '{{.Image}}')"; FAKE_BASE_IMAGE="$GOOD_IMAGE"
FAKE_PATH_CODE=/en:418 deploy
is "unexpected status after the switch: exit code 0" "$RC" 0
says "unexpected status is a warning" "WARN +Public https://customer.pmshotelvietnam.com/en answered 418"
lacks "no rollback for an unexpected status" "Phase J"
GOOD_IMAGE="$(env_image)"; GOOD_ID="$(website '{{.Image}}')"; FAKE_BASE_IMAGE="$GOOD_IMAGE"
FAKE_NO_ROBOTS_PATH=/en deploy
is "missing noindex after the switch: exit code 0" "$RC" 0
says "missing noindex is a warning" "WARN +Public https://customer.pmshotelvietnam.com/en: 200 but no X-Robots-Tag"
says "other paths still checked" "OK +Public https://customer.pmshotelvietnam.com/api/health: 200 and X-Robots-Tag"
lacks "no rollback for a missing noindex" "Phase J"
says "warnings end as a success with warnings, not a failure" "Smoke tests +: OK"
GOOD_IMAGE="$(env_image)"; GOOD_ID="$(website '{{.Image}}')"; FAKE_BASE_IMAGE="$GOOD_IMAGE"
no_locks "open mode checks"

echo "== 9c. Basic Auth enabled (--basic-auth), no netrc file"
FAKE_PUBLIC=401 deploy --basic-auth
is "exit code 0" "$RC" 0
says "mode reported" "Basic Auth +: enabled"
says "401 required before the switch" "answers 401: DNS, TLS and Basic Auth are in place"
says "401 kept after the switch" "still requires the password \\(401\\)"
says "no netrc: routing not checked, as before" "Routing through Caddy to the website was not checked"
lacks "open-mode checks are not used" "Public https://"
GOOD_IMAGE="$(env_image)"; GOOD_ID="$(website '{{.Image}}')"; FAKE_BASE_IMAGE="$GOOD_IMAGE"
FAKE_PUBLIC=401 FAKE_AFTER_PUBLIC=200 deploy --basic-auth
is "site opened by the switch: exit code 1" "$RC" 1
says "open site fails the smoke tests" "answered 200 without a password: the STAGING site is open"
says "open site rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again (open site)" "$(website '{{.Image}}')" "$GOOD_ID"
WEB_BASIC_AUTH=on FAKE_PUBLIC=401 deploy --dry-run --image "$BASE_IMAGE"
is "WEB_BASIC_AUTH=on selects the mode: dry run exit code 0" "$RC" 0
says "mode selected by the variable" "Basic Auth +: enabled"
FAKE_PUBLIC=401 deploy --dry-run --no-basic-auth --image "$BASE_IMAGE"
is "--no-basic-auth against a password: dry run blocked" "$RC" 2
says "blocked, not changed" "Basic Auth is enabled in Caddy"
WEB_BASIC_AUTH=on deploy --dry-run --no-basic-auth --image "$BASE_IMAGE"
is "the option beats the variable: open site accepted" "$RC" 0
unset FAKE_BASE_IMAGE
no_locks "Basic Auth mode checks"

echo "== 10. Normal update, with the optional Basic Auth file"
: >"$T/state/netrc"; chmod 600 "$T/state/netrc"
FAKE_PUBLIC=401 FAKE_ROUTE=502 deploy --basic-auth
is "Caddy cannot reach the website: exit code 1" "$RC" 1
says "route failure reported" "Caddy cannot reach the website"
says "route failure rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"
FAKE_PUBLIC=401 deploy --basic-auth
is "exit code 0" "$RC" 0
says "checks through Caddy with the password" "Through Caddy with the password: 200 and noindex"
is "a new image runs" "$([ "$(website '{{.Image}}')" != "$GOOD_ID" ] && echo yes)" yes
is "exactly one website container" "$("$REAL_DOCKER" ps -aq --filter label=com.docker.compose.project=hotel-website | grep -c .)" 1
is "previous image kept for rollback" "$("$REAL_DOCKER" image inspect -f '{{.Id}}' "$GOOD_ID" 2>/dev/null)" "$GOOD_ID"

echo "== 10b. Basic Auth disabled while a netrc file exists: the file is not used"
: >"$T/curl.log"
deploy
is "exit code 0" "$RC" 0
says "netrc ignored" "Basic Auth is disabled: .*netrc is not used"
is "no password sent" "$(grep -c -- '--netrc-file' "$T/curl.log")" 0
says "public routing still checked" "OK +Public https://customer.pmshotelvietnam.com/api/health: 200 and X-Robots-Tag"

echo "== 11. Nothing outside the website project was touched"
is "stand-in PMS/Caddy container untouched" "$(pms_state)" "$PMS_BEFORE"
is "PMS directory untouched" "$(cat "$T/vps/hotel-pms/"*) $(ls -A "$T/vps/hotel-pms")" "pms file compose.yaml"
unexpected="$(grep -vE '^(version|network inspect|container inspect|image inspect|inspect|ps|logs|pull -q|compose version|compose -p hotel-website (config|ps)|compose -p hotel-website up -d --no-deps --pull never website$|compose -p hotel-website rm -s -f website$|exec -i -e CANONICAL=)' "$T/remote-docker.log" || true)"
is "only read commands, pull, and website-only up/rm/exec on the VPS" "$unexpected" ""
is "no destructive command on the VPS" "$(grep -cE '(^| )(down|prune|restart|stop|kill|rmi|volume|create)( |$)' "$T/remote-docker.log")" 0

echo
echo "RESULT: $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
