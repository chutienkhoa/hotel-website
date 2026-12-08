#!/usr/bin/env bash
#
# One-command deployment of the Hotel Website to the STAGING VPS (https://customer.pmshotelvietnam.com). The name follows
# the PMS script; it deploys to STAGING only and refuses every other environment. There is no override.
#
#   ./deploy-production.sh [--dry-run] [--first-deploy] [--image REF] [--no-basic-auth | --basic-auth] [--help]
#
# Builds a linux/amd64 image from the committed HEAD plus the instance images of this machine, pushes it to the private
# GHCR package, changes only the WEBSITE_IMAGE line of /opt/hotel-website/.env, recreates only the website service,
# checks it, and restores the previous image when the health check or the smoke tests fail.
#
# STAGING has two access modes, chosen by the owner and never changed by this script: Basic Auth disabled (default; the
# site answers 200 over HTTPS and must send X-Robots-Tag noindex, nofollow) or Basic Auth enabled (--basic-auth; the site
# must answer 401). TLS, DNS, health, PMS and rollback checks are identical in both modes.
#
# It never changes Caddy, the PMS Compose project, the PMS .env, the hotel-web network or any secret, and it never runs
# "down", "prune" or removes an image on the VPS.
#
# Runbook: docs/deployment/staging-runbook.md. Written for bash 3.2 (macOS default). Remote snippets are ASCII only.

set -Eeuo pipefail

# ---------------------------------------------------------------------------------------------------
# Fixed target (not overridable)
# ---------------------------------------------------------------------------------------------------
EXPECTED_ENVIRONMENT="STAGING"
WEBSITE_DOMAIN="customer.pmshotelvietnam.com"
PUBLIC_URL="https://$WEBSITE_DOMAIN"
PMS_DOMAIN="pmshotelvietnam.com"
PROJECT="hotel-website"
SERVICE="website"
NETWORK="hotel-web"
PLATFORM="linux/amd64"

# ---------------------------------------------------------------------------------------------------
# Overridable from the environment; the defaults match the PMS deployment of the same VPS.
# ---------------------------------------------------------------------------------------------------
IMAGE_REPO="${WEB_IMAGE_REPO:-ghcr.io/chutienkhoa/hotel-website}"
SSH_KEY="${WEB_SSH_KEY:-$HOME/.ssh/ovh_hotel_pms}"
SSH_USER="${WEB_SSH_USER:-ubuntu}"
SSH_HOST="${WEB_SSH_HOST:-51.161.153.23}"
SSH_PORT="${WEB_SSH_PORT:-}"
REMOTE_DIR="${WEB_REMOTE_DIR:-/opt/hotel-website}"
REMOTE_DOCKER="${WEB_REMOTE_DOCKER:-sudo -n docker}"
PMS_DIR="${WEB_PMS_DIR:-/opt/hotel-pms}"                 # read only: its deployment lock
CADDY_CONTAINER="${WEB_CADDY_CONTAINER:-hotel-pms-caddy}" # read only: its networks
HEALTH_TIMEOUT="${WEB_HEALTH_TIMEOUT:-120}"
HEALTH_INTERVAL=3
PUBLIC_RETRY_DELAY=3
MIN_FREE_MB="${WEB_MIN_FREE_MB:-2048}"
STATE_DIR="${WEB_DEPLOY_STATE_DIR:-$HOME/.hotel-website-deploy}"
# Access mode of STAGING: "off" (default, current decision of the owner) or "on" (Basic Auth in Caddy). --basic-auth and
# --no-basic-auth override this variable.
BASIC_AUTH="${WEB_BASIC_AUTH:-off}"
# Optional netrc file with the Basic Auth account of the site (mode 600, outside the repository): used only when
# Basic Auth is enabled and the file exists.
SMOKE_NETRC="${WEB_SMOKE_NETRC:-$([ -f "$STATE_DIR/netrc" ] && printf '%s' "$STATE_DIR/netrc" || true)}"
LOCAL_LOCK="${TMPDIR:-/tmp}/hotel-website-deploy.lock.$(id -u)"

# ---------------------------------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------------------------------
DRY_RUN=0; FIRST_FLAG=0; GIVEN_IMAGE=""; AUTH_FLAG=""
PROBE_CODE=""; PROBE_HEADERS=""
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_TS="$(date -u +%Y%m%d-%H%M%S)"
LOG_DIR="$STATE_DIR/logs"; LOG_FILE="$LOG_DIR/deploy-$RUN_TS.log"
WORK_DIR=""; STATUS="FAILED"; CURRENT_PHASE="startup"
GIT_SHA=""; GIT_SHORT=""; GIT_BRANCH=""; ASSETS_SHA=""; HERO_FILE=""
NEW_IMAGE=""; IMAGE_DIGEST=""
FIRST_DEPLOY=0; PREV_IMAGE=""; PREV_IMAGE_ID=""; PREV_CID=""; PREV_ENV_IMAGE=""; OTHERS_BEFORE=""
BACKUP_DIR=""; HEALTH_RESULT="not run"; SMOKE_RESULT="not run"; PMS_RESULT="not checked"; ROLLBACK_RESULT="not needed"
LOCK_LOCAL=0; LOCK_REMOTE=0; PROD_MODIFIED=0; ROLLED_BACK=0
BLOCKERS=(); WARNINGS=()
SSH_TARGET=""; SSH_OPTS=(); REMOTE_INFO=""; SHA_CMD=""

# ---------------------------------------------------------------------------------------------------
# Logging and helpers
# ---------------------------------------------------------------------------------------------------
log() { local line; line="$(date -u +%H:%M:%S) $*"; printf '%s\n' "$line"; printf '%s\n' "$line" >>"$LOG_FILE" 2>/dev/null || true; }
ok() { log "OK    $*"; }
info() { log "      $*"; }
warn() { WARNINGS+=("$*"); log "WARN  $*"; }
phase() { CURRENT_PHASE="$1"; log ""; log "==== Phase $1 ===="; }
die() { log "FATAL $*"; exit 1; }
# A finding that blocks a real deployment. A dry run records it and keeps going; a real run stops.
blocker() {
  if [ "$DRY_RUN" -eq 1 ]; then BLOCKERS+=("$*"); log "BLOCKER (a real run would stop here): $*"; else die "$*"; fi
}
kv() { printf '%s\n' "$REMOTE_INFO" | sed -n "s/^$1=//p" | head -n1; }
sha256_stdin() { $SHA_CMD | awk '{print $1}'; }

# Run a script on the VPS. The script and its positional parameters are quoted into one command; stdin stays free.
remote_sh() {
  local script="$1"; shift
  local quoted="" a
  for a in "$@"; do quoted="$quoted $(printf '%q' "$a")"; done
  ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "bash -c $(printf '%q' "$script") deploy$quoted"
}

usage() {
  cat <<'USAGE'
Usage: ./deploy-production.sh [options]      (target: STAGING only)

  (no option)      Deploy the committed HEAD.
  --dry-run        Every local step and read-only checks on the VPS. Nothing is pushed, no file is written on the VPS,
                   no container is changed. Exit code 2 when something would block a real deployment.
  --first-deploy   Required once, when no website container exists yet. Close online booking in PMS Admin first.
  --image REF      With --dry-run only: check an existing local image instead of building one.
  --no-basic-auth  STAGING is open (default): the public site must answer 200 over HTTPS with X-Robots-Tag
                   noindex, nofollow. No netrc is needed.
  --basic-auth     STAGING is behind Basic Auth in Caddy: the public site must answer 401; with a netrc file the
                   routing through Caddy is checked as well.
  -h, --help       This text.

Environment overrides: WEB_SSH_KEY WEB_SSH_USER WEB_SSH_HOST WEB_SSH_PORT WEB_REMOTE_DIR WEB_REMOTE_DOCKER
WEB_IMAGE_REPO WEB_HEALTH_TIMEOUT WEB_MIN_FREE_MB WEB_SMOKE_NETRC WEB_BASIC_AUTH (on|off, default off) (see docs/deployment/staging-runbook.md).
USAGE
}

# ---------------------------------------------------------------------------------------------------
# Remote building blocks (each runs on the VPS through remote_sh)
# ---------------------------------------------------------------------------------------------------

