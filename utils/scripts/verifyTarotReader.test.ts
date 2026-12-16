// DB-free tests for the public tarot reader and the studio art recipes:
// the full 78-card Kind Oracle content, every deck resolving to engine cards,
// the natal chart engine against known astronomy, and every composed design
// prompt passing the enqueue-time art prompt contract.
import assert from 'node:assert/strict'
import './verifyOracleEditorial.test'
import {
  kindTarotOriginalTitle,
  traditionalMeaning,
} from '../tarot/traditionalMeanings'
import { resolveTarotDeckSlug } from '../tarot/deckPreference'
import { readFileSync } from 'node:fs'
import { Body, Observer, SearchAltitude } from 'astronomy-engine'
import { checkArtPromptContract } from '../../server/utils/artPromptContract'
import {
  ORACLE_CARDS,
  ORACLE_CARD_BY_ID,
  ORACLE_CONTENT,
} from '../oracle/content'
import { buildReading, composeReading, passageFor } from '../oracle/reading'
import { dailyTarotSeed } from '../tarot/dailySeed'
import {
  TAROT_JOURNAL_MAX,
  journalCards,
  journalDraw,
  sanitizeJournal,
} from '../tarot/journal'
import { ORACLE_READER_LIST, readerFor } from '../oracle/readers'
import { ORACLE_READER_IDS } from '../oracle/types'
import { ORACLE_SPREAD_IDS, spreadPositionIds } from '../oracle/spreads'
import { validateOracle } from '../oracle/validate'
import {
  TAROT_CATALOG,
  TAROT_DECK_SEEDS,
  TAROT_DESIGN_PRESETS,
  TAROT_SAMPLE_CARD_KEYS,
  SUPERKATE_AGES,
  ZUZU_CARD_CAST,
  currentSeedLoras,
  zuzuCardLoras,
  cardScenePrompt,
  superkateFigure,
  currentSeedPrompt,
  priorSeedPrompts,
  composeFacePrompt,
  legacySeedPrompt,
  parseLoraLines,
  seedTarotCards,
  seedTarotDesigns,
  tarotArtRequestKey,
} from '../tarotStudio'
import {
  chartAngles,
  computeNatalChart,
  computeTransits,
  houseOf,
  moonIngresses,
  planetLongitude,
  separation,
} from '../astrology/chart'
import {
  balanceReading,
  birthCards,
  dailyHoroscope,
  placementReading,
} from '../astrology/interpret'
import { birthMomentToUtc, zoneOffsetMinutes } from '../astrology/time'
import {
  DEFAULT_TAROT_SETTINGS,
  TAROT_MAX_PROFILES,
  TAROT_SAVE_MAX_BYTES,
  emptyTarotSave,
  newerTarotSave,
  parseTarotAccountSave,
  sanitizeSettings,
} from '../tarot/accountSave'
import {
  TAROT_COLLECTIBLE_ICONS,
  TAROT_HERO,
  TAROT_STAR_MARK,
  TAROT_VIEW_ART,
} from '../tarot/interfaceArt'
import { BIRTH_CITIES } from '../astrology/cities'
import {
  MOON_PHASES,
  ZODIAC_SIGNS,
  decanCardKey,
  signAt,
} from '../astrology/zodiac'
import { TAROT_COSMIC_JOBS, cosmicMoonArtKey } from '../tarot/cosmicArt'
import {
  TAROT_READER_WORLDS,
  readerWorldArtKey,
  readerWorldArtSrc,
} from '../tarot/readerWorlds'

import './verifyOracleSpreadEditorial.test'

// --- Oracle content: complete, valid and joined to every deck ---
assert.equal(ORACLE_CARDS.length, 78)
assert.deepEqual(validateOracle(ORACLE_CARDS, ORACLE_CONTENT), [])
for (const card of TAROT_CATALOG) {
  assert.ok(ORACLE_CARD_BY_ID[card.oracleId], `${card.oracleId} has content`)
}
for (const spread of ORACLE_SPREAD_IDS) {
  for (let i = 0; i < 40; i++) {
    const reading = buildReading(ORACLE_CARDS, ORACLE_CONTENT, spread, `t${i}`)
    assert.ok(reading.text.length > 80)
    assert.equal(reading.passages.length, reading.cards.length)
  }
}
const again = buildReading(ORACLE_CARDS, ORACLE_CONTENT, 'three', 'same-seed')
assert.equal(
  again.text,
  buildReading(ORACLE_CARDS, ORACLE_CONTENT, 'three', 'same-seed').text,
)
assert.equal(TAROT_CATALOG[22]?.oracleTitle, 'Ace of Sparks')
assert.equal(TAROT_CATALOG[32]?.oracleTitle, 'Apprentice of Sparks')

// Every major has a bespoke passage in every position and orientation, and a
// drawn reading actually uses them instead of the generic frame.
const majorIds = ORACLE_CARDS.filter((card) => card.arcana === 'major').map(
  (card) => card.id,
)
for (const spread of ORACLE_SPREAD_IDS) {
  for (const position of spreadPositionIds(spread)) {
    for (const id of majorIds) {
      const texts = ORACLE_CONTENT.positionText[position]?.[id]
      assert.ok(texts?.upright && texts.reversed, `${position}.${id} passages`)
    }
  }
}
const bespokeReading = buildReading(
  ORACLE_CARDS.filter((card) => card.arcana === 'major'),
  ORACLE_CONTENT,
  'five',
  'bespoke-check',
)
bespokeReading.cards.forEach((drawn, index) => {
  assert.equal(
    bespokeReading.passages[index],
    ORACLE_CONTENT.positionText[drawn.position.id]?.[drawn.card.id]?.[
      drawn.orientation
    ],
  )
})

