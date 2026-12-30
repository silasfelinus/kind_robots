import type { AtlasEvent, AtlasLayerId, LonLat } from './events'
import { mapFor } from './maps'
import {
  isLocalAtlasPreview,
  type AtlasDataset,
  type AtlasRecord,
} from './schema'

export const LEGACY_EVENT_IDS: Record<string, string> = {
  'first-light': 'toe-recombination',
  stromatolites: 'toe-dresser-stromatolites',
  chengjiang: 'toe-chengjiang-fauna',
  moon: 'toe-moon',
  'first-water': 'toe-jack-hills-zircon',
  'great-dying': 'toe-end-permian',
  chicxulub: 'toe-chicxulub',
  'jebel-irhoud': 'toe-jebel-irhoud',
  'white-sands': 'toe-white-sands',
  caral: 'toe-caral',
  zero: 'toe-brahmagupta-zero',
  'mansa-musa': 'toe-mansa-musa',
  haiti: 'toe-haiti',
  tambora: 'toe-tambora',
  smallpox: 'toe-last-smallpox',
  lapita: 'toe-lapita',
  curie: 'toe-marie-curie',
  'toe-astadhyayi': 'toe-panini',
  'toe-kabuki': 'toe-izumo-no-okuni',
  'toe-tsardom-of-russia': 'toe-russia-formed',
  'toe-pachacuti': 'toe-inca-empire',
  'toe-mamluk-dynasty-delhi': 'toe-delhi-sultanate',
}

export function migrateAtlasBookmarks(ids: string[]): string[] {
  return [
    ...new Set(
      ids
        .filter((id) => typeof id === 'string')
        .map((id) =>
          Object.hasOwn(LEGACY_EVENT_IDS, id) ? LEGACY_EVENT_IDS[id]! : id,
        ),
    ),
  ]
}

function layerOf(record: AtlasRecord): AtlasLayerId {
  const has = (...tags: string[]) =>
    tags.some((tag) => record.categories.includes(tag))
  if (has('animals')) return 'life'
  if (record.regions.includes('beyond Earth') && !has('earth formation'))
    return 'cosmos'
  if (has('conflict')) return 'war'
  if (has('disaster', 'extinction')) return 'catastrophe'
  if (has('migration', 'exchange')) return 'movement'
  if (has('evolution', 'human evolution')) return 'life'
  if (has('earth formation', 'water', 'tectonics', 'climate')) return 'earth'
  if (has('civilization', 'states')) return 'society'
  if (has('people')) return 'birth'
  if (record.categories[0] === 'culture') return 'culture'
  if (has('cosmos')) return 'cosmos'
  return 'idea'
}

export function atlasMapPoint(record: AtlasRecord): LonLat | undefined {
  if (record.place.body !== 'earth' || record.place.kind === 'none')
    return undefined
  if (record.place.kind === 'global') return undefined
  const map = mapFor(record.time.start)
  if (!map) return undefined
  const geometry = record.place.geometry
  const paleo = map.id.endsWith('ma')
  if (paleo || record.place.needsPlateReconstruction) return undefined
  if (geometry?.type === 'Point' && geometry.frame === 'earth-present')
    return geometry.coordinates
  return record.place.point ?? record.place.representativePoint
}

function locationHint(record: AtlasRecord): string | undefined {
  if (record.place.body === 'moon') return 'Lunar location; no lunar map yet'
  if (record.place.needsPlateReconstruction)
    return 'Ancient position not yet reconstructed'
  if (record.place.kind === 'path') return record.place.pathCertainty
  if (record.place.kind === 'region')
    return 'Representative area, not exact site'
  return record.place.meaning
}

const COMMONS_PAGE = 'https://commons.wikimedia.org/wiki/File:'

export function commonsPicture(
  record: AtlasRecord,
  width: number,
): string | undefined {
  const { status, page } = record.image
  if (status !== 'viewed' || !page?.startsWith(COMMONS_PAGE)) return undefined
  const name = page.slice(COMMONS_PAGE.length)
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${name}?width=${width}`
}

export function atlasEventsFromDataset(
  dataset: AtlasDataset,
  prototype: AtlasEvent[],
): AtlasEvent[] {
  const canonical = dataset.events.map((record): AtlasEvent => {
    const illustration = prototype.find(
      (event) => LEGACY_EVENT_IDS[event.id] === record.id,
    )
    const source = record.sources[0]!
    const scene = record.place.body === 'moon' || !mapFor(record.time.start)
    const archive =
      record.image.status === 'viewed' &&
      isLocalAtlasPreview(record.image.localPreview)
        ? record.image.localPreview
        : undefined
    const picture =
      archive ?? (illustration?.image ? undefined : commonsPicture(record, 960))
    return {
      id: record.id,
      layer: layerOf(record),
      moment: record.time.start,
      until: record.time.end > record.time.start ? record.time.end : undefined,
      when: record.time.display,
      certainty: record.time.confidence,
      title: record.title,
      place: record.place.label,
      text: record.caption,
      image: picture ?? illustration?.image,
      thumb: picture && (archive ?? commonsPicture(record, 250)),
      alt: picture ? (record.image.alt ?? '') : (illustration?.alt ?? ''),
      picture: picture ? record.image : undefined,
      scene,
      at: atlasMapPoint(record),
      source: { name: source.title, url: source.url },
      moreInfo: record.moreInfo,
      record,
      dispute: record.dispute,
      reviewLabel: record.review.needsDecision
        ? 'Not yet checked against Wikipedia'
        : 'Checked against Wikipedia',
      locationHint: locationHint(record),
    }
  })
  const known = new Set(canonical.map((event) => event.id))
  const legacy = prototype
    .filter((event) => !known.has(LEGACY_EVENT_IDS[event.id] ?? event.id))
    .map((event) => ({
      ...event,
      reviewLabel: 'Illustrated prototype draft',
    }))
  return [...canonical, ...legacy].sort(
    (a, b) => a.moment - b.moment || a.id.localeCompare(b.id, 'en'),
  )
}

export function neighboringAtlasEvent(
  events: AtlasEvent[],
  selectedId: string | null,
  moment: number,
  direction: 1 | -1,
): AtlasEvent | null {
  const index = events.findIndex((event) => event.id === selectedId)
  if (index >= 0) return events[index + direction] ?? null
  return direction === 1
    ? (events.find((event) => event.moment >= moment) ?? null)
    : (events.filter((event) => event.moment < moment).at(-1) ?? null)
}

export function nearestAtlasEvent(
  events: AtlasEvent[],
  moment: number,
  tolerance: number,
): AtlasEvent | null {
  return events
    .filter((event) => Math.abs(event.moment - moment) <= tolerance)
    .reduce<AtlasEvent | null>(
      (nearest, event) =>
        !nearest ||
        Math.abs(event.moment - moment) < Math.abs(nearest.moment - moment)
          ? event
          : nearest,
      null,
    )
}
