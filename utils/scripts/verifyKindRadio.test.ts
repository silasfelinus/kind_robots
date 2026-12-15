import {
  characterQuestion,
  parseCharacterReply,
} from '../serendipityCharacterReply'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import {
  KIND_RADIO_FAMILIES,
  KIND_RADIO_SPOTIFY_PLAYLIST,
  KIND_RADIO_STATION_IDS,
  KIND_RADIO_STATIONS,
  kindRadioFamilyStations,
} from '../kindRadio/stations'
import {
  emptyKindRadioPrefs,
  kindRadioDefaultStation,
  kindRadioFamilyForRoute,
  parseKindRadioPrefs,
  pinKindRadioStation,
  rememberKindRadioStation,
} from '../kindRadio/tuning'
import {
  isSpotifyPlaylistId,
  spotifyEmbedUrl,
  spotifyCard,
} from '../kindRadio/spotify'
import { RADIO_STATIONS } from '../slimeCity/radio/stations'
import {
  radioReadinessByStation,
  radioReadinessLabel,
} from '../kindRadio/readiness'
import { RADIO_SEEDS } from '../slimeCity/radio/seeds'
import {
  RADIO_VOICES,
  lineInstructions,
  radioVoiceProfile,
} from '../slimeCity/radio/voices'
import {
  characterVoiceKey,
  parseCharacterVoiceProfile,
  resolveCharacterVoice,
  type CharacterVoiceProfile,
} from '../characterVoiceProfile'
import {
  devicePlaybackPlan,
  parsePlaybackGrant,
} from '../serendipityDevicePlayback'
import {
  decodeVoiceSetting,
  parseVoiceSettingSave,
} from '../characterVoiceStorage'
import {
  createMemoryStorage,
  installMemoryStorageFallback,
  storageBlocked,
} from '../memoryStorage'
import {
  missingRadioStudioSeeds,
  RADIO_STUDIO_SEEDS_BY_FAMILY,
} from '../kindRadio/seeds'
import {
  RADIO_STUDIO_STATIONS,
  radioStudioDefaultStation,
  radioStudioHostIds,
  radioStudioProjectSlug,
  radioStudioStation,
  radioStudioStations,
} from '../kindRadio/studio'
import {
  KIND_RADIO_ART_JOBS,
  kindRadioArtUrl,
  kindRadioWorldKey,
} from '../kindRadio/art'

assert.equal(
  KIND_RADIO_STATION_IDS.size,
  KIND_RADIO_STATIONS.length,
  'station ids are unique',
)
for (const station of KIND_RADIO_STATIONS) {
  assert.match(station.id, /^[a-z0-9-]{1,64}$/, `${station.id} id shape`)
  assert.ok(
    KIND_RADIO_FAMILIES.some((family) => family.id === station.family),
    `${station.id} belongs to a known family`,
  )
  for (const field of ['dial', 'name', 'host', 'tagline', 'sound'] as const) {
    assert.ok(station[field].trim(), `${station.id} has a ${field}`)
  }
  if (station.source === 'spotify') {
    assert.ok(
      station.spotifyPlaylist && isSpotifyPlaylistId(station.spotifyPlaylist),
      `${station.id} names a Spotify playlist`,
    )
  }
}

for (const card of RADIO_VOICES) {
  const profile = radioVoiceProfile(card)
  assert.deepEqual(parseCharacterVoiceProfile(profile), profile)
  assert.equal(characterVoiceKey(profile.subject), 'radio:' + card.id)
  assert.deepEqual(profile.engine, { kind: 'openai', voiceId: card.voice })
  assert.equal(
    lineInstructions(card, 'Whisper.'),
    card.instructions +
      ' For this line: Whisper. Perform only the supplied line, in English, as a radio performance.',
  )
  assert.equal(
    resolveCharacterVoice(profile, { engineAvailable: () => true }),
    null,
    'paid voice must never be an implicit fallback',
  )
  assert.deepEqual(
    resolveCharacterVoice(profile, {
      engineAvailable: () => true,
      allowPaid: true,
    }),
    profile,
  )
}
const voiceRevision = 'a'.repeat(40)
const referenceProfile: CharacterVoiceProfile = {
  version: 1,
  revision: 2,
  subject: { kind: 'character', id: 'sample-character' },
  displayName: 'Sample character',
  engine: {
    kind: 'qwen-reference',
    model: '0.6B',
    revision: voiceRevision,
    referenceResourceId: 42,
    referenceTranscript: 'A synthetic reference line.',
    rights: 'original-synthetic',
    rightsRecord: 'fixture:synthetic',
  },
  instructions: 'Warm and articulate.',
  language: 'en',
  rate: 1,
  pitch: 1,
}
assert.deepEqual(parseCharacterVoiceProfile(referenceProfile), referenceProfile)
assert.equal(
  resolveCharacterVoice(referenceProfile, { engineAvailable: () => true }),
  null,
)
const available = {
  engineAvailable: () => true,
  referenceVerified: () => true,
}
assert.deepEqual(
  resolveCharacterVoice(referenceProfile, available),
  referenceProfile,
)
const adapterProfile: CharacterVoiceProfile = {
  ...referenceProfile,
  adapter: {
    kind: 'audio-lora',
    resourceId: 43,
    baseModelRevision: voiceRevision,
    sha256: 'b'.repeat(64),
    rights: 'original-synthetic',
    rightsRecord: 'fixture:adapter',
  },
}
assert.equal(resolveCharacterVoice(adapterProfile, available), null)
assert.deepEqual(
  resolveCharacterVoice(adapterProfile, {
    ...available,
    adapterVerified: () => true,
  }),
  adapterProfile,
)
assert.throws(() =>
  parseCharacterVoiceProfile({
    ...adapterProfile,
    adapter: { ...adapterProfile.adapter, baseModelRevision: 'c'.repeat(40) },
  }),
)
assert.throws(() =>
  parseCharacterVoiceProfile({
    ...referenceProfile,
    engine: { ...referenceProfile.engine, rightsRecord: '' },
  }),
)
assert.throws(() =>
  parseCharacterVoiceProfile({ ...referenceProfile, rate: Infinity }),
)
assert.throws(() =>
  parseCharacterVoiceProfile({ ...referenceProfile, localPath: 'C:/private' }),
)

