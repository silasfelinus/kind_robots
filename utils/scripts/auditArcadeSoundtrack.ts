// Read-only production receipt audit. Never publish, enqueue, upload audio,
// or expose credentials, signed URLs, or raw service responses.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { arcadeSoundtrackEntries } from '../arcade/soundtrackBriefs'

const ORIGIN = 'https://kindrobots.org'
const MAX_BYTES = 32 * 1024 * 1024
const entries = arcadeSoundtrackEntries()

type Row = {
  jobKey: string
  job: { id: number; status: string } | null
}
type Receipt = {
  job: { id: number; status: string; projectSlug: string; artImageId: number }
  artImage: { id: number; designer: string; imageHash: string | null } | null
}
type Media = {
  id: number
  designer: string
  isPublic: boolean
  isMature: boolean
  imagePath?: string
  imageData?: string
}
const positiveId = (id: unknown): id is number =>
  typeof id === 'number' && Number.isSafeInteger(id) && id > 0

function mediaURL(value: string): URL {
  const url = new URL(value, ORIGIN)
  assert.equal(url.origin, ORIGIN)
  assert.ok(!url.username && !url.password && !url.search && !url.hash)
  assert.match(
    url.pathname,
    /^\/images\/[a-zA-Z0-9_./-]+\.(mp3|wav|ogg|flac|m4a)$/i,
  )
  return url
}

function checkedReceipt(receipt: Receipt, id: number, key: string): number {
  assert.equal(receipt.job.id, id)
  assert.equal(receipt.job.status, 'DONE')
  assert.equal(receipt.job.projectSlug, 'kr-arcade')
  assert.ok(positiveId(receipt.job.artImageId))
  assert.equal(receipt.artImage?.id, receipt.job.artImageId)
  assert.equal(receipt.artImage?.designer, key)
  return receipt.job.artImageId
}