// --- Every sign/decan/planet correspondence names a real catalog card ---
const keys = new Set(TAROT_CATALOG.map((card) => card.key))
for (const sign of ZODIAC_SIGNS) {
  assert.ok(keys.has(sign.tarotKey), `${sign.id} major`)
  for (const decan of sign.decanKeys) assert.ok(keys.has(decan), decan)
}
assert.equal(decanCardKey(5), 'two-of-wands')
assert.equal(decanCardKey(359), 'ten-of-cups')

// Every calculated lunar phase must resolve to an actual generated asset.
assert.equal(cosmicMoonArtKey('New Moon'), 'moon-new')
assert.equal(cosmicMoonArtKey('Full Moon'), 'moon-full')
const moonArtKeys = new Set(
  MOON_PHASES.map((phase) => cosmicMoonArtKey(phase.name)),
)
assert.equal(moonArtKeys.size, 8)
for (const key of moonArtKeys) assert.ok(TAROT_COSMIC_JOBS[key], key)

// --- Time zones: wall-clock birth time converts through DST correctly ---
assert.equal(
  birthMomentToUtc({
    date: '1990-07-04',
    time: '15:30',
    timeZone: 'America/Los_Angeles',
  })?.toISOString(),
  '1990-07-04T22:30:00.000Z',
)
assert.equal(
  birthMomentToUtc({
    date: '1990-01-04',
    time: '15:30',
    timeZone: 'America/Los_Angeles',
  })?.toISOString(),
  '1990-01-04T23:30:00.000Z',
)
assert.equal(
  zoneOffsetMinutes(new Date('2026-06-01T00:00:00Z'), 'Asia/Kolkata'),
  330,
)
assert.equal(
  birthMomentToUtc({ date: '1990-02-30', time: '10:00', timeZone: 'UTC' }),
  null,
)
for (const city of BIRTH_CITIES) {
  assert.doesNotThrow(
    () => zoneOffsetMinutes(new Date(), city.timeZone),
    city.id,
  )
}

// --- Astronomy: Sun at equinox; the ascendant meets the Sun's centre on the
// geometric horizon (sunrise proper adds refraction and the upper limb) ---
const equinox = planetLongitude('sun', new Date('2024-03-20T03:06:00Z'))
assert.ok(separation(equinox, 0) < 0.05, `equinox sun ${equinox}`)
const solstice = planetLongitude('sun', new Date('2024-06-20T20:51:00Z'))
assert.ok(separation(solstice, 90) < 0.05, `solstice sun ${solstice}`)
for (const city of [
  BIRTH_CITIES[5]!,
  BIRTH_CITIES.find((c) => c.id.startsWith('london'))!,
]) {
  const rise = SearchAltitude(
    Body.Sun,
    new Observer(city.latitude, city.longitude, 0),
    +1,
    new Date('2026-04-10T00:00:00Z'),
    2,
    0,
  )
  assert.ok(rise, `${city.id} sunrise`)
  const { ascendant, midheaven } = chartAngles(rise.date, city)
  const sun = planetLongitude('sun', rise.date)
  assert.ok(
    separation(ascendant, sun) < 0.5,
    `${city.id} asc ${ascendant} sun ${sun}`,
  )
  assert.ok(separation(ascendant, midheaven) > 60)
}

const sfBirth = birthMomentToUtc({
  date: '1990-07-04',
  time: '15:30',
  timeZone: 'America/Los_Angeles',
})!
const chart = computeNatalChart(
  sfBirth,
  { latitude: 37.7749, longitude: -122.4194 },
  true,
)
assert.equal(chart.houseSystem, 'placidus')
assert.equal(chart.houses?.length, 12)
assert.equal(
  signAt(chart.points.find((p) => p.id === 'sun')!.longitude).id,
  'cancer',
)
assert.equal(chart.points.find((p) => p.id === 'ascendant')?.house, 1)
for (const point of chart.points) {
  assert.ok(point.house && point.house >= 1 && point.house <= 12, point.id)
}
assert.ok(chart.points.find((p) => p.id === 'saturn')?.retrograde)
assert.ok(chart.aspects.length > 3)
assert.equal(houseOf(chart.houses![0]! + 0.01, chart.houses!), 1)

const noTime = computeNatalChart(sfBirth, null, false)
assert.equal(noTime.houses, null)
assert.equal(
  noTime.points.some((p) => p.id === 'ascendant'),
  false,
)

const arctic = computeNatalChart(sfBirth, { latitude: 70, longitude: 25 }, true)
assert.equal(arctic.houseSystem, 'whole-sign')

const transits = computeTransits(chart, new Date('2026-11-27T20:00:00Z'))
assert.equal(transits.sky.length, 10)
const horoscope = dailyHoroscope(chart, transits.sky, transits.hits)
assert.ok(horoscope.lines.length >= 2)
assert.ok(balanceReading(chart).length === 3)
assert.ok(placementReading(chart.points[0]!).detail.length > 40)
assert.deepEqual(
  birthCards(chart).map((card) => card.role),
  ['Sun card', 'Sun decan', 'Moon card', 'Rising card'],
)
const week = moonIngresses(new Date('2026-11-27T00:00:00Z'), 7)
assert.ok(week.length >= 2 && week.length <= 5, `moon ingresses ${week.length}`)

