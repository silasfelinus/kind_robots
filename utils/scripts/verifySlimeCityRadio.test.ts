import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  emptyKindRadioPrefs,
  kindRadioDefaultStation,
  migrateSlimeRadioTuning,
  parseKindRadioPrefs,
  rememberKindRadioStation,
} from '../kindRadio/tuning'
import {
  buildRadioSongRequest,
  normalizeDoc,
  normalizeEntryFields,
  normalizeScript,
  RADIO_LIMITS,
  RADIO_SFX,
  RADIO_SONG_PRIORITY,
  scriptCharacters,
  toAceLyrics,
  type RadioSegmentDoc,
  type RadioSongDoc,
} from '../slimeCity/radio/doc'
import { RADIO_SEEDS } from '../slimeCity/radio/seeds'
import { RADIO_STATION_IDS, RADIO_STATIONS } from '../slimeCity/radio/stations'
import {
  RADIO_TTS_VOICES,
  RADIO_VOICE_BY_ID,
  RADIO_VOICES,
} from '../slimeCity/radio/voices'
import {
  assembleWav,
  RADIO_SAMPLE_RATE,
  sfxPcm,
  sfxSamples,
  silence,
  wavDurationSeconds,
} from '../slimeCity/radio/wav'
import {
  nextRadioIndex,
  parseRadioTuning,
  radioAnnouncement,
  radioRotation,
  radioVolume,
  type TunerEntry,
} from '../slimeCity/radio/tuner'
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

// KSLM already has abundant spoken programming; only its song deficit
// needed new entries. Keep the original sample intact.
const kslmSongs = songs.filter((seed) => seed.station === 'kslm')
const kslmSegments = segments.filter((seed) => seed.station === 'kslm')
assert.ok(kslmSongs.length >= 8)
assert.ok(kslmSegments.length >= 4)
assert.ok(new Set(kslmSegments.map((seed) => seed.segmentType)).size >= 3)
for (const slug of [
  'song-small-wings-big-amps',
  'song-safety-pin-crown',
  'song-encore-or-die',
  'song-blood-moon-headliner',
  'song-tour-van-radio',
  'song-union-of-the-damned',
  'song-gutter-neon',
  'song-last-train-underwater',
]) {
  assert.ok(kslmSongs.some((seed) => seed.slug === slug))
}

const bigTopSongs = songs.filter((seed) => seed.station === 'big-top')
const bigTopSegments = segments.filter((seed) => seed.station === 'big-top')
assert.ok(bigTopSongs.length >= 8)
assert.ok(bigTopSegments.length >= 4)
assert.ok(new Set(bigTopSegments.map((seed) => seed.segmentType)).size >= 3)
for (const slug of [
  'song-curfew-on-joy',
  'song-get-anarkissed',
  'song-spies-in-sequins',
  'song-hold-my-sequins',
  'song-the-last-cannonball',
  'song-the-last-curtain',
  'song-applause-in-escrow',
  'song-encore-for-the-empty-tent',
]) {
  assert.ok(bigTopSongs.some((seed) => seed.slug === slug))
}

const ledgerSongs = songs.filter((seed) => seed.station === 'the-ledger')
const ledgerSegments = segments.filter((seed) => seed.station === 'the-ledger')
assert.ok(ledgerSongs.length >= 8)
assert.ok(ledgerSegments.length >= 4)
assert.ok(new Set(ledgerSegments.map((seed) => seed.segmentType)).size >= 3)
for (const slug of [
  'song-the-ledger-bleeds',
  'song-hymn-for-the-thing-that-hungers',
  'song-the-interest-is-listening',
  'song-candlelight-audit',
  'song-receipt-for-a-ghost',
  'song-compound-moon',
  'song-the-vault-has-a-valentine',
  'song-closing-bell-below',
]) {
  assert.ok(ledgerSongs.some((seed) => seed.slug === slug))
}
assert.ok(
  ledgerSegments.some((seed) => seed.slug === 'seg-ledger-confessional'),
)

const undertowSongs = songs.filter((seed) => seed.station === 'dead-air')
const undertowSegments = segments.filter((seed) => seed.station === 'dead-air')
assert.ok(undertowSongs.length >= 8)
assert.ok(undertowSegments.length >= 4)
assert.ok(new Set(undertowSegments.map((seed) => seed.segmentType)).size >= 3)
for (const slug of [
  'song-we-already-saw-you',
  'song-the-frequency-for-falling',
  'song-undertow-rain-in-the-receiver',
  'song-undertow-a-room-for-the-echo',
  'song-undertow-the-lanterns-underwater',
  'song-undertow-the-moon-has-no-address',
  'song-undertow-weather-in-the-walls',
  'song-undertow-goodnight-long-drain',
]) {
  assert.ok(undertowSongs.some((seed) => seed.slug === slug))
}
for (const slug of [
  'seg-psa-we-already-heard-you',
  'seg-undertow-lost-and-found',
  'seg-undertow-underground-weather',
  'seg-undertow-midnight-ident',
]) {
  assert.ok(undertowSegments.some((seed) => seed.slug === slug))
}

