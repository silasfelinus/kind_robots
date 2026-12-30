import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import {
  ATLAS_EVENTS,
  ATLAS_LAYERS,
  ATLAS_PROTOTYPE_EVENTS,
} from '../utils/timelineOfEverything/events'
import {
  ATLAS_MAPS,
  RELIEF_FILE,
  mapFor,
  mapCaption,
} from '../utils/timelineOfEverything/maps'
import {
  EQUAL_EARTH_HALF_WIDTH,
  equalEarth,
  equalEarthInverse,
  mapCenterY,
  greatCircle,
  projectPoint,
  spreadPins,
} from '../utils/timelineOfEverything/projection'
import {
  tourEvents,
  tourLength,
  tourShots,
  TOURS,
} from '../utils/timelineOfEverything/tour'
import {
  BIG_BANG,
  CHAPTERS,
  PRESENT,
  bce,
  chapterAt,
  formatMoment,
  momentAtOverview,
  overviewFraction,
  parseAtlasMoment,
  spanAround,
  ticksFor,
  yearsAgo,
} from '../utils/timelineOfEverything/time'

import {
  FAKE_EVENTS,
  atlasEventName,
  withFakeEvents,
} from '../utils/timelineOfEverything/fakeNews'
import {
  ATLAS_REGIONS,
  atlasKinds,
  atlasLinkQuery,
  countFilters,
  filterAtlasEvents,
  noFilters,
  readAtlasLink,
  searchAtlasEvents,
  type AtlasFilters,
} from '../utils/timelineOfEverything/filters'
import {
  atlasMapPoint,
  LEGACY_EVENT_IDS,
  migrateAtlasBookmarks,
  commonsPicture,
  neighboringAtlasEvent,
  nearestAtlasEvent,
} from '../utils/timelineOfEverything/eventAdapter'

const close = (a: number, b: number, within = 1e-6) =>
  assert.ok(Math.abs(a - b) <= within, `${a} is not close to ${b}`)

test('there is no year zero on the labels', () => {
  assert.deepEqual(formatMoment(bce(1)), { value: '1', unit: 'BCE' })
  assert.deepEqual(formatMoment(1), { value: '1', unit: 'CE' })
  assert.equal(formatMoment(bce(3000)).value, '3000')
  assert.deepEqual(formatMoment(yearsAgo(66e6)), {
    value: '66',
    unit: 'million years ago',
  })
})

test('the ten chapters cover all of time with no gap', () => {
  assert.equal(CHAPTERS[0]!.from, BIG_BANG)
  assert.equal(CHAPTERS.at(-1)!.to, PRESENT)
  CHAPTERS.slice(1).forEach((chapter, index) =>
    assert.equal(chapter.from, CHAPTERS[index]!.to),
  )
  assert.equal(chapterAt(yearsAgo(100e6)).id, 'mesozoic')
})

test('the overview strip goes there and back', () => {
  assert.equal(overviewFraction(BIG_BANG), 0)
  assert.equal(overviewFraction(PRESENT), 1)
  for (const fraction of [0.03, 0.21, 0.5, 0.77, 0.99])
    close(overviewFraction(momentAtOverview(fraction)), fraction, 1e-4)
})

test('ruler ticks stay inside the window and round to whole labels', () => {
  const labels = ticksFor(628, 1800, 6).map((tick) => tick.label)
  assert.ok(labels.includes('200 BCE'))
  assert.ok(labels.includes('1000 CE'))
  for (const [center, span] of [
    [BIG_BANG, 1e9],
    [yearsAgo(252e6), 4e8],
    [yearsAgo(22_000), 45_000],
    [1977, 200],
  ] as const)
    for (const tick of ticksFor(center, span)) {
      assert.ok(Math.abs(tick.offset) <= 0.5)
      assert.ok(tick.moment >= BIG_BANG && tick.moment <= PRESENT)
    }
})

test('choosing an event leaves its nearest neighbour in view', () => {
  const moments = ATLAS_EVENTS.map((event) => event.moment)
  moments.forEach((moment, index) => {
    const span = spanAround(moments, index)
    const gaps = moments
      .filter((_, other) => other !== index)
      .map((other) => Math.abs(other - moment))
    assert.ok(Math.min(...gaps) <= span / 2)
  })
})

