import { ATLAS_LAYERS, type AtlasEvent, type AtlasLayerId } from './events'
import { layerFor } from './fakeNews'
import { chapterAt, CHAPTERS, clampMoment } from './time'

export const ATLAS_REGIONS = [
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Oceania',
  'Antarctica',
] as const

export type AtlasFilters = {
  hidden: AtlasLayerId[]
  regions: string[]
  eras: string[]
  kind: string | null
}

export type AtlasLink = {
  event?: string
  at?: number
  filters: AtlasFilters
}

type LinkQuery = Record<string, string>

export const noFilters = (): AtlasFilters => ({
  hidden: [],
  regions: [],
  eras: [],
  kind: null,
})

export const countFilters = (filters: AtlasFilters) =>
  filters.hidden.length +
  filters.regions.length +
  filters.eras.length +
  Number(Boolean(filters.kind))

const kindsOf = (event: AtlasEvent) => event.record?.categories.slice(1) ?? []

export function filterAtlasEvents(
  events: AtlasEvent[],
  { hidden, regions, eras, kind }: AtlasFilters,
): AtlasEvent[] {
  return events.filter(
    (event) =>
      !hidden.includes(event.layer) &&
      (!regions.length ||
        regions.some((region) => event.record?.regions.includes(region))) &&
      (!eras.length || eras.includes(chapterAt(event.moment).id)) &&
      (!kind || kindsOf(event).includes(kind)),
  )
}

export function atlasKinds(events: AtlasEvent[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const event of events)
    for (const kind of kindsOf(event))
      counts.set(kind, (counts.get(kind) ?? 0) + 1)
  return [...counts]
    .filter(([, number]) => number > 2)
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’ʻʼ]/g, "'")
    .toLowerCase()

const searchable = new WeakMap<AtlasEvent, { title: string; text: string }>()

function wordsOf(event: AtlasEvent) {
  const known = searchable.get(event)
  if (known) return known
  const words = {
    title: plain(event.title),
    text: plain(
      [
        event.title,
        event.place,
        event.when,
        event.text,
        event.dispute ?? '',
        event.record?.summary ?? '',
        ...(event.record?.regions ?? []),
        ...(event.record?.categories ?? []),
        chapterAt(event.moment).name,
        layerFor(event.layer)?.name ?? '',
      ].join(' '),
    ),
  }
  searchable.set(event, words)
  return words
}

export function searchAtlasEvents(
  events: AtlasEvent[],
  query: string,
): AtlasEvent[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return events
  const score = (event: AtlasEvent) => {
    const { title, text } = wordsOf(event)
    if (!words.every((word) => text.includes(word))) return 0
    return 1 + words.filter((word) => ` ${title}`.includes(` ${word}`)).length
  }
  return events
    .map((event) => ({ event, score: score(event) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.event)
}

export function atlasLinkQuery({ event, at, filters }: AtlasLink): LinkQuery {
  const query: LinkQuery = {}
  if (event) query.event = event
  else if (at !== undefined) query.at = String(Math.round(at * 1e4) / 1e4)
  if (filters.regions.length) query.in = filters.regions.join(',')
  if (filters.eras.length) query.era = filters.eras.join(',')
  if (filters.hidden.length) query.hide = filters.hidden.join(',')
  if (filters.kind) query.kind = filters.kind
  return query
}

export function cleanFilters(input: Partial<AtlasFilters>): AtlasFilters {
  const only = <T extends string>(list: unknown, allowed: readonly T[]) =>
    Array.isArray(list) ? allowed.filter((item) => list.includes(item)) : []
  return {
    hidden: only(
      input.hidden,
      ATLAS_LAYERS.map((layer) => layer.id),
    ),
    regions: only(input.regions, ATLAS_REGIONS),
    eras: only(
      input.eras,
      CHAPTERS.map((chapter) => chapter.id),
    ),
    kind:
      typeof input.kind === 'string' && input.kind.length <= 40
        ? input.kind || null
        : null,
  }
}

export function readAtlasLink(query: Record<string, unknown>): AtlasLink {
  const text = (name: string) =>
    typeof query[name] === 'string' ? (query[name] as string).slice(0, 200) : ''
  const list = (name: string) => text(name).split(',') as never[]
  const at = text('at') ? Number(text('at')) : NaN
  return {
    event: /^[a-z0-9-]{1,120}$/.test(text('event')) ? text('event') : undefined,
    at: Number.isFinite(at) ? clampMoment(at) : undefined,
    filters: cleanFilters({
      hidden: list('hide'),
      regions: list('in'),
      eras: list('era'),
      kind: text('kind'),
    }),
  }
}