const deviceProfile: CharacterVoiceProfile = {
  ...referenceProfile,
  revision: 1,
  engine: { kind: 'device', voiceId: 'local-fixture' },
}
const setting = parseVoiceSettingSave({
  expectedRevision: 0,
  profile: deviceProfile,
})
assert.equal(setting.subjectKey, 'character:sample-character')
assert.deepEqual(
  decodeVoiceSetting({
    subjectKey: setting.subjectKey,
    revision: 1,
    profileJson: JSON.stringify(deviceProfile),
  }),
  deviceProfile,
)
assert.throws(() =>
  parseVoiceSettingSave({ expectedRevision: 1, profile: deviceProfile }),
)
assert.throws(() =>
  parseVoiceSettingSave({
    expectedRevision: 0,
    profile: deviceProfile,
    userId: 1,
  }),
)
assert.throws(() =>
  parseVoiceSettingSave({ expectedRevision: 1, profile: referenceProfile }),
)
assert.throws(() =>
  parseVoiceSettingSave({ expectedRevision: 1, profile: adapterProfile }),
)
assert.throws(() =>
  decodeVoiceSetting({
    subjectKey: 'bot:sample-character',
    revision: 1,
    profileJson: JSON.stringify(deviceProfile),
  }),
)
assert.equal(RADIO_STUDIO_STATIONS.length, 30)
assert.equal(radioStudioStation('kind-spotify'), null)
assert.equal(radioStudioStation('not-real'), null)
assert.equal(radioStudioDefaultStation('house', 'all'), 'kind-fm')
assert.equal(radioStudioDefaultStation('zuzu', 'kslm'), 'kdst-dust-devil')
assert.equal(radioStudioDefaultStation('zuzu', 'ronin-hour'), 'ronin-hour')
assert.equal(radioStudioDefaultStation('unknown', 'all'), null)
assert.equal(radioStudioStations('slime-city').length, 6)
assert.equal(radioStudioProjectSlug('kslm'), 'slime-city')
assert.equal(radioStudioProjectSlug('kind-fm'), 'kind-radio')
for (const station of RADIO_STUDIO_STATIONS) {
  const ids = radioStudioHostIds(station.id, RADIO_VOICES)
  assert.equal(
    ids.length,
    station.id === 'attract-mode'
      ? 0
      : station.id === 'bell-town-vs-storm-crows'
        ? 2
        : 1,
    `${station.id}: every hosted station resolves its canon voices`,
  )
}
assert.deepEqual(radioStudioHostIds('bell-town-vs-storm-crows', RADIO_VOICES), [
  'deacon-clapper',
  'gale',
])
assert.deepEqual(radioStudioHostIds('clog-radio', RADIO_VOICES), ['plumber'])
assert.deepEqual(radioStudioHostIds('kind-spotify', RADIO_VOICES), [])
assert.deepEqual(radioStudioHostIds('missing-station', RADIO_VOICES), [])
assert.deepEqual(RADIO_STUDIO_SEEDS_BY_FAMILY['slime-city'], RADIO_SEEDS)
const studioSeeds = missingRadioStudioSeeds(new Set())
assert.equal(
  new Set(studioSeeds.map((seed) => seed.slug)).size,
  studioSeeds.length,
)
for (const family of KIND_RADIO_FAMILIES) {
  const seeds = RADIO_STUDIO_SEEDS_BY_FAMILY[family.id] ?? []
  assert.ok(seeds.length, `${family.id}: missing seed catalog`)
  for (const seed of seeds) {
    assert.equal(radioStudioStation(seed.station)?.family, family.id)
  }
}
assert.deepEqual(
  missingRadioStudioSeeds(new Set(studioSeeds.map((seed) => seed.slug))),
  [],
  'existing slugs are never reseeded',
)
assert.deepEqual(
  missingRadioStudioSeeds(new Set(RADIO_SEEDS.map((seed) => seed.slug))),
  studioSeeds.filter(
    (seed) => radioStudioStation(seed.station)?.family !== 'slime-city',
  ),
)

// Every generated station now has a complete authored rotation.
// This is source coverage, not evidence of successful production rendering.
for (const station of RADIO_STUDIO_STATIONS) {
  const rotation = studioSeeds.filter((entry) => entry.station === station.id)
  const songs = rotation.filter((entry) => entry.kind === 'song')
  const programmes = rotation.filter((entry) => entry.kind === 'segment')
  assert.ok(songs.length >= 8, `${station.id}: needs 8 authored songs`)
  assert.ok(
    programmes.length >= 4,
    `${station.id}: needs 4 authored programmes`,
  )
  assert.ok(
    new Set(programmes.map((entry) => entry.segmentType)).size >= 3,
    `${station.id}: needs 3 authored programme formats`,
  )
}

const houseSeeds = RADIO_STUDIO_SEEDS_BY_FAMILY.house ?? []
assert.equal(houseSeeds.filter((entry) => entry.kind === 'song').length, 8)
const houseScenes = houseSeeds.filter((entry) => entry.kind === 'segment')
assert.equal(houseScenes.length, 4)
assert.equal(new Set(houseScenes.map((entry) => entry.segmentType)).size, 4)
for (const entry of houseSeeds) {
  assert.equal(entry.station, 'kind-fm')
  assert.ok(entry.title && entry.pitch && entry.artist)
  if (entry.kind === 'song') {
    assert.ok(entry.song && entry.song.lyrics.length >= 4)
    assert.ok(entry.styleTags)
  } else {
    assert.ok(entry.segment && entry.segment.script.length >= 3)
    for (const line of entry.segment.script) {
      if ('speaker' in line) {
        assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
      }
    }
  }
}

const decades = (RADIO_STUDIO_SEEDS_BY_FAMILY.monstrique ?? []).filter(
  (entry) => entry.station === 'monstrique-decades',
)
const decadeSongs = decades.filter((entry) => entry.kind === 'song')
assert.equal(decadeSongs.length, 8)
const decadeScenes = decades.filter((entry) => entry.kind === 'segment')
assert.equal(decadeScenes.length, 4)
assert.equal(new Set(decadeScenes.map((entry) => entry.segmentType)).size, 3)
for (const year of [1964, 1974, 1986, 1994, 2006, 2017, 2024]) {
  assert.ok(decadeSongs.some((entry) => entry.pitch.includes(String(year))))
}
for (const entry of decadeSongs) {
  assert.equal(entry.artist.split(', ').length, 4)
  assert.ok(entry.song?.lyrics.length)
}
for (const entry of decadeScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'night-archivist',
    ),
  )
}

const couchRotation = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['space-couch'] ?? []
).filter((entry) => entry.station === 'radio-free-couch')
assert.equal(couchRotation.filter((entry) => entry.kind === 'song').length, 8)
const couchScenes = couchRotation.filter((entry) => entry.kind === 'segment')
assert.equal(couchScenes.length, 5)
assert.equal(new Set(couchScenes.map((entry) => entry.segmentType)).size, 4)
assert.equal(
  couchScenes.filter((entry) => entry.slug.includes('bureaucracy-')).length,
  2,
)
for (const entry of couchScenes) {
  assert.ok(entry.segment?.script.length)
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}