const unionSongs = songs.filter((seed) => seed.station === 'union-radio')
const unionSegments = segments.filter((seed) => seed.station === 'union-radio')
assert.ok(unionSongs.length >= 8)
assert.ok(unionSegments.length >= 4)
assert.ok(new Set(unionSegments.map((seed) => seed.segmentType)).size >= 3)
for (const slug of [
  'song-escaped-mutated-unionized',
  'song-back-to-the-sewer',
  'song-union-clock-in-scale-out',
  'song-union-the-lunch-break-revolution',
  'song-union-rust-bloom',
  'song-union-second-shift-sunshine',
  'song-union-a-chair-for-every-tail',
  'song-union-the-whistle-and-the-rain',
]) {
  assert.ok(unionSongs.some((seed) => seed.slug === slug))
}
for (const slug of [
  'seg-union-hall-bulletin',
  'seg-ad-edible-kevlar',
  'seg-union-break-room',
  'seg-union-shift-ident',
]) {
  assert.ok(unionSegments.some((seed) => seed.slug === slug))
}

const purrSongs = songs.filter((seed) => seed.station === 'purr-fm')
const purrSegments = segments.filter((seed) => seed.station === 'purr-fm')
assert.equal(purrSongs.length, 8)
assert.equal(purrSegments.length, 4)
assert.equal(new Set(purrSegments.map((seed) => seed.segmentType)).size, 4)
for (const slug of [
  'song-nine-lives-zero-patents',
  'song-laser-pointer',
  'song-purr-velvet-rooftops',
  'song-purr-not-your-pet-project',
  'song-purr-the-cardboard-castle',
  'song-purr-eight-goodbyes-and-a-hello',
  'song-purr-whisker-weather',
  'song-purr-last-purr-before-dawn',
]) {
  assert.ok(purrSongs.some((seed) => seed.slug === slug))
}
for (const slug of [
  'seg-nine-lives-advice',
  'seg-ad-rooftop-dentist',
  'seg-purr-whisker-forecast',
  'seg-purr-nine-nine-ident',
]) {
  assert.ok(purrSegments.some((seed) => seed.slug === slug))
}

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
  assert.equal(request.isPublic, true, 'songs are public (Silas, 2026-12-08)')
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

const instrumental = normalizeDoc('song', {
  instrumental: true,
  lyrics: [{ kind: 'verse', lines: ['Retained draft lyrics'] }],
  durationSec: 70,
}) as RadioSongDoc
assert.equal(instrumental.instrumental, true)
assert.equal(instrumental.lyrics.length, 1)
const instrumentalRequest = buildRadioSongRequest(
  'attract-test',
  { genre: 'chiptune', styleTags: 'instrumental, no vocals' },
  instrumental,
)
assert.equal(instrumentalRequest.lyrics, '')
assert.equal(
  (normalizeDoc('song', { instrumental: 'true' }) as RadioSongDoc).instrumental,
  undefined,
)
assert.deepEqual(normalizeScript([{ sfx: 'coin-drop' }]), [
  { sfx: 'coin-drop' },
])
const renderRoute = readFileSync(
  'server/api/slime-radio/[id]/render.post.ts',
  'utf8',
)
assert.match(renderRoute, /!doc\.lyrics\.length && doc\.instrumental !== true/)
const segmentRenderer = readFileSync('server/utils/slimeRadio.ts', 'utf8')
assert.match(segmentRenderer, /if \(!doc\.script\.length\)/)
assert.match(segmentRenderer, /const apiKey = hasSpeech \? getRuntimeOpenAiKey/)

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