test('Equal Earth inverts, and keeps equal areas equal', () => {
  for (const [lon, lat] of [
    [0, 0],
    [120, 45],
    [-170, -72],
    [30, 88],
  ] as const) {
    const back = equalEarthInverse(...equalEarth(lon, lat))!
    close(back[0], lon, 1e-6)
    close(back[1], lat, 1e-6)
  }
  close(equalEarth(180, 0)[0], EQUAL_EARTH_HALF_WIDTH, 1e-3)
  const cell = (lat: number) => {
    const half = 0.05
    const height = equalEarth(0, lat + half)[1] - equalEarth(0, lat - half)[1]
    const width = equalEarth(half, lat)[0] - equalEarth(-half, lat)[0]
    return (height * width) / Math.cos((lat * Math.PI) / 180)
  }
  close(cell(0) / cell(65), 1, 1e-3)
  assert.equal(equalEarthInverse(3, 0), null)
})

test('south-up turns the map half way round, and the far side hides', () => {
  const view = {
    projection: 'equal-earth',
    lon: 150,
    lat: 0,
    southUp: false,
  } as const
  const north = projectPoint(view, 1000, 500, 151, -34)
  const south = projectPoint({ ...view, southUp: true }, 1000, 500, 151, -34)
  close(north.x + south.x, 1000)
  close(north.y + south.y, 500)
  const globe = { ...view, projection: 'globe' } as const
  assert.equal(projectPoint(globe, 400, 400, 150, 0).visible, true)
  assert.equal(projectPoint(globe, 400, 400, -30, 0).visible, false)
  assert.equal(greatCircle([178, -17.8], [-175.2, -21.2]).length, 25)
})

test('no map is drawn for times that have none, and every map file exists', () => {
  assert.equal(mapFor(yearsAgo(4.5e9)), null)
  assert.equal(mapFor(yearsAgo(600e6)), null)
  assert.equal(mapFor(yearsAgo(252e6))?.id, '252ma')
  assert.equal(mapFor(yearsAgo(22_000))?.id, 'ice-age')
  assert.equal(mapFor(1324)?.id, 'today')
  for (const file of [RELIEF_FILE, ...ATLAS_MAPS.map((map) => map.file)])
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file)
})