// --- Studio recipes: legacy prompts upgrade, presets pass the contract ---
for (const seed of TAROT_DECK_SEEDS) {
  const designs = seedTarotDesigns(seed.slug)
  assert.equal(designs.length, TAROT_DESIGN_PRESETS.length)
  for (const card of seedTarotCards(seed.slug)) {
    const legacy = legacySeedPrompt(seed.slug, card.key)
    assert.ok(legacy)
    assert.equal(
      cardScenePrompt(seed.slug, { key: card.key, prompt: legacy }),
      card.prompt,
    )
    // Every earlier seed (including the 2026-11-27 production bootstrap)
    // upgrades to the current recipe; the current recipe is stable.
    const prior = priorSeedPrompts(seed.slug, card.key)
    assert.equal(prior.length, 6)
    // The two oldest recipes always differ from today's; the 2026-11-28 one
    // equals it for decks whose figure did not change (Kind Robots).
    for (const old of prior.slice(0, 2)) assert.notEqual(old, card.prompt)
    for (const old of prior) {
      assert.equal(
        cardScenePrompt(seed.slug, { key: card.key, prompt: old }),
        card.prompt,
      )
    }
    assert.equal(currentSeedPrompt(seed.slug, card.key), card.prompt)
    assert.equal(
      cardScenePrompt(seed.slug, { key: card.key, prompt: card.prompt }),
      card.prompt,
    )
    // The recipe stages one named cast: the plural style leads that filled
    // the first samples with background crowds stay out of the face recipe.
    assert.ok(card.prompt.includes('Only the figures named in this scene'))
    assert.ok(!/friendly robots and mechanical creatures/i.test(card.prompt))
    assert.ok(!/frontier towns/i.test(card.prompt))
    for (const design of designs) {
      const prompt = composeFacePrompt(card.prompt, design.stylePrompt)
      assert.deepEqual(
        checkArtPromptContract({ prompt, engine: 'krea2' }),
        [],
        `${seed.slug}/${design.key}/${card.key}`,
      )
    }
  }
  for (const design of designs) {
    assert.deepEqual(
      checkArtPromptContract({ prompt: design.backPrompt, engine: 'krea2' }),
      [],
      `${seed.slug}/${design.key}/back`,
    )
  }
}
assert.equal(
  cardScenePrompt('superkate', { key: 'major-00', prompt: 'A custom scene.' }),
  'A custom scene.',
)
for (const key of TAROT_SAMPLE_CARD_KEYS) assert.ok(keys.has(key), key)
assert.equal(tarotArtRequestKey(42), 'tarot-art:42')
assert.deepEqual(parseLoraLines('#4593:0.8\n#12'), [
  { resourceId: 4593, strength: 0.8 },
  { resourceId: 12, strength: 1 },
])
assert.deepEqual(parseLoraLines('alpha:0.6\n\nbeta'), [
  { name: 'alpha', strength: 0.6 },
  { name: 'beta', strength: 1 },
])
assert.equal(
  TAROT_DECK_SEEDS.find((seed) => seed.slug === 'kind-robots')?.isPublic,
  true,
)
assert.equal(
  TAROT_DECK_SEEDS.find((seed) => seed.slug === 'superkate')?.isPublic,
  true,
)
assert.equal(
  TAROT_DECK_SEEDS.find((seed) => seed.slug === 'zuzu')?.isPublic,
  true,
)

// --- Account save: one validated shape for browser and account storage ---
const goodProfile = {
  id: 'p-abc',
  name: 'Kate',
  date: '1990-07-04',
  time: '15:30',
  cityId: 'san-francisco-ca-usa',
  latitude: 37.7749,
  longitude: -122.4194,
  timeZone: 'America/Los_Angeles',
}
const parsedSave = parseTarotAccountSave({
  savedAt: '2026-11-28T01:00:00Z',
  profiles: [
    goodProfile,
    { ...goodProfile, id: 'bad', date: 'yesterday' },
    { ...goodProfile, id: 'far', latitude: 120 },
    { ...goodProfile, id: 'p-notime', time: null, cityId: null },
  ],
  activeProfileId: 'missing',
  settings: { musicVolume: 7, textSize: 'huge', accountSync: false },
  majorsStudied: ['major-00', 'major-00', 'ace-of-cups', 'major-21'],
  deck: 'kind-robots',
  injected: '<script>',
})
assert.deepEqual(
  parsedSave.profiles.map((profile) => profile.id),
  ['p-abc', 'p-notime'],
)
assert.equal(parsedSave.activeProfileId, 'p-abc')
assert.equal(parsedSave.settings.musicVolume, 1)
assert.equal(parsedSave.settings.textSize, 'md')
assert.equal(parsedSave.settings.accountSync, false)
assert.deepEqual(parsedSave.majorsStudied, ['major-00', 'major-21'])
assert.equal('injected' in parsedSave, false)
assert.equal(
  parseTarotAccountSave(JSON.stringify(parsedSave)).deck,
  'kind-robots',
)
assert.throws(() => parseTarotAccountSave([]))
assert.throws(() => parseTarotAccountSave('not json'))
const largest = parseTarotAccountSave({
  profiles: Array.from({ length: 40 }, (_, i) => ({
    ...goodProfile,
    id: `p-${i}`,
    name: 'x'.repeat(60),
    timeZone: 'y'.repeat(64),
  })),
})
assert.ok(
  JSON.stringify(largest).length < TAROT_SAVE_MAX_BYTES,
  'the field caps keep every valid save under the byte limit',
)
assert.equal(
  parseTarotAccountSave({ profiles: Array(30).fill(goodProfile) }).profiles
    .length,
  TAROT_MAX_PROFILES,
)
assert.equal(DEFAULT_TAROT_SETTINGS.accountSync, true)
assert.equal(sanitizeSettings({}).accountSync, true)
const olderSave = { ...emptyTarotSave(), savedAt: '2026-11-27T00:00:00.000Z' }
const newerSave = { ...emptyTarotSave(), savedAt: '2026-11-28T00:00:00.000Z' }
assert.equal(newerTarotSave(olderSave, newerSave), newerSave)
assert.equal(newerTarotSave(newerSave, olderSave), newerSave)
assert.equal(newerTarotSave(olderSave, olderSave), olderSave)