const lounge = (RADIO_STUDIO_SEEDS_BY_FAMILY.monstrique ?? []).filter(
  (entry) => entry.station === 'monstrique-losers-lounge',
)
const loungeSongs = lounge.filter((entry) => entry.kind === 'song')
assert.equal(loungeSongs.length, 8)
const loungeScenes = lounge.filter((entry) => entry.kind === 'segment')
assert.equal(loungeScenes.length, 4)
assert.equal(new Set(loungeScenes.map((entry) => entry.segmentType)).size, 4)
const packMixes = loungeSongs.filter((entry) =>
  entry.slug.includes('split-the-moon-'),
)
assert.equal(packMixes.length, 2)
assert.deepEqual(
  packMixes.map((entry) => entry.artist),
  ['Siobhan MacRae', 'Nyx Sable'],
)
assert.deepEqual(packMixes[0]?.song?.lyrics, packMixes[1]?.song?.lyrics)
assert.notEqual(packMixes[0]?.styleTags, packMixes[1]?.styleTags)
for (const entry of loungeScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'albina',
    ),
  )
}

const lightLag = (RADIO_STUDIO_SEEDS_BY_FAMILY['space-couch'] ?? []).filter(
  (entry) => entry.station === 'light-lag-40',
)
assert.equal(lightLag.filter((entry) => entry.kind === 'song').length, 8)
const lightLagScenes = lightLag.filter((entry) => entry.kind === 'segment')
assert.equal(lightLagScenes.length, 4)
assert.equal(new Set(lightLagScenes.map((entry) => entry.segmentType)).size, 4)
assert.equal(
  lightLagScenes.filter((entry) => entry.slug.includes('countdown-')).length,
  2,
)
for (const entry of lightLagScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'dj-redshift',
    ),
  )
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}

const dustDevil = (RADIO_STUDIO_SEEDS_BY_FAMILY.zuzu ?? []).filter(
  (entry) => entry.station === 'kdst-dust-devil',
)
assert.equal(dustDevil.filter((entry) => entry.kind === 'song').length, 8)
const dustDevilScenes = dustDevil.filter((entry) => entry.kind === 'segment')
assert.equal(dustDevilScenes.length, 4)
assert.equal(new Set(dustDevilScenes.map((entry) => entry.segmentType)).size, 3)
for (const entry of dustDevilScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'padre-carrion',
    ),
  )
}

const driveIn = (RADIO_STUDIO_SEEDS_BY_FAMILY.monstrique ?? []).filter(
  (entry) => entry.station === 'monstrique-drive-in',
)
assert.equal(driveIn.filter((entry) => entry.kind === 'song').length, 8)
const driveInScenes = driveIn.filter((entry) => entry.kind === 'segment')
assert.equal(driveInScenes.length, 5)
assert.equal(new Set(driveInScenes.map((entry) => entry.segmentType)).size, 3)
assert.equal(
  driveInScenes.filter((entry) => entry.slug.includes('reel-thirteen-')).length,
  3,
)
for (const entry of driveInScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'projectionist',
    ),
  )
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}

const bellTown = (RADIO_STUDIO_SEEDS_BY_FAMILY.zuzu ?? []).filter(
  (entry) => entry.station === 'bell-town-vs-storm-crows',
)
assert.equal(bellTown.filter((entry) => entry.kind === 'song').length, 8)
const bellTownScenes = bellTown.filter((entry) => entry.kind === 'segment')
assert.equal(bellTownScenes.length, 8)
assert.equal(new Set(bellTownScenes.map((entry) => entry.segmentType)).size, 3)
const bellTownEpisodes = bellTownScenes.filter((entry) =>
  entry.slug.includes('episode-'),
)
assert.equal(bellTownEpisodes.length, 6)
for (const entry of bellTownEpisodes) {
  for (const speaker of ['deacon-clapper', 'gale']) {
    assert.ok(
      entry.segment?.script.some(
        (line) => 'speaker' in line && line.speaker === speaker,
      ),
    )
  }
}
for (const entry of bellTownScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}

const conFloor = (RADIO_STUDIO_SEEDS_BY_FAMILY.monstrique ?? []).filter(
  (entry) => entry.station === 'monstrique-con-floor',
)
assert.equal(conFloor.filter((entry) => entry.kind === 'song').length, 8)
const conFloorScenes = conFloor.filter((entry) => entry.kind === 'segment')
assert.equal(conFloorScenes.length, 6)
assert.equal(new Set(conFloorScenes.map((entry) => entry.segmentType)).size, 4)
const conFloorSpeakers = new Set<string>()
for (const entry of conFloorScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      conFloorSpeakers.add(line.speaker)
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
for (const speaker of ['badge-desk', 'badge-desk-runner', 'badge-desk-clerk']) {
  assert.ok(conFloorSpeakers.has(speaker))
}

const ronin = (RADIO_STUDIO_SEEDS_BY_FAMILY.zuzu ?? []).filter(
  (entry) => entry.station === 'ronin-hour',
)
assert.equal(ronin.filter((entry) => entry.kind === 'song').length, 8)
const roninScenes = ronin.filter((entry) => entry.kind === 'segment')
assert.equal(roninScenes.length, 5)
assert.equal(new Set(roninScenes.map((entry) => entry.segmentType)).size, 3)
const standoff = roninScenes.filter((entry) =>
  entry.slug.includes('standoff-part-'),
)
assert.deepEqual(
  standoff.map((entry) => entry.sortOrder),
  [40, 41, 42],
)
for (const entry of standoff) {
  assert.equal(
    entry.segment?.script.filter(
      (line) => 'sfx' in line && line.sfx === 'long-wind',
    ).length,
    7,
  )
  assert.equal(
    entry.segment?.script.filter((line) => 'speaker' in line).length,
    1,
  )
}
assert.deepEqual(standoff[2]?.segment?.script.at(-1), { sfx: 'chime' })

const quarterPocket = (RADIO_STUDIO_SEEDS_BY_FAMILY.arcade ?? []).filter(
  (entry) => entry.station === 'quarter-pocket',
)
assert.equal(quarterPocket.filter((entry) => entry.kind === 'song').length, 8)
const quarterScenes = quarterPocket.filter((entry) => entry.kind === 'segment')
assert.equal(quarterScenes.length, 6)
assert.equal(new Set(quarterScenes.map((entry) => entry.segmentType)).size, 5)
assert.ok(
  quarterScenes.some((entry) =>
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'change-machine',
    ),
  ),
)
for (const entry of quarterScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}

