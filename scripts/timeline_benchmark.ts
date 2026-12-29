// /scripts/timeline_benchmark.ts
//
// Time what the Timeline of Everything does with its whole set, and with a
// synthetic set of 20,000 events made by repeating the real ones at slightly
// different moments. It runs in Node, so a phone takes several times as long.
//
//   npx tsx --expose-gc scripts/timeline_benchmark.ts [events]

import { gzipSync } from 'node:zlib'
import { ATLAS_EVENTS } from '../utils/timelineOfEverything/events'
import { atlasEventsFromDataset } from '../utils/timelineOfEverything/eventAdapter'
import {
  atlasKinds,
  filterAtlasEvents,
  noFilters,
  searchAtlasEvents,
} from '../utils/timelineOfEverything/filters'
import { spreadPins } from '../utils/timelineOfEverything/projection'
import pilot from '../utils/timelineOfEverything/fixtures/pilot-v1.json'
import {
  validateAtlasDataset,
  type AtlasRecord,
} from '../utils/timelineOfEverything/schema'
import { clampMoment } from '../utils/timelineOfEverything/time'
import { tourEvents, tourLength } from '../utils/timelineOfEverything/tour'

const wanted = Number(process.argv[2] ?? 20_000)
const real = ATLAS_EVENTS.map((event) => event.record!)
const grown = Array.from({ length: wanted }, (_, index): AtlasRecord => {
  const record = real[index % real.length]!
  const round = Math.floor(index / real.length)
  if (!round) return record
  const shift = record.time.start < -10_000 ? record.time.start * 1e-3 : 1.7
  const start = clampMoment(record.time.start - shift * round)
  const end = Math.max(start, clampMoment(record.time.end - shift * round))
  return {
    ...record,
    id: `${record.id}-${round}`,
    time: { ...record.time, start, end },
  }
})

const heap = () => {
  globalThis.gc?.()
  return process.memoryUsage().heapUsed / 1e6
}
function median(run: () => unknown) {
  const times = Array.from({ length: 7 }, () => {
    const from = performance.now()
    run()
    return performance.now() - from
  })
  return times.sort((a, b) => a - b)[3]!
}

const rows: [string, ...string[]][] = [['Events'], ['Data, compressed']]
const add = (name: string, value: string) => {
  const row = rows.find(([label]) => label === name)
  if (row) row.push(value)
  else rows.push([name, value])
}
for (const records of [real, grown]) {
  const dataset = { ...pilot, dataset: 'benchmark', events: records }
  const text = JSON.stringify(dataset)
  const before = heap()
  const parsed = JSON.parse(text)
  const events = atlasEventsFromDataset(parsed, [])
  const held = heap() - before
  const middle = events[Math.floor(events.length * 0.9)]!
  const near = () =>
    events.filter(({ moment }) => Math.abs(moment - middle.moment) <= 50)
  const pins = near().map((event, index) => ({
    event,
    x: (index * 37) % 1000,
    y: (index * 61) % 500,
    visible: true,
    selected: false,
  }))
  const ms = (run: () => unknown) => `${median(run).toFixed(1)} ms`
  add('Events', records.length.toLocaleString('en-US'))
  add('Data, compressed', `${(gzipSync(text).length / 1e6).toFixed(1)} MB`)
  add('Memory held', `${held.toFixed(0)} MB`)
  add(
    'Read the data',
    ms(() => JSON.parse(text)),
  )
  try {
    validateAtlasDataset(parsed)
    add(
      'Check every record',
      ms(() => validateAtlasDataset(parsed)),
    )
  } catch (error) {
    add('Check every record', String(error).slice(0, 60))
  }
  add(
    'Make the events',
    ms(() => atlasEventsFromDataset(parsed, [])),
  )
  const some = {
    ...noFilters(),
    regions: ['Oceania'],
    hidden: ['war' as const],
  }
  add(
    'Filter',
    ms(() => filterAtlasEvents(events, some)),
  )
  add(
    'Search "new zealand"',
    ms(() => searchAtlasEvents(events, 'new zealand')),
  )
  add(
    'Count the kinds',
    ms(() => atlasKinds(events)),
  )
  add('Find what is near', ms(near))
  add(`Spread the pins`, `${ms(() => spreadPins(pins, 22))} for ${pins.length}`)
  add(
    'Plan the long tour',
    ms(() => tourEvents(events, 'long')),
  )
  add(
    'Time the whole tour',
    ms(() => tourLength(events)),
  )
}
console.log('| | Real set | Synthetic set |\n| --- | --- | --- |')
for (const row of rows) console.log(`| ${row.join(' | ')} |`)