// --- Reader personalities: five tones, every major passage voiced ---
assert.deepEqual(
  ORACLE_READER_LIST.map((entry) => entry.id),
  [...ORACLE_READER_IDS],
)
const toneMajorIds = ORACLE_CARDS.filter((card) => card.arcana === 'major').map(
  (card) => card.id,
)
const toneTexts = new Set<string>()
for (const entry of ORACLE_READER_LIST) {
  assert.deepEqual(
    validateOracle(ORACLE_CARDS, entry.content),
    [],
    `${entry.id} content`,
  )
  assert.ok(entry.name && entry.title && entry.tagline && entry.intro)
  for (const position of ORACLE_SPREAD_IDS.flatMap(spreadPositionIds)) {
    for (const id of toneMajorIds) {
      const texts = entry.content.positionText[position]?.[id]
      assert.ok(
        texts?.upright && texts.reversed,
        `${entry.id}/${position}/${id}`,
      )
      for (const text of [texts.upright, texts.reversed]) {
        assert.ok(
          !toneTexts.has(text),
          `${entry.id} reuses another tone's text`,
        )
        toneTexts.add(text)
      }
    }
  }
}
assert.equal(toneTexts.size, ORACLE_READER_LIST.length * 9 * 22 * 2)
// The same seed draws the same cards in every tone; only the words change.
const toneSeed = 'reader-tone-check'
const [kindRead, ...otherReads] = ORACLE_READER_LIST.map((entry) =>
  buildReading(ORACLE_CARDS, entry.content, 'five', toneSeed),
)
for (const other of otherReads) {
  assert.deepEqual(
    other.cards.map((c) => [c.card.id, c.orientation, c.position.id]),
    kindRead!.cards.map((c) => [c.card.id, c.orientation, c.position.id]),
  )
  assert.notEqual(other.opening, kindRead!.opening)
}
// A minor card in a new tone uses that reader's own frame.
const minorFrame = readerFor('sprocket').content.positionFrames?.today
assert.ok(minorFrame?.includes('{card}'))
assert.equal(readerFor('nobody').id, 'kind')
assert.equal(sanitizeSettings({}).reader, 'kind')
assert.equal(sanitizeSettings({ reader: 'celestine' }).reader, 'celestine')
assert.equal(sanitizeSettings({ reader: 'bogus' }).reader, 'kind')
assert.equal(ORACLE_READER_LIST.length, 5)
for (const id of ['nocturne', 'cosmic-rebel'] as const) {
  const entry = readerFor(id)
  assert.equal(sanitizeSettings({ reader: id }).reader, id)
  assert.equal(
    parseTarotAccountSave({
      ...emptyTarotSave(),
      settings: { ...DEFAULT_TAROT_SETTINGS, reader: id },
    }).settings.reader,
    id,
  )
  assert.equal(Object.keys(entry.content.cardText ?? {}).length, 78)
  for (const card of ORACLE_CARDS) {
    const voiced = entry.content.cardText?.[card.id]
    assert.ok(voiced?.upright && voiced.reversed && voiced.prompt)
    assert.notEqual(voiced.upright, card.upright)
    assert.notEqual(voiced.reversed, card.reversed)
  }
}

// --- Per-reader minor arcana (t-019): every tone voices all 56 minors ---
const minorIds = ORACLE_CARDS.filter((card) => card.arcana !== 'major').map(
  (card) => card.id,
)
for (const entry of ORACLE_READER_LIST.filter((r) => r.id !== 'kind')) {
  for (const id of minorIds) {
    const text = entry.content.cardText?.[id]
    assert.ok(
      text?.upright && text.reversed && text.prompt?.endsWith('?'),
      `${entry.id} minor ${id}`,
    )
  }
}
{
  // A drawn minor reads in the chosen reader's own words and question.
  const sprocket = readerFor('sprocket').content
  const minor = ORACLE_CARDS.find((card) => card.id === minorIds[0])!
  const read = buildReading([minor], sprocket, 'one', 'minor-voice')
  const drawn = read.cards[0]!
  assert.equal(drawn.card.id, minor.id)
  assert.ok(
    read.passages[0]!.endsWith(
      sprocket.cardText![minor.id]![drawn.orientation]!,
    ),
  )
  assert.ok(read.closing.endsWith(sprocket.cardText![minor.id]!.prompt!))
}

// --- Per-reader major questions (t-019): each tone asks its own 22 ---
{
  const majors = ORACLE_CARDS.filter((card) => card.arcana === 'major')
  assert.equal(majors.length, 22)
  const seen = new Set(majors.map((card) => card.prompt))
  for (const entry of ORACLE_READER_LIST.filter((r) => r.id !== 'kind')) {
    for (const card of majors) {
      const prompt = entry.content.cardText?.[card.id]?.prompt ?? ''
      assert.ok(prompt.endsWith('?'), `${entry.id} major ${card.id}`)
      assert.ok(!seen.has(prompt), `${entry.id} major ${card.id} repeats`)
      seen.add(prompt)
    }
  }
}

// --- Reading journal (t-021): replay a kept reading exactly ---
{
  const content = readerFor('celestine').content
  const kept = buildReading(ORACLE_CARDS, content, 'five', 'journal-seed')
  const entry = sanitizeJournal([
    {
      id: 'j1',
      keptAt: '2026-11-29T01:00:00Z',
      title: 'The Heart of It',
      spread: 'five',
      seed: 'journal-seed',
      reader: 'celestine',
      deck: 'kind-robots',
      profile: 'Silas',
      cards: journalCards(kept.cards),
    },
  ])[0]!
  const cards = journalDraw(entry, (id) => ORACLE_CARD_BY_ID[id])
  assert.ok(cards)
  assert.equal(
    composeReading(cards, content, entry.spread, entry.seed).text,
    kept.text,
  )
  assert.equal(
    journalDraw(
      { ...entry, cards: [['no-such-card', 'u'], ...entry.cards.slice(1)] },
      (id) => ORACLE_CARD_BY_ID[id],
    ),
    null,
  )
  // Untrusted input: wrong card count, bad spread, duplicates and junk drop out.
  const junk = sanitizeJournal([
    entry,
    { ...entry },
    { ...entry, id: 'j2', cards: entry.cards.slice(0, 2) },
    { ...entry, id: 'j3', spread: 'seven' },
    { ...entry, id: 'j4', reader: 'nobody' },
    'nope',
    null,
  ])
  assert.deepEqual(
    junk.map((e) => e.id),
    ['j1', 'j4'],
  )
  assert.equal(junk[1]!.reader, 'kind')
  const many = Array.from({ length: TAROT_JOURNAL_MAX + 5 }, (_, i) => ({
    ...entry,
    id: `m${i}`,
    keptAt: new Date(Date.UTC(2026, 10, 1, 0, i)).toISOString(),
  }))
  const capped = sanitizeJournal(many)
  assert.equal(capped.length, TAROT_JOURNAL_MAX)
  assert.equal(capped[0]!.id, `m${TAROT_JOURNAL_MAX + 4}`)
  // Saves round-trip the journal, older saves load with none, and a full
  // journal still fits the account save budget.
  const withJournal = parseTarotAccountSave({
    ...emptyTarotSave(),
    journal: many,
  })
  assert.equal(withJournal.journal.length, TAROT_JOURNAL_MAX)
  const legacy = { ...emptyTarotSave() } as Record<string, unknown>
  delete legacy.journal
  assert.deepEqual(parseTarotAccountSave(legacy).journal, [])
}