# Read-only inventory. Prints key=value lines; of the secrets only lengths and whether they differ, never a value.
# Args: DIR DOCKER PROJECT PMS_DIR CADDY NETWORK PMS_HOST
REMOTE_INSPECT=$(cat <<'REMOTE'
set -Eeuo pipefail
DIR=$1; RD=$2; PROJECT=$3; PMS_DIR=$4; CADDY=$5; NET=$6; PMS_HOST=$7
echo "arch=$(uname -m)"
echo "hostname=$(hostname)"
if ! command -v python3 >/dev/null 2>&1; then echo "python=0"; exit 0; fi
echo "python=1"
echo "docker_server=$($RD version --format '{{.Server.Version}}' </dev/null)"
if $RD network inspect "$NET" </dev/null >/dev/null 2>&1; then
  echo "net_present=1"
  echo "net_ipv6=$($RD network inspect -f '{{.EnableIPv6}}' "$NET" </dev/null)"
  echo "net_subnet=$($RD network inspect -f '{{range .IPAM.Config}}{{.Subnet}} {{end}}' "$NET" </dev/null)"
else echo "net_present=0"; fi
if $RD container inspect "$CADDY" </dev/null >/dev/null 2>&1; then
  echo "caddy=1"
  $RD container inspect -f '{{json .NetworkSettings.Networks}}' "$CADDY" </dev/null | python3 -I -c '
import json, sys
net = (json.load(sys.stdin) or {}).get(sys.argv[1])
print("caddy_on_net=%d" % (net is not None))
names = ((net or {}).get("Aliases") or []) + ((net or {}).get("DNSNames") or [])
print("caddy_alias=%d" % (sys.argv[2] in names))' "$NET" "$PMS_HOST"
else echo "caddy=0"; fi
echo "lock_pms=$([ -e "$PMS_DIR/.deploy.lock" ] && echo 1 || echo 0)"
for c in $($RD ps -q </dev/null); do
  p=$($RD inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$c" </dev/null)
  [ "$p" = "$PROJECT" ] && continue
  echo "other=$($RD inspect -f '{{.Name}} {{.Id}} {{.State.StartedAt}}' "$c" </dev/null)"
done
if [ ! -d "$DIR" ]; then echo "dir=0"; exit 0; fi
echo "dir=1"
cd "$DIR"
echo "dir_writable=$([ -w . ] && echo 1 || echo 0)"
echo "backups_writable=$([ -d backups ] && [ -w backups ] && echo 1 || echo 0)"
echo "disk_free_mb=$(df -Pk . | awk 'NR == 2 { print int($4 / 1024) }')"
echo "lock_own=$([ -e .deploy.lock ] && echo 1 || echo 0)"
echo "env_present=$([ -f .env ] && echo 1 || echo 0)"
echo "compose_present=$([ -f compose.yaml ] && echo 1 || echo 0)"
if [ ! -f .env ] || [ ! -f compose.yaml ]; then exit 0; fi
echo "env_writable=$([ -w .env ] && echo 1 || echo 0)"
echo "env_mode=$(python3 -I -c 'import os; print(format(os.stat(".env").st_mode & 0o777, "o"))')"
echo "env_image_lines=$(grep -c '^WEBSITE_IMAGE=' .env || true)"
echo "env_image=$(grep -m1 '^WEBSITE_IMAGE=' .env | cut -d= -f2- || true)"
echo "compose_sha=$(python3 -I -c 'import hashlib; print(hashlib.sha256(open("compose.yaml", "rb").read()).hexdigest())')"
if ! err=$($RD compose -p "$PROJECT" config --quiet 2>&1 </dev/null); then
  echo "compose_valid=0"; printf '%s\n' "$err" | head -n 5 | sed 's/^/compose_error=/'; exit 0
fi
echo "compose_valid=1"
$RD compose -p "$PROJECT" config --format json </dev/null 2>/dev/null | python3 -I -c '
import json, sys
c = json.load(sys.stdin)
services = c.get("services") or {}
w = services.get("website") or {}
env = w.get("environment") or {}
nets = c.get("networks") or {}
print("services=" + ",".join(sorted(services)))
print("container_name=" + str(w.get("container_name") or ""))
print("ports=%d" % len(w.get("ports") or []))
print("service_networks=" + ",".join(sorted(str((nets.get(n) or {}).get("name") or n) for n in (w.get("networks") or {}))))
print("external_networks=" + ",".join(sorted(str(v.get("name")) for v in nets.values() if v.get("external"))))
for k in ("HOTEL_DEPLOYMENT_ENVIRONMENT", "PMS_ORIGIN", "CANONICAL_ORIGIN", "ALLOWED_HOSTS", "TRUSTED_CLIENT_IP_HEADER"):
    print("val_%s=%s" % (k, env.get(k) or ""))
for k in ("PMS_PUBLIC_SERVICE_KEY", "BOOKING_ATTEMPT_SECRET", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"):
    print("len_%s=%d" % (k, len(str(env.get(k) or ""))))
print("secrets_distinct=%d" % (env.get("PMS_PUBLIC_SERVICE_KEY") != env.get("BOOKING_ATTEMPT_SECRET")))
import re
test_key = re.compile("^[123]x0{19,}[A-Z]{2}$")
print("turnstile_test=%d" % any(test_key.match(str(env.get(k) or "")) for k in ("TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY")))
for k in ("PUBLISHED_LOCALES", "PMS_LOCALIZATION_VERSION"):
    print("declared_%s=%d" % (k, k in env))
    print("val_%s=%s" % (k, str(env.get(k) or "").strip()))
entries = [e.strip() for e in str(env.get("PUBLISHED_LOCALES") or "").strip().split(",")]
known = {"vi", "en", "ja", "zh-CN", "ko"}
print("locales_valid=%d" % (entries == [""] or (set(entries) <= known and {"vi", "en"} <= set(entries))))'
for k in PUBLISHED_LOCALES PMS_LOCALIZATION_VERSION; do echo "dotenv_$k=$(grep -cE "^$k=.+" .env || true)"; done
named=$PROJECT
if $RD container inspect "$PROJECT" </dev/null >/dev/null 2>&1; then
  named=$($RD container inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$PROJECT" </dev/null)
fi
echo "foreign_name=$([ "$named" = "$PROJECT" ] && echo 0 || echo 1)"
echo "containers=$($RD ps -aq --filter "label=com.docker.compose.project=$PROJECT" </dev/null | grep -c . || true)"
cid=$($RD compose -p "$PROJECT" ps -aq website </dev/null | head -n1)
echo "cid=$cid"
if [ -n "$cid" ]; then
  echo "image_ref=$($RD inspect -f '{{.Config.Image}}' "$cid" </dev/null)"
  id=$($RD inspect -f '{{.Image}}' "$cid" </dev/null)
  echo "image_id=$id"
  echo "image_local=$($RD image inspect -f '{{.Id}}' "$id" </dev/null 2>/dev/null || true)"
  echo "state=$($RD inspect -f '{{.State.Status}}' "$cid" </dev/null)"
  echo "health=$($RD inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid" </dev/null)"
fi
REMOTE
)

# Backup of the website configuration. Args: DIR TS NEW_IMAGE PREV_IMAGE_ID PREV_CID FIRST
REMOTE_BACKUP=$(cat <<'REMOTE'
set -Eeuo pipefail
DIR=$1; TS=$2; NEW=$3; PREV_ID=$4; PREV_CID=$5; FIRST=$6
cd "$DIR"
umask 077
B="$DIR/backups/deploy-$TS"
mkdir "$B"
cp -p .env "$B/env.bak"
cp -p compose.yaml "$B/compose.yaml.bak"
{
  echo "PREV_WEBSITE_IMAGE_LINE=$(grep -m1 '^WEBSITE_IMAGE=' .env)"
  echo "PREV_IMAGE_ID=$PREV_ID"
  echo "PREV_CONTAINER=$PREV_CID"
  echo "NEW_WEBSITE_IMAGE=$NEW"
  echo "FIRST_DEPLOY=$FIRST"
  echo "CREATED_UTC=$TS"
} >"$B/rollback.info"
chmod 600 "$B"/*
echo "backup_dir=$B"
REMOTE
)

# Pull the new image and verify it. Args: DOCKER IMAGE DIGEST REVISION. Changes only the local image store.
REMOTE_PULL=$(cat <<'REMOTE'
set -Eeuo pipefail
RD=$1; IMG=$2; DIGEST=$3; REV=$4
$RD pull -q "$IMG" </dev/null >/dev/null
$RD image inspect --format '{{json .RepoDigests}}' "$IMG" </dev/null | grep -q "$DIGEST" || { echo "pull_error=digest_mismatch"; exit 1; }
[ "$($RD image inspect --format '{{.Os}}/{{.Architecture}}' "$IMG" </dev/null)" = "linux/amd64" ] || { echo "pull_error=wrong_platform"; exit 1; }
[ "$($RD image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMG" </dev/null)" = "$REV" ] || { echo "pull_error=revision_mismatch"; exit 1; }
echo "pull_ok=1"
REMOTE
)

# Point WEBSITE_IMAGE at a reference and recreate only the website service (Compose stops the old container before it
# starts the new one). Only the WEBSITE_IMAGE line may differ from the backup afterwards.
# Args: DIR DOCKER PROJECT VALUE BACKUP_ENV PMS_LOCK_DIR_OR_EMPTY
REMOTE_SWITCH=$(cat <<'REMOTE'
set -Eeuo pipefail
DIR=$1; RD=$2; PROJECT=$3; VALUE=$4; BAK=$5; PMS_DIR=$6
cd "$DIR"
if [ -n "$PMS_DIR" ] && [ -e "$PMS_DIR/.deploy.lock" ]; then echo "switch_error=pms_deployment_running"; exit 1; fi
[ "$(grep -c '^WEBSITE_IMAGE=' .env)" = "1" ] || { echo "switch_error=ambiguous_website_image"; exit 1; }
python3 -I -c '
import os, stat, sys, tempfile
value = sys.argv[1]
mode = stat.S_IMODE(os.stat(".env").st_mode)
lines = open(".env", "rb").read().split(b"\n")
lines = [b"WEBSITE_IMAGE=" + value.encode() if l.startswith(b"WEBSITE_IMAGE=") else l for l in lines]
fd, path = tempfile.mkstemp(prefix=".env.deploy.", dir=".")
os.write(fd, b"\n".join(lines)); os.close(fd)
os.chmod(path, mode); os.replace(path, ".env")' "$VALUE"
[ "$(grep '^WEBSITE_IMAGE=' .env)" = "WEBSITE_IMAGE=$VALUE" ] || { echo "switch_error=value_not_set"; exit 1; }
cmp -s <(grep -v '^WEBSITE_IMAGE=' "$BAK") <(grep -v '^WEBSITE_IMAGE=' .env) || { echo "switch_error=other_lines_changed"; exit 1; }
$RD compose -p "$PROJECT" config --quiet </dev/null
$RD compose -p "$PROJECT" config --images </dev/null | grep -qxF "$VALUE" || { echo "switch_error=compose_image_mismatch"; exit 1; }
if ! out=$($RD compose -p "$PROJECT" up -d --no-deps --pull never website 2>&1 </dev/null); then
  echo "switch_error=compose_up_failed"; printf '%s\n' "$out" | tail -n 3 | cut -c1-300 | sed 's/^/switch_detail=/'; exit 1
fi
echo "switch_ok=1"
REMOTE
)

# First deployment failed: remove only the website container and restore the .env line. Args: DIR DOCKER PROJECT BACKUP_DIR
REMOTE_REMOVE_FIRST=$(cat <<'REMOTE'
set -Eeuo pipefail
DIR=$1; RD=$2; PROJECT=$3; B=$4
cd "$DIR"
$RD compose -p "$PROJECT" rm -s -f website </dev/null >/dev/null 2>&1
cp -p "$B/env.bak" .env
[ -z "$($RD compose -p "$PROJECT" ps -aq website </dev/null)" ] || { echo "remove_error=container_still_there"; exit 1; }
echo "remove_ok=1"
REMOTE
)

# One readiness probe of the website container. Args: DIR DOCKER PROJECT
REMOTE_PROBE=$(cat <<'REMOTE'
set -uo pipefail
DIR=$1; RD=$2; PROJECT=$3
cd "$DIR"
cid=$($RD compose -p "$PROJECT" ps -aq website </dev/null | head -n1)
echo "cid=$cid"
[ -n "$cid" ] || { echo "state=absent"; exit 0; }
echo "state=$($RD inspect -f '{{.State.Status}}' "$cid" </dev/null)"
echo "health=$($RD inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid" </dev/null)"
echo "restarts=$($RD inspect -f '{{.RestartCount}}' "$cid" </dev/null)"
echo "image_id=$($RD inspect -f '{{.Image}}' "$cid" </dev/null)"
echo "config_errors=$($RD logs "$cid" 2>&1 </dev/null | grep -cE '(PMS_ORIGIN|PMS_PUBLIC_SERVICE_KEY|CANONICAL_ORIGIN|ALLOWED_HOSTS|TRUSTED_CLIENT_IP_HEADER|BOOKING_ATTEMPT_SECRET|TURNSTILE_SITE_KEY|TURNSTILE_SECRET_KEY|PUBLISHED_LOCALES|PMS_LOCALIZATION_VERSION) \(' || true)"
REMOTE
)

# Log of the failed container into the backup directory, secret values replaced. Args: DIR DOCKER PROJECT BACKUP_DIR
REMOTE_CAPTURE=$(cat <<'REMOTE'
set -uo pipefail
DIR=$1; RD=$2; PROJECT=$3; B=$4
cd "$DIR"
umask 077
cid=$($RD compose -p "$PROJECT" ps -aq website </dev/null | head -n1)
[ -n "$cid" ] || { echo "capture=no_container"; exit 0; }
$RD logs --tail 2000 "$cid" 2>&1 </dev/null | python3 -I -c '
import re, sys
secrets = []
for line in open(".env", encoding="utf-8", errors="replace"):
    name, sep, value = line.rstrip("\n").partition("=")
    value = value.strip().strip("\"" + chr(39))
    if sep and re.search("KEY|SECRET|PASSWORD|TOKEN", name) and len(value) >= 6:
        secrets.append(value)
for line in sys.stdin.buffer:
    text = line.decode("utf-8", "replace")
    for s in secrets:
        text = text.replace(s, "[REDACTED]")
    sys.stdout.buffer.write(text.encode("utf-8"))' >"$B/failed-website.log"
chmod 600 "$B/failed-website.log"
echo "capture=$B/failed-website.log"
grep -E '(PMS_ORIGIN|PMS_PUBLIC_SERVICE_KEY|CANONICAL_ORIGIN|ALLOWED_HOSTS|TRUSTED_CLIENT_IP_HEADER|BOOKING_ATTEMPT_SECRET|TURNSTILE_SITE_KEY|TURNSTILE_SECRET_KEY|PUBLISHED_LOCALES|PMS_LOCALIZATION_VERSION) \(' "$B/failed-website.log" | head -n 2 | cut -c1-300 | sed 's/^/cause=/' || true
REMOTE
)

# Requests made inside the website container, as the reverse proxy would send them (documentation client address).
SMOKE_JS=$(cat <<'JS'
const http = require('node:http')
const { CANONICAL: canonical, HERO: hero, PORT: port = '3000' } = process.env
const host = new URL(canonical).host
const get = (path) =>
  new Promise((resolve) => {
    const headers = { host, 'x-client-ip': '192.0.2.10', accept: 'text/html,image/webp,*/*' }
    const req = http.request({ host: '127.0.0.1', port, path, headers, timeout: 30000 }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('latin1') }))
    })
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', () => resolve({ status: 0, headers: {}, body: '' }))
    req.end()
  })
