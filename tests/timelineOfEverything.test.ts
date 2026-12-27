import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import {
  ATLAS_EVENTS,
  ATLAS_LAYERS,
} from '../utils/timelineOfEverything/events'
import {
  ATLAS_MAPS,
  RELIEF_FILE,
  mapFor,
} from '../utils/timelineOfEverything/maps'
import {
  EQUAL_EARTH_HALF_WIDTH,
  equalEarth,
  equalEarthInverse,
  greatCircle,
  projectPoint,
} from '../utils/timelineOfEverything/projection'
import {
  BIG_BANG,
  CHAPTERS,
  PRESENT,
  bce,
  chapterAt,
  formatMoment,
  momentAtOverview,
  overviewFraction,
  spanAround,
  ticksFor,
  yearsAgo,
} from '../utils/timelineOfEverything/time'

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

test('every sample event is sourced, dated in order and placed honestly', () => {
  const ids = new Set(ATLAS_EVENTS.map((event) => event.id))
  assert.equal(ids.size, ATLAS_EVENTS.length)
  ATLAS_EVENTS.forEach((event, index) => {
    assert.match(event.source.url, /^https:\/\//, event.id)
    assert.ok(ATLAS_LAYERS.some((layer) => layer.id === event.layer))
    if (index) assert.ok(event.moment > ATLAS_EVENTS[index - 1]!.moment)
    if (event.until) assert.ok(event.until > event.moment, event.id)
    assert.equal(Boolean(event.at), Boolean(mapFor(event.moment)), event.id)
    assert.equal(Boolean(event.scene), !mapFor(event.moment), event.id)
    assert.ok(event.text.length <= 170, `${event.id}: ${event.text.length}`)
  })
})