// --- Store regression: writeLocal must never call touch (touch calls writeLocal).
// kind_robots#6044 shipped `touch()` inside writeLocal, an infinite recursion on
// every save that also skipped the deck, timestamp and account push.
{
  const storeSource = readFileSync(
    new URL('../../stores/tarotReaderStore.ts', import.meta.url),
    'utf8',
  )
  const body = /function writeLocal\(\) \{([\s\S]*?)\n {2}\}/.exec(
    storeSource,
  )?.[1]
  assert.ok(body, 'writeLocal found')
  assert.ok(!/\btouch\(/.test(body), 'writeLocal must not call touch()')
  for (const key of [
    'PROFILES_KEY',
    'ACTIVE_PROFILE_KEY',
    'SETTINGS_KEY',
    'PROGRESS_KEY',
    'DECK_KEY',
    'SAVED_AT_KEY',
  ])
    assert.ok(body.includes(key), `writeLocal writes ${key}`)
}

// --- SuperKate ages theme: a different age on every card, age-appropriate words ---
{
  const ages = Object.values(SUPERKATE_AGES)
  assert.equal(ages.length, 78)
  assert.equal(
    new Set(ages).size,
    78,
    'every SuperKate card is a different age',
  )
  assert.ok(SUPERKATE_AGES['major-00']! < SUPERKATE_AGES['major-21']!)
  for (const card of seedTarotCards('superkate')) {
    const age = SUPERKATE_AGES[card.key]!
    assert.ok(card.prompt.startsWith(superkateFigure(card)), card.key)
    if (age < 20) assert.ok(!/zaftig|curvy|hips/i.test(card.prompt), card.key)
  }
}

// --- Zuzu deck cast: the world of Zuzu, not a koala parade ---
{
  const cards = seedTarotCards('zuzu')
  assert.equal(cards.length, 78)
  const cast = new Set(cards.map((card) => ZUZU_CARD_CAST[card.key]))
  assert.ok(cast.size >= 8, 'at least eight cast entries appear')
  const koala = cards.filter((card) => card.prompt.startsWith('zuzukoala'))
  assert.ok(koala.length <= 14, `Zuzu leads ${koala.length} cards`)
  for (const card of cards) {
    assert.equal(card.loras, zuzuCardLoras(card), card.key)
    const ids = parseLoraLines(card.loras).map((lora) =>
      'resourceId' in lora ? lora.resourceId : 0,
    )
    // Zuzu (4593) and the abbess (4595) fuse with any second LoRA.
    if (ids.includes(4593) || ids.includes(4595))
      assert.equal(ids.length, 1, card.key)
  }
  assert.equal(currentSeedLoras('zuzu', 'major-09'), '#4593:1')
  assert.equal(currentSeedLoras('zuzu', 'major-06'), '#4583:0.6\n#4588:0.6')
  assert.equal(currentSeedLoras('superkate', 'major-00'), '')
  // The single-koala prompts stored before the cast still upgrade.
  const prior = priorSeedPrompts('zuzu', 'major-06')
  assert.ok(
    prior.some((text) =>
      text.startsWith('zuzukoala, Zuzu the wandering koala ronin, chubby'),
    ),
  )
  assert.ok(!prior.includes(currentSeedPrompt('zuzu', 'major-06')!))
  // 2026-11-30: names drew lettering and side cast came out human.
  for (const card of cards) {
    assert.ok(!/\b(Ling|Bao|Hollow Bell)\b/.test(card.prompt), card.key)
  }
  for (const key of ['major-01', 'queen-of-swords', 'major-05'])
    assert.ok(currentSeedPrompt('zuzu', key)!.includes('anthro'), key)
  assert.ok(
    priorSeedPrompts('zuzu', 'major-01').some((text) =>
      text.includes('around the town of Hollow Bell'),
    ),
  )
}

// --- Reader portraits (t-018): each reader shows its generated portrait ---
for (const entry of ORACLE_READER_LIST) {
  assert.match(entry.portrait.src, /^\/images\/generated\/.+\.webp$/, entry.id)
  assert.ok(entry.portrait.alt.length > 20, entry.id)
}
assert.equal(
  new Set(ORACLE_READER_LIST.map((entry) => entry.portrait.src)).size,
  ORACLE_READER_LIST.length,
)

// --- Interface art (t-018): a hero and a painted header for every view ---
{
  const views = [
    'readings',
    'horoscope',
    'chart',
    'deck',
    'collection',
    'circle',
    'journal',
    'achievements',
    'settings',
  ] as const
  const art = [TAROT_HERO, ...views.map((id) => TAROT_VIEW_ART[id])]
  for (const entry of art) {
    assert.match(entry.src, /^\/images\/generated\/.+\.webp$/)
    assert.ok(entry.alt.length > 30, entry.src)
    assert.doesNotMatch(entry.alt, /\bcards?\b/i, entry.src)
  }
  assert.deepEqual(Object.keys(TAROT_VIEW_ART).sort(), [...views].sort())
  assert.equal(
    new Set(views.slice(0, 7).map((id) => TAROT_VIEW_ART[id].src)).size,
    7,
  )
  assert.equal(DEFAULT_TAROT_SETTINGS.sceneArt, true)
  assert.equal(sanitizeSettings({ sceneArt: false }).sceneArt, false)
  assert.equal(sanitizeSettings({ sceneArt: 'no' }).sceneArt, true)
}

// --- Playtest iteration: the navigation stays on one scrollable row ---
{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const tabs = page.match(
    /<div\s+class="([^"]+)"\s+role="tablist"\s+aria-label="Reader view"/,
  )
  const tabClass = tabs?.[1] ?? ''
  assert.ok(tabClass, 'reader view tablist')
  assert.doesNotMatch(tabClass, /\bflex-wrap\b/)
  assert.match(tabClass, /\bshrink-0\b/)
  assert.match(page, /tarot-navigation[^"\n]*overflow-x-auto/)
  assert.match(
    page,
    /<header-page-bar\s+:key="store.world.theme"\s+:console-theme="store.world.theme"\s+inline-landscape/,
  )
  assert.match(page, /aria-label="Reading presentation"/)
  assert.match(page, /tarot-scene[^"\n]*absolute inset-0/)
  assert.match(page, /tarot-reading-layout[^"\n]*grid-rows-\[minmax\(0,1fr\)\]/)
  const spread = readFileSync(
    new URL('../../components/tarot/tarot-spread-stage.vue', import.meta.url),
    'utf8',
  )
  assert.match(spread, /container-type: size/)
  assert.match(spread, /100cqh/)
  assert.match(spread, /overflow-y-auto/)
}

{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  assert.match(page, /data-testid="tarot-welcome-daily"/)
  assert.match(page, /data-testid="tarot-welcome-claim"/)
  assert.match(page, /data-testid="tarot-welcome-quests"/)
  assert.match(page, /collectibles.claimDaily\(TAROT_COLLECTION\)/)
  assert.match(page, /store.noteClaimed\(result.streak\)/)
  assert.match(page, /store.noteBacksUnlocked\(\)/)
  assert.match(page, /dailyPlayer\?\.claimedToday/)
  assert.match(page, /rewardDay.format\(new Date\(\)\) !== lastRewardDay/)
}

// --- t-018: generated thematic icons replace the glyph and emoji stand-ins ---
{
  const icons = [
    TAROT_STAR_MARK,
    ...Object.values(TAROT_COLLECTIBLE_ICONS).filter(
      (icon): icon is NonNullable<typeof icon> => Boolean(icon),
    ),
  ]
  for (const icon of icons) {
    assert.match(icon.src, /^\/images\/generated\/.+\.webp$/)
  }
  assert.deepEqual(Object.keys(TAROT_COLLECTIBLE_ICONS).sort(), [
    'currency',
    'mark',
    'pack',
    'packPass',
    'streak',
  ])
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  assert.doesNotMatch(page, /✦ KIND TAROT/)
  assert.match(page, /:icons="TAROT_COLLECTIBLE_ICONS"/)
}

{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const sanctuary = readFileSync(
    new URL('../../components/tarot/tarot-sanctuary.vue', import.meta.url),
    'utf8',
  )
  assert.match(page, /ref<ReaderView>\('welcome'\)/)
  assert.match(page, /<tarot-sanctuary/)
  for (const id of ['horoscope', 'deck', 'collection']) {
    assert.ok(sanctuary.includes(`id: '${id}'`), id)
  }
  assert.match(sanctuary, /TAROT_VIEW_ART\[room.id\].src/)
  assert.match(sanctuary, /store.setReader\(reader.id\)/)
  assert.match(sanctuary, /data-testid="tarot-welcome-deck"/)
  assert.match(sanctuary, /store.selectDeck\(/)
  assert.doesNotMatch(sanctuary, /id: '(readings|chart|journal|circle)'/)
  assert.doesNotMatch(page, /view === '(journal|circle)'/)
  assert.match(page, /data-testid="tarot-observatory-tabs"/)
  assert.match(page, /navigationView === entry.id/)
  assert.doesNotMatch(page, /Keep in journal/)
  assert.match(sanctuary, /reader.portrait.src/)
  assert.match(sanctuary, /Reflection, not prediction/)
}

{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const api = readFileSync(
    new URL('../../server/api/tarot/interface-art.get.ts', import.meta.url),
    'utf8',
  )
  const store = readFileSync(
    new URL('../../stores/tarotReaderStore.ts', import.meta.url),
    'utf8',
  )
  const manifest = readFileSync(
    new URL('../../utils/tarot/cosmicArt.ts', import.meta.url),
    'utf8',
  )
  assert.match(api, /getMediaViewerAccessContext\(event\)/)
  assert.match(api, /access.isAdmin \? \{\} : \{ isPublic: true \}/)
  assert.match(api, /isMature: false/)
  assert.match(api, /private, no-store/)
  assert.match(store, /response.success && response.data/)
  assert.match(store, /cosmicRequest/)
  assert.match(page, /store.loadCosmicArt\(\)/)
  assert.match(page, /Your Big Three/)
  assert.match(page, /moonArtKey/)
  assert.match(manifest, /'scenes-hero': 81205/)
  assert.match(manifest, /'ornaments-chart-backdrop': 81254/)
  assert.equal(Object.keys(TAROT_COSMIC_JOBS).length, 92)
  assert.equal(new Set(Object.values(TAROT_COSMIC_JOBS)).size, 92)
  assert.equal(TAROT_COSMIC_JOBS['readers-nocturne'], 81369)
  assert.equal(TAROT_COSMIC_JOBS['readers-cosmic-rebel'], 81370)
  for (const reader of ORACLE_READER_LIST) {
    assert.ok(TAROT_COSMIC_JOBS[`readers-${reader.id}`], reader.id)
  }
  assert.match(api, /prisma.artJob.findMany/)
  assert.match(api, /status: 'DONE'/)
  assert.match(api, /projectSlug: 'tarot-studio'/)
  assert.match(api, /imagesByJob.get\(id\)/)
}

{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const sanctuary = readFileSync(
    new URL('../../components/tarot/tarot-sanctuary.vue', import.meta.url),
    'utf8',
  )
  const admin = readFileSync(
    new URL('../../pages/admin/tarot.vue', import.meta.url),
    'utf8',
  )
  const review = readFileSync(
    new URL('../../components/tarot/tarot-cosmic-review.vue', import.meta.url),
    'utf8',
  )
  assert.match(page, /data-testid="tarot-spread-choices"/)
  assert.match(page, /aria-label="Your star map preview"/)
  assert.match(page, /store.natalChart/)
  assert.match(sanctuary, /sanctuary-hero-art[^"\n]*object-contain/)
  assert.match(sanctuary, /sanctuary-room-art relative min-h-0 flex-1/)
  assert.match(sanctuary, /sanctuary-room-caption shrink-0/)
  assert.doesNotMatch(
    sanctuary,
    /sanctuary-hero::before|sanctuary-room::before/,
  )
  assert.match(
    page,
    /store\.settings\.sceneArt\s*&&\s*sceneSrc\s*&&\s*view !== 'welcome'/,
  )
  assert.match(sanctuary, /sanctuary\[data-contrast='high'\]/)
  assert.match(admin, /<tarot-cosmic-review v-if="view === 'cosmic'"/)
  assert.match(review, /Object.entries\(TAROT_COSMIC_JOBS\)/)
  assert.match(review, /@load="mark\(asset.key, 'loaded'\)"/)
  assert.match(review, /@error="mark\(asset.key, 'failed'\)"/)
  assert.doesNotMatch(review, /\$fetch|localStorage/)
}

{
  const review = readFileSync(
    new URL('../../components/tarot/tarot-cosmic-review.vue', import.meta.url),
    'utf8',
  )
  assert.match(review, /await verifyAll\(run\)/)
  assert.match(review, /Array.from\(\{ length: 3 \}/)
  assert.match(review, /image.naturalWidth > 0 && image.naturalHeight > 0/)
  assert.match(review, /assets.length - available/)
  assert.match(review, /onBeforeUnmount/)
}

{
  const saved = parseTarotAccountSave({
    ...emptyTarotSave(),
    quests: {
      evergreen: {
        counts: { 'card-studied': 22, 'reading-kept': 4, unrelated: 99 },
        claimed: ['ever-arcana', 'ever-journal'],
      },
      stars: 2,
    },
  })
  assert.equal(saved.quests?.evergreen.counts['card-studied'], 22)
  assert.equal(saved.quests?.evergreen.counts['reading-kept'], undefined)
  assert.deepEqual(saved.quests?.evergreen.claimed, ['ever-arcana'])
  assert.equal(saved.quests?.evergreen.counts.unrelated, undefined)
  assert.equal(saved.quests?.stars, 2)
  assert.deepEqual(
    parseTarotAccountSave(JSON.stringify(saved)).quests,
    saved.quests,
  )
  assert.equal(parseTarotAccountSave({ version: 1 }).quests, null)
}

for (const card of TAROT_CATALOG) {
  const meaning = traditionalMeaning(card.oracleId)
  assert.equal(meaning?.title, card.title)
  assert.equal(kindTarotOriginalTitle('kind-robots', card.oracleId), card.title)
  assert.equal(kindTarotOriginalTitle('superkate', card.oracleId), '')
  assert.ok(meaning?.upright.length)
  assert.ok(meaning?.reversed.length)
}
assert.equal(traditionalMeaning('the-newly-woken')?.title, 'The Fool')
assert.equal(traditionalMeaning('keeper-of-cogs')?.title, 'Queen of Pentacles')
assert.equal(traditionalMeaning('not-a-card'), null)
assert.equal(kindTarotOriginalTitle('kind-robots', 'not-a-card'), '')
{
  const publicDecks = [{ slug: 'kind-robots' }, { slug: 'zuzu' }]
  const allDecks = [...publicDecks, { slug: 'superkate' }]
  assert.equal(resolveTarotDeckSlug(allDecks, null), 'superkate')
  assert.equal(resolveTarotDeckSlug(allDecks, 'kind-robots'), 'kind-robots')
  assert.equal(resolveTarotDeckSlug(allDecks, 'zuzu'), 'zuzu')
  assert.equal(resolveTarotDeckSlug(publicDecks, null), 'kind-robots')
  assert.equal(resolveTarotDeckSlug(publicDecks, 'superkate'), 'kind-robots')
  assert.equal(resolveTarotDeckSlug(allDecks, 'missing'), 'superkate')
  assert.equal(resolveTarotDeckSlug([], null), 'kind-robots')
}

{
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const sanctuary = readFileSync(
    new URL('../../components/tarot/tarot-sanctuary.vue', import.meta.url),
    'utf8',
  )
  const spread = readFileSync(
    new URL('../../components/tarot/tarot-spread-stage.vue', import.meta.url),
    'utf8',
  )
  assert.match(page, /data-testid="tarot-view-select"/)
  assert.match(page, /container-type: inline-size/)
  assert.match(sanctuary, /container-type: size/)
  assert.match(sanctuary, /grid-template-rows: minmax\(0, 1fr\) auto/)
  assert.doesNotMatch(page, /tarot-sanctuary class="kr-pane-scroll"/)
  assert.match(spread, /showModal\(\)/)
  assert.match(spread, /props.reading.passages\[selectedIndex.value\]/)
  assert.match(spread, /traditionalMeaning\(selected.value.card.id\)/)
  assert.match(spread, /aria-label="Close card details"/)
}

{
  assert.equal(sanitizeSettings({}).showReversedCards, true)
  assert.equal(
    sanitizeSettings({ showReversedCards: false }).showReversedCards,
    false,
  )
  assert.equal(
    sanitizeSettings({ showReversedCards: 'no' }).showReversedCards,
    true,
  )
  const save = emptyTarotSave()
  save.settings.showReversedCards = false
  assert.equal(
    parseTarotAccountSave(JSON.stringify(save)).settings.showReversedCards,
    false,
  )
  const stage = readFileSync(
    new URL('../../components/tarot/tarot-spread-stage.vue', import.meta.url),
    'utf8',
  )
  assert.match(stage, /store.settings.showReversedCards\s*&&/)
  assert.match(stage, /drawn.orientation === 'reversed'/)
  assert.match(stage, /· Reversed/)
  assert.match(stage, /button:hover :deep\(\.tarot-card-face.is-reversed\)/)
  assert.match(
    stage,
    /button:focus-visible :deep\(\.tarot-card-face.is-reversed\)/,
  )
  assert.doesNotMatch(stage, /:reversed="selected.orientation/)
}

{
  assert.deepEqual(Object.keys(TAROT_READER_WORLDS), [...ORACLE_READER_IDS])
  assert.equal(
    new Set(Object.values(TAROT_READER_WORLDS).map((world) => world.theme))
      .size,
    5,
  )
  const slots = [
    'scenes-hero',
    'scenes-readings',
    'scenes-horoscope',
    'scenes-chart',
    'scenes-deck',
    'scenes-collection',
    'scenes-journal',
    'scenes-circle',
    'ornaments-reading-mat',
    'ornaments-frame',
  ]
  let job = 83925
  for (const reader of ORACLE_READER_IDS.slice(1)) {
    for (const slot of slots) {
      const key = readerWorldArtKey(reader, slot)
      assert.equal(TAROT_COSMIC_JOBS[key], job++)
      assert.equal(
        readerWorldArtSrc({ [key]: '/test.webp' }, reader, slot),
        '/test.webp',
      )
    }
    assert.equal(
      readerWorldArtSrc(
        {},
        reader,
        'scenes-hero',
        '/kind.webp',
        '/portrait.webp',
      ),
      '/portrait.webp',
    )
    assert.equal(
      readerWorldArtSrc({}, reader, 'scenes-chart', '/kind.webp'),
      '',
    )
    assert.equal(
      readerWorldArtKey(reader, 'spreads-daily'),
      `${reader}-scenes-readings`,
    )
  }
  assert.equal(job, 83965)
  assert.equal(
    readerWorldArtSrc({}, 'kind', 'scenes-hero', '/kind.webp'),
    '/kind.webp',
  )
  const page = readFileSync(
    new URL('../../pages/play/tarot.vue', import.meta.url),
    'utf8',
  )
  const sanctuary = readFileSync(
    new URL('../../components/tarot/tarot-sanctuary.vue', import.meta.url),
    'utf8',
  )
  const css = readFileSync(
    new URL('../../assets/css/tailwind.css', import.meta.url),
    'utf8',
  )
  for (const reader of ORACLE_READER_IDS.slice(1)) {
    assert.ok(sanctuary.includes(`data-reader-world='${reader}'`))
    assert.ok(page.includes(`data-reader-world='${reader}'`))
    assert.ok(css.includes(`name: '${TAROT_READER_WORLDS[reader].theme}'`))
  }
}

{
  const date = '2026-12-15'
  const daily = (account: number | null, visitor: string, day = date) =>
    dailyTarotSeed(day, account, visitor, null, 'daily')
  assert.equal(daily(null, 'visitor1'), daily(null, 'visitor1'))
  assert.notEqual(daily(null, 'visitor1'), daily(null, 'visitor2'))
  assert.notEqual(
    daily(null, 'visitor1'),
    daily(null, 'visitor1', '2026-12-16'),
  )
  assert.equal(daily(123, 'visitor1'), daily(123, 'visitor2'))
  assert.notEqual(daily(123, 'visitor1'), daily(124, 'visitor1'))
  assert.notEqual(daily(123, 'visitor1'), daily(null, 'visitor1'))
  assert.notEqual(
    dailyTarotSeed(date, 123, 'visitor1', 'profile-a', 'daily'),
    dailyTarotSeed(date, 123, 'visitor1', 'profile-b', 'daily'),
  )
  assert.notEqual(
    daily(123, 'visitor1'),
    dailyTarotSeed(date, 123, 'visitor1', null, 'path'),
  )
  const draws = Array.from({ length: 100 }, (_, i) =>
    buildReading(ORACLE_CARDS, ORACLE_CONTENT, 'one', daily(null, String(i))),
  )
  assert.ok(new Set(draws.map((draw) => draw.cards[0]?.card.id)).size > 30)
  assert.deepEqual(
    new Set(draws.map((draw) => draw.cards[0]?.orientation)),
    new Set(['upright', 'reversed']),
  )
  const sample = draws[0]!.cards[0]!
  for (const reader of ORACLE_READER_LIST) {
    const upright = { ...sample, orientation: 'upright' as const }
    const reversed = { ...sample, orientation: 'reversed' as const }
    assert.notEqual(
      passageFor(reader.content, upright),
      passageFor(reader.content, reversed),
    )
  }
  const store = readFileSync(
    new URL('../../stores/tarotReaderStore.ts', import.meta.url),
    'utf8',
  )
  assert.match(store, /writeStorage\(VISITOR_SEED_KEY, visitorSeed.value\)/)
  assert.match(store, /userStore.authenticatedUserId/)
  assert.match(store, /localDateKey\(next\) !== localDateKey\(now.value\)/)
}

console.log('verifyTarotReader: ok')
