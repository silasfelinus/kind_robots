import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const SONG_TARGET = 8
const SEGMENT_TARGET = 4
const FORMAT_TARGET = 3

export function audioSignature(bytes) {
  const text = (start, end) =>
    String.fromCharCode(...bytes.subarray(start, end))
  if (bytes.length < 12) return null
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WAVE') return 'wav'
  if (text(0, 4) === 'OggS') return 'ogg'
  if (text(0, 4) === 'fLaC') return 'flac'
  if (text(4, 8) === 'ftyp') return 'm4a'
  if (text(0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224))
    return 'mp3'
  return null
}

export async function auditDelivery(origin, stations, request = fetch) {
  const get = (path) =>
    request(new URL(path, origin), {
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    })
  const response = await get('/api/kind-radio/tune')
  if (!response.ok) throw new Error('Tune feed HTTP ' + response.status)
  const feed = await response.json()
  if (feed.success !== true || !Array.isArray(feed.data?.entries))
    throw new Error('Invalid tune feed')
  const entries = feed.data.entries
  const seen = new Set()
  for (const entry of entries) {
    if (
      !Number.isSafeInteger(entry.id) ||
      entry.id <= 0 ||
      seen.has(entry.id) ||
      !['song', 'segment'].includes(entry.kind)
    )
      throw new Error('Invalid or duplicate tune entry')
    seen.add(entry.id)
  }

  const reports = []
  for (const station of stations) {
    const rows = entries.filter((entry) => entry.station === station)
    const songs = rows.filter((entry) => entry.kind === 'song')
    const segments = rows.filter((entry) => entry.kind === 'segment')
    const formats = new Set(
      segments.map((entry) => entry.segmentType).filter(Boolean),
    )
    const samples = []
    for (const row of [songs[0], segments[0]].filter(Boolean)) {
      try {
        const audio = await get('/api/slime-radio/' + row.id + '/audio')
        const type = audio.headers.get('content-type') || ''
        if (!audio.ok || !type.startsWith('audio/')) {
          await audio.body?.cancel()
          throw new Error('HTTP ' + audio.status + ', content type ' + type)
        }
        const bytes = new Uint8Array(await audio.arrayBuffer())
        const format = audioSignature(bytes)
        if (!format) throw new Error('Unrecognized audio signature')
        samples.push({
          id: row.id,
          kind: row.kind,
          format,
          bytes: bytes.length,
          ok: true,
        })
      } catch (error) {
        samples.push({
          id: row.id,
          kind: row.kind,
          ok: false,
          error: String(error),
        })
      }
    }
    reports.push({
      station,
      songs: songs.length,
      segments: segments.length,
      formats: formats.size,
      samples,
      deliveryReady:
        songs.length >= SONG_TARGET &&
        segments.length >= SEGMENT_TARGET &&
        formats.size >= FORMAT_TARGET &&
        samples.length === 2 &&
        samples.every((sample) => sample.ok),
    })
  }
  return reports
}

async function generatedStationIds() {
  const { KIND_RADIO_STATIONS } = await import('../kindRadio/stations.ts')
  return KIND_RADIO_STATIONS.filter(
    (station) => station.source === 'generated',
  ).map((station) => station.id)
}

async function selfTest() {
  const stationIds = await generatedStationIds()
  assert.equal(stationIds.length, 30)
  assert.equal(new Set(stationIds).size, stationIds.length)
  assert.ok(stationIds.includes('kind-fm'))
  assert.ok(stationIds.includes('purr-fm'))
  const entries = [
    ...Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      station: 'kind-fm',
      kind: 'song',
    })),
    ...Array.from({ length: 4 }, (_, i) => ({
      id: i + 9,
      station: 'kind-fm',
      kind: 'segment',
      segmentType: ['talk', 'news', 'dj', 'talk'][i],
    })),
  ]
  const request = async (url) => {
    if (url.pathname === '/api/kind-radio/tune')
      return Response.json({ success: true, data: { entries } })
    return new Response(new TextEncoder().encode('RIFF1234WAVE1234'), {
      headers: { 'content-type': 'audio/wav' },
    })
  }
  const result = await auditDelivery(
    'https://example.test',
    ['kind-fm', 'missing'],
    request,
  )
  assert.equal(result[0].deliveryReady, true)
  assert.equal(result[1].deliveryReady, false)
  assert.equal(result[0].samples.length, 2)
  const broken = async (url) =>
    url.pathname.endsWith('/9/audio')
      ? new Response('<html>login</html>', {
          headers: { 'content-type': 'text/html' },
        })
      : request(url)
  assert.equal(
    (await auditDelivery('https://example.test', ['kind-fm'], broken))[0]
      .deliveryReady,
    false,
  )
  entries[0].id = entries[1].id
  await assert.rejects(
    auditDelivery('https://example.test', ['kind-fm'], request),
    /duplicate/,
  )
  console.log('Kind Radio delivery audit self-test passed.')
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest()
  const args = process.argv.slice(2)
  let stations = [...new Set(args)]
  if (args.length === 1 && args[0] === '--all') {
    stations = await generatedStationIds()
  }
  if (!stations.length || stations.some((id) => !/^[a-z0-9-]+$/.test(id)))
    throw new Error(
      'Usage: node utils/scripts/auditKindRadioDelivery.mjs --all | kind-fm [station-id ...]',
    )
  const origin = process.env.KR_RADIO_ORIGIN || 'https://kindrobots.org'
  const reports = await auditDelivery(origin, stations)
  console.log(
    JSON.stringify(
      { origin, checkedAt: new Date().toISOString(), reports },
      null,
      2,
    ),
  )
  if (reports.some((report) => !report.deliveryReady)) process.exitCode = 1
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(String(error))
    process.exitCode = 1
  })
}