for (const id of [
  'amibot',
  'night-archivist',
  'albina',
  'projectionist',
  'badge-desk',
  'badge-desk-runner',
  'badge-desk-clerk',
  'padre-carrion',
  'deacon-clapper',
  'gale',
  'river-croc',
  'wandering-narrator',
  'auctioneer-dillo',
  'initials-aaa',
  'change-machine',
  'plumber',
  'cats-desk',
  'couch-crew',
  'ship-computer',
  'dj-redshift',
  'fen',
  'juniper',
  'agnes',
  'remy',
  'whispering-commentator',
  'shuffler',
  'mc-decklist',
  'pick-desk',
  'bard-of-bad-odds',
]) {
  const card = RADIO_VOICE_BY_ID[id]
  assert.ok(card, `${id}: recurring Kind Radio host needs a voice card`)
  assert.ok(RADIO_TTS_VOICES.includes(card.voice))
  assert.ok(card.instructions.length > 40)
  assert.deepEqual(normalizeScript([{ speaker: id, text: 'On air' }]), [
    { speaker: id, text: 'On air' },
  ])
}
for (const sfx of RADIO_SFX) {
  const samples = sfxSamples(sfx)
  assert.ok(samples.length > 0)
  assert.ok(samples.every((sample) => Number.isFinite(sample)))
  if (sfx !== 'pause') assert.ok(samples.some((sample) => sample !== 0))
  assert.deepEqual(sfxPcm(sfx), sfxPcm(sfx), `${sfx}: deterministic audio`)
  assert.deepEqual(normalizeScript([{ sfx }]), [{ sfx }])
}

// A single bounded 30-second wind cue can be used in long-form radio plays.
// Seven cues fit comfortably within the renderer's existing 15 MiB WAV cap.
assert.equal(sfxPcm('long-wind').length, 30 * RADIO_SAMPLE_RATE * 2)
assert.ok(7 * sfxPcm('long-wind').length < 15 * 1024 * 1024)

const legacyMigrated = migrateSlimeRadioTuning(emptyKindRadioPrefs(), {
  station: 'purr-fm',
})
assert.equal(kindRadioDefaultStation('slime-city', legacyMigrated), 'purr-fm')
assert.equal(kindRadioDefaultStation('house', legacyMigrated), 'kind-fm')
assert.equal(legacyMigrated.slimeTuningImported, true)
assert.deepEqual(
  parseKindRadioPrefs(JSON.parse(JSON.stringify(legacyMigrated))),
  legacyMigrated,
)
assert.equal(
  migrateSlimeRadioTuning(legacyMigrated, { station: 'kslm' }),
  legacyMigrated,
  'legacy preferences are imported only once',
)
const explicit = rememberKindRadioStation(
  emptyKindRadioPrefs(),
  'slime-city',
  'ronin-hour',
)
assert.equal(
  kindRadioDefaultStation(
    'slime-city',
    migrateSlimeRadioTuning(explicit, { station: 'purr-fm' }),
  ),
  'ronin-hour',
  'a newer explicit family choice wins',
)
for (const station of ['kind-spotify', 'missing-station', null]) {
  assert.equal(
    kindRadioDefaultStation(
      'slime-city',
      migrateSlimeRadioTuning(emptyKindRadioPrefs(), { station }),
    ),
    'kslm',
  )
}

// ---- in-game audio and radio control
const onAir: TunerEntry[] = [
  {
    id: 3,
    kind: 'song',
    station: 'kslm',
    title: 'B',
    artist: 'x',
    sortOrder: 20,
  },
  {
    id: 1,
    kind: 'segment',
    station: 'kslm',
    title: 'A',
    artist: 'x',
    sortOrder: 10,
  },
  {
    id: 9,
    kind: 'song',
    station: 'purr-fm',
    title: 'C',
    artist: 'x',
    sortOrder: 5,
  },
]
assert.deepEqual(
  radioRotation(onAir, 'kslm').map((entry) => entry.id),
  [1, 3],
  'a station plays in studio order',
)
assert.deepEqual(radioRotation(onAir, null), [], 'off plays nothing')
assert.equal(nextRadioIndex(2, -1, 5), 1, 'tuning in drops in mid-rotation')
assert.equal(nextRadioIndex(2, 1), 0, 'the rotation loops')
assert.equal(nextRadioIndex(0, -1), -1, 'an empty station has nothing')
const dial = RADIO_STATIONS.map(({ id, dial, name, tagline }) => ({
  id,
  dial,
  name,
  tagline,
}))
assert.equal(parseRadioTuning({ station: 'kslm' }), 'kslm')
assert.equal(parseRadioTuning({ station: '<script>' }), null)
assert.equal(parseRadioTuning('junk'), null)
assert.ok(
  radioVolume('song') < radioVolume('segment'),
  'loud songs sit under scenes',
)

