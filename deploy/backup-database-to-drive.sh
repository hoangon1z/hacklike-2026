#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:${PATH:-}"

# Root-owned configuration can override paths after moving to another server.
if [[ -f /etc/hacklike-backup.conf ]]; then source /etc/hacklike-backup.conf; fi
APP_DIR="${APP_DIR:-/home/ubuntu/hacklike}"
RCLONE_CONFIG="${RCLONE_CONFIG:-/home/ubuntu/.config/rclone/rclone.conf}"
REMOTE="${REMOTE:-hacklike_gdrive:Hacklike43-backups/postgres}"
STAGING_DIR="${STAGING_DIR:-/var/backups/hacklike/postgres}"
KEEP="${KEEP:-5}"
LOCK_FILE="${LOCK_FILE:-/run/lock/hacklike-backup.lock}"
export RCLONE_CONFIG
[[ "$KEEP" =~ ^[1-9][0-9]*$ ]] || { echo 'Invalid KEEP'; exit 1; }
mkdir -p "$STAGING_DIR" "$(dirname "$LOCK_FILE")"
exec 9>"$LOCK_FILE"
flock -n 9 || { echo "$(date -Is) SKIP backup already running"; exit 0; }
readonly COMPOSE=(docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml)
filename="postgres-$(date -u +%Y%m%dT%H%M%SZ).dump"
local_file="$STAGING_DIR/$filename"
temporary_file="$local_file.tmp"
listing="$(mktemp "$STAGING_DIR/.remote-list.XXXXXX")"
prune_list="$(mktemp "$STAGING_DIR/.prune-list.XXXXXX")"
cleanup() {
  result=$?
  rm -f "$temporary_file" "$listing" "$prune_list"
  if (( result != 0 )); then echo "$(date -Is) FAILED backup; completed local dumps retained in $STAGING_DIR"; fi
}
trap cleanup EXIT
cd "$APP_DIR"
echo "$(date -Is) START $filename"
"${COMPOSE[@]}" exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$temporary_file"
test -s "$temporary_file"
"${COMPOSE[@]}" exec -T postgres pg_restore --list < "$temporary_file" > /dev/null
mv "$temporary_file" "$local_file"
# Keep five valid local snapshots even when Google Drive is unavailable.
python3 - "$STAGING_DIR" "$KEEP" <<'PY'
from pathlib import Path
import re,sys
files=sorted(p for p in Path(sys.argv[1]).iterdir() if p.is_file() and re.fullmatch(r'postgres-\d{8}T\d{6}Z\.(dump|sql\.gz)',p.name))
for p in files[:-int(sys.argv[2])]: p.unlink()
PY
readonly RCLONE_FLAGS=(--contimeout 15s --timeout 60s --retries 2 --low-level-retries 3 --retries-sleep 5s)
timeout 240 rclone copyto "$local_file" "${REMOTE}/${filename}" --checksum "${RCLONE_FLAGS[@]}"
remote_md5="$(timeout 90 rclone md5sum "${REMOTE}/${filename}" "${RCLONE_FLAGS[@]}" | awk '{print $1}')"
local_md5="$(md5sum "$local_file" | awk '{print $1}')"
[[ "$remote_md5" == "$local_md5" ]] || { echo 'Remote checksum verification failed'; exit 1; }
# List/prune only after verified upload; never delete unrelated Drive files.
timeout 90 rclone lsjson "$REMOTE" --files-only "${RCLONE_FLAGS[@]}" > "$listing"
python3 - "$listing" "$KEEP" > "$prune_list" <<'PY'
import json,re,sys
rows=json.load(open(sys.argv[1]))
names=sorted(row['Name'] for row in rows if not row.get('IsDir') and re.fullmatch(r'postgres-\d{8}T\d{6}Z\.(dump|sql\.gz)',row.get('Name','')))
for name in names[:-int(sys.argv[2])]: print(name)
PY
if [[ -s "$prune_list" ]]; then
  # One filtered batch avoids thousands of separate rclone processes after outages.
  timeout 600 rclone delete "$REMOTE" --files-from "$prune_list" --checkers 16 --transfers 16 "${RCLONE_FLAGS[@]}"
fi
echo "$(date -Is) OK uploaded and verified $filename; keeping $KEEP backups"
