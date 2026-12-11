// Read-only production receipt audit. Never publish, enqueue, upload audio,
// or expose credentials, signed URLs, or raw service responses.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  arcadeAudioBrief,
  arcadeSoundtrackEntries,
  VERIFIED_ARCADE_AUDIO_ASSETS,
} from '../arcade/soundtrackBriefs'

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
  fileType?: string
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

// Identify only known media signatures; never dump response bytes or URLs.
function signature(bytes: Buffer): string {
  const head = bytes.subarray(0, 12)
  if (
    head.subarray(0, 4).equals(Buffer.from('RIFF')) &&
    head.subarray(8, 12).equals(Buffer.from('WAVE'))
  )
    return 'wav'
  if (head.subarray(0, 4).equals(Buffer.from('OggS'))) return 'ogg'
  if (head.subarray(0, 4).equals(Buffer.from('fLaC'))) return 'flac'
  if (
    head.subarray(0, 3).equals(Buffer.from('ID3')) ||
    (head[0] === 255 && ((head[1] ?? 0) & 224) === 224)
  )
    return 'mp3-or-aac'
  if (head.subarray(4, 8).equals(Buffer.from('ftyp'))) return 'mp4-family'
  if (head.subarray(0, 4).equals(Buffer.from('RIFF'))) return 'non-audio-riff'
  if (head[0] === 137 && head.subarray(1, 4).equals(Buffer.from('PNG')))
    return 'png'
  if (head.toString('ascii').trimStart().startsWith('<')) return 'markup'
  return 'unknown'
}

function fixtureWav(): Buffer {
  const samples = 8000
  const bytes = Buffer.alloc(44 + samples * 2)
  bytes.write('RIFF', 0)
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(8000, 24)
  bytes.writeUInt32LE(16000, 28)
  bytes.writeUInt16LE(2, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(samples * 2, 40)
  for (let i = 0; i < samples; i++)
    bytes.writeInt16LE(
      Math.round(1000 * Math.sin((i * Math.PI * 880) / 8000)),
      44 + 2 * i,
    )
  return bytes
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

async function selfTest() {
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
  const fixture = fixtureWav()
  assert.equal(signature(fixture), 'wav')
  assert.equal(signature(Buffer.from('<html>oops')), 'markup')
  const decoded = await probe(fixture)
  assert.equal(decoded.seconds, 1)
  assert.equal(decoded.sampleRate, 8000)
  assert.equal(decoded.channels, 1)
  await assert.rejects(() => probe(Buffer.from('not audio')))
  console.log('Arcade audio receipt safety and full PCM decode fixtures passed')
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
    let diagnostics: Record<string, unknown> = {}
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
      const fileType = String(media.fileType ?? '').toLowerCase()
      diagnostics = {
        artImageId: id,
        fileType: /^(mp3|wav|ogg|flac|m4a|mp4|png|webp|jpeg|jpg)$/.test(
          fileType,
        )
          ? fileType
          : 'other',
        publicRecord: media.isPublic,
      }
      phase = 'media bytes'
      let bytes: Buffer | undefined
      let publicBytes = false
      // Static paths can respond with a login page or a fallback image at 200.
      // Only try public bytes if their MIME type and signature are audio.
      async function readMedia(url: URL, authenticated = false) {
        const response = await fetch(url, {
          headers: authenticated ? { Authorization: 'Bearer ' + token } : {},
          redirect: 'manual',
          signal: AbortSignal.timeout(30_000),
        })
        const type = response.headers.get('content-type') ?? ''
        const size = Number(response.headers.get('content-length'))
        if (
          !response.ok ||
          !type.toLowerCase().startsWith('audio/') ||
          size > MAX_BYTES
        )
          return undefined
        const candidate = Buffer.from(await response.arrayBuffer())
        if (
          candidate.length > MAX_BYTES ||
          !['wav', 'ogg', 'flac', 'mp3-or-aac', 'mp4-family'].includes(
            signature(candidate),
          )
        )
          return undefined
        return candidate
      }
      if (media.imagePath?.startsWith('/images/')) {
        try {
          const url = mediaURL(media.imagePath)
          bytes = await readMedia(url)
          publicBytes = !!bytes && media.isPublic
          if (!bytes) bytes = await readMedia(url, true)
        } catch {
          // Use the canonical record endpoint rather than trusting an unsafe path.
        }
      }
      if (!bytes) {
        bytes = await readMedia(
          new URL('/api/art/images/' + id + '/file', ORIGIN),
        )
        publicBytes = !!bytes && media.isPublic
      }
      if (!bytes)
        bytes = await readMedia(
          new URL('/api/art/images/' + id + '/file', ORIGIN),
          true,
        )
      if (!bytes) {
        const raw = await get<Media>(
          '/api/art/image/' + id + '?includeImageData=true',
        )
        assert.ok(raw.imageData)
        bytes = Buffer.from(raw.imageData.replace(/^data:[^,]+,/, ''), 'base64')
      }
      diagnostics = {
        ...diagnostics,
        bytes: bytes.length,
        signature: signature(bytes),
        publicBytes,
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
      report.push({ ...record, ...diagnostics, failure: phase })
    }
  }
  console.log(JSON.stringify({ report }, null, 2))
  assert.ok(
    report.some((row) => 'contentSha256' in row),
    'No completed, decodable arcade soundtrack candidate found',
  )
}

// Public, credential-free verification of the exact browser-facing route.
// Follow only same-origin redirects into the existing public audio media path.
async function verifyManifest() {
  const out = process.env.ARCADE_VERIFIED_AUDIO
  if (out) await mkdir(out, { recursive: true })
  for (const asset of VERIFIED_ARCADE_AUDIO_ASSETS) {
    const url = new URL(asset.path, ORIGIN)
    let response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    })
    if (response.status >= 300 && response.status < 400) {
      const target = new URL(response.headers.get('location') ?? '', url)
      assert.equal(target.origin, ORIGIN)
      const query = target.searchParams
      assert.ok([...query.keys()].every((key) => key === 'v'))
      target.search = ''
      mediaURL(target.href)
      response = await fetch(target, {
        redirect: 'error',
        signal: AbortSignal.timeout(30000),
      })
    }
    assert.ok(response.ok, 'public audio HTTP ' + response.status)
    assert.match(response.headers.get('content-type') ?? '', /^audio\//i)
    const bytes = Buffer.from(await response.arrayBuffer())
    const decoded = await probe(bytes)
    assert.equal(decoded.contentSha256, asset.contentSha256)
    assert.equal(decoded.codec, 'mp3')
    assert.ok(
      Math.abs(
        decoded.seconds - arcadeAudioBrief(asset.game, asset.cue)!.seconds,
      ) < 0.25,
    )
    if (out && asset.game === 'gloom-invaders')
      await writeFile(join(out, String(asset.artImageId) + '.mp3'), bytes)
    console.log(
      'Verified public music route for ' + asset.game + ':' + asset.cue,
    )
  }
}

try {
  if (process.argv.includes('--verify-manifest')) await verifyManifest()
  else if (process.argv.includes('--self-test')) await selfTest()
  else await audit()
} catch {
  // Suppress raw exceptions: authenticated fetch errors can include URLs.
  console.error('Arcade soundtrack audit did not establish a usable receipt')
  process.exitCode = 1
}
