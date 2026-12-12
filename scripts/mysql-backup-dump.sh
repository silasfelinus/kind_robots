#!/usr/bin/env bash
# scripts/mysql-backup-dump.sh <db-name> <big-table> <ids-per-chunk> -- <mysql connection options...>
#
# Writes a full logical dump of <db-name> to stdout for the nightly backup in
# .github/workflows/fallback-snapshot.yml.
#
# One mysqldump of the whole database streamed for well over an hour and the
# connection dropped every night partway through ArtImage, whose imageData
# column holds each image as base64 (Error 2013 "Lost connection to MySQL
# server during query", first seen 2026-12-11). So everything except
# <big-table> still goes out in one consistent --single-transaction dump, and
# <big-table>'s rows follow in id ranges of <ids-per-chunk>, each on its own
# short connection. A chunk is buffered to a temp file and only written to
# stdout once complete, so a dropped connection is retried without leaving a
# half-written INSERT in the backup.
#
# Trade-off: the <big-table> chunks are not part of the first dump's snapshot,
# so rows added while the backup runs may or may not be included. A restore
# still loads every table; a row created mid-run is at worst missing.
#
# Connection options (host, port, user, TLS) follow `--`; the password comes
# from MYSQL_PWD, so nothing secret is on the command line.
set -euo pipefail

if [ "$#" -lt 4 ] || [ "$4" != "--" ]; then
  echo "usage: $0 <db-name> <big-table> <ids-per-chunk> -- <mysql connection options...>" >&2
  exit 64
fi

db="$1"
table="$2"
chunk="$3"
shift 4
conn=("$@")

case "$chunk" in
  '' | *[!0-9]* | 0)
    echo "ids-per-chunk must be a positive integer, got '$chunk'" >&2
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

read -r min_id max_id < <(mysql "${conn[@]}" -N -B "$db" -e "SELECT COALESCE(MIN(id), 0), COALESCE(MAX(id), -1) FROM \`$table\`")

chunks=0
retries=0
lo="$min_id"
while [ "$lo" -le "$max_id" ]; do
  hi=$((lo + chunk - 1))
  try=1
  until mysqldump "${conn[@]}" "${dump_opts[@]}" --no-create-info --skip-triggers \
    --where="id BETWEEN $lo AND $hi" "$db" "$table" > "$tmp"; do
    if [ "$try" -ge "$attempts" ]; then
      echo "::error::$table ids $lo-$hi failed $attempts times in a row; giving up." >&2
      exit 1
    fi
    echo "::warning::$table ids $lo-$hi failed (attempt $try of $attempts); retrying." >&2
    retries=$((retries + 1))
    sleep $((retry_delay * try))
    try=$((try + 1))
  done
  cat "$tmp"
  chunks=$((chunks + 1))
  lo=$((hi + 1))
done

echo "$table: ids $min_id-$max_id in $chunks chunks of $chunk ids, $retries retried." >&2
