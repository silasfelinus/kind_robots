import assert from 'node:assert/strict'
import {
  buildRadioSongRequest,
  normalizeDoc,
  normalizeEntryFields,
  normalizeScript,
  RADIO_LIMITS,
  RADIO_SONG_PRIORITY,
  scriptCharacters,
  toAceLyrics,
  type RadioSegmentDoc,
  type RadioSongDoc,
} from '../slimeCity/radio/doc'
import { RADIO_SEEDS } from '../slimeCity/radio/seeds'
import { RADIO_STATION_IDS, RADIO_STATIONS } from '../slimeCity/radio/stations'
import { RADIO_VOICE_BY_ID, RADIO_VOICES } from '../slimeCity/radio/voices'
import {
  assembleWav,
  RADIO_SAMPLE_RATE,
  sfxPcm,
  silence,
  wavDurationSeconds,
} from '../slimeCity/radio/wav'
import {
  ACESTEP_MAX_SECONDS,
  ACESTEP_MIN_SECONDS,
} from '../../server/api/comfy/acestep/utils/workflow'

const songs = RADIO_SEEDS.filter((seed) => seed.kind === 'song')
const segments = RADIO_SEEDS.filter((seed) => seed.kind === 'segment')

assert.ok(
  songs.length >= 20,
  `expected at least 20 canon songs, got ${songs.length}`,
)
assert.ok(
  segments.length >= 20,
  `expected at least 20 canon segments, got ${segments.length}`,
)

const slugs = new Set<string>()
for (const seed of RADIO_SEEDS) {
  assert.ok(!slugs.has(seed.slug), `duplicate slug ${seed.slug}`)
  slugs.add(seed.slug)
  assert.ok(
    RADIO_STATION_IDS.includes(seed.station),
    `${seed.slug}: unknown station ${seed.station}`,
  )
  assert.ok(seed.pitch.length > 80, `${seed.slug}: pitch is too thin`)
  assert.ok(
    seed.pitch.length <= RADIO_LIMITS.pitch,
    `${seed.slug}: pitch too long`,
  )
  const fields = normalizeEntryFields(
    seed as unknown as Record<string, unknown>,
  )
  assert.equal(fields.title, seed.title)
}

for (const seed of songs) {
  const doc = normalizeDoc('song', seed.song) as RadioSongDoc
  assert.ok(doc.lyrics.length >= 4, `${seed.slug}: needs a full lyric sheet`)
  assert.ok(seed.styleTags.length > 20, `${seed.slug}: needs style tags`)
  assert.ok(seed.genre, `${seed.slug}: needs a genre`)
  const request = buildRadioSongRequest(seed.slug, seed, doc)
  assert.equal(request.engine, 'acestep')
  assert.equal(request.priority, RADIO_SONG_PRIORITY)
  assert.equal(request.isPublic, false)
  assert.ok(
    request.durationSeconds >= ACESTEP_MIN_SECONDS &&
      request.durationSeconds <= ACESTEP_MAX_SECONDS,
  )
  assert.ok(
    request.lyrics.startsWith('['),
    `${seed.slug}: lyrics must open with a section tag`,
  )
  assert.ok(
    request.lyrics.includes('[Chorus]'),
    `${seed.slug}: lyrics need a chorus`,
  )
  assert.equal(
    request.seed,
    buildRadioSongRequest(seed.slug, seed, doc).seed,
    'seed is stable',
  )
  assert.equal(
    doc.keyscale,
    seed.song?.keyscale ?? null,
    `${seed.slug}: keyscale must be ACE-valid`,
  )
}

for (const seed of segments) {
  const doc = normalizeDoc('segment', seed.segment) as RadioSegmentDoc
  assert.equal(
    doc.script.length,
    seed.segment?.script.length,
    `${seed.slug}: a script line was dropped`,
  )
  assert.ok(
    scriptCharacters(doc.script) <= RADIO_LIMITS.maxSegmentChars,
    `${seed.slug}: too long`,
  )
  for (const line of doc.script) {
    if ('speaker' in line) {
      assert.ok(
        RADIO_VOICE_BY_ID[line.speaker],
        `${seed.slug}: unknown voice ${line.speaker}`,
      )
    }
  }
}

for (const station of RADIO_STATIONS) {
  assert.ok(
    RADIO_VOICE_BY_ID[station.host],
    `${station.id}: host needs a voice card`,
  )
  assert.ok(
    RADIO_SEEDS.some((seed) => seed.station === station.id),
    `${station.id}: empty station`,
  )
}
assert.equal(
  new Set(RADIO_VOICES.map((card) => card.id)).size,
  RADIO_VOICES.length,
)

assert.deepEqual(
  normalizeScript([
    { speaker: '', text: 'x' },
    { sfx: 'nope' },
    { sfx: 'bleep' },
    { speaker: 'brine', text: '  hi  ' },
  ]),
  [{ sfx: 'bleep' }, { speaker: 'brine', text: 'hi' }],
)
assert.equal(
  toAceLyrics([
    { kind: 'verse', lines: ['a'] },
    { kind: 'chorus', lines: ['b'] },
    { kind: 'verse', lines: ['c'] },
  ]),
  '[Verse 1]\na\n\n[Chorus]\nb\n\n[Verse 2]\nc',
)

const fields = normalizeEntryFields({
  kind: 'segment',
  segmentType: 'bogus',
  title: '  New  ',
})
assert.equal(fields.segmentType, 'skit')
assert.equal(fields.title, 'New')
assert.equal(fields.station, 'kslm')

const clip = new Uint8Array(RADIO_SAMPLE_RATE * 2)
const wav = assembleWav([
  clip,
  silence(0.5),
  sfxPcm('bleep'),
  new Uint8Array(3),
])
assert.equal(String.fromCharCode(...wav.subarray(0, 4)), 'RIFF')
assert.equal(String.fromCharCode(...wav.subarray(8, 12)), 'WAVE')
const view = new DataView(wav.buffer)
assert.equal(view.getUint32(24, true), RADIO_SAMPLE_RATE)
assert.equal(view.getUint32(40, true), wav.length - 44)
assert.equal((wav.length - 44) % 2, 0)
assert.ok(Math.abs(wavDurationSeconds(wav.length) - (1 + 0.5 + 0.55)) < 0.01)
for (const sfx of [
  'static',
  'sting',
  'bleep',
  'chime',
  'siren',
  'register',
  'pause',
] as const) {
  assert.ok(sfxPcm(sfx).length > 1000, `${sfx} has audio`)
}

console.log(
  `slime city radio ok: ${songs.length} songs, ${segments.length} segments, ${RADIO_VOICES.length} voice cards`,
)