// Picking a channel shows: Now playing: Slime City Radio, Channel, Song.
const kslm = dial.find((station) => station.id === 'kslm') ?? null
const sung = radioAnnouncement(1, kslm, onAir[0] ?? null)
assert.equal(sung.kind, 'track')
assert.equal(sung.station, 'Slime City Radio')
assert.equal(sung.channel, 'KSLM The Ooze · 66.6 FM')
assert.equal(sung.label, 'Song')
assert.equal(sung.title, 'B')
assert.equal(
  radioAnnouncement(2, kslm, onAir[1] ?? null).label,
  'On air',
  'scenes are not songs',
)
assert.equal(
  radioAnnouncement(3, null, null).kind,
  'off',
  'turning it off says so',
)
const chip = radioAnnouncement(4, null, null, 'chiptunes')
assert.equal(
  chip.kind,
  'chiptunes',
  'chiptunes are not off (Silas, 2026-12-08)',
)
assert.equal(chip.channel, 'Chiptunes')
assert.notEqual(
  radioAnnouncement(5, null, null, 'off').title,
  chip.title,
  'off and chiptunes say different things',
)
const toggle = readFileSync('components/slime-city-radio-toggle.vue', 'utf8')
assert.match(
  toggle,
  /data-testid="slime-radio-now-playing"/,
  'the dial shows a now-playing card',
)
assert.match(toggle, /role="status"/, 'the card is announced to screen readers')
assert.match(toggle, /setTimeout\(/, 'the card is temporary')
assert.match(
  toggle,
  /data-testid="slime-radio-stop"/,
  'a playing station has a stop button',
)
assert.match(
  toggle,
  /data-testid="slime-radio-off"[\s\S]*?@click="tune\(null, 'off'\)"/,
  'the station list starts with off',
)
assert.match(
  toggle,
  /data-testid="slime-radio-chiptunes"[\s\S]*?@click="tune\(null, 'chiptunes'\)"/,
  'chiptunes are their own choice, apart from off',
)
assert.doesNotMatch(toggle, /back to chiptunes|signed-in account/)
const settings = readFileSync(
  'components/slime-city-quick-settings.vue',
  'utf8',
)
assert.match(settings, /data-testid="slime-settings-radio-chiptunes"/)
assert.doesNotMatch(settings, /OFF · CHIPTUNES|signed-in account/)
assert.match(
  readFileSync('stores/slimeCitySound.ts', 'utf8'),
  /else if \(music\.value\) setMusic\(false\)/,
  'off silences the music; chiptunes keep it on',
)
assert.match(
  toggle,
  /data-testid="slime-radio-skip"/,
  'a playing station can skip',
)

const page = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(
  page,
  /<header-page-tools>\s*<SlimeCityRadioToggle header \/>/,
  'the radio dial sits with the header icons, top right',
)
assert.doesNotMatch(page, /<SlimeCitySoundToggle/)
assert.match(toggle, /kind-icon:volume-high/, 'header uses the speaker icon')
assert.match(
  toggle,
  /data-testid="slime-radio-panel"[\s\S]*?<SlimeCitySoundToggle\s*\/>/,
  'global mute is inside the radio panel, including for guests',
)
assert.match(
  readFileSync('components/slime-city-quick-settings.vue', 'utf8'),
  /data-testid="slime-settings-radio"/,
  'settings lists the stations',
)
const tune = readFileSync('server/api/slime-radio/tune.get.ts', 'utf8')
assert.doesNotMatch(
  tune,
  /requireApiUser\(/,
  'signed-out visitors hear the radio (Silas, 2026-12-08 PT)',
)
assert.match(tune, /isActive: true/, 'removed entries stay off the air')
assert.match(
  tune,
  /audioStatus === 'DONE'/,
  'only finished audio is on the air',
)
const listen = readFileSync('server/api/slime-radio/[id]/audio.get.ts', 'utf8')
assert.match(
  listen,
  /!auth\?\.isAdmin && !onAir/,
  'players hear only what is on the air',
)
const soundStore = readFileSync('stores/slimeCitySound.ts', 'utf8')
assert.match(
  soundStore,
  /!radioOn\(\)[\s\S]*?scene\.value/,
  'a tuned station replaces the chiptunes',
)
assert.match(
  soundStore,
  /radio\.setGameMuted\(!sound\.value \|\| !music\.value \|\| backgrounded\)/,
  'mute and music silence the radio',
)

assert.doesNotMatch(soundStore, /new Audio\(|claimPage|releasePage/)
assert.match(soundStore, /const radio = useKindRadioStore\(\)/)
assert.match(soundStore, /if \(station\) radio\.tune\(station\)/)
assert.match(soundStore, /radio\.setGameMuted\(false\)/)
assert.match(soundStore, /radio\.followRoute\('\/play\/slime-city', \{\}\)/)
assert.match(settings, /v-if="standalone" data-testid="slime-settings-radio"/)

console.log(
  `slime city radio ok: ${songs.length} songs, ${segments.length} segments, ${RADIO_VOICES.length} voice cards`,
)