const salvage = (RADIO_STUDIO_SEEDS_BY_FAMILY.zuzu ?? []).filter(
  (entry) => entry.station === 'swap-meet-salvage',
)
assert.equal(salvage.filter((entry) => entry.kind === 'song').length, 8)
const salvageScenes = salvage.filter((entry) => entry.kind === 'segment')
assert.equal(salvageScenes.length, 6)
assert.equal(new Set(salvageScenes.map((entry) => entry.segmentType)).size, 5)
for (const entry of salvageScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'auctioneer-dillo',
    ),
  )
}
for (const station of radioStudioStations('zuzu')) {
  const rotation = (RADIO_STUDIO_SEEDS_BY_FAMILY.zuzu ?? []).filter(
    (entry) => entry.station === station.id,
  )
  assert.ok(rotation.filter((entry) => entry.kind === 'song').length >= 8)
  assert.ok(rotation.filter((entry) => entry.kind === 'segment').length >= 4)
  assert.ok(
    new Set(
      rotation
        .filter((entry) => entry.kind === 'segment')
        .map((entry) => entry.segmentType),
    ).size >= 3,
  )
}

const fameFm = (RADIO_STUDIO_SEEDS_BY_FAMILY.superfamous ?? []).filter(
  (entry) => entry.station === 'fame-fm',
)
assert.equal(fameFm.filter((entry) => entry.kind === 'song').length, 8)
const fameScenes = fameFm.filter((entry) => entry.kind === 'segment')
assert.equal(fameScenes.length, 5)
assert.equal(new Set(fameScenes.map((entry) => entry.segmentType)).size, 5)
const fameSpeakers = new Set<string>()
for (const entry of fameScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      fameSpeakers.add(line.speaker)
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
for (const speaker of ['fen', 'juniper', 'remy']) {
  assert.ok(fameSpeakers.has(speaker))
}

const attract = (RADIO_STUDIO_SEEDS_BY_FAMILY.arcade ?? [])
  .filter((entry) => entry.station === 'attract-mode')
  .sort((a, b) => a.sortOrder - b.sortOrder)
const attractSongs = attract.filter((entry) => entry.kind === 'song')
const attractBumpers = attract.filter((entry) => entry.kind === 'segment')
assert.equal(attractSongs.length, 35)
assert.equal(attractBumpers.length, attractSongs.length)
assert.equal(new Set(attractBumpers.map((entry) => entry.segmentType)).size, 3)
assert.ok(
  attractSongs.reduce(
    (sum, entry) => sum + (entry.song?.durationSec ?? 0),
    0,
  ) >= 2400,
)
for (let i = 0; i < attract.length; i += 2) {
  assert.equal(attract[i]?.kind, 'song')
  assert.equal(attract[i]?.song?.instrumental, true)
  assert.deepEqual(attract[i]?.song?.lyrics, [])
  assert.deepEqual(attract[i + 1]?.segment?.script, [{ sfx: 'coin-drop' }])
}
assert.ok(
  !attractSongs.some((entry) => entry.slug.endsWith('zuzu-ghost-trail')),
)
assert.ok(
  !attractSongs.some((entry) => entry.slug.endsWith('save-the-plumber')),
)
assert.ok(
  !attractSongs.some((entry) =>
    entry.slug.endsWith('rainbow-bullet-hell-space-princess'),
  ),
)

const juniperRadio = (RADIO_STUDIO_SEEDS_BY_FAMILY.superfamous ?? []).filter(
  (entry) => entry.station === 'juniper-after-dark',
)
assert.equal(juniperRadio.filter((entry) => entry.kind === 'song').length, 8)
const juniperScenes = juniperRadio.filter((entry) => entry.kind === 'segment')
assert.equal(juniperScenes.length, 6)
assert.equal(new Set(juniperScenes.map((entry) => entry.segmentType)).size, 4)
assert.equal(
  juniperScenes.filter((entry) => entry.segmentType === 'talk').length,
  3,
)
const juniperSpeakers = new Set<string>()
for (const entry of juniperScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      juniperSpeakers.add(line.speaker)
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
for (const speaker of ['juniper', 'fen', 'remy', 'agnes']) {
  assert.ok(juniperSpeakers.has(speaker))
}

const clog = (RADIO_STUDIO_SEEDS_BY_FAMILY['save-the-plumber'] ?? []).filter(
  (entry) => entry.station === 'clog-radio',
)
const clogSongs = clog.filter((entry) => entry.kind === 'song')
const clogScenes = clog.filter((entry) => entry.kind === 'segment')
assert.equal(clogSongs.length, 9)
assert.equal(clogScenes.length, 6)
assert.equal(new Set(clogScenes.map((entry) => entry.segmentType)).size, 4)
for (const world of [
  'Bluebell Pipeworks',
  'Tideglass Marina',
  'Lantern Orchard',
  'Clockwork Fair',
  'Cloudrail Commons',
  'Crystal Underworks',
  'Night Market Rooftops',
  'Stardrain Citadel',
]) {
  assert.ok(
    clogSongs.some(
      (entry) => entry.title === world && entry.pitch.includes(world),
    ),
  )
}
assert.equal(
  clogScenes.filter((entry) => entry.slug.includes('hotline-')).length,
  3,
)
for (const entry of clogScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
assert.ok(
  clogScenes.some((entry) =>
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'plumber-heroine',
    ),
  ),
)

const grannyRadio = (RADIO_STUDIO_SEEDS_BY_FAMILY.superfamous ?? []).filter(
  (entry) => entry.station === 'granny-mayhem',
)
assert.equal(grannyRadio.filter((entry) => entry.kind === 'song').length, 8)
const grannyScenes = grannyRadio.filter((entry) => entry.kind === 'segment')
assert.equal(grannyScenes.length, 6)
assert.equal(new Set(grannyScenes.map((entry) => entry.segmentType)).size, 5)
const grannySpeakers = new Set<string>()
for (const entry of grannyScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      grannySpeakers.add(line.speaker)
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
for (const speaker of ['agnes', 'juniper', 'remy']) {
  assert.ok(grannySpeakers.has(speaker))
}

const prism = (RADIO_STUDIO_SEEDS_BY_FAMILY['space-princess'] ?? []).filter(
  (entry) => entry.station === 'prism-barrage',
)
const prismSongs = prism.filter((entry) => entry.kind === 'song')
const prismScenes = prism.filter((entry) => entry.kind === 'segment')
assert.equal(prismSongs.length, 8)
assert.equal(prismScenes.length, 6)
assert.equal(new Set(prismScenes.map((entry) => entry.segmentType)).size, 4)
const moraleHour = prismScenes.filter((entry) =>
  entry.slug.startsWith('kind-radio-prism-morale-'),
)
assert.equal(moraleHour.length, 3)
assert.deepEqual(
  moraleHour.map((entry) => entry.sortOrder),
  [35, 45, 65],
)
for (const entry of prismScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'cats-desk',
    ),
  )
}
const pilotShoutout = prismScenes.find((entry) =>
  entry.slug.endsWith('-shoutouts'),
)
const pilotScript = JSON.stringify(pilotShoutout?.segment?.script)
for (const name of [
  'Maribel Rowan',
  'Biscuit',
  'Azure Lin',
  'Comet',
  'Solenne Adisa',
  'Butter',
  'Vivi Reyes',
  'Glitch',
]) {
  assert.ok(pilotScript.includes(name))
}
for (const [family, stationId] of [
  ['arcade', 'quarter-pocket'],
  ['arcade', 'attract-mode'],
  ['save-the-plumber', 'clog-radio'],
  ['space-princess', 'prism-barrage'],
] as const) {
  const rotation = (RADIO_STUDIO_SEEDS_BY_FAMILY[family] ?? []).filter(
    (entry) => entry.station === stationId,
  )
  assert.ok(rotation.filter((entry) => entry.kind === 'song').length >= 8)
  const scenes = rotation.filter((entry) => entry.kind === 'segment')
  assert.ok(scenes.length >= 4)
  assert.ok(new Set(scenes.map((entry) => entry.segmentType)).size >= 3)
}

const cabaret = (RADIO_STUDIO_SEEDS_BY_FAMILY.superfamous ?? []).filter(
  (entry) => entry.station === 'empty-room-cabaret',
)
assert.equal(cabaret.filter((entry) => entry.kind === 'song').length, 8)
const cabaretScenes = cabaret.filter((entry) => entry.kind === 'segment')
assert.equal(cabaretScenes.length, 6)
assert.equal(new Set(cabaretScenes.map((entry) => entry.segmentType)).size, 4)
const cabaretSpeakers = new Set<string>()
for (const entry of cabaretScenes) {
  for (const line of entry.segment?.script ?? []) {
    if ('speaker' in line) {
      cabaretSpeakers.add(line.speaker)
      assert.ok(RADIO_VOICES.some((voice) => voice.id === line.speaker))
    }
  }
}
for (const speaker of ['remy', 'fen', 'agnes', 'juniper']) {
  assert.ok(cabaretSpeakers.has(speaker))
}
for (const station of radioStudioStations('superfamous')) {
  const rotation = (RADIO_STUDIO_SEEDS_BY_FAMILY.superfamous ?? []).filter(
    (entry) => entry.station === station.id,
  )
  assert.ok(rotation.filter((entry) => entry.kind === 'song').length >= 8)
  const scenes = rotation.filter((entry) => entry.kind === 'segment')
  assert.ok(scenes.length >= 4)
  assert.ok(new Set(scenes.map((entry) => entry.segmentType)).size >= 3)
}

const classicRadio = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
).filter((entry) => entry.station === 'chaos-classic')
const classicSongs = classicRadio.filter((entry) => entry.kind === 'song')
const classicScenes = classicRadio.filter((entry) => entry.kind === 'segment')
assert.equal(classicSongs.length, 8)
assert.equal(classicScenes.length, 7)
assert.equal(new Set(classicScenes.map((entry) => entry.segmentType)).size, 5)
assert.ok(
  classicSongs.every(
    (entry) =>
      entry.song?.instrumental === true && entry.song.lyrics.length === 0,
  ),
)
const classicBulletins = classicScenes
  .filter((entry) => entry.title.startsWith('The Very Long Game:'))
  .sort((a, b) => a.sortOrder - b.sortOrder)
