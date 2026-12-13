#!/usr/bin/env bash
#
# Move ArtImage bytes that are still in the database onto the media share,
# from Alexandria, through the running KindRobots container.
#
# New songs and art move themselves when their job completes. This clears what
# was stored before that covered audio (Silas, 2026-12-12: audio and anything
# else produced as Content lives on the share beside the images).
#
# It calls POST /api/admin/art-media/offload-batch inside the container, the
# same way scripts/art-archive-ingest.sh reaches the app: the container already
# has the database, IMAGES_PATH and the admin token from
# /config/kind-robots.env, so nothing is typed and no secret is printed.
#
# USAGE
#   bash scripts/offload-art-media.sh              # dry run: how much audio is left
#   bash scripts/offload-art-media.sh --write      # move it, batch by batch
#   bash scripts/offload-art-media.sh --all        # every media type, not just audio
#   --batch-size N   rows per request (default 20, server caps at 200)
#   --container NAME default KindRobots, or $KIND_ROBOTS_CONTAINER
#
# Safe to interrupt and re-run: a row's database copy is cleared only after its
# file is written, read back and hashed identical. Afterwards, OPTIMIZE TABLE
# ArtImage returns the freed space to the disk and shrinks the nightly backup.
set -Eeuo pipefail

CONTAINER="${KIND_ROBOTS_CONTAINER:-KindRobots}"
CONTAINER_ENV_FILE="${KIND_ROBOTS_CONTAINER_ENV_FILE:-/config/kind-robots.env}"
MEDIA='audio'
WRITE='false'
LIMIT=20

while [[ $# -gt 0 ]]; do
  case "$1" in
    --write) WRITE='true'; shift ;;
    --all) MEDIA='all'; shift ;;
    --batch-size) LIMIT="${2:-20}"; shift 2 ;;
    --container) CONTAINER="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,24p' "$0"; exit 0 ;;
    *) printf 'Unknown argument: %s\n' "$1" >&2; exit 2 ;;
  esac
done

command -v docker >/dev/null 2>&1 || {
  printf 'docker is not on PATH. Run this on Alexandria.\n' >&2
  exit 2
}

REQUEST_JS=$(cat <<'NODE'
import http from 'node:http'

const token = (
  process.env.BETA_ADMIN_TOKEN ||
  process.env.ADMIN_TOKEN ||
  process.env.KR_API_TOKEN ||
  ''
).trim()
if (!token) {
  process.stderr.write(
    'No admin token in the container config (BETA_ADMIN_TOKEN or ADMIN_TOKEN).\n',
  )
  process.exit(3)
}

const media = process.env.KR_OFFLOAD_MEDIA || 'audio'
const write = process.env.KR_OFFLOAD_WRITE === 'true'
const limit = Number(process.env.KR_OFFLOAD_LIMIT || 20)
const mb = (n) => `${(Number(n || 0) / 1024 / 1024).toFixed(1)} MB`

function post(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload)
    const call = http.request(
      'http://127.0.0.1:3000/api/admin/art-media/offload-batch',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (response) => {
        let text = ''
        response.setEncoding('utf8')
        response.on('data', (chunk) => { text += chunk })
        response.on('end', () => {
          let json = null
          try { json = JSON.parse(text) } catch {}
          if (!json) {
            reject(new Error(
              `Answered ${response.statusCode} without JSON. If it is a web ` +
                'page, the running build does not have this endpoint yet.',
            ))
            return
          }
          resolve(json)
        })
      },
    )
    call.on('error', reject)
    call.end(body)
  })
}

let afterId = 0
let movedTotal = 0
let freedTotal = 0
const failures = {}

for (;;) {
  const answer = await post({ media, write, limit, afterId })
  if (!answer.success) {
    process.stderr.write(`${answer.message || 'Request failed.'}\n`)
    process.exit(1)
  }
  const data = answer.data || {}
  if (!write) {
    console.log(
      `Dry run: ${data.remainingRows} ${media === 'audio' ? 'audio ' : ''}row(s), ` +
        `${mb(data.remainingBytes)} still in the database. Re-run with --write to move them.`,
    )
    break
  }
  movedTotal += data.moved || 0
  freedTotal += data.freedBytes || 0
  for (const [reason, count] of Object.entries(data.failures || {})) {
    failures[reason] = (failures[reason] || 0) + count
  }
  for (const sample of data.samples || []) console.log(`  -> ${sample}`)
  console.log(
    `  moved ${movedTotal}, freed ${mb(freedTotal)}, ` +
      `${Math.max(0, (data.remainingRowsBeforeBatch || 0) - (data.processed || 0))} left`,
  )
  if (data.done || data.nextAfterId == null) break
  afterId = data.nextAfterId
}

if (write) {
  console.log(`Moved ${movedTotal} row(s), ${mb(freedTotal)} out of the database.`)
  const left = Object.entries(failures)
  if (left.length) {
    console.log('Left in the database:')
    for (const [reason, count] of left) console.log(`  ${count}  ${reason}`)
  }
  console.log('Next: OPTIMIZE TABLE ArtImage, so the disk and the backup shrink.')
}
NODE
)

printf '%s' "$REQUEST_JS" | docker exec -i \
  -e KR_OFFLOAD_MEDIA="$MEDIA" \
  -e KR_OFFLOAD_WRITE="$WRITE" \
  -e KR_OFFLOAD_LIMIT="$LIMIT" \
  "$CONTAINER" node \
    "--env-file-if-exists=$CONTAINER_ENV_FILE" \
    --input-type=module -