const out = (name, ok, detail) => console.log(`check=${ok ? 'ok' : 'FAIL'} ${name} (${detail})`)
const isImage = (r) => r.status === 200 && String(r.headers['content-type']).startsWith('image/')
;(async () => {
  const health = await get('/api/health')
  out('/api/health', health.status === 200, health.status)
  for (const [path, lang] of [['/', 'vi'], ['/en', 'en'], ['/rooms', 'vi']]) {
    const page = await get(path)
    out(`page ${path}`, page.status === 200 && page.body.includes(`<html lang="${lang}"`), page.status)
  }
  const robots = await get('/robots.txt')
  out('robots.txt canonical origin', robots.status === 200 && robots.body.includes(`Sitemap: ${canonical}/sitemap.xml`), robots.status)
  const vi = await get('/vi')
  const location = String(vi.headers.location || '')
  out('redirect /vi', [307, 308].includes(vi.status) && (location === '/' || location === `${canonical}/`), `${vi.status} ${location}`)
  const image = await get('/_next/image?url=%2Fimages%2Fmodern-tropical%2Fdecoration%2Fpalms-home.webp&w=640&q=75')
  out('image optimizer', isImage(image), image.status)
  if (hero) {
    const banner = await get(`/instance/hero/${hero}`)
    out(`instance banner ${hero}`, isImage(banner), banner.status)
  }
  console.log('smoke=done')
})()
JS
)

# Smoke checks on the VPS. Args: DIR DOCKER PROJECT CANONICAL HERO SMOKE_JS
REMOTE_SMOKE=$(cat <<'REMOTE'
set -uo pipefail
DIR=$1; RD=$2; PROJECT=$3; CANONICAL=$4; HERO=$5; JS=$6
cd "$DIR"
cid=$($RD compose -p "$PROJECT" ps -q website </dev/null | head -n1)
[ -n "$cid" ] || { echo "check=FAIL container (not running)"; exit 0; }
echo "containers=$($RD ps -aq --filter "label=com.docker.compose.project=$PROJECT" </dev/null | grep -c . || true)"
echo "image_ref=$($RD inspect -f '{{.Config.Image}}' "$cid" </dev/null)"
echo "port_bindings=$($RD inspect -f '{{range $p, $b := .NetworkSettings.Ports}}{{range $b}}{{.HostPort}} {{end}}{{end}}' "$cid" </dev/null)"
printf '%s\n' "$JS" | $RD exec -i -e "CANONICAL=$CANONICAL" -e "HERO=$HERO" "$cid" node - 2>&1 | cut -c1-300
$RD logs "$cid" 2>&1 </dev/null | python3 -I -c '
import collections, json, sys
count = collections.Counter()
other = collections.Counter()
for line in sys.stdin:
    try:
        r = json.loads(line)
    except ValueError:
        continue
    if not isinstance(r, dict):
        continue
    if r.get("event") == "client_ip_unavailable":
        count["client_ip"] += 1
    if r.get("event") != "pms_call":
        continue
    outcome = str(r.get("outcome", ""))
    if outcome in ("success", "not-modified"):
        count["ok"] += 1
        continue
    if outcome.startswith("invalid-response"):
        count["invalid"] += 1
    elif outcome in ("invalid-request", "pms-error:UNAUTHENTICATED", "pms-error:FORBIDDEN", "pms-error:PAYLOAD_TOO_LARGE"):
        count["config"] += 1
    else:
        count["unavailable"] += 1
    other["%s %s" % (r.get("operation"), outcome)] += 1
for k in ("ok", "invalid", "config", "unavailable", "client_ip"):
    print("pms_%s=%d" % (k, count[k]))
for k, v in other.most_common(5):
    print("pms_detail=%s x%d" % (k[:150], v))'
REMOTE
)

