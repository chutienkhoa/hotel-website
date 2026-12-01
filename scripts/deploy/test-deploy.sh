#!/usr/bin/env bash
# Local test of deploy-production.sh (STG-WEB-03). No SSH, no real VPS, no GHCR, no real PMS.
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
cat >"$T/bin/curl" <<SH
#!/bin/bash
args="\$*"
case "\$args" in
  *"https://ghcr.io/token"*) echo '{"token":"test"}' ;;
  *"https://ghcr.io/v2/"*) printf '%s' "\${FAKE_GHCR:-401}" ;;
  *"--netrc-file"*"https://customer.pmshotelvietnam.com"*) printf 'HTTP/2 %s\r\nx-robots-tag: noindex, nofollow, noarchive\r\n\r\n' "\${FAKE_ROUTE:-200}" ;;
  *"https://customer.pmshotelvietnam.com"*) printf '%s' "\${FAKE_PUBLIC:-401}" ;;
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
reset_env() {
  printf '# fixture\nWEBSITE_IMAGE=%s/hotel-website:not-deployed\nWEBSITE_INTERNAL_IP=172.30.77.10\nPMS_PUBLIC_SERVICE_KEY=%s\nBOOKING_ATTEMPT_SECRET=%s\n' "$REGISTRY" "$KEY" "$SECRET" >"$VPS/.env"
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
printf 'services:\n  website:\n    ports: ["3000:3000"]\n' >"$VPS/compose.override.yaml"
deploy --dry-run --first-deploy --image "$BASE_IMAGE"
is "published port: blocked" "$RC" 2
says "published port refused" "publishes a port"
rm "$VPS/compose.override.yaml"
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
FAKE_PUBLIC=200 deploy --first-deploy
is "no Basic Auth: exit code 1" "$RC" 1
says "no Basic Auth reported" "must require Basic Auth"
FAKE_PUBLIC=000 deploy --first-deploy
says "site unreachable reported" "is not reachable"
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
says "banner check" "OK +instance banner"
says "PMS outage is a warning, not a failure" "PMS integration is NOT verified"
is "healthy" "$(website '{{.State.Health.Status}}')" healthy
is "WEBSITE_IMAGE is the running image" "$(env_image)" "$(website '{{.Config.Image}}')"
is "other .env lines untouched" "$(grep -v '^WEBSITE_IMAGE=' "$VPS/.env")" "$others_before"
is ".env mode kept" "$(stat -f '%Lp' "$VPS/.env" 2>/dev/null || stat -c '%a' "$VPS/.env")" 600
is "no published port" "$(website '{{range $p, $b := .NetworkSettings.Ports}}{{range $b}}x{{end}}{{end}}')" ""
is "limits applied" "$(website '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}} {{.HostConfig.NanoCpus}}')" "805306368 805306368 1000000000"
if grep -qF -e "$KEY" -e "$SECRET" "$T/out.log" "$T"/state/logs/*; then fail "a secret appears in the output"; else pass "no secret in output or logs"; fi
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

echo "== 10. Normal update, with the optional Basic Auth file"
: >"$T/state/netrc"; chmod 600 "$T/state/netrc"
FAKE_ROUTE=502 deploy
is "Caddy cannot reach the website: exit code 1" "$RC" 1
says "route failure reported" "Caddy cannot reach the website"
says "route failure rolled back" "Rollback +: SUCCEEDED"
is "previous image runs again" "$(website '{{.Image}}')" "$GOOD_ID"
deploy
is "exit code 0" "$RC" 0
says "checks through Caddy with the password" "Through Caddy with the password: 200 and noindex"
is "a new image runs" "$([ "$(website '{{.Image}}')" != "$GOOD_ID" ] && echo yes)" yes
is "exactly one website container" "$("$REAL_DOCKER" ps -aq --filter label=com.docker.compose.project=hotel-website | grep -c .)" 1
is "previous image kept for rollback" "$("$REAL_DOCKER" image inspect -f '{{.Id}}' "$GOOD_ID" 2>/dev/null)" "$GOOD_ID"

echo "== 11. Nothing outside the website project was touched"
is "stand-in PMS/Caddy container untouched" "$(pms_state)" "$PMS_BEFORE"
is "PMS directory untouched" "$(cat "$T/vps/hotel-pms/"*) $(ls -A "$T/vps/hotel-pms")" "pms file compose.yaml"
unexpected="$(grep -vE '^(version|network inspect|container inspect|image inspect|inspect|ps|logs|pull -q|compose version|compose -p hotel-website (config|ps)|compose -p hotel-website up -d --no-deps --pull never website$|compose -p hotel-website rm -s -f website$|exec -i -e CANONICAL=)' "$T/remote-docker.log" || true)"
is "only read commands, pull, and website-only up/rm/exec on the VPS" "$unexpected" ""
is "no destructive command on the VPS" "$(grep -cE '(^| )(down|prune|restart|stop|kill|rmi|volume|create)( |$)' "$T/remote-docker.log")" 0

echo
echo "RESULT: $PASSED passed, $FAILED failed"
[ "$FAILED" -eq 0 ]