async function probe(bytes: Buffer) {
  assert.ok(bytes.length > 0 && bytes.length <= MAX_BYTES)
  const dir = await mkdtemp(join(tmpdir(), 'arcade-audio-'))
  try {
    const file = join(dir, 'candidate')
    await writeFile(file, bytes)
    const result = JSON.parse(
      execFileSync(
        'ffprobe',
        [
          '-v',
          'error',
          '-show_entries',
          'format=duration:stream=codec_type,codec_name,sample_rate,channels',
          '-of',
          'json',
          file,
        ],
        { encoding: 'utf8', timeout: 30_000 },
      ),
    )
    const stream = result.streams?.find(
      (s: { codec_type: string }) => s.codec_type === 'audio',
    )
    assert.ok(stream)
    assert.ok(
      !result.streams.some(
        (s: { codec_type: string }) => s.codec_type === 'video',
      ),
    )
    const seconds = Number(result.format?.duration)
    assert.ok(Number.isFinite(seconds) && seconds > 0 && seconds <= 300)
    // Decode the entire stream, not merely the container header.
    execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-xerror',
        '-i',
        file,
        '-map',
        '0:a:0',
        '-f',
        'null',
        '-',
      ],
      { timeout: 60_000, stdio: 'pipe' },
    )
    return {
      seconds,
      codec: String(stream.codec_name),
      sampleRate: Number(stream.sample_rate),
      channels: Number(stream.channels),
      bytes: bytes.length,
      contentSha256: createHash('sha256').update(bytes).digest('hex'),
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function selfTest() {
  assert.equal(mediaURL('/images/arcade/test.wav').origin, ORIGIN)
  assert.throws(() => mediaURL('https://example.org/images/test.wav'))
  assert.throws(() => mediaURL('/images/test.wav?secret=1'))
  assert.throws(() => mediaURL('/images/../api/test.wav'))
  const key = entries[0]!.jobKey
  const receipt: Receipt = {
    job: { id: 7, status: 'DONE', projectSlug: 'kr-arcade', artImageId: 8 },
    artImage: { id: 8, designer: key, imageHash: null },
  }
  assert.equal(checkedReceipt(receipt, 7, key), 8)
  assert.throws(() => checkedReceipt(receipt, 7, 'wrong-key'))
  assert.throws(() => checkedReceipt(receipt, 9, key))
  assert.throws(() =>
    checkedReceipt(
      {
        ...receipt,
        job: { ...receipt.job, status: 'PENDING' },
      },
      7,
      key,
    ),
  )
  console.log('Arcade audio receipt safety fixtures passed')
}

async function audit() {
  const token = process.env.KR_API_TOKEN?.trim()
  assert.ok(token, 'Trusted main audio audit needs existing credentials')
  async function get<T>(path: string): Promise<T> {
    const response = await fetch(ORIGIN + path, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    })
    assert.ok(response.ok, 'API HTTP ' + response.status)
    const payload = await response.json()
    assert.ok(payload.success && payload.data, 'Missing API data')
    return payload.data as T
  }
  const queue = await get<{ entries: Row[] }>('/api/arcade/audio-jobs')
  assert.ok(Array.isArray(queue.entries))
  const report = []
  for (const entry of entries) {
    const row = queue.entries.find((r) => r.jobKey === entry.jobKey)
    const job = row?.job
    const record = {
      key: entry.jobKey,
      jobId: job?.id ?? null,
      status: job?.status ?? 'MISSING',
    }
    if (!job || job.status !== 'DONE' || !positiveId(job.id)) {
      report.push(record)
      continue
    }
    let phase = 'receipt'
    try {
      const receipt = await get<Receipt>(
        '/api/art/queue/' + job.id + '/provenance',
      )
      const id = checkedReceipt(receipt, job.id, entry.jobKey)
      phase = 'media metadata'
      const media = await get<Media>('/api/art/image/' + id)
      assert.equal(media.id, id)
      assert.equal(media.designer, entry.jobKey)
      assert.equal(media.isMature, false)
      phase = 'media bytes'
      let bytes: Buffer
      let publicBytes = false
      if (media.imagePath?.startsWith('/images/')) {
        const response = await fetch(mediaURL(media.imagePath), {
          redirect: 'error',
          signal: AbortSignal.timeout(30_000),
        })
        const size = Number(response.headers.get('content-length'))
        if (
          response.ok &&
          Number.isFinite(size) &&
          size > 0 &&
          size <= MAX_BYTES
        ) {
          bytes = Buffer.from(await response.arrayBuffer())
          publicBytes = media.isPublic
        } else {
          const raw = await get<Media>(
            '/api/art/image/' + id + '?includeImageData=true',
          )
          assert.ok(raw.imageData)
          bytes = Buffer.from(
            raw.imageData.replace(/^data:[^,]+,/, ''),
            'base64',
          )
        }
      } else {
        const raw = await get<Media>(
          '/api/art/image/' + id + '?includeImageData=true',
        )
        assert.ok(raw.imageData)
        bytes = Buffer.from(raw.imageData.replace(/^data:[^,]+,/, ''), 'base64')
      }
      phase = 'decode'
      const decoded = await probe(bytes)
      phase = 'hash'
      if (receipt.artImage?.imageHash)
        assert.equal(decoded.contentSha256, receipt.artImage.imageHash)
      report.push({
        ...record,
        artImageId: id,
        publicBytes,
        ...decoded,
        // A decoded candidate is NOT artistic approval or a cabinet activation.
        manifestCandidate:
          publicBytes &&
          media.imagePath?.startsWith('/images/arcade/audio/') === true,
      })
    } catch {
      report.push({ ...record, failure: phase })
    }
  }
  console.log(JSON.stringify({ report }, null, 2))
  assert.ok(
    report.some((row) => 'contentSha256' in row),
    'No completed, decodable arcade soundtrack candidate found',
  )
}

try {
  if (process.argv.includes('--self-test')) selfTest()
  else await audit()
} catch {
  // Suppress raw exceptions: authenticated fetch errors can include URLs.
  console.error('Arcade soundtrack audit did not establish a usable receipt')
  process.exitCode = 1
}