# ---------------------------------------------------------------------------------------------------
# Locks, cleanup, rollback, summary
# ---------------------------------------------------------------------------------------------------
acquire_local_lock() {
  if ! mkdir "$LOCAL_LOCK" 2>/dev/null; then
    local other; other="$(cat "$LOCAL_LOCK/pid" 2>/dev/null || true)"
    if [ -n "$other" ] && kill -0 "$other" 2>/dev/null; then die "Another website deployment is running on this machine (pid $other)."; fi
    log "Removing a stale local lock (pid ${other:-unknown} is not running)."
    rm -rf "$LOCAL_LOCK"
    mkdir "$LOCAL_LOCK" || die "Cannot create the local lock $LOCAL_LOCK."
  fi
  printf '%s\n' "$$" >"$LOCAL_LOCK/pid"; LOCK_LOCAL=1
}

release_locks() {
  if [ "$LOCK_REMOTE" -eq 1 ]; then
    remote_sh 'rm -f "$1/.deploy.lock/info"; rmdir "$1/.deploy.lock"' "$REMOTE_DIR" || log "WARN  Could not release the remote lock; remove $REMOTE_DIR/.deploy.lock by hand once no deployment is running."
    LOCK_REMOTE=0
  fi
  if [ "$LOCK_LOCAL" -eq 1 ]; then rm -rf "$LOCAL_LOCK"; LOCK_LOCAL=0; fi
}

summary() {
  log ""
  log "==================== Deployment summary ===================="
  log "Status           : $STATUS"
  log "Mode             : $([ "$DRY_RUN" -eq 1 ] && echo dry-run || echo deploy)$([ "$FIRST_DEPLOY" -eq 1 ] && echo ', first deployment')"
  log "Target           : $EXPECTED_ENVIRONMENT $PUBLIC_URL (${SSH_TARGET:-n/a}:$REMOTE_DIR)"
  log "Basic Auth       : $([ "$BASIC_AUTH" = "on" ] && echo 'enabled (public site must answer 401)' || echo 'disabled (public site must answer 200 with noindex, nofollow)')"
  log "Git SHA          : ${GIT_SHA:-n/a} (branch ${GIT_BRANCH:-n/a})"
  log "New image        : ${NEW_IMAGE:-n/a}${IMAGE_DIGEST:+ ($IMAGE_DIGEST)}"
  log "Instance assets  : ${ASSETS_SHA:-n/a}"
  log "Previous image   : ${PREV_IMAGE:-none}"
  log "Health check     : $HEALTH_RESULT"
  log "Smoke tests      : $SMOKE_RESULT"
  log "PMS integration  : $PMS_RESULT"
  log "Rollback         : $ROLLBACK_RESULT"
  if [ -n "$BACKUP_DIR" ]; then log "VPS backup       : $BACKUP_DIR"; fi
  local x
  if [ "${#WARNINGS[@]}" -gt 0 ]; then log "Warnings         :"; for x in "${WARNINGS[@]}"; do log "  - $x"; done; fi
  if [ "${#BLOCKERS[@]}" -gt 0 ]; then log "Blockers         :"; for x in "${BLOCKERS[@]}"; do log "  - $x"; done; fi
  log "Log file         : $LOG_FILE"
  if [ -n "$WORK_DIR" ] && [ -d "$WORK_DIR" ]; then log "Work directory   : $WORK_DIR (kept for diagnosis)"; fi
  log "============================================================"
}

on_exit() {
  local rc=$?
  trap - EXIT ERR
  trap '' INT TERM
  set +e
  if [ "$rc" -ne 0 ] && [ "$PROD_MODIFIED" -eq 1 ] && [ "$ROLLED_BACK" -eq 0 ]; then
    log "Deployment did not complete after the VPS was changed: rolling back."
    do_rollback
  fi
  if [ "$rc" -eq 0 ] && [ "$DRY_RUN" -eq 1 ]; then
    if [ "${#BLOCKERS[@]}" -gt 0 ]; then STATUS="DRY-RUN BLOCKED"; rc=2; else STATUS="DRY-RUN OK"; fi
  fi
  release_locks
  if [ "$rc" -eq 0 ] && [ -n "$WORK_DIR" ] && [ -d "$WORK_DIR" ]; then rm -rf "$WORK_DIR"; WORK_DIR=""; fi
  summary
  exit "$rc"
}

probe() { REMOTE_INFO="$(remote_sh "$REMOTE_PROBE" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" 2>/dev/null || true)"; }

switch_image() { # switch_image <value> <pms dir to respect, or empty>: sets SWITCH_OUT
  SWITCH_OUT="$(remote_sh "$REMOTE_SWITCH" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" "$1" "$BACKUP_DIR/env.bak" "$2" 2>&1)" || true
  printf '%s\n' "$SWITCH_OUT" | grep -q '^switch_ok=1'
}

do_rollback() {
  phase "J - Rollback"
  ROLLED_BACK=1
  local out line
  out="$(remote_sh "$REMOTE_CAPTURE" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" "$BACKUP_DIR" 2>&1)" || true
  printf '%s\n' "$out" | grep -E '^(capture|cause)=' | while IFS= read -r line; do info "$line"; done
  if [ "$FIRST_DEPLOY" -eq 1 ]; then
    if remote_sh "$REMOTE_REMOVE_FIRST" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" "$BACKUP_DIR" 2>&1 | grep -q '^remove_ok=1'; then
      ROLLBACK_RESULT="first deployment undone: website container removed and .env restored"; STATUS="ROLLED BACK"; ok "$ROLLBACK_RESULT"; return 0
    fi
    ROLLBACK_RESULT="FAILED: could not remove the website container; see $BACKUP_DIR"; STATUS="ROLLBACK FAILED"; log "$ROLLBACK_RESULT"; return 1
  fi
  if ! switch_image "$PREV_ENV_IMAGE" ""; then
    ROLLBACK_RESULT="FAILED: could not restore the previous image ($(printf '%s\n' "$SWITCH_OUT" | grep -m1 '^switch_error=' || echo unknown)); backup in $BACKUP_DIR"
    STATUS="ROLLBACK FAILED"; log "$ROLLBACK_RESULT"; return 1
  fi
  ok "Previous WEBSITE_IMAGE restored and only the $SERVICE service recreated."
  local waited=0
  while [ "$waited" -lt "$HEALTH_TIMEOUT" ]; do
    probe
    if [ "$(kv state)" = "running" ] && [ "$(kv health)" = "healthy" ] && [ "$(kv image_id)" = "$PREV_IMAGE_ID" ]; then
      ROLLBACK_RESULT="SUCCEEDED: $PREV_IMAGE is running and healthy"; STATUS="ROLLED BACK"; ok "$ROLLBACK_RESULT"; return 0
    fi
    sleep "$HEALTH_INTERVAL"; waited=$((waited + HEALTH_INTERVAL))
  done
  ROLLBACK_RESULT="FAILED: previous image restored but not healthy within ${HEALTH_TIMEOUT}s; investigate on the VPS"
  STATUS="ROLLBACK FAILED"; log "$ROLLBACK_RESULT"; return 1
}

# ---------------------------------------------------------------------------------------------------
# Judgement of the VPS inventory. check_vps <preflight|locked>
# ---------------------------------------------------------------------------------------------------
require_value() { [ "$(kv "val_$1")" = "$2" ] || die "$1 of the website on the VPS must be exactly '$2' (found '$(kv "val_$1")'). Nothing was changed."; }