assert.deepEqual(
  classicBulletins.map((entry) => entry.title),
  [
    'The Very Long Game: 1. e4',
    'The Very Long Game: 1... e5',
    'The Very Long Game: 2. Nf3',
    'The Very Long Game: 2... Nc6',
  ],
)
for (const entry of classicScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'whispering-commentator',
    ),
  )
}

const shuffleRadio = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
).filter((entry) => entry.station === 'chaos-960')
const shuffleSongs = shuffleRadio.filter((entry) => entry.kind === 'song')
const shuffleScenes = shuffleRadio.filter((entry) => entry.kind === 'segment')
assert.equal(shuffleSongs.length, 8)
assert.equal(new Set(shuffleSongs.map((entry) => entry.artist)).size, 8)
assert.ok(
  shuffleSongs.every(
    (entry) =>
      entry.song?.instrumental === true && entry.song.lyrics.length === 0,
  ),
)
assert.equal(shuffleScenes.length, 5)
assert.ok(new Set(shuffleScenes.map((entry) => entry.segmentType)).size >= 3)
for (const entry of shuffleScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'shuffler',
    ),
  )
}
const forecasts = shuffleScenes.filter(
  (entry) => entry.segmentType === 'weather',
)
assert.equal(forecasts.length, 2)
for (const forecast of forecasts) {
  const rank = forecast.title.split(': ')[1] ?? ''
  assert.equal([...rank].sort().join(''), 'BBKNNQRR')
  assert.notEqual(rank.indexOf('B') % 2, rank.lastIndexOf('B') % 2)
  assert.ok(rank.indexOf('R') < rank.indexOf('K'))
  assert.ok(rank.indexOf('K') < rank.lastIndexOf('R'))
}

const constructedRadio = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
).filter((entry) => entry.station === 'chaos-constructed')
const constructedSongs = constructedRadio.filter(
  (entry) => entry.kind === 'song',
)
const constructedScenes = constructedRadio.filter(
  (entry) => entry.kind === 'segment',
)
assert.equal(constructedSongs.length, 8)
assert.ok(
  constructedSongs.some(
    (entry) => entry.slug === 'kind-radio-pawn-with-a-plan',
  ),
)
assert.ok(
  constructedSongs.every((entry) =>
    entry.song?.lyrics.some((section) => section.kind === 'chorus'),
  ),
)
assert.equal(constructedScenes.length, 5)
assert.equal(
  new Set(constructedScenes.map((entry) => entry.segmentType)).size,
  5,
)
for (const entry of constructedScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'mc-decklist',
    ),
  )
}

const draftRadio = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
).filter((entry) => entry.station === 'chaos-draft')
const draftSongs = draftRadio.filter((entry) => entry.kind === 'song')
const draftScenes = draftRadio.filter((entry) => entry.kind === 'segment')
assert.equal(draftSongs.length, 8)
assert.ok(
  draftSongs.every(
    (entry) =>
      entry.song?.instrumental === true && entry.song.lyrics.length === 0,
  ),
)
assert.equal(draftScenes.length, 6)
assert.equal(new Set(draftScenes.map((entry) => entry.segmentType)).size, 6)
for (const entry of draftScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'pick-desk',
    ),
  )
}

