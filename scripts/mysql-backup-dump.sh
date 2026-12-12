#!/usr/bin/env bash
# scripts/mysql-backup-dump.sh <db-name> <big-table> <size-column> <bytes-per-chunk> -- <mysql connection options...>
#
# Writes a full logical dump of <db-name> to stdout for the nightly backup in
# .github/workflows/fallback-snapshot.yml.
#
# One mysqldump of the whole database on one connection dropped every night
# partway through ArtImage (Error 2013 "Lost connection to MySQL server during
# query", first on 2026-12-11), once mp3 rows of ~12 MB base64 each pushed the
# table past ~15 GB. Those same rows dump fine on a fresh connection, so the
# limit is how much one connection carries, not any one row. Everything except
# <big-table> still goes out in one consistent --single-transaction dump;
# <big-table>'s rows follow in id ranges holding about <bytes-per-chunk> of
# <size-column> each, every range on its own connection. A range is buffered
# to a temp file and written to stdout only once complete, so a dropped
# connection is retried without leaving a half-written INSERT in the backup.
#
# Trade-off: the <big-table> ranges are not part of the first dump's snapshot,
# so rows added while the backup runs may or may not be included. The last
# range is open-ended, so nothing older than the run is ever skipped.
#
# Connection options (host, port, user, TLS) follow `--`; the password comes
# from MYSQL_PWD, so nothing secret is on the command line.
set -euo pipefail

if [ "$#" -lt 5 ] || [ "$5" != "--" ]; then
  echo "usage: $0 <db-name> <big-table> <size-column> <bytes-per-chunk> -- <mysql connection options...>" >&2
  exit 64
fi

db="$1"
table="$2"
column="$3"
chunk_bytes="$4"
shift 5
conn=("$@")

case "$chunk_bytes" in
  '' | *[!0-9]* | 0)
    echo "bytes-per-chunk must be a positive integer, got '$chunk_bytes'" >&2
    exit 64
    ;;
esac

attempts="${BACKUP_CHUNK_ATTEMPTS:-4}"
retry_delay="${BACKUP_RETRY_DELAY_SECONDS:-15}"
dump_opts=(--max-allowed-packet=1G --column-statistics=0 --single-transaction --skip-lock-tables)

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

mysqldump "${conn[@]}" "${dump_opts[@]}" --routines --triggers \
  --ignore-table="$db.$table" "$db"

mysqldump "${conn[@]}" "${dump_opts[@]}" --triggers --no-data "$db" "$table"

# Upper id of each ~chunk_bytes range, by running total of the column's size
# (plus 1 KB a row for the other columns). The last range is open-ended.
mapfile -t uppers < <(mysql "${conn[@]}" -N -B "$db" -e "
  SELECT MAX(id) FROM (
    SELECT id, FLOOR(SUM(COALESCE(OCTET_LENGTH(\`$column\`), 0) + 1024) OVER (ORDER BY id) / $chunk_bytes) AS bucket
    FROM \`$table\`
  ) sized GROUP BY bucket ORDER BY 1")

dump_range() {
  local where="$1" try=1
  until mysqldump "${conn[@]}" "${dump_opts[@]}" --no-create-info --skip-triggers \
    --where="$where" "$db" "$table" > "$tmp"; do
    if [ "$try" -ge "$attempts" ]; then
      echo "::error::$table rows where $where failed $attempts times in a row; giving up." >&2
      exit 1
    fi
    echo "::warning::$table rows where $where failed (attempt $try of $attempts); retrying." >&2
    retries=$((retries + 1))
    sleep $((retry_delay * try))
    try=$((try + 1))
  done
  cat "$tmp"
}

retries=0
lower=""
for upper in "${uppers[@]}"; do
  if [ -z "$lower" ]; then
    dump_range "id <= $upper"
  else
    dump_range "id > $lower AND id <= $upper"
  fi
  lower="$upper"
done
if [ -n "$lower" ]; then
  dump_range "id > $lower"
else
  dump_range "1=1"
fi

echo "$table: $((${#uppers[@]} + 1)) ranges of about $chunk_bytes bytes, $retries retried." >&2