check_vps() {
  local stage="$1" line
  case "$(kv arch)" in x86_64|amd64) ;; *) die "VPS architecture '$(kv arch)' is not amd64; this script builds $PLATFORM only." ;; esac
  [ "$(kv python)" = "1" ] || die "python3 is not available on the VPS."
  [ "$(kv dir)" = "1" ] || die "$REMOTE_DIR does not exist on the VPS: prepare it once (runbook, 'Infrastructure')."
  [ "$(kv env_present)" = "1" ] || die "$REMOTE_DIR/.env not found on the VPS (deploy/.env.example)."
  [ "$(kv compose_present)" = "1" ] || die "$REMOTE_DIR/compose.yaml not found on the VPS (copy deploy/compose.yaml)."
  if [ "$(kv compose_valid)" != "1" ]; then
    printf '%s\n' "$REMOTE_INFO" | sed -n 's/^compose_error=//p' | while IFS= read -r line; do info "$line"; done
    die "docker compose config is invalid in $REMOTE_DIR."
  fi
  require_value HOTEL_DEPLOYMENT_ENVIRONMENT "$EXPECTED_ENVIRONMENT"
  require_value CANONICAL_ORIGIN "$PUBLIC_URL"
  require_value ALLOWED_HOSTS "$WEBSITE_DOMAIN"
  require_value PMS_ORIGIN "https://$PMS_DOMAIN"
  require_value TRUSTED_CLIENT_IP_HEADER "x-client-ip"
  local name
  for name in PMS_PUBLIC_SERVICE_KEY BOOKING_ATTEMPT_SECRET; do
    [ "$(kv "len_$name")" -ge 32 ] 2>/dev/null || blocker "$name is missing or shorter than 32 characters in $REMOTE_DIR/.env."
  done
  [ "$(kv secrets_distinct)" = "1" ] || blocker "BOOKING_ATTEMPT_SECRET must differ from PMS_PUBLIC_SERVICE_KEY."
  for name in TURNSTILE_SITE_KEY TURNSTILE_SECRET_KEY; do
    [ "$(kv "len_$name")" -ge 16 ] 2>/dev/null || blocker "$name is missing: install deploy/compose.yaml of this commit and set it in $REMOTE_DIR/.env (runbook, 'Turnstile')."
  done
  [ "$(kv turnstile_test)" = "0" ] || blocker "A Cloudflare TEST key is configured for Turnstile; STAGING needs the real widget keys."
  # Multilingual settings are optional. A value written in .env must reach the website: compose.yaml on the VPS is never
  # rewritten by this script, and a variable it does not declare is silently dropped.
  for name in PUBLISHED_LOCALES PMS_LOCALIZATION_VERSION; do
    if [ "$(kv "declared_$name")" != "1" ] && [ "$(kv "dotenv_$name")" != "0" ]; then
      blocker "$name is set in $REMOTE_DIR/.env but compose.yaml does not pass it to the website: install deploy/compose.yaml of this commit (runbook, 'Multilingual')."
    fi
  done
  [ "$(kv locales_valid)" = "1" ] || blocker "PUBLISHED_LOCALES must be a comma separated list of vi, en, ja, zh-CN, ko that contains vi and en (found '$(kv val_PUBLISHED_LOCALES)')."
  case "$(kv val_PMS_LOCALIZATION_VERSION)" in ""|1|2) ;; *) blocker "PMS_LOCALIZATION_VERSION must be 1 or 2 (found '$(kv val_PMS_LOCALIZATION_VERSION)')." ;; esac
  if [ "$stage" = "preflight" ]; then
    local locales contract
    locales="$(kv val_PUBLISHED_LOCALES)"; contract="$(kv val_PMS_LOCALIZATION_VERSION)"
    info "Multilingual settings of the website: locales ${locales:-vi,en (default)}; PMS contract ${contract:-1 (default)}"
  fi
  [ "$(kv services)" = "$SERVICE" ] || blocker "compose.yaml must define exactly one service '$SERVICE' (found '$(kv services)')."
  [ "$(kv container_name)" = "$PROJECT" ] || blocker "The service must set container_name: $PROJECT (single instance)."
  [ "$(kv ports)" = "0" ] || blocker "compose.yaml publishes a port for the website; remove the 'ports:' key."
  [ "$(kv service_networks)" = "$NETWORK" ] || blocker "The website must be on the network '$NETWORK' only (found '$(kv service_networks)')."
  case ",$(kv external_networks)," in *",$NETWORK,"*) ;; *) blocker "'$NETWORK' must be declared external in compose.yaml." ;; esac
  if [ "$(kv net_present)" != "1" ]; then
    blocker "Docker network '$NETWORK' does not exist on the VPS: create it once (runbook, 'Infrastructure'). This script never creates it."
  else
    [ "$(kv net_ipv6)" = "false" ] || blocker "Network '$NETWORK' has IPv6 enabled; the proxy trust lists name IPv4 addresses only."
  fi
  if [ "$(kv caddy)" != "1" ]; then blocker "Caddy container '$CADDY_CONTAINER' not found on the VPS."
  elif [ "$(kv caddy_on_net)" != "1" ]; then blocker "Caddy is not attached to '$NETWORK' (PMS configuration, runbook 'Infrastructure')."
  elif [ "$(kv caddy_alias)" != "1" ]; then blocker "Caddy has no alias '$PMS_DOMAIN' on '$NETWORK': the website would reach the PMS over the Internet."
  fi
  [ "$(kv foreign_name)" = "0" ] || blocker "A container named '$PROJECT' belongs to another Compose project."
  [ "$(kv env_image_lines)" = "1" ] || die "Expected exactly one WEBSITE_IMAGE= line in $REMOTE_DIR/.env (found $(kv env_image_lines))."
  if [ "$(kv env_writable)" != "1" ] || [ "$(kv dir_writable)" != "1" ]; then blocker "$REMOTE_DIR or its .env is not writable by $SSH_USER."; fi
  [ "$(kv backups_writable)" = "1" ] || blocker "$REMOTE_DIR/backups is missing or not writable by $SSH_USER."
  if [ "$stage" = "preflight" ] && [ "$(kv env_mode)" != "600" ]; then warn "$REMOTE_DIR/.env has mode $(kv env_mode); it should be 600."; fi
  if [ "$stage" = "preflight" ] && [ "$(kv lock_own)" = "1" ]; then blocker "A website deployment lock exists ($REMOTE_DIR/.deploy.lock). If none is running, remove it by hand."; fi
  [ "$(kv lock_pms)" = "0" ] || blocker "The PMS deployment lock exists ($PMS_DIR/.deploy.lock): a PMS deployment or shared change is in progress."
  [ "$(kv disk_free_mb)" -ge "$MIN_FREE_MB" ] 2>/dev/null || blocker "Only $(kv disk_free_mb) MB free on the VPS (need $MIN_FREE_MB). Remove old website images by tag (runbook); never prune."
  local count; count="$(kv containers)"
  [ "${count:-0}" -le 1 ] 2>/dev/null || blocker "More than one container exists for the website project ($count); only one instance may exist."
  if [ -z "$(kv cid)" ]; then
    FIRST_DEPLOY=1
    [ "$FIRST_FLAG" -eq 1 ] || blocker "No website container exists yet. Close online booking in PMS Admin, then run: ./deploy-production.sh --first-deploy"
  else
    FIRST_DEPLOY=0
    [ "$FIRST_FLAG" -eq 0 ] || blocker "--first-deploy is only for a VPS without a website container; run without it."
    [ "$(kv image_ref)" = "$(kv env_image)" ] || blocker "The running image ($(kv image_ref)) differs from WEBSITE_IMAGE in .env ($(kv env_image)); reconcile first so that a rollback is well defined."
    [ -n "$(kv image_local)" ] || blocker "The running image is not in the image store of the VPS: a rollback to it would be impossible."
    if [ "$stage" = "preflight" ] && { [ "$(kv state)" != "running" ] || [ "$(kv health)" != "healthy" ]; }; then
      warn "The current website container is $(kv state)/$(kv health); a rollback would restore it in this condition."
    fi
  fi
}

inspect_vps() {
  REMOTE_INFO="$(remote_sh "$REMOTE_INSPECT" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" "$PMS_DIR" "$CADDY_CONTAINER" "$NETWORK" "$PMS_DOMAIN")" \
    || die "Could not inspect the VPS (is passwordless sudo for docker available?)."
}

# http_probe <url> [curl options]: GET over HTTPS (certificate verified, no redirect followed). Sets PROBE_CODE ("000"
# when nothing answered) and PROBE_HEADERS.
http_probe() {
  PROBE_HEADERS="$(curl -sS -m 15 "${@:2}" -D - -o /dev/null "$1" 2>/dev/null || true)"
  PROBE_CODE="$(printf '%s\n' "$PROBE_HEADERS" | awk 'NR == 1 { print $2 }' | tr -d '\r')"
  PROBE_CODE="${PROBE_CODE:-000}"
}
# The last probe carried X-Robots-Tag with both noindex and nofollow.
probe_has_robots_header() {
  local tag
  tag="$(printf '%s\n' "$PROBE_HEADERS" | grep -i '^x-robots-tag:' || true)"
  printf '%s\n' "$tag" | grep -qi noindex && printf '%s\n' "$tag" | grep -qi nofollow
}

public_code() { local code; code="$(curl -sS -o /dev/null -m 15 -w '%{http_code}' "$PUBLIC_URL/api/health" 2>/dev/null || true)"; printf '%s' "${code:-000}"; }

# ghcr_anonymous_code <repository path> <tag>: the status of an anonymous manifest request. curl never uses the stored
# Docker credential, so 200 proves that anyone can pull the image.
ghcr_anonymous_code() {
  local token code
  token="$(curl -sS -m 15 "https://ghcr.io/token?service=ghcr.io&scope=repository:$1:pull" 2>/dev/null | sed -n 's/.*"token":"\([^"]*\)".*/\1/p' || true)"
  code="$(curl -sS -o /dev/null -m 15 -w '%{http_code}' -H "Authorization: Bearer ${token:-none}" \
    -H 'Accept: application/vnd.oci.image.manifest.v1+json, application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.v2+json' \
    "https://ghcr.io/v2/$1/manifests/$2" 2>/dev/null || true)"
  printf '%s' "${code:-000}"
}

# ---------------------------------------------------------------------------------------------------
# Arguments
# ---------------------------------------------------------------------------------------------------
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --first-deploy) FIRST_FLAG=1 ;;
    --image) [ $# -ge 2 ] || { echo "--image needs a value" >&2; exit 64; }; GIVEN_IMAGE="$2"; shift ;;
    --basic-auth|--no-basic-auth)
      if [ -n "$AUTH_FLAG" ] && [ "$AUTH_FLAG" != "$1" ]; then echo "--basic-auth and --no-basic-auth cannot be combined." >&2; exit 64; fi
      AUTH_FLAG="$1" ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; echo "Unknown option: $1" >&2; exit 64 ;;
  esac
  shift