const doomedRadio = (
  RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
).filter((entry) => entry.station === 'chaos-adventures')
const doomedSongs = doomedRadio.filter((entry) => entry.kind === 'song')
const doomedScenes = doomedRadio.filter((entry) => entry.kind === 'segment')
assert.equal(doomedSongs.length, 8)
assert.ok(
  doomedSongs.every((entry) =>
    entry.song?.lyrics.some((section) => section.kind === 'chorus'),
  ),
)
assert.equal(doomedScenes.length, 5)
assert.equal(new Set(doomedScenes.map((entry) => entry.segmentType)).size, 5)
for (const entry of doomedScenes) {
  assert.ok(
    entry.segment?.script.some(
      (line) => 'speaker' in line && line.speaker === 'bard-of-bad-odds',
    ),
  )
}
for (const station of RADIO_STUDIO_STATIONS.filter(
  (entry) => entry.family === 'checkmate-chaos',
)) {
  const entries = (
    RADIO_STUDIO_SEEDS_BY_FAMILY['checkmate-chaos'] ?? []
  ).filter((entry) => entry.station === station.id)
  assert.ok(entries.filter((entry) => entry.kind === 'song').length >= 8)
  const programmes = entries.filter((entry) => entry.kind === 'segment')
  assert.ok(programmes.length >= 4)
  assert.ok(new Set(programmes.map((entry) => entry.segmentType)).size >= 3)
}

const emptyReadiness = radioReadinessByStation([])
assert.equal(emptyReadiness['kind-fm']?.state, 'empty')
assert.equal(emptyReadiness['kind-fm']?.playable, false)
assert.equal(emptyReadiness['kind-spotify']?.state, 'embed')
assert.equal(emptyReadiness['kind-spotify']?.playable, true)
const song = { station: 'kind-fm', kind: 'song' as const }
const scene = { station: 'kind-fm', kind: 'segment' as const }
const partialReadiness = radioReadinessByStation([song])
assert.equal(partialReadiness['kind-fm']?.state, 'partial')
assert.equal(partialReadiness['kind-fm']?.playable, false)
assert.equal(
  radioReadinessByStation([{ ...song, station: 'kslm' }]).kslm?.playable,
  true,
  'existing Slime City previews remain playable',
)
const eightSongs = Array.from({ length: 8 }, () => song)
const fourScenes = ['dj', 'psa', 'talk', 'dj'].map((segmentType) => ({
  ...scene,
  segmentType,
}))
assert.equal(
  radioReadinessByStation([...eightSongs, ...fourScenes.slice(0, 3)])['kind-fm']
    ?.state,
  'partial',
)
assert.equal(
  radioReadinessByStation([
    ...eightSongs,
    ...fourScenes.map((entry) => ({ ...entry, segmentType: 'dj' })),
  ])['kind-fm']?.state,
  'partial',
  'three segment formats are required',
)
const ready = radioReadinessByStation([...eightSongs, ...fourScenes])
assert.deepEqual(ready['kind-fm'], {
  songs: 8,
  segments: 4,
  formats: 3,
  state: 'ready',
  playable: true,
})
assert.equal(radioReadinessLabel(ready['kind-fm']), 'Full rotation ready')
assert.equal(ready['kslm']?.state, 'empty')

const familyIds = new Set<string>()
for (const family of KIND_RADIO_FAMILIES) {
  assert.ok(!familyIds.has(family.id), `${family.id} family is unique`)
  familyIds.add(family.id)
  const stations = kindRadioFamilyStations(family.id)
  assert.ok(stations.length > 0, `${family.id} has stations`)
  assert.ok(
    stations.some((station) => station.id === family.defaultStation),
    `${family.id} default is one of its own stations`,
  )
}

for (const station of RADIO_STATIONS) {
  assert.equal(
    KIND_RADIO_STATIONS.find((item) => item.id === station.id)?.family,
    'slime-city',
    `Slime City station ${station.id} keeps its id on Kind Radio`,
  )
}

const familyCounts = Object.fromEntries(
  KIND_RADIO_FAMILIES.map((family) => [
    family.id,
    kindRadioFamilyStations(family.id).length,
  ]),
)
assert.ok(familyCounts.superfamous! >= 3, 'Superfamous has several stations')
assert.equal(
  familyCounts['checkmate-chaos'],
  5,
  'Checkmate Chaos has one station per style',
)
assert.ok(familyCounts.zuzu! >= 3, 'Zuzu games share one family')
assert.ok(
  kindRadioFamilyStations('house').some(
    (station) =>
      station.source === 'spotify' &&
      station.spotifyPlaylist === KIND_RADIO_SPOTIFY_PLAYLIST,
  ),
  'the house family carries the Kind Robots Spotify playlist',
)

const routes: [string, Record<string, unknown>, string][] = [
  ['/', {}, 'house'],
  ['/art-archive.vue', {}, 'house'],
  ['/play/slime-city', {}, 'slime-city'],
  ['/play/slime-city-pvp', {}, 'slime-city'],
  ['/play/monstrique', {}, 'monstrique'],
  ['/admin/monstress-convention', {}, 'monstrique'],
  ['/play/zuzu', {}, 'zuzu'],
  ['/play/zuzu-showdown', {}, 'zuzu'],
  ['/play/zuzu-ghost-trail', {}, 'zuzu'],
  ['/admin/zuzu-lair', {}, 'zuzu'],
  ['/play/arcade', {}, 'arcade'],
  ['/play/arcade', { game: 'brick-bloom' }, 'arcade'],
  ['/play/arcade', { game: 'zuzu-ghost-trail' }, 'zuzu'],
  ['/play/save-the-plumber', {}, 'save-the-plumber'],
  ['/play/rainbow-bullet-hell-space-princess', {}, 'space-princess'],
  ['/play/game-of-captains', {}, 'space-couch'],
  ['/play/superfamous', {}, 'superfamous'],
  ['/play/checkmate-chaos', {}, 'checkmate-chaos'],
]
for (const [path, query, family] of routes) {
  assert.equal(
    kindRadioFamilyForRoute(path, query),
    family,
    `${path} ${JSON.stringify(query)} -> ${family}`,
  )
}

const fresh = emptyKindRadioPrefs()
assert.equal(kindRadioDefaultStation('house', fresh), 'kind-fm')
assert.equal(kindRadioDefaultStation('zuzu', fresh), 'kdst-dust-devil')
assert.equal(kindRadioDefaultStation('unknown-family', fresh), 'kind-fm')

const remembered = rememberKindRadioStation(fresh, 'zuzu', 'ronin-hour')
assert.equal(kindRadioDefaultStation('zuzu', remembered), 'ronin-hour')
assert.equal(
  kindRadioDefaultStation('arcade', remembered),
  'quarter-pocket',
  'a remembered station stays in its own family',
)
assert.deepEqual(
  rememberKindRadioStation(remembered, 'zuzu', 'kdst-dust-devil').families,
  {},
  'choosing the family default again clears the memory',
)
assert.equal(
  rememberKindRadioStation(fresh, 'zuzu', 'not-a-station'),
  fresh,
  'unknown stations are never remembered',
)

