import type { AtlasEvent } from './events'
import { CHAPTERS, chapterAt, type Chapter } from './time'

export type TourId = 'short' | 'long' | 'everything'

export const TOURS: { id: TourId; name: string; note: string }[] = [
  {
    id: 'short',
    name: 'The short way',
    note: 'The turns that everything else hangs on',
  },
  {
    id: 'long',
    name: 'The scenic route',
    note: 'More places, more people, more odd corners',
  },
  { id: 'everything', name: 'Everything', note: 'Every event. Bring snacks' },
]

const LONG_STOPS = 240
export const CHAPTER_MS = 3500

const SHORT = [
  'big-bang',
  'first-stars',
  'milky-way',
  'earth-accretion',
  'moon',
  'dresser-stromatolites',
  'great-oxidation',
  'sturtian',
  'ediacaran-biota',
  'cambrian-explosion',
  'plants-on-land',
  'tiktaalik',
  'pangaea',
  'end-permian',
  'early-dinosaurs',
  'archaeopteryx',
  'early-flowers',
  'tyrannosaurus',
  'chicxulub',
  'early-whales',
  'laetoli',
  'oldowan',
  'control-of-fire-by-early-humans',
  'jebel-irhoud',
  'madjedbebe',
  'chauvet-cave',
  'white-sands',
  'neolithic-revolution',
  'gobekli-tepe',
  'maize',
  'cuneiform',
  'caral',
  'great-pyramid-of-giza',
  'moenjodaro',
  'lapita',
  'olmec-colossal-heads',
  'edicts-of-ashoka',
  'qins-wars-of-unification',
  'silk-road',
  'roman-empire',
  'kingdom-of-aksum',
  'hijrah',
  'brahmagupta-zero',
  'the-tale-of-genji',
  'great-zimbabwe',
  'cahokia',
  'angkor-wat',
  'mongol-empire',
  'aotearoa',
  'mansa-musa',
  'black-death',
  'printing-press',
  'inca-empire',
  'magellan-expedition',
  'atlantic-slave-trade',
  'galilean-moons',
  'watt-steam-engine',
  'haitian-revolution',
  'smallpox-vaccine',
  'on-the-origin-of-species',
  'constitutional-amendment-adult-suffrage-act-1894',
  'wright-flyer',
  'world-war-i',
  'penicillin',
  'the-holocaust',
  'atomic-bombings-of-hiroshima-and-nagasaki',
  'partition-of-india',
  'ghana-formed',
  'apollo-11',
  'last-smallpox',
  'world-wide-web',
  '1994-south-african-general-election',
  'human-genome-project',
  'messier-87',
  'covid-19-pandemic',
  'james-webb-space-telescope',
].map((id) => `toe-${id}`)

function scenic(events: AtlasEvent[]): AtlasEvent[] {
  const kept = new Set(SHORT)
  const seen = new Map<string, number>()
  const tags = (event: AtlasEvent) => [
    event.layer,
    ...(event.record?.regions ?? []),
  ]
  const weights = CHAPTERS.map(({ id }) =>
    Math.sqrt(
      events.filter((event) => chapterAt(event.moment).id === id).length,
    ),
  )
  const whole = weights.reduce((sum, weight) => sum + weight, 0)
  return CHAPTERS.flatMap((chapter, index) => {
    const inside = events.filter((event) => chapterAt(event.moment) === chapter)
    const wanted = Math.min(
      inside.length,
      Math.round((LONG_STOPS * weights[index]!) / whole),
    )
    return Array.from({ length: wanted }, (_, slot) =>
      inside.slice(
        Math.floor((slot * inside.length) / wanted),
        Math.floor(((slot + 1) * inside.length) / wanted),
      ),
    ).flatMap((slot) => {
      const fixed = slot.filter((event) => kept.has(event.id))
      const often = (event: AtlasEvent) =>
        tags(event).reduce((sum, tag) => sum + (seen.get(tag) ?? 0), 0) /
        tags(event).length
      const chosen = fixed.length
        ? fixed
        : slot
            .filter((event) => event.image)
            .sort(
              (a, b) => often(a) - often(b) || a.id.localeCompare(b.id, 'en'),
            )
            .slice(0, 1)
      for (const event of chosen)
        for (const tag of tags(event)) seen.set(tag, (seen.get(tag) ?? 0) + 1)
      return chosen
    })
  })
}

export function tourEvents(events: AtlasEvent[], id: TourId): AtlasEvent[] {
  if (id === 'everything') return events
  if (id === 'long') return scenic(events)
  return events.filter((event) => SHORT.includes(event.id))
}

export function holdFor(event: AtlasEvent): number {
  const words = `${atlasWords(event)} ${event.dispute ?? ''}`.split(/\s+/)
  return Math.min(16_000, Math.max(6000, 3000 + words.length * 260))
}

const atlasWords = (event: AtlasEvent) =>
  `${event.title} ${event.place} ${event.text}`

export type TourShot = {
  event: AtlasEvent
  opens: Chapter | null
  at: number
  hold: number
  zoom: number
}

export const zoomFor = (event: AtlasEvent) =>
  event.route || event.record?.place.kind !== 'point' ? 1 : 1.5

export function tourShots(events: AtlasEvent[]): TourShot[] {
  let at = 0
  return events.map((event, index) => {
    const chapter = chapterAt(event.moment)
    const before = events[index - 1]
    const opens =
      before && chapterAt(before.moment) === chapter ? null : chapter
    if (opens) at += CHAPTER_MS
    const hold = holdFor(event)
    const shot = { event, opens, at, hold, zoom: zoomFor(event) }
    at += hold
    return shot
  })
}

export const tourLength = (events: AtlasEvent[]) => {
  const last = tourShots(events).at(-1)
  return last ? last.at + last.hold : 0
}

export function formatLength(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 90) return `${Math.max(1, minutes)} min`
  return `${Math.round(minutes / 60)} hours`
}