done
case "$AUTH_FLAG" in --basic-auth) BASIC_AUTH=on ;; --no-basic-auth) BASIC_AUTH=off ;; esac
case "$BASIC_AUTH" in on|off) ;; *) echo "WEB_BASIC_AUTH must be 'on' or 'off' (found '$BASIC_AUTH')." >&2; exit 64 ;; esac
if [ -n "$GIVEN_IMAGE" ] && [ "$DRY_RUN" -ne 1 ]; then echo "--image is allowed with --dry-run only: a deployment always builds the committed HEAD." >&2; exit 64; fi

mkdir -p "$LOG_DIR"; chmod 700 "$STATE_DIR" "$LOG_DIR" 2>/dev/null || true
: >"$LOG_FILE"
trap on_exit EXIT
trap 'if [ "$BASH_SUBSHELL" -eq 0 ]; then log "ERROR in phase ${CURRENT_PHASE} at line $LINENO: $BASH_COMMAND"; fi' ERR
trap 'log "Interrupted."; exit 130' INT
trap 'log "Terminated."; exit 143' TERM
log "Hotel Website $EXPECTED_ENVIRONMENT deployment$([ "$DRY_RUN" -eq 1 ] && echo ' (DRY RUN)'), Basic Auth $([ "$BASIC_AUTH" = "on" ] && echo enabled || echo disabled)"
cd "$REPO_ROOT"
acquire_local_lock
WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/hotel-website-deploy.XXXXXX")"

# ===================================================================================================
phase "A - Local preflight"
# ===================================================================================================
for tool in git docker ssh curl awk sed tar; do command -v "$tool" >/dev/null 2>&1 || die "Required tool not found: $tool"; done
if command -v sha256sum >/dev/null 2>&1; then SHA_CMD="sha256sum"; elif command -v shasum >/dev/null 2>&1; then SHA_CMD="shasum -a 256"; else die "Neither sha256sum nor shasum is available."; fi
docker info >/dev/null 2>&1 || die "The Docker daemon is not reachable. Start Docker and retry."
docker buildx version >/dev/null 2>&1 || die "docker buildx is not available."
ok "Tools, Docker daemon and buildx"
for f in Dockerfile .dockerignore deploy/compose.yaml; do [ -f "$f" ] || die "Missing $f in $REPO_ROOT."; done

# Instance images are not tracked by Git: they come from this machine.
HERO_JSON="public/instance/hero/hero.json"
[ -f "$HERO_JSON" ] || die "Missing $HERO_JSON: this machine must hold the instance images of the hotel (docs/designs/README.md)."
broken="$(find -L public/instance -type l 2>/dev/null)"
[ -z "$broken" ] || die "Broken image links in public/instance: $broken"
hero_files="$(grep -oE '"file"[[:space:]]*:[[:space:]]*"[^"]+"' "$HERO_JSON" | sed -E 's/.*"([^"]+)"$/\1/' || true)"
[ -n "$hero_files" ] || die "$HERO_JSON declares no banner."
for f in $hero_files; do [ -s "public/instance/hero/$f" ] || die "Banner declared in $HERO_JSON is missing or empty: public/instance/hero/$f"; done
HERO_FILE="$(printf '%s\n' "$hero_files" | head -n1)"
ok "Instance assets: $(printf '%s\n' "$hero_files" | grep -c .) banners declared and present"

GIT_SHA="$(git rev-parse HEAD)"; GIT_SHORT="$(git rev-parse --short=7 HEAD)"; GIT_BRANCH="$(git branch --show-current)"
ok "Git HEAD $GIT_SHA on ${GIT_BRANCH:-detached}"
dirty="$(git status --porcelain=v1 --untracked-files=all)"
if [ -n "$dirty" ]; then
  info "Uncommitted changes (only the committed HEAD is ever built and deployed):"
  printf '%s\n' "$dirty" | head -n 12 | while IFS= read -r l; do info "  $l"; done
  blocker "Working tree is not clean. Commit (or discard) the changes, then re-run. No override exists on purpose."
fi
if [ -z "$(git branch -r --contains HEAD 2>/dev/null)" ]; then warn "HEAD is not contained in any remote-tracking branch (not pushed, or stale fetch)."; fi