const pinned = pinKindRadioStation(remembered, 'kind-spotify')
assert.equal(kindRadioDefaultStation('zuzu', pinned), 'kind-spotify')
assert.equal(kindRadioDefaultStation('monstrique', pinned), 'kind-spotify')
assert.equal(
  kindRadioDefaultStation('zuzu', pinKindRadioStation(pinned, null)),
  'ronin-hour',
  'clearing the pin restores the family memory',
)

const parsed = parseKindRadioPrefs({
  everywhere: 'nope',
  families: { zuzu: 'ronin-hour', arcade: 'bogus', nowhere: 'kind-fm' },
  volume: 7,
})
assert.equal(parsed.everywhere, null)
assert.deepEqual(parsed.families, { zuzu: 'ronin-hour' })
assert.equal(parsed.volume, 1)
assert.deepEqual(parseKindRadioPrefs('garbage'), emptyKindRadioPrefs())
assert.deepEqual(parseKindRadioPrefs([1, 2]), emptyKindRadioPrefs())

assert.ok(isSpotifyPlaylistId(KIND_RADIO_SPOTIFY_PLAYLIST))
assert.ok(!isSpotifyPlaylistId('../../evil'))
assert.match(
  spotifyEmbedUrl(KIND_RADIO_SPOTIFY_PLAYLIST),
  /^https:\/\/open\.spotify\.com\/embed\/playlist\/4Y6iPSlNSUcaDG9sTOXyhJ\?/,
)
assert.deepEqual(
  Object.keys(spotifyCard(KIND_RADIO_SPOTIFY_PLAYLIST)).sort(),
  ['embedUrl', 'openUrl', 'playlist'],
  'the Spotify station is the free embed only',
)
assert.equal(
  KIND_RADIO_STATIONS.filter((station) => station.source === 'spotify').length,
  1,
  'one Spotify station for now (Silas, 2026-12-08 PT)',
)
assert.ok(
  !existsSync(
    new URL('../../server/api/kind-radio/spotify.get.ts', import.meta.url),
  ),
  'no Spotify Web API route',
)

