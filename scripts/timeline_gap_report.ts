// /scripts/timeline_gap_report.ts
//
// Print the Timeline of Everything gap report as Markdown: how many events
// each era has by region and by layer, and what the records still lack.
//
//   npx tsx scripts/timeline_gap_report.ts [countries.geojson]
//
// With a country outline file (Natural Earth admin 0), it also lists pins that
// lie far from the country their label names. The 1:110m outlines leave small
// islands out, so read that list, do not treat it as errors.

import { readFileSync } from 'node:fs'
import {
  ATLAS_EVENTS,
  ATLAS_LAYERS,
  type AtlasEvent,
  type LonLat,
} from '../utils/timelineOfEverything/events'
import { ATLAS_REGIONS } from '../utils/timelineOfEverything/filters'

const ERAS: [string, number][] = [
  ['Before 540 Ma', -540e6],
  ['540 to 2.6 Ma', -2.6e6],
  ['2.6 Ma to 10,000 BCE', -10_000],
  ['10,000 to 3000 BCE', -3000],
  ['3000 to 500 BCE', -500],
  ['500 BCE to 500 CE', 500],
  ['500 to 1000', 1000],
  ['1000 to 1500', 1500],
  ['1500 to 1800', 1800],
  ['1800 to 1900', 1900],
  ['1900 to 1950', 1950],
  ['1950 to today', Infinity],
]

const eraOf = (event: AtlasEvent) =>
  ERAS.findIndex(([, end]) => event.record!.time.start < end)

function table(columns: string[], has: (e: AtlasEvent, i: number) => boolean) {
  const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`
  console.log(row(['Era', 'All', ...columns]))
  console.log(row(['---', '---', ...columns.map(() => '---')]))
  for (const [index, [name]] of ERAS.entries()) {
    const events = ATLAS_EVENTS.filter((event) => eraOf(event) === index)
    const counts = columns.map((_, i) => events.filter((e) => has(e, i)).length)
    console.log(row([name, events.length, ...counts]))
  }
  const totals = columns.map(
    (_, i) => ATLAS_EVENTS.filter((e) => has(e, i)).length,
  )
  console.log(row(['All', ATLAS_EVENTS.length, ...totals]), '\n')
}

const count = (test: (event: AtlasEvent) => unknown) =>
  ATLAS_EVENTS.filter(test).length

console.log('## Events by era and region\n')
table([...ATLAS_REGIONS], (event, i) =>
  event.record!.regions.includes(ATLAS_REGIONS[i]!),
)
console.log('## Events by era and layer\n')
table(
  ATLAS_LAYERS.map((layer) => layer.name),
  (event, i) => event.layer === ATLAS_LAYERS[i]!.id,
)
console.log('## What the records hold\n')
console.log(`- Events: ${ATLAS_EVENTS.length}`)
console.log(`- With a dispute line: ${count((e) => e.dispute)}`)
console.log(
  `- With a viewed picture: ${count((e) => e.record!.image?.status === 'viewed')}`,
)
console.log(
  `- With a Wikipedia revision: ${count((e) => e.record!.sources.some((s) => s.revision))}`,
)
console.log(
  `- Without a pin on Earth: ${count((e) => e.record!.place.kind === 'none')}`,
)

type Ring = LonLat[]
type Feature = {
  properties: Record<string, unknown>
  geometry: { type: string; coordinates: unknown }
}

function awayFrom([x, y]: LonLat, rings: Ring[]) {
  let inside = false
  let nearest = Infinity
  for (const ring of rings)
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]!
      const [bx, by] = ring[i]!
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
        inside = !inside
      const length = (bx - ax) ** 2 + (by - ay) ** 2
      const t = length
        ? Math.min(
            1,
            Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length),
          )
        : 0
      nearest = Math.min(
        nearest,
        Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)),
      )
    }
  return inside ? 0 : nearest
}

const file = process.argv[2]
if (file) {
  const outlines = new Map<string, Ring[]>()
  const { features } = JSON.parse(readFileSync(file, 'utf8')) as {
    features: Feature[]
  }
  for (const { properties, geometry } of features) {
    const polygons = (
      geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry.coordinates
    ) as Ring[][]
    for (const [key, value] of Object.entries(properties))
      if (/^(name|name_long|admin|name_en)$/i.test(key))
        outlines.set(String(value).toLowerCase(), polygons.flat())
  }
  let checked = 0
  const far: string[] = []
  for (const { id, record } of ATLAS_EVENTS) {
    const place = record!.place
    const point = 'point' in place ? place.point : undefined
    const pin = (point ?? place.representativePoint) as LonLat | undefined
    const country = place.label.split(',').at(-1)!.trim().toLowerCase()
    const rings = outlines.get(country)
    if (!pin || !rings || place.body !== 'earth') continue
    checked++
    const degrees = awayFrom(pin, rings)
    if (degrees > 1)
      far.push(`- ${id}, ${place.label}: ${degrees.toFixed(1)} degrees`)
  }
  console.log(`\n## Pins against country outlines\n\n${checked} checked.\n`)
  console.log(far.join('\n'))
}