case "$IMAGE_REPO" in
  ghcr.io/*) grep -q '"ghcr.io"' "${DOCKER_CONFIG:-$HOME/.docker}/config.json" 2>/dev/null \
    || die "No stored GHCR credential. Run: docker login ghcr.io -u <github user>  (token with write:packages)." ;;
esac

[ -f "$SSH_KEY" ] || die "SSH key not found: $SSH_KEY"
key_mode="$(stat -f '%Lp' "$SSH_KEY" 2>/dev/null || stat -c '%a' "$SSH_KEY" 2>/dev/null || echo '?')"
case "$key_mode" in 600|400) ;; *) die "SSH key permissions are $key_mode; run: chmod 600 $SSH_KEY" ;; esac
case "$SSH_USER" in ""|-*|*[!A-Za-z0-9._-]*) die "Invalid WEB_SSH_USER." ;; esac
case "$SSH_HOST" in ""|-*|*[!A-Za-z0-9._:-]*) die "Invalid WEB_SSH_HOST." ;; esac
case "$SSH_PORT" in *[!0-9]*) die "Invalid WEB_SSH_PORT." ;; esac
for d in "$REMOTE_DIR" "$PMS_DIR"; do case "$d" in /*[!A-Za-z0-9._/-]*|[!/]*|"") die "Invalid remote directory: '$d'." ;; esac; done
[ "$REMOTE_DIR" != "$PMS_DIR" ] || die "The website directory must not be the PMS directory."
SSH_TARGET="$SSH_USER@$SSH_HOST"
SSH_OPTS=(-i "$SSH_KEY" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15 -o ServerAliveInterval=15 -o ServerAliveCountMax=4)
if [ -n "$SSH_PORT" ]; then SSH_OPTS+=(-p "$SSH_PORT"); fi

# ===================================================================================================
phase "B - VPS preflight (read only)"
# ===================================================================================================
if ! ssh "${SSH_OPTS[@]}" "$SSH_TARGET" true 2>"$WORK_DIR/ssh.err"; then
  info "$(head -n 3 "$WORK_DIR/ssh.err")"
  die "SSH connectivity to $SSH_TARGET failed (the host key must already be in ~/.ssh/known_hosts)."
fi
ok "SSH connectivity to $SSH_TARGET"
inspect_vps
log "VPS: host $(kv hostname), $(kv arch), Docker $(kv docker_server); environment $(kv val_HOTEL_DEPLOYMENT_ENVIRONMENT)"
check_vps preflight
PREV_CID="$(kv cid)"; PREV_ENV_IMAGE="$(kv env_image)"; PREV_IMAGE="$(kv image_ref)"; PREV_IMAGE_ID="$(kv image_id)"
OTHERS_BEFORE="$(printf '%s\n' "$REMOTE_INFO" | grep '^other=' | sort || true)"
if [ -n "$(kv compose_sha)" ] && git cat-file -e "$GIT_SHA:deploy/compose.yaml" 2>/dev/null \
   && [ "$(kv compose_sha)" != "$(git show "$GIT_SHA:deploy/compose.yaml" | sha256_stdin)" ]; then
  warn "compose.yaml on the VPS differs from deploy/compose.yaml of the commit; this script never rewrites it (runbook, 'Compose changes')."
fi
if [ "$BASIC_AUTH" = "on" ]; then
  code="$(public_code)"
  case "$code" in
    401) ok "$PUBLIC_URL answers 401: DNS, TLS and Basic Auth are in place" ;;
    000) blocker "$PUBLIC_URL is not reachable (DNS record, TLS certificate or Caddy site missing)." ;;
    200) blocker "$PUBLIC_URL answered 200 without a password; with --basic-auth STAGING must answer 401. If Basic Auth is switched off in Caddy, run ./deploy-production.sh without --basic-auth." ;;
    *) blocker "$PUBLIC_URL answered $code without a password; STAGING must require Basic Auth (expected 401)." ;;
  esac
else
  http_probe "$PUBLIC_URL/api/health"
  case "$PROBE_CODE" in
    200)
      ok "$PUBLIC_URL answers 200 over HTTPS without a password: DNS, TLS and Caddy are in place (Basic Auth disabled)"
      if probe_has_robots_header; then ok "Public site sends X-Robots-Tag noindex, nofollow"
      else blocker "$PUBLIC_URL answered 200 without X-Robots-Tag 'noindex, nofollow': an open STAGING site must not be indexable (Caddy site)."; fi ;;
    502|503|504)
      # Caddy and TLS answered; the website behind it is absent or down, which is what a deployment can repair.
      if [ "$FIRST_DEPLOY" -eq 1 ]; then info "$PUBLIC_URL answers $PROBE_CODE: DNS, TLS and Caddy are in place, no website runs yet; the public routing is checked after the deployment."
      else warn "$PUBLIC_URL answers $PROBE_CODE before the deployment: DNS, TLS and Caddy are in place, but the current website is not served."; fi ;;
    401) blocker "$PUBLIC_URL answered 401: Basic Auth is enabled in Caddy. Run ./deploy-production.sh --basic-auth (or set WEB_BASIC_AUTH=on), or switch it off in Caddy first." ;;
    000) blocker "$PUBLIC_URL is not reachable (DNS record, TLS certificate or Caddy site missing)." ;;
    *) blocker "$PUBLIC_URL answered $PROBE_CODE; with Basic Auth disabled STAGING must answer 200 (expected 200)." ;;
  esac
fi
[ "${#BLOCKERS[@]}" -gt 0 ] || ok "VPS ready$([ "$FIRST_DEPLOY" -eq 1 ] && echo ' (first deployment)' || echo ": running $PREV_IMAGE")"

# ===================================================================================================
phase "C - Build ($PLATFORM)"
# ===================================================================================================
if [ -n "$GIVEN_IMAGE" ]; then
  NEW_IMAGE="$GIVEN_IMAGE"
  docker image inspect "$NEW_IMAGE" >/dev/null 2>&1 || die "Local image not found: $NEW_IMAGE"
  info "Using the existing local image $NEW_IMAGE (dry run only; nothing is built)."
else
  SRC_DIR="$WORK_DIR/src"
  mkdir -p "$SRC_DIR"
  git archive --format=tar "$GIT_SHA" | tar -x -C "$SRC_DIR"
  [ -f "$SRC_DIR/Dockerfile" ] || die "The commit $GIT_SHORT has no Dockerfile; commit the deployment files first."
  mkdir -p "$SRC_DIR/public"
  cp -R -L public/instance "$SRC_DIR/public/instance"
  (cd "$SRC_DIR/public/instance" && find . -type f ! -name .DS_Store | LC_ALL=C sort | while IFS= read -r f; do printf '%s  %s\n' "$(sha256_stdin <"$f")" "$f"; done) >"$WORK_DIR/instance-assets.sha256"
  ASSETS_SHA="$(sha256_stdin <"$WORK_DIR/instance-assets.sha256")"
  cp "$WORK_DIR/instance-assets.sha256" "$LOG_DIR/instance-assets-$RUN_TS.sha256"
  NEW_IMAGE="$IMAGE_REPO:v$RUN_TS-$GIT_SHORT"
  info "docker buildx build --platform $PLATFORM -t $NEW_IMAGE   (log: $WORK_DIR/docker-build.log)"
  if ! docker buildx build --platform "$PLATFORM" --provenance=false --load \
        --label "org.opencontainers.image.revision=$GIT_SHA" \
        --label "org.opencontainers.image.version=v$RUN_TS-$GIT_SHORT" \
        --label "org.opencontainers.image.title=hotel-website" \
        --label "org.opencontainers.image.source=https://github.com/chutienkhoa/hotel-website" \
        --label "hotel.website.instance-assets-sha256=$ASSETS_SHA" \
        -t "$NEW_IMAGE" "$SRC_DIR" >"$WORK_DIR/docker-build.log" 2>&1; then
    tail -n 30 "$WORK_DIR/docker-build.log" | while IFS= read -r l; do info "$l"; done
    die "Docker build failed."
  fi
  ok "Built $NEW_IMAGE (instance assets manifest $ASSETS_SHA)"
fi

# ===================================================================================================
phase "D - Image verification"
# ===================================================================================================
img_platform="$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$NEW_IMAGE")"
[ "$img_platform" = "$PLATFORM" ] || die "Image platform is $img_platform, expected $PLATFORM."
[ "$(docker image inspect --format '{{.Config.User}}' "$NEW_IMAGE")" = "node" ] || die "The image does not run as the non-root user 'node'."
if docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$NEW_IMAGE" | grep -qE '^(PMS_|BOOKING_|CANONICAL_ORIGIN|ALLOWED_HOSTS|TRUSTED_)'; then
  die "The image carries application configuration or secrets in its environment."
fi
env_files="$(docker run --rm --platform "$PLATFORM" --network none --entrypoint sh "$NEW_IMAGE" -c 'find /app \( -name .env -o -name ".env.*" \) | head -n 3; test -f /app/server.js && test -f /app/public/instance/hero/hero.json || echo MISSING-FILES')" \
  || die "Cannot inspect the files of the image."
[ -z "$env_files" ] || die "The image is not acceptable: $env_files"
if [ -z "$GIVEN_IMAGE" ]; then
  [ "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$NEW_IMAGE")" = "$GIT_SHA" ] || die "Image revision label does not match the Git SHA."
fi
ok "Image: $PLATFORM, non-root, no .env file or configuration inside, server and banners present"

# ===================================================================================================
if [ "$DRY_RUN" -eq 1 ]; then
  phase "DRY RUN - remaining phases are not executed"
  info "Would take the lock : $REMOTE_DIR/.deploy.lock"
  if [ -n "$GIVEN_IMAGE" ]; then info "Would push          : a freshly built $IMAGE_REPO:v<timestamp>-$GIT_SHORT (private package)"
  else info "Would push          : $NEW_IMAGE (private package)"; fi
  info "Would back up       : .env, compose.yaml -> $REMOTE_DIR/backups/deploy-<timestamp>/"
  info "Would pull on VPS   : the new image, verify digest, platform and revision"
  info "Would set           : WEBSITE_IMAGE=<new image> (all other .env lines untouched)"
  info "Would run           : docker compose -p $PROJECT up -d --no-deps --pull never $SERVICE"
  info "Would verify        : health (<= ${HEALTH_TIMEOUT}s), smoke checks; rollback on failure"
  if [ -z "$GIVEN_IMAGE" ]; then docker image rm "$NEW_IMAGE" >/dev/null 2>&1 && info "Removed the local dry-run image $NEW_IMAGE" || true; fi
  exit 0
fi

# ===================================================================================================
phase "E - Lock and push"
# ===================================================================================================
out="$(remote_sh 'set -e; mkdir "$1/.deploy.lock" && printf "%s %s\n" "$2" "$3" >"$1/.deploy.lock/info"' "$REMOTE_DIR" "$SSH_USER" "$RUN_TS" 2>&1)" \
  || die "Could not take the remote deployment lock (another deployment may be running): $out"
LOCK_REMOTE=1
inspect_vps
check_vps locked
if [ "$(kv cid)" != "$PREV_CID" ] || [ "$(kv image_id)" != "$PREV_IMAGE_ID" ] || [ "$(kv env_image)" != "$PREV_ENV_IMAGE" ]; then
  die "The website on the VPS changed since the preflight; nothing was pushed. Re-run."
fi
if ! docker push "$NEW_IMAGE" >"$WORK_DIR/docker-push.log" 2>&1; then
  tail -n 10 "$WORK_DIR/docker-push.log" | while IFS= read -r l; do info "$l"; done
  die "Docker push failed; the VPS was not changed."
fi
IMAGE_DIGEST="$(sed -n 's/.*digest: \(sha256:[0-9a-f]\{64\}\).*/\1/p' "$WORK_DIR/docker-push.log" | tail -n1)"
[ -n "$IMAGE_DIGEST" ] || die "Could not determine the pushed image digest; the VPS was not changed."
ok "Pushed $NEW_IMAGE ($IMAGE_DIGEST)"
case "$IMAGE_REPO" in
  ghcr.io/*)
    code="$(ghcr_anonymous_code "${IMAGE_REPO#ghcr.io/}" "${NEW_IMAGE##*:}")"
    case "$code" in
      200) die "The package $IMAGE_REPO is PUBLIC. Make it private on GitHub (package settings), then re-run. The VPS was not changed." ;;
      401|403|404) ok "The package refuses anonymous access (private)" ;;
      *) die "Could not verify that the package is private (anonymous request answered $code). The VPS was not changed." ;;
    esac ;;
esac

# ===================================================================================================
phase "F - Backup on the VPS"
# ===================================================================================================
out="$(remote_sh "$REMOTE_BACKUP" "$REMOTE_DIR" "$RUN_TS" "$NEW_IMAGE" "$PREV_IMAGE_ID" "$PREV_CID" "$FIRST_DEPLOY")" || die "Backup on the VPS failed; nothing was changed."
BACKUP_DIR="$(printf '%s\n' "$out" | sed -n 's/^backup_dir=//p' | head -n1)"
[ -n "$BACKUP_DIR" ] || die "Backup directory was not reported."
ok "Configuration backed up to $BACKUP_DIR (mode 600)"

# ===================================================================================================
phase "G - Pull and switch (service '$SERVICE' only)"
# ===================================================================================================
out="$(remote_sh "$REMOTE_PULL" "$REMOTE_DOCKER" "$NEW_IMAGE" "$IMAGE_DIGEST" "$GIT_SHA" 2>&1)" || {
  info "$(printf '%s' "$out" | tail -n 3)"
  die "The VPS could not pull and verify the image (is it logged in to ghcr.io with read:packages?). The website was not changed."
}
ok "VPS pulled the image: digest, platform and revision verified"
PROD_MODIFIED=1
if ! switch_image "$NEW_IMAGE" "$PMS_DIR"; then
  printf '%s\n' "$SWITCH_OUT" | grep -E '^switch_(error|detail)=' | while IFS= read -r l; do info "$l"; done
  case "$SWITCH_OUT" in *pms_deployment_running*) PROD_MODIFIED=0 ;; esac
  die "Switching the website failed."
fi
ok "WEBSITE_IMAGE updated and '$SERVICE' recreated"

# ===================================================================================================
phase "H - Health check"
# ===================================================================================================
waited=0; ready=0
while [ "$waited" -le "$HEALTH_TIMEOUT" ]; do
  probe
  state="$(kv state)"; restarts="$(kv restarts)"
  if [ "$state" = "exited" ] || [ "$state" = "dead" ] || [ "$state" = "restarting" ] || [ "$state" = "absent" ] \
     || [ "${restarts:-0}" -ge 1 ] 2>/dev/null || [ "$(kv config_errors)" -ge 1 ] 2>/dev/null; then
    HEALTH_RESULT="FAILED (state=${state:-?}, restarts=${restarts:-?})"; die "The new website failed to start."
  fi
  if [ "$state" = "running" ] && [ "$(kv health)" = "healthy" ] && [ "$(kv image_id)" != "$PREV_IMAGE_ID" ]; then ready=1; break; fi
  info "Waiting for health (state=${state:-?}, health=$(kv health)) ${waited}s/${HEALTH_TIMEOUT}s"
  sleep "$HEALTH_INTERVAL"; waited=$((waited + HEALTH_INTERVAL))
done
if [ "$ready" -ne 1 ]; then HEALTH_RESULT="FAILED (not healthy within ${HEALTH_TIMEOUT}s)"; die "The new website did not become healthy in time."; fi
HEALTH_RESULT="OK (healthy, 0 restarts) after ${waited}s"
ok "Health check: healthy, 0 restarts, after ${waited}s"

# ===================================================================================================
phase "I - Smoke tests"
# ===================================================================================================
REMOTE_INFO="$(remote_sh "$REMOTE_SMOKE" "$REMOTE_DIR" "$REMOTE_DOCKER" "$PROJECT" "$PUBLIC_URL" "$HERO_FILE" "$SMOKE_JS" 2>&1 || true)"
fail=0
require() { if [ "$1" = "1" ]; then ok "$2"; else log "FAIL  $2"; fail=1; fi; }
require "$([ "$(kv image_ref)" = "$NEW_IMAGE" ] && echo 1 || echo 0)" "Running container uses the new image"
require "$([ "$(kv containers)" = "1" ] && echo 1 || echo 0)" "Exactly one website container"
require "$([ -n "$(printf '%s\n' "$REMOTE_INFO" | grep '^port_bindings=')" ] && [ -z "$(kv port_bindings | tr -d ' ')" ] && echo 1 || echo 0)" "No port published on the host"
while IFS= read -r line; do
  case "$line" in
    "check=ok "*) ok "${line#check=ok }" ;;
    "check=FAIL "*) log "FAIL  ${line#check=FAIL }"; fail=1 ;;
  esac
done <<EOF
$REMOTE_INFO
EOF
require "$([ "$(printf '%s\n' "$REMOTE_INFO" | grep -c '^smoke=done')" = "1" ] && echo 1 || echo 0)" "Smoke requests completed"
# Failures of the website or of its deployment configuration roll back: a PMS answer this version cannot read, a refused
# service key or request, or a broken route. A PMS that is temporarily unreachable (or has unpublished data) keeps the
# new version, with a warning, and the integration is NOT reported as verified: restoring the old image would not repair it.
require "$([ "$(kv pms_invalid)" = "0" ] && echo 1 || echo 0)" "No PMS response rejected by the contract (invalid-response: $(kv pms_invalid))"
require "$([ "$(kv pms_config)" = "0" ] && echo 1 || echo 0)" "No PMS call refused for the website configuration, e.g. the service key (refused: $(kv pms_config))"
printf '%s\n' "$REMOTE_INFO" | sed -n 's/^pms_detail=//p' | while IFS= read -r l; do info "PMS call: $l"; done
if [ "$(kv pms_unavailable)" = "0" ] && [ "$(kv pms_ok)" -ge 1 ] 2>/dev/null && [ "$(kv pms_invalid)" = "0" ] && [ "$(kv pms_config)" = "0" ]; then
  PMS_RESULT="OK for the smoke pages ($(kv pms_ok) calls); integration acceptance is still a manual step"
  ok "PMS calls succeeded ($(kv pms_ok))"
else
  PMS_RESULT="NOT VERIFIED (ok=$(kv pms_ok), unavailable=$(kv pms_unavailable), refused=$(kv pms_config), rejected=$(kv pms_invalid))"
  warn "PMS integration is NOT verified (ok=$(kv pms_ok), unavailable=$(kv pms_unavailable)): check the PMS, its published content and the Caddy alias. Pages show the outage block."
fi
[ "$(kv pms_client_ip)" = "0" ] || warn "The website reported client_ip_unavailable."

if [ "$BASIC_AUTH" = "on" ]; then
  code="$(public_code)"
  case "$code" in
    401) ok "$PUBLIC_URL still requires the password (401)" ;;
    200) log "FAIL  $PUBLIC_URL/api/health answered 200 without a password: the STAGING site is open."; fail=1 ;;
    *) warn "$PUBLIC_URL/api/health answered $code without a password (expected 401)." ;;
  esac
  if [ -n "$SMOKE_NETRC" ]; then
    headers="$(curl -sS -m 15 --netrc-file "$SMOKE_NETRC" -D - -o /dev/null "$PUBLIC_URL/api/health" 2>/dev/null || true)"
    routed="$(printf '%s\n' "$headers" | awk 'NR == 1 { print $2 }' | tr -d '\r')"
    case "$routed" in
      200)
        if printf '%s\n' "$headers" | grep -i '^x-robots-tag:' | grep -qi noindex; then ok "Through Caddy with the password: 200 and noindex"
        else warn "Through Caddy with the password: 200 but no X-Robots-Tag noindex (check the Caddy site)."; fi ;;
      502|503|504) log "FAIL  Through Caddy with the password: $routed, Caddy cannot reach the website."; fail=1 ;;
      *) warn "Through Caddy with the password: answered '${routed:-nothing}' (check the account in $SMOKE_NETRC)." ;;
    esac
  else
    warn "Routing through Caddy to the website was not checked (no $STATE_DIR/netrc): open $PUBLIC_URL in a browser."
  fi
else
  if [ -n "$SMOKE_NETRC" ]; then info "Basic Auth is disabled: $SMOKE_NETRC is not used."; fi
  # Public routing straight through HTTPS: TLS is verified, no password and no netrc. A failure to reach the website
  # through Caddy rolls back like the other website failures; header and mode mismatches are warnings, because restoring
  # the previous image cannot repair the Caddy site.
  for path in /api/health / /en /robots.txt; do
    attempt=1
    while :; do
      http_probe "$PUBLIC_URL$path"
      case "$PROBE_CODE" in 000|502|503|504) [ "$attempt" -lt 2 ] || break; attempt=$((attempt + 1)); sleep "$PUBLIC_RETRY_DELAY" ;; *) break ;; esac
    done
    case "$PROBE_CODE" in
      200)
        if probe_has_robots_header; then ok "Public $PUBLIC_URL$path: 200 and X-Robots-Tag noindex, nofollow"
        else warn "Public $PUBLIC_URL$path: 200 but no X-Robots-Tag 'noindex, nofollow' (check the Caddy site: STAGING is open)."; fi ;;
      000) log "FAIL  Public $PUBLIC_URL$path is not reachable over HTTPS (DNS, TLS or Caddy)."; fail=1 ;;
      502|503|504) log "FAIL  Public $PUBLIC_URL$path: $PROBE_CODE, Caddy cannot reach the website."; fail=1 ;;
      401) warn "Public $PUBLIC_URL$path answered 401: Basic Auth is enabled in Caddy but this run uses --no-basic-auth. Deploy with --basic-auth." ;;
      *) warn "Public $PUBLIC_URL$path answered $PROBE_CODE (expected 200 with Basic Auth disabled)." ;;
    esac
  done
fi
if [ "$fail" -ne 0 ]; then SMOKE_RESULT="FAILED"; die "Smoke tests failed."; fi

inspect_vps
others_after="$(printf '%s\n' "$REMOTE_INFO" | grep '^other=' | sort || true)"
if [ "$others_after" = "$OTHERS_BEFORE" ]; then ok "No other container (PMS, database, Caddy) was recreated or restarted"
else warn "Containers outside this project changed during the deployment (not by this script): check the PMS."; fi

SMOKE_RESULT="OK"
case "$PMS_RESULT" in
  "NOT VERIFIED"*)
    STATUS="DEPLOYED, PMS INTEGRATION NOT VERIFIED"
    log "WARN  $NEW_IMAGE is running, but the PMS integration is not verified: do not accept it and keep online booking closed." ;;
  *)
    if [ "${#WARNINGS[@]}" -gt 0 ]; then STATUS="SUCCESS WITH WARNINGS"; else STATUS="SUCCESS"; fi
    ok "Deployment of $NEW_IMAGE verified" ;;
esac
if [ "$FIRST_DEPLOY" -eq 1 ]; then info "First deployment: keep online booking closed until you have checked the site, then open it in PMS Admin."; fi