for (const route of [
  '../../server/api/kind-radio/tune.get.ts',
  '../../server/api/slime-radio/tune.get.ts',
  '../../server/api/slime-radio/[id]/audio.get.ts',
]) {
  const source = readFileSync(new URL(route, import.meta.url), 'utf8')
  assert.ok(
    !/requireApiUser\(/.test(source),
    `${route} plays for signed-out listeners`,
  )
}
const audioRoute = readFileSync(
  new URL('../../server/api/slime-radio/[id]/audio.get.ts', import.meta.url),
  'utf8',
)
assert.ok(
  !/sendRedirect/.test(audioRoute),
  'songs stream from the server, not a private /images redirect',
)

// Art first (Silas, 2026-12-08 PT): every station and world has a painting.
for (const station of KIND_RADIO_STATIONS) {
  assert.ok(
    Number.isInteger(KIND_RADIO_ART_JOBS[station.id]),
    `${station.id} has a painted card`,
  )
}
for (const family of KIND_RADIO_FAMILIES) {
  assert.ok(
    Number.isInteger(KIND_RADIO_ART_JOBS[kindRadioWorldKey(family.id)]),
    `${family.id} has a world banner`,
  )
}
assert.equal(
  new Set(Object.values(KIND_RADIO_ART_JOBS)).size,
  Object.keys(KIND_RADIO_ART_JOBS).length,
  'each painting is its own render',
)
assert.equal(kindRadioArtUrl(12), '/api/art/images/12/file')
assert.equal(kindRadioArtUrl(null), '')
const artRoute = readFileSync(
  new URL('../../server/api/kind-radio/art.get.ts', import.meta.url),
  'utf8',
)
assert.match(artRoute, /isPublic: true/, 'only public paintings are shown')
assert.match(artRoute, /isMature: false/)
assert.ok(
  !/requireApiUser\(/.test(artRoute),
  'art shows for signed-out listeners',
)

const header = readFileSync(
  new URL('../../components/navigation/workspace-header.vue', import.meta.url),
  'utf8',
)
assert.match(
  header,
  /<kind-radio-dial v-if="!slimeCityStandalone" \/>/,
  'the global header mounts the Kind Radio dial',
)
const slimeToggle = readFileSync(
  new URL('../../components/slime-city-radio-toggle.vue', import.meta.url),
  'utf8',
)
assert.doesNotMatch(slimeToggle, /claimPage|releasePage/)
assert.match(
  slimeToggle,
  /v-if="standalone"[\s\S]*?data-testid="slime-radio-dial"/,
)
assert.match(slimeToggle, /data-testid="slime-radio-now-playing"/)

const dial = readFileSync(
  new URL('../../components/kind-radio/kind-radio-dial.vue', import.meta.url),
  'utf8',
)
assert.match(dial, /data-testid="kind-radio-slime-chiptunes"/)
assert.match(dial, /data-testid="kind-radio-slime-off"/)
assert.match(dial, /sound\.tuneRadio\(stationId\)/)
assert.match(
  dial,
  /radio\.stationArt\(station\.id\)/,
  'station cards are painted',
)
assert.match(
  dial,
  /radio\.worldArt\(group\.family\.id\)/,
  'families show world art',
)
assert.match(
  dial,
  /data-testid="kind-radio-hero-art"/,
  'the tuned station fills the header',
)
assert.ok(
  !/\$fetch|localStorage/.test(dial),
  'the dial leaves I/O to the store',
)

const deliveryAudit = readFileSync(
  'utils/scripts/auditKindRadioDelivery.mjs',
  'utf8',
)
assert.ok(deliveryAudit.includes("'--all'"))
assert.ok(deliveryAudit.includes("station.source === 'generated'"))
const deliveryWorkflow = readFileSync(
  '.github/workflows/kind-radio-delivery-audit.yml',
  'utf8',
)
assert.ok(deliveryWorkflow.includes('auditKindRadioDelivery.mjs --all'))
const jobHeader = deliveryWorkflow.split('    steps:')[0] ?? ''
assert.ok(!jobHeader.includes('runner.temp'), 'runner context is step-only')

// t-017 storage disabled: a browser that blocks site storage throws on the
// mere read of window.localStorage. The first client plugin shadows blocked
// storage with an in-memory one so start-up (PWA plugin, user helpers, the
// radio's remembered station) never reaches the 500 page.
{
  const blocked = {}
  for (const name of ['localStorage', 'sessionStorage'])
    Object.defineProperty(blocked, name, {
      configurable: true,
      enumerable: true,
      get() {
        throw new Error('SecurityError: storage blocked')
      },
    })
  assert.equal(storageBlocked(blocked, 'localStorage'), true)
  assert.deepEqual(installMemoryStorageFallback(blocked), [
    'localStorage',
    'sessionStorage',
  ])
  const local = (blocked as { localStorage: Storage }).localStorage
  local.setItem('kind-radio', '{"pinned":"kslm"}')
  assert.equal(local.getItem('kind-radio'), '{"pinned":"kslm"}')
  assert.equal(local.length, 1)
  assert.equal(local.key(0), 'kind-radio')
  local.removeItem('kind-radio')
  assert.equal(local.getItem('kind-radio'), null)
  assert.equal(storageBlocked(blocked, 'localStorage'), false)

  const working = createMemoryStorage()
  const readable = { localStorage: working, sessionStorage: working }
  assert.deepEqual(installMemoryStorageFallback(readable), [])
  assert.equal(readable.localStorage, working, 'readable storage untouched')

  const refusing = {
    localStorage: {
      getItem() {
        throw new Error('SecurityError')
      },
    },
  }
  assert.equal(storageBlocked(refusing, 'localStorage'), true)

  const plugin = readFileSync(
    new URL('../../plugins/00.storage-fallback.client.ts', import.meta.url),
    'utf8',
  )
  assert.match(plugin, /enforce: 'pre'/, 'runs before the PWA plugin')
  assert.match(plugin, /installMemoryStorageFallback\(window\)/)
}

execFileSync(
  process.execPath,
  ['utils/scripts/auditKindRadioDelivery.mjs', '--self-test'],
  {
    stdio: 'inherit',
  },
)

console.log(
  `Kind Radio: ${KIND_RADIO_STATIONS.length} stations in ${KIND_RADIO_FAMILIES.length} families verified.`,
)

const voiceEditor = readFileSync(
  'components/serendipity-voice-profiles.vue',
  'utf8',
)
assert.match(voiceEditor, /Save private voice profile/)
assert.match(
  voiceEditor,
  /settings\.save\(draft\.value, expectedRevision\.value\)/,
)
assert.doesNotMatch(voiceEditor, /\$fetch|localStorage|speechSynthesis\.speak/)
const voiceSettingsStore = readFileSync(
  'stores/serendipityVoiceProfileStore.ts',
  'utf8',
)
assert.match(voiceSettingsStore, /owner\(\) !== accountId/)
assert.match(voiceSettingsStore, /data\?\.userId !== accountId/)
assert.match(voiceSettingsStore, /response\.status === 409/)
assert.match(
  readFileSync('components/pages/serendipity-page.vue', 'utf8'),
  /<SerendipityVoiceProfiles/,
)

assert.deepEqual(devicePlaybackPlan(deviceProfile, ' Hello '), {
  voiceId: 'local-fixture',
  text: 'Hello',
  rate: 1,
  pitch: 1,
})
assert.throws(() => devicePlaybackPlan(referenceProfile, 'Hello'))
assert.throws(() =>
  devicePlaybackPlan(radioVoiceProfile(RADIO_VOICES[0]!), 'Hello'),
)
assert.throws(() => devicePlaybackPlan(deviceProfile, ' '))
const playbackGrant = {
  leaseId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  remainingMs: 60_000,
}
assert.equal(parsePlaybackGrant(playbackGrant, 200).durationMs, 45_000)
assert.equal(
  parsePlaybackGrant({ ...playbackGrant, remainingMs: 6000 }, 200).durationMs,
  800,
)
assert.throws(() =>
  parsePlaybackGrant({ ...playbackGrant, remainingMs: 60_001 }, 0),
)
assert.throws(() =>
  parsePlaybackGrant({ ...playbackGrant, leaseId: 'invalid' }, 0),
)
assert.match(voiceEditor, /voice\.playDeviceVoice/)
const playbackStore = readFileSync('stores/serendipityVoiceStore.ts', 'utf8')
assert.match(playbackStore, /'\/api\/playback\/' \+ action/)
assert.match(playbackStore, /voice\.localService === true/)
assert.match(playbackStore, /synth\.speak\(utterance\)/)
assert.match(playbackStore, /document\.hidden/)

const conversationProfile: CharacterVoiceProfile = {
  ...deviceProfile,
  subject: { kind: 'bot', id: 'ami' },
}
assert.equal(
  characterQuestion(conversationProfile, 'Hello  there').command,
  'Serendipity: ask ami Hello there',
)
assert.throws(() => characterQuestion(deviceProfile, 'Hello'))
assert.throws(() => characterQuestion(conversationProfile, ' '))
const confirmedCharacterReceipt = {
  adapter: 'character',
  request: { domain: 'character', characterSlug: 'ami' },
  requiresConfirmation: false,
  spokenText: 'A real reply.',
  textJob: { id: 123, state: 'done' },
}
assert.deepEqual(parseCharacterReply(confirmedCharacterReceipt, 'ami', 123), {
  jobId: 123,
  state: 'done',
  text: 'A real reply.',
})
assert.throws(() =>
  parseCharacterReply(confirmedCharacterReceipt, 'other', 123),
)
assert.throws(() => parseCharacterReply(confirmedCharacterReceipt, 'ami', 124))
assert.throws(() =>
  parseCharacterReply(
    { ...confirmedCharacterReceipt, requiresConfirmation: true },
    'ami',
  ),
)
assert.throws(() =>
  parseCharacterReply({ ...confirmedCharacterReceipt, command: {} }, 'ami'),
)
assert.equal(
  parseCharacterReply(
    { ...confirmedCharacterReceipt, textJob: { id: 123, state: 'queued' } },
    'ami',
  ).state,
  'queued',
)
assert.match(voiceEditor, /voice\.askCharacter/)
assert.match(playbackStore, /request\('\/api\/replies\/' \+ requestId\)/)
assert.match(playbackStore, /turn !== replyGeneration/)

assert.match(voiceEditor, /data-testid="serendipity-character-gallery"/)
assert.match(voiceEditor, /DEFAULT_SERENDIPITY_KEY/)
assert.match(voiceEditor, /settings\.loadRemaining\(\)/)
assert.match(voiceEditor, /Loading remaining pages/)
assert.match(voiceEditor, /Retry remaining companions/)

const assistantProfile: CharacterVoiceProfile = {
  ...deviceProfile,
  subject: { kind: 'assistant', id: 'serendipity' },
  displayName: 'Serendipity',
}
assert.deepEqual(parseCharacterVoiceProfile(assistantProfile), assistantProfile)
assert.throws(() =>
  parseCharacterVoiceProfile({
    ...assistantProfile,
    subject: { kind: 'assistant', id: 'other' },
  }),
)
assert.throws(() => characterQuestion(assistantProfile, 'Hello'))
