import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  eligibleForEditorialPreview,
  exportAtlasDataset,
  gregorianYearFraction,
  importAtlasDataset,
  validateAtlasDataset,
  validateGeometry,
} from '../utils/timelineOfEverything/schema'
import { bce, formatMoment, yearsAgo } from '../utils/timelineOfEverything/time'

const fixture = readFileSync(
  new URL(
    '../utils/timelineOfEverything/fixtures/pilot-v1.json',
    import.meta.url,
  ),
  'utf8',
)

test('local archival previews stay in the reviewed static WebP directory', () => {
  const dataset = importAtlasDataset(fixture)
  const record = dataset.events.find(({ id }) => id === 'toe-lapita')!
  for (const path of [
    '//example.com/picture.webp',
    '/timeline-of-everything/archive/../lapita.webp',
    '/timeline-of-everything/archive/lapita.webp?x=1',
  ]) {
    record.image.localPreview = path
    assert.throws(() => validateAtlasDataset(dataset), /image.localPreview/)
  }
  record.image.localPreview = '/timeline-of-everything/archive/lapita.webp'
  record.image.status = 'rights-unresolved'
  assert.throws(() => validateAtlasDataset(dataset), /image.localPreview/)
})

test('private pilot keeps source and rights provenance', () => {
  const dataset = importAtlasDataset(fixture)
  assert.equal(dataset.events.length, 35)
  assert.equal(dataset.status, 'private-research')
  assert.equal(dataset.events[0]?.id, 'toe-big-bang')
  assert.equal(dataset.events.at(-1)?.id, 'toe-chandrayaan-3')
  const preview = dataset.events.filter(eligibleForEditorialPreview)
  assert.ok(preview.length >= 10)
  assert.ok(preview.every((event) => event.image.credit && event.image.license))
  assert.ok(preview.some((event) => event.id === 'toe-brahmagupta-zero'))
  for (const id of ['toe-adwa', 'toe-cascadia']) {
    assert.ok(!preview.some((event) => event.id === id))
  }
  assert.equal(
    dataset.events.find((event) => event.id === 'toe-sulawesi-story')?.time
      .bound,
    'minimum age',
  )
  assert.equal(
    dataset.events.find((event) => event.id === 'toe-apollo-11')?.place.body,
    'moon',
  )
})

test('export is deterministic after reordering', () => {
  const data = importAtlasDataset(fixture)
  const exported = exportAtlasDataset(data)
  data.events.reverse()
  assert.equal(exportAtlasDataset(data), exported)
  assert.equal(exportAtlasDataset(importAtlasDataset(exported)), exported)
})

test('invalid metadata and duplicates are rejected', () => {
  const initial = () => importAtlasDataset(fixture)
  const repeated = initial()
  repeated.events.push(structuredClone(repeated.events[0]!))
  assert.throws(() => validateAtlasDataset(repeated), /duplicate ID/)
  const similar = initial()
  similar.events.push({ ...structuredClone(similar.events[0]!), id: 'new-id' })
  assert.throws(() => validateAtlasDataset(similar), /duplicate event/)
  const range = initial()
  range.events[0]!.time.end = range.events[0]!.time.start - 1
  assert.throws(() => validateAtlasDataset(range), /range/)
  const precision = initial()
  assert.throws(() =>
    validateAtlasDataset({
      ...precision,
      events: [
        {
          ...precision.events[0]!,
          time: { ...precision.events[0]!.time, precision: 'probably' },
        },
      ],
    }),
  )
  const missing = initial()
  delete missing.events[0]!.image.credit
  assert.throws(() => validateAtlasDataset(missing), /image.credit/)
  const unsafe = initial()
  unsafe.events[0]!.sources[0]!.url = 'javascript:alert(1)'
  assert.throws(() => validateAtlasDataset(unsafe), /HTTPS URL/)
  const elsewhere = initial()
  elsewhere.events[0]!.sources[0]!.url = 'https://example.org/wiki/Moon'
  assert.throws(() => validateAtlasDataset(elsewhere), /Wikipedia article/)
  const unpinned = initial()
  unpinned.events[0]!.sources[0]!.revision = 0
  assert.throws(() => validateAtlasDataset(unpinned), /revision/)
  const silent = initial()
  delete silent.events.find((event) => event.id === 'toe-madjedbebe')!.dispute
  assert.throws(() => validateAtlasDataset(silent), /dispute/)
  const reviewed = initial()
  reviewed.status = 'reviewed'
  assert.throws(() => validateAtlasDataset(reviewed), /review pending/)
})

test('geometry validates coordinate bounds, shape and provenance', () => {
  const provenance = {
    frame: 'earth-present',
    source: 'https://example.org/geography',
    version: 'test',
    license: 'CC BY 4.0',
    credit: 'Fixture',
  }
  assert.doesNotThrow(() =>
    validateGeometry({
      ...provenance,
      type: 'LineString',
      coordinates: [
        [179, 12],
        [-179, 12],
      ],
    }),
  )
  assert.throws(() =>
    validateGeometry({ ...provenance, type: 'Point', coordinates: [0, 91] }),
  )
  assert.throws(() =>
    validateGeometry({
      ...provenance,
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      ],
    }),
  )
  assert.throws(() =>
    validateGeometry({
      ...provenance,
      type: 'Point',
      coordinates: [0, 0],
      credit: '',
    }),
  )
})

test('BCE, leap days and BP epoch remain distinct', () => {
  assert.equal(gregorianYearFraction(0, 1, 1), bce(1))
  assert.equal(gregorianYearFraction(1, 1, 1), 1)
  assert.equal(yearsAgo(1950), 0)
  assert.equal(gregorianYearFraction(2000, 1, 1), 2000)
  assert.ok(gregorianYearFraction(2000, 2, 29) > 2000)
  assert.throws(() => gregorianYearFraction(1900, 2, 29), /day/)
  assert.throws(() => gregorianYearFraction(2026, 4, 31), /day/)
  assert.ok(
    gregorianYearFraction(1969, 7, 20, 20, 17, 39) <
      gregorianYearFraction(1969, 7, 21),
  )
  assert.deepEqual(formatMoment(gregorianYearFraction(1, 12, 31)), {
    value: '1',
    unit: 'CE',
  })
})