test('every prototype event is sourced, dated in order and placed honestly', () => {
  const ids = new Set(ATLAS_PROTOTYPE_EVENTS.map((event) => event.id))
  assert.equal(ids.size, ATLAS_PROTOTYPE_EVENTS.length)
  ATLAS_PROTOTYPE_EVENTS.forEach((event, index) => {
    assert.match(event.source?.url ?? '', /^https:\/\//, event.id)
    assert.ok(ATLAS_LAYERS.some((layer) => layer.id === event.layer))
    if (index)
      assert.ok(event.moment > ATLAS_PROTOTYPE_EVENTS[index - 1]!.moment)
    if (event.until) assert.ok(event.until > event.moment, event.id)
    assert.equal(Boolean(event.at), Boolean(mapFor(event.moment)), event.id)
    assert.equal(Boolean(event.scene), !mapFor(event.moment), event.id)
    assert.ok(event.text.length <= 170, `${event.id}: ${event.text.length}`)
  })
})

test('every atlas event is a record checked against Wikipedia', () => {
  assert.ok(ATLAS_EVENTS.every((event) => event.record))
  assert.ok(ATLAS_EVENTS.length >= 5000)
  assert.equal(
    new Set(ATLAS_EVENTS.map((event) => event.id)).size,
    ATLAS_EVENTS.length,
  )
  assert.equal(ATLAS_EVENTS[0]?.id, 'toe-big-bang')
  assert.ok(ATLAS_EVENTS.every((event) => event.reviewLabel))
  assert.ok(
    ATLAS_EVENTS.every((event) =>
      event.moreInfo?.startsWith('https://en.wikipedia.org/wiki/'),
    ),
  )
  assert.ok(ATLAS_EVENTS.every((event) => (event.dispute?.length ?? 0) <= 110))
  assert.ok(
    ATLAS_EVENTS.every(
      (event, index) =>
        !index || event.moment >= ATLAS_EVENTS[index - 1]!.moment,
    ),
  )
  const moon = ATLAS_EVENTS.find((event) => event.id === 'toe-apollo-11')!
  assert.equal(moon.scene, true)
  assert.equal(moon.at, undefined)
  assert.equal(moon.record?.place.body, 'moon')
  assert.equal(
    ATLAS_EVENTS.find((event) => event.id === 'toe-chicxulub')?.at,
    undefined,
  )
  const layer = (id: string) =>
    ATLAS_EVENTS.find((event) => event.id === id)?.layer
  assert.equal(layer('toe-jupiter'), 'cosmos')
  assert.equal(layer('toe-philae-spacecraft'), 'cosmos')
  assert.equal(layer('toe-moon'), 'earth')
  for (const { id, record } of ATLAS_EVENTS)
    if (record!.regions.some((region) => /Asia$/.test(region)))
      assert.ok(record!.regions.includes('Asia'), id)
  const caral = ATLAS_EVENTS.find((event) => event.id === 'toe-caral')!
  assert.ok(caral.at)
  assert.ok(caral.record?.sources.length)
  assert.equal(caral.record?.review.needsDecision, false)
  assert.deepEqual(migrateAtlasBookmarks(['caral', 'toe-caral', 'curie']), [
    'toe-caral',
    'toe-marie-curie',
  ])
})

test('events that told the same moment twice open the one that stayed', () => {
  const ids = new Set(ATLAS_EVENTS.map((event) => event.id))
  for (const [old, kept] of Object.entries(LEGACY_EVENT_IDS)) {
    assert.ok(!ids.has(old), old)
    assert.ok(ids.has(kept), kept)
  }
})

test('every current country has a founding event, and live disputes take no side', () => {
  const tagged = (tag: string) =>
    ATLAS_EVENTS.filter((event) => event.record!.categories.includes(tag))
  const countries = tagged('country formation')
  assert.equal(countries.length, 207)
  assert.equal(tagged('border change').length, 100)
  for (const event of [...countries, ...tagged('border change')]) {
    assert.equal(event.layer, 'society', event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(event.record!.sources.length, event.id)
    assert.ok(event.at, event.id)
  }
  for (const id of ['kosovo', 'taiwan', 'palestine', 'israel', 'somaliland']) {
    const event = countries.find((entry) => entry.id === `toe-${id}-formed`)
    assert.equal(event?.certainty, 'contested', id)
    assert.ok(event?.dispute, id)
  }
})

test('people events sit on one layer, on the map, with a source and an honest date', () => {
  const people = ATLAS_EVENTS.filter((event) => event.layer === 'birth')
  assert.ok(people.length >= 780)
  for (const event of people) {
    const { time, sources } = event.record!
    assert.ok(event.at, event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(sources[0]!.revision, event.id)
    if (time.confidence === 'debated') assert.ok(event.dispute, event.id)
  }
})

test('animal events sit on the life layer, with a source and an honest range', () => {
  const tagged = (tag: string) =>
    ATLAS_EVENTS.filter(({ record }) =>
      ['animals', tag].every((entry) => record!.categories.includes(entry)),
    )
  const animals = tagged('animals')
  assert.ok(animals.length >= 233)
  assert.ok(tagged('domestication').length >= 23)
  assert.ok(tagged('extinction').length >= 55)
  for (const event of animals) {
    const { time, place, sources } = event.record!
    assert.equal(event.layer, 'life', event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(sources[0]!.revision, event.id)
    if (time.confidence === 'debated') assert.ok(event.dispute, event.id)
    if (time.start < yearsAgo(5_000_000) && place.kind === 'region') {
      assert.ok(place.needsPlateReconstruction, event.id)
      assert.equal(event.at, undefined, event.id)
    }
  }
})

test('discoveries sit on the ideas layer, with a source and any rival claim', () => {
  const discoveries = ATLAS_EVENTS.filter(
    ({ layer, record }) =>
      layer === 'idea' && record!.categories[0] === 'discovery',
  )
  assert.ok(discoveries.length >= 278)
  for (const event of discoveries) {
    const { time, sources } = event.record!
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(sources[0]!.revision, event.id)
    if (time.confidence === 'debated') assert.ok(event.dispute, event.id)
  }
  for (const id of ['invention-of-the-telephone', 'invention-of-radio']) {
    assert.ok(
      discoveries.find((event) => event.id === `toe-${id}`)?.dispute,
      id,
    )
  }
  const lander = ATLAS_EVENTS.find((event) => event.id === 'toe-luna-9')!
  assert.equal(lander.layer, 'cosmos')
  assert.equal(lander.record?.place.body, 'moon')
  assert.equal(lander.at, undefined)
})

test('cultural events have a layer of their own, with a source and any open question', () => {
  const culture = ATLAS_EVENTS.filter((event) => event.layer === 'culture')
  assert.ok(culture.length >= 323)
  for (const event of culture) {
    const { time, sources, categories } = event.record!
    assert.equal(categories[0], 'culture', event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(sources[0]!.revision, event.id)
    if (time.confidence === 'debated') assert.ok(event.dispute, event.id)
  }
  for (const id of ['chauvet-cave', 'dome-of-the-rock', 'potala-palace'])
    assert.ok(culture.find((event) => event.id === `toe-${id}`)?.dispute, id)
  const jikji = ATLAS_EVENTS.find((event) => event.id === 'toe-jikji')
  assert.equal(jikji?.layer, 'idea')
})

test('wars and disasters keep their own layers, a level tone and any open question', () => {
  const tagged = (tag: string) =>
    ATLAS_EVENTS.filter(({ record }) => record!.categories.includes(tag))
  const wars = tagged('conflict')
  const disasters = tagged('disaster')
  assert.ok(wars.length >= 351)
  assert.ok(disasters.length >= 172)
  for (const event of [...wars, ...disasters]) {
    const { time, sources, tone } = event.record!
    assert.equal(
      event.layer,
      wars.includes(event) ? 'war' : 'catastrophe',
      event.id,
    )
    assert.notEqual(tone, 'dry', event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(sources[0]!.revision, event.id)
    if (time.confidence === 'debated') assert.ok(event.dispute, event.id)
  }
  for (const id of ['gaza-war', 'russo-ukrainian-war', 'kadesh']) {
    const event = wars.find((entry) => entry.id.includes(id))
    assert.ok(event?.dispute, id)
  }
})

test('a Gregorian date before 1582 keeps the original it was converted from', () => {
  for (const { id, record } of ATLAS_EVENTS)
    if (record!.time.start < 1582 && record!.time.isoGregorian)
      assert.ok(record!.time.original?.julian, id)
})

test('stepping forward visits every event once, shared dates included', () => {
  const seen = new Set<string>()
  let at: (typeof ATLAS_EVENTS)[number] | null = ATLAS_EVENTS[0]!
  while (at) {
    seen.add(at.id)
    at = neighboringAtlasEvent(ATLAS_EVENTS, at.id, at.moment, 1)
  }
  assert.equal(seen.size, ATLAS_EVENTS.length)
})

test('crowded pins thin out and the chosen one always stays', () => {
  const pin = (x: number, selected = false) => ({ x, y: 0, selected })
  assert.deepEqual(
    spreadPins([pin(0), pin(5, true), pin(40)], 16).map((kept) => [
      kept.x,
      kept.more,
    ]),
    [
      [5, 1],
      [40, 0],
    ],
  )
})

test('unrotated ancient evidence is not drawn on a palaeogeographic map', () => {
  const record = ATLAS_EVENTS.find(
    (event) => event.id === 'toe-chicxulub',
  )!.record!
  assert.equal(atlasMapPoint(record), undefined)
  const point = ATLAS_EVENTS.find((event) => event.id === 'toe-white-sands')!
  assert.ok(point.at)
  assert.ok(point.locationHint)
})

test('date jumps respect BCE, BP, civil dates and the absolute bounds', () => {
  assert.equal(parseAtlasMoment('3000 BCE'), bce(3000))
  assert.equal(parseAtlasMoment('66 million years ago'), yearsAgo(66e6))
  assert.equal(parseAtlasMoment('1950 BP'), 0)
  assert.equal(parseAtlasMoment('2023-01-01'), 2023)
  assert.equal(parseAtlasMoment('2023-02-29'), null)
  assert.equal(parseAtlasMoment('0 CE'), null)
  assert.equal(parseAtlasMoment('100 billion years ago'), null)
  assert.equal(parseAtlasMoment('9000 CE'), null)
  assert.equal(chapterAt(CHAPTERS[1]!.from).id, CHAPTERS[1]!.id)
  assert.ok(PRESENT >= new Date().getUTCFullYear())
})

test('event navigation handles equal dates and exact search jumps', () => {
  const first = ATLAS_EVENTS[0]!
  const second = { ...first, id: 'same-date' }
  const third = ATLAS_EVENTS[1]!
  const events = [first, second, third]
  assert.equal(
    neighboringAtlasEvent(events, first.id, first.moment, 1)?.id,
    second.id,
  )
  assert.equal(
    neighboringAtlasEvent(events, second.id, second.moment, -1)?.id,
    first.id,
  )
  assert.equal(
    neighboringAtlasEvent(events, null, first.moment, 1)?.id,
    first.id,
  )
  assert.equal(nearestAtlasEvent(events, third.moment + 1, 2)?.id, third.id)
  assert.equal(nearestAtlasEvent(events, third.moment + 100, 2), null)
})

test('map zoom preserves the projection and hides offscreen pins', () => {
  const view = {
    projection: 'equal-earth' as const,
    lon: 0,
    lat: 45,
    southUp: false,
  }
  const plain = projectPoint(view, 1000, 500, 50, 0)
  const zoomed = projectPoint({ ...view, zoom: 2 }, 1000, 500, 50, 0)
  close(zoomed.x - 500, (plain.x - 500) * 2)
  assert.ok(mapCenterY({ ...view, zoom: 2 }) > 0)
  assert.equal(
    projectPoint({ ...view, zoom: 4 }, 1000, 500, 170, 0).visible,
    false,
  )
})

test('deep-time extension preserves prototype bookmarks without misleading pins', () => {
  const canonical = [
    'toe-recombination',
    'toe-dresser-stromatolites',
    'toe-chengjiang-fauna',
  ]
  assert.deepEqual(
    migrateAtlasBookmarks(['first-light', 'stromatolites', 'chengjiang']),
    canonical,
  )
  for (const id of canonical) {
    const event = ATLAS_EVENTS.find((item) => item.id === id)!
    assert.ok(event.record)
    assert.ok(event.image)
    assert.equal(event.at, undefined)
  }
  assert.ok(
    !ATLAS_EVENTS.some((event) =>
      ['first-light', 'stromatolites', 'chengjiang'].includes(event.id),
    ),
  )
  assert.ok(ATLAS_EVENTS.find((event) => event.id === 'toe-antarctic-ice'))
  assert.ok(
    ATLAS_EVENTS.find((event) => event.id === 'toe-ordovician-extinction'),
  )
})

test('historical states and Indigenous histories sit on the society layer', () => {
  const added = ATLAS_EVENTS.filter(({ record }) =>
    ['historical state', 'Indigenous history'].includes(record!.categories[1]!),
  )
  assert.ok(added.length >= 1320)
  for (const event of added) {
    assert.equal(event.layer, 'society', event.id)
    assert.ok(event.text.length <= 170, event.id)
    assert.ok(event.record!.sources[0]!.revision, event.id)
    if (event.record!.time.confidence === 'debated')
      assert.ok(event.dispute, event.id)
  }
})

test('the four archival pictures resolve to bounded WebPs with matching attribution', () => {
  for (const slug of [
    'brahmagupta-zero',
    'lapita',
    'last-smallpox',
    'marie-curie',
  ]) {
    const event = ATLAS_EVENTS.find(({ id }) => id === `toe-${slug}`)
    assert.ok(event?.picture, slug)
    const path = `/timeline-of-everything/archive/${slug}.webp`
    assert.equal(event.image, path)
    assert.equal(event.thumb, path)
    assert.equal(event.alt, event.picture.alt)
    assert.ok(event.picture.page?.startsWith('https://'))
    assert.ok(event.picture.license && event.picture.licenseUrl)
    const media = readFileSync(new URL(`../public${path}`, import.meta.url))
    assert.ok(media.byteLength < 100_000)
    assert.equal(media.toString('ascii', 0, 4), 'RIFF')
    assert.equal(media.toString('ascii', 8, 12), 'WEBP')
  }
})

test('sourced pictures carry credit, license and what they show', () => {
  const sourced = ATLAS_EVENTS.filter((event) => event.picture)
  assert.ok(sourced.length >= 4900)
  for (const event of sourced) {
    const { credit, license, licenseUrl, shows } = event.picture!
    assert.ok(credit && license && shows && event.alt, event.id)
    assert.ok(license === 'Public domain' || licenseUrl, event.id)
    assert.doesNotMatch(`${credit}${event.alt}${shows}`, /[<>]/, event.id)
    if (event.picture!.localPreview) continue
    assert.equal(event.image, commonsPicture(event.record!, 960))
    assert.match(
      event.thumb!,
      /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/[^?#\s]+\?width=250$/,
    )
  }
  for (const [category, least] of [
    ['culture', 323],
    ['people', 370],
    ['animals', 225],
    ['discovery', 265],
    ['conflict', 200],
    ['disaster', 160],
    ['states', 1520],
    ['migration', 165],
  ] as const) {
    const pictured = sourced.filter(
      (event) => event.record?.categories[0] === category,
    )
    assert.ok(pictured.length >= least, `${category}: ${pictured.length}`)
  }
  const illustrated = ATLAS_EVENTS.find((event) => event.id === 'toe-haiti')!
  assert.equal(illustrated.picture, undefined)
  assert.match(illustrated.image!, /^\/images\//)
})

test('map snapshots disclose dated provenance and non-interpolation', () => {
  for (const map of ATLAS_MAPS) {
    assert.match(map.source, /^https:\/\//)
    assert.ok(map.sampleVersion)
    assert.ok(map.method)
  }
  const paleo = mapFor(yearsAgo(370e6))!
  assert.equal(paleo.id, '360ma')
  assert.match(mapCaption(paleo, yearsAgo(370e6)), /10 million years/)
  assert.match(mapCaption(paleo, yearsAgo(370e6)), /no interpolation/)
  assert.match(
    mapCaption(mapFor(yearsAgo(3e6))!, yearsAgo(3e6)),
    /orientation only/,
  )
  assert.match(
    mapCaption(mapFor(yearsAgo(21_000))!, yearsAgo(21_000)),
    /fixed scenario/,
  )
})

test('fake news never mixes with the real atlas and always says it is fake', () => {
  const real = new Set(ATLAS_EVENTS.map((event) => event.id))
  assert.ok(ATLAS_EVENTS.every((event) => !event.fake))
  assert.ok(FAKE_EVENTS.length >= 12)
  for (const event of FAKE_EVENTS) {
    assert.ok(event.fake && !real.has(event.id), event.id)
    assert.ok(!event.record && !event.source && !event.moreInfo, event.id)
    assert.match(atlasEventName(event), /^Fake: /)
    assert.ok(event.image && event.alt, event.id)
    assert.ok(event.text.length <= 170, `${event.id}: ${event.text.length}`)
    assert.ok(event.moment >= BIG_BANG && event.moment <= PRESENT, event.id)
    assert.equal(Boolean(event.at), Boolean(mapFor(event.moment)), event.id)
  }
  const both = withFakeEvents(ATLAS_EVENTS)
  assert.equal(both.length, ATLAS_EVENTS.length + FAKE_EVENTS.length)
  assert.equal(both[0]?.id, 'toe-big-bang')
  assert.ok(
    both.every(
      (event, index) => !index || event.moment >= both[index - 1]!.moment,
    ),
  )
})

test('filters combine by layer, region, era and kind', () => {
  const only = (change: Partial<AtlasFilters>) =>
    filterAtlasEvents(ATLAS_EVENTS, { ...noFilters(), ...change })
  assert.equal(only({}).length, ATLAS_EVENTS.length)
  const oceania = only({ regions: ['Oceania'] })
  assert.ok(oceania.length > 90)
  assert.ok(oceania.every(({ record }) => record!.regions.includes('Oceania')))
  const early = only({ regions: ['Africa', 'Asia'], eras: ['settled'] })
  assert.ok(early.length > 100)
  assert.ok(early.every(({ moment }) => chapterAt(moment).id === 'settled'))
  assert.ok(only({ hidden: ['war'] }).every(({ layer }) => layer !== 'war'))
  const [kind, number] = atlasKinds(ATLAS_EVENTS).find(
    ([name]) => name === 'music',
  )!
  assert.equal(only({ kind }).length, number)
  assert.equal(only({ kind: 'no such kind' }).length, 0)
  assert.equal(countFilters({ ...noFilters(), kind, eras: ['settled'] }), 2)
})

test('search needs every word, ignores accents and puts titles first', () => {
  const ids = (query: string) =>
    searchAtlasEvents(ATLAS_EVENTS, query).map((event) => event.id)
  assert.equal(ids('  ').length, ATLAS_EVENTS.length)
  assert.deepEqual(ids('astrid lindgren'), ids('Lindgren ASTRID'))
  assert.ok(ids('edith piaf').length > 0)
  assert.deepEqual(ids('édith piaf'), ids('edith piaf'))
  assert.ok(ids('haiti').length > 1)
  assert.match(searchAtlasEvents(ATLAS_EVENTS, 'haiti')[0]!.title, /haiti/i)
  assert.equal(ids('zzzz haiti').length, 0)
})

test('an atlas address opens what it was copied from', () => {
  const filters = {
    hidden: ['war' as const],
    regions: ['Africa', 'Oceania'],
    eras: ['settled'],
    kind: 'music',
  }
  const query = atlasLinkQuery({ event: 'toe-haiti', at: 1804, filters })
  assert.equal(query.at, undefined)
  assert.deepEqual(readAtlasLink(query), {
    event: 'toe-haiti',
    at: undefined,
    filters,
  })
  const deep = atlasLinkQuery({ at: BIG_BANG, filters: noFilters() })
  assert.deepEqual(readAtlasLink(deep), {
    event: undefined,
    at: BIG_BANG,
    filters: noFilters(),
  })
  assert.deepEqual(
    readAtlasLink({
      event: '<script>',
      at: 'soon',
      in: 'Atlantis',
      era: 'never',
      hide: 'fake',
      kind: ['a'],
    }),
    { event: undefined, at: undefined, filters: noFilters() },
  )
})

test('every tour runs from the Big Bang to today, in order, and always the same way', () => {
  const lengths = TOURS.map(({ id }) => {
    const events = tourEvents(ATLAS_EVENTS, id)
    const shots = tourShots(events)
    assert.deepEqual(events, tourEvents([...ATLAS_EVENTS], id), id)
    assert.equal(events[0]!.id, 'toe-big-bang', id)
    assert.ok(events.at(-1)!.moment > 2020, id)
    assert.deepEqual(
      shots.flatMap(({ opens }) => (opens ? [opens.id] : [])),
      CHAPTERS.map((chapter) => chapter.id),
      id,
    )
    for (const [index, shot] of shots.entries()) {
      const before = shots[index - 1]
      if (!before) continue
      assert.ok(shot.event.moment >= before.event.moment, shot.event.id)
      assert.ok(shot.at >= before.at + before.hold, shot.event.id)
    }
    return tourLength(events)
  })
  assert.ok(lengths[0]! < lengths[1]! && lengths[1]! < lengths[2]!)
})

test('the short and the long tour pass through every part of the world', () => {
  for (const id of ['short', 'long'] as const) {
    const events = tourEvents(ATLAS_EVENTS, id)
    const regions = new Set(events.flatMap(({ record }) => record!.regions))
    for (const region of ATLAS_REGIONS)
      if (id === 'long' || region !== 'Antarctica')
        assert.ok(regions.has(region), `${id}: ${region}`)
    for (const event of events)
      assert.ok(
        event.image || event.record!.image.status !== 'viewed',
        event.id,
      )
  }
})
