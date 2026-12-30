export type LonLat = [number, number]

export type AtlasConfidence =
  'established' | 'approximate' | 'debated' | 'contested'

export const ATLAS_PRECISIONS = [
  'eon',
  'billion years',
  '100 million years',
  '10 million years',
  '1 million years',
  'million years',
  '100,000 years',
  '10,000 years',
  'thousand years',
  'millennium',
  'century',
  'decade',
  'year',
  'month',
  'day',
  'hour',
  'minute',
  'second',
  'unknown',
] as const

export type AtlasTime = {
  start: number
  end: number
  precision: (typeof ATLAS_PRECISIONS)[number]
  display: string
  confidence: AtlasConfidence
  plusMinusYears?: number
  bound?: 'minimum age' | 'maximum age'
  original?: { calendar: string; label: string; julian?: string }
  isoGregorian?: string
}

export type AtlasGeometry = (
  | { type: 'Point'; coordinates: LonLat }
  | { type: 'LineString'; coordinates: LonLat[] }
  | { type: 'Polygon'; coordinates: LonLat[][] }
) & {
  frame: 'earth-present' | 'paleogeographic' | 'moon'
  source: string
  version: string
  license: string
  credit: string
}

export type AtlasPlace = {
  kind: 'none' | 'global' | 'point' | 'region' | 'path'
  label: string
  body: 'earth' | 'moon'
  point?: LonLat
  representativePoint?: LonLat
  basis?: string
  meaning?: string
  needsPlateReconstruction?: boolean
  representative?: boolean
  pathCertainty?: string
  geometry?: AtlasGeometry
}

export type AtlasSource = {
  title: string
  url: string
  supports: string
  kind: 'wikipedia'
  revision: number
}

export type AtlasImage = {
  status: 'viewed' | 'missing' | 'rejected' | 'rights-unresolved'
  page?: string
  localPreview?: string
  license?: string
  licenseUrl?: string | null
  credit?: string
  alt?: string
  shows?: string
  width?: number
  height?: number
  originalKB?: number
  reason?: string
}

export type AtlasRecord = {
  id: string
  title: string
  categories: string[]
  regions: string[]
  time: AtlasTime
  place: AtlasPlace
  summary: string
  caption: string
  tone: 'dry' | 'plain' | 'solemn'
  sources: AtlasSource[]
  moreInfo: string
  image: AtlasImage
  dispute?: string
  review: {
    needsDecision: boolean
    note: string
    checkedOn: string
    result: 'agrees' | 'corrected'
  }
}

export type AtlasDataset = {
  schemaVersion: 1
  dataset: string
  version: string
  generated: string
  status: 'private-research' | 'reviewed'
  timeScale: string
  events: AtlasRecord[]
}

function expect(condition: unknown, path: string): asserts condition {
  if (!condition) throw new Error(`Invalid atlas data: ${path}`)
}

function object(value: unknown, path: string): Record<string, unknown> {
  expect(
    value !== null && typeof value === 'object' && !Array.isArray(value),
    path,
  )
  return value as Record<string, unknown>
}

function nonempty(value: unknown, path: string): asserts value is string {
  expect(typeof value === 'string' && value.trim().length > 0, path)
}

function finite(value: unknown, path: string): asserts value is number {
  expect(typeof value === 'number' && Number.isFinite(value), path)
}

function choice<T extends string>(
  value: unknown,
  options: readonly T[],
  path: string,
): asserts value is T {
  expect(typeof value === 'string' && options.includes(value as T), path)
}

function https(value: unknown, path: string) {
  nonempty(value, path)
  try {
    const url = new URL(value)
    expect(url.protocol === 'https:' && !url.username && !url.password, path)
  } catch {
    throw new Error(`Invalid atlas data: ${path} (HTTPS URL required)`)
  }
}

function tags(value: unknown, path: string) {
  expect(Array.isArray(value) && value.length > 0, path)
  for (const entry of value) nonempty(entry, path)
  const normalized = value.map((entry: string) => entry.trim().toLowerCase())
  expect(new Set(normalized).size === normalized.length, path)
}

function lonLat(value: unknown, path: string): asserts value is LonLat {
  expect(Array.isArray(value) && value.length === 2, path)
  const [lon, lat] = value
  finite(lon, path)
  finite(lat, path)
  expect(lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90, path)
}

function optionalText(
  value: Record<string, unknown>,
  key: string,
  path: string,
) {
  if (value[key] !== undefined) nonempty(value[key], `${path}.${key}`)
}

export function validateGeometry(value: unknown, path = 'geometry') {
  const g = object(value, path)
  choice(g.type, ['Point', 'LineString', 'Polygon'], `${path}.type`)
  choice(g.frame, ['earth-present', 'paleogeographic', 'moon'], `${path}.frame`)
  for (const key of ['source', 'version', 'license', 'credit']) {
    nonempty(g[key], `${path}.${key}`)
  }
  https(g.source, `${path}.source`)
  if (g.type === 'Point') {
    lonLat(g.coordinates, `${path}.coordinates`)
  } else {
    expect(Array.isArray(g.coordinates), `${path}.coordinates`)
    if (g.type === 'LineString') {
      expect(g.coordinates.length >= 2, `${path}.coordinates`)
      for (const point of g.coordinates) lonLat(point, `${path}.coordinates`)
    } else {
      expect(g.coordinates.length > 0, `${path}.coordinates`)
      for (const ring of g.coordinates) {
        expect(Array.isArray(ring) && ring.length >= 4, `${path}.ring`)
        for (const point of ring) lonLat(point, `${path}.ring`)
        const first = ring[0]
        const last = ring[ring.length - 1]
        expect(first[0] === last[0] && first[1] === last[1], `${path}.ring`)
      }
    }
  }
}

function validateTime(value: unknown, path: string) {
  const time = object(value, path)
  finite(time.start, `${path}.start`)
  finite(time.end, `${path}.end`)
  expect(time.start <= time.end, `${path}.range`)
  choice(time.precision, ATLAS_PRECISIONS, `${path}.precision`)
  nonempty(time.display, `${path}.display`)
  choice(
    time.confidence,
    ['established', 'approximate', 'debated', 'contested'],
    `${path}.confidence`,
  )
  if (time.plusMinusYears !== undefined) {
    finite(time.plusMinusYears, `${path}.plusMinusYears`)
    expect(time.plusMinusYears >= 0, `${path}.plusMinusYears`)
  }
  if (time.bound !== undefined) {
    choice(time.bound, ['minimum age', 'maximum age'], `${path}.bound`)
  }
  if (time.original !== undefined) {
    const original = object(time.original, `${path}.original`)
    nonempty(original.calendar, `${path}.original.calendar`)
    nonempty(original.label, `${path}.original.label`)
    optionalText(original, 'julian', `${path}.original`)
  }
  if (time.isoGregorian !== undefined) {
    nonempty(time.isoGregorian, `${path}.isoGregorian`)
    const match = /^(-?\d{4,})-(\d{2})-(\d{2})$/.exec(time.isoGregorian)
    expect(match, `${path}.isoGregorian`)
    gregorianYearFraction(Number(match[1]), Number(match[2]), Number(match[3]))
  }
}

function validatePlace(value: unknown, path: string) {
  const place = object(value, path)
  choice(
    place.kind,
    ['none', 'global', 'point', 'region', 'path'],
    `${path}.kind`,
  )
  choice(place.body, ['earth', 'moon'], `${path}.body`)
  nonempty(place.label, `${path}.label`)
  for (const key of ['basis', 'meaning', 'pathCertainty']) {
    optionalText(place, key, path)
  }
  for (const key of ['representative', 'needsPlateReconstruction']) {
    if (place[key] !== undefined) {
      expect(typeof place[key] === 'boolean', `${path}.${key}`)
    }
  }
  for (const key of ['point', 'representativePoint']) {
    if (place[key] !== undefined) lonLat(place[key], `${path}.${key}`)
  }
  if (place.kind === 'point') {
    expect(place.point !== undefined || place.geometry !== undefined, path)
  }
  if (place.kind === 'none') {
    expect(
      place.point === undefined &&
        place.representativePoint === undefined &&
        place.geometry === undefined,
      path,
    )
  }
  if (place.geometry !== undefined) {
    validateGeometry(place.geometry, `${path}.geometry`)
    const geometry = object(place.geometry, `${path}.geometry`)
    expect(
      (place.body === 'moon') === (geometry.frame === 'moon'),
      `${path}.geometry.frame`,
    )
    expect(
      geometry.type === 'Point' ||
        (place.kind === 'path' && geometry.type === 'LineString') ||
        (place.kind === 'region' && geometry.type === 'Polygon'),
      `${path}.geometry.type`,
    )
  }
}

export function isLocalAtlasPreview(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    /^\/timeline-of-everything\/archive\/[a-z0-9-]+\.webp$/.test(path)
  )
}

function validateImage(value: unknown, path: string) {
  const image = object(value, path)
  choice(
    image.status,
    ['viewed', 'missing', 'rejected', 'rights-unresolved'],
    `${path}.status`,
  )
  if (image.status === 'viewed') {
    for (const key of ['page', 'license', 'credit', 'alt', 'shows']) {
      nonempty(image[key], `${path}.${key}`)
    }
    https(image.page, `${path}.page`)
    expect(
      image.license === 'Public domain' || typeof image.licenseUrl === 'string',
      `${path}.licenseUrl`,
    )
  }
  for (const key of ['license', 'credit', 'alt', 'shows', 'reason']) {
    optionalText(image, key, path)
  }
  if (image.localPreview !== undefined) {
    expect(
      image.status === 'viewed' && isLocalAtlasPreview(image.localPreview),
      `${path}.localPreview`,
    )
  }
  if (image.page !== undefined) https(image.page, `${path}.page`)
  if (image.licenseUrl !== undefined && image.licenseUrl !== null) {
    https(image.licenseUrl, `${path}.licenseUrl`)
  }
  for (const key of ['width', 'height', 'originalKB']) {
    const number = image[key]
    if (number !== undefined) {
      finite(number, `${path}.${key}`)
      expect(number > 0, `${path}.${key}`)
    }
  }
  if (image.status === 'missing' || image.status === 'rejected') {
    nonempty(image.reason, `${path}.reason`)
  }
}

function validateEvent(value: unknown, path: string): AtlasRecord {
  const e = object(value, path)
  for (const key of ['id', 'title', 'summary', 'caption']) {
    nonempty(e[key], `${path}.${key}`)
  }
  expect(
    typeof e.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.id),
    `${path}.id`,
  )
  tags(e.categories, `${path}.categories`)
  tags(e.regions, `${path}.regions`)
  validateTime(e.time, `${path}.time`)
  validatePlace(e.place, `${path}.place`)
  choice(e.tone, ['dry', 'plain', 'solemn'], `${path}.tone`)
  expect(
    e.tone !== 'dry' ||
      !(e.categories as string[]).some((tag) =>
        ['disaster', 'conflict'].includes(tag.toLowerCase()),
      ),
    `${path}.tone`,
  )
  expect(Array.isArray(e.sources) && e.sources.length > 0, `${path}.sources`)
  for (const entry of e.sources) {
    const source = object(entry, `${path}.source`)
    nonempty(source.title, `${path}.source.title`)
    nonempty(source.supports, `${path}.source.supports`)
    https(source.url, `${path}.source.url`)
    choice(source.kind, ['wikipedia'], `${path}.source.kind`)
    expect(
      String(source.url).startsWith('https://en.wikipedia.org/wiki/'),
      `${path}.source.url (Wikipedia article required)`,
    )
    expect(
      Number.isSafeInteger(source.revision) && Number(source.revision) > 0,
      `${path}.source.revision`,
    )
  }
  https(e.moreInfo, `${path}.moreInfo`)
  validateImage(e.image, `${path}.image`)
  const review = object(e.review, `${path}.review`)
  expect(
    typeof review.needsDecision === 'boolean',
    `${path}.review.needsDecision`,
  )
  nonempty(review.note, `${path}.review.note`)
  choice(review.result, ['agrees', 'corrected'], `${path}.review.result`)
  expect(
    typeof review.checkedOn === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(review.checkedOn),
    `${path}.review.checkedOn`,
  )
  optionalText(e, 'dispute', path)
  const { confidence } = e.time as AtlasTime
  expect(
    (confidence !== 'debated' && confidence !== 'contested') ||
      e.dispute !== undefined,
    `${path}.dispute`,
  )
  return e as AtlasRecord
}

// Editorial preview is not permission to publish or distribute an image.
export function eligibleForEditorialPreview(event: AtlasRecord): boolean {
  return !event.review.needsDecision && event.image.status === 'viewed'
}

export function compareAtlasEvents(a: AtlasRecord, b: AtlasRecord): number {
  return (
    a.time.start - b.time.start ||
    a.time.end - b.time.end ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  )
}

export function validateAtlasDataset(value: unknown): AtlasDataset {
  const data = object(value, 'dataset')
  expect(data.schemaVersion === 1, 'schemaVersion')
  for (const key of ['dataset', 'version', 'generated', 'timeScale']) {
    nonempty(data[key], key)
  }
  choice(data.status, ['private-research', 'reviewed'], 'status')
  expect(Array.isArray(data.events) && data.events.length > 0, 'events')
  const ids = new Set<string>()
  const fingerprints = new Set<string>()
  const events = data.events.map((event, index) => {
    const record = validateEvent(event, `events[${index}]`)
    expect(!ids.has(record.id), `duplicate ID ${record.id}`)
    ids.add(record.id)
    const fingerprint = [
      record.title.trim().toLowerCase(),
      record.time.start,
      record.time.end,
      record.place.label.trim().toLowerCase(),
    ].join('|')
    expect(!fingerprints.has(fingerprint), `duplicate event ${record.id}`)
    fingerprints.add(fingerprint)
    if (data.status === 'reviewed') {
      expect(
        eligibleForEditorialPreview(record),
        `review pending: ${record.id}`,
      )
    }
    return record
  })
  return { ...(data as AtlasDataset), events: events.sort(compareAtlasEvents) }
}

export function importAtlasDataset(text: string): AtlasDataset {
  return validateAtlasDataset(JSON.parse(text))
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [key, canonical(record[key])]),
    )
  }
  return value
}

export function exportAtlasDataset(dataset: AtlasDataset): string {
  return (
    JSON.stringify(canonical(validateAtlasDataset(dataset)), null, 2) + '\n'
  )
}

// Astronomical year 0 is 1 BCE; no Date objects or local timezone.
export function gregorianYearFraction(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
): number {
  expect(Number.isSafeInteger(year), 'year')
  expect(Number.isInteger(month) && month >= 1 && month <= 12, 'month')
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  expect(Number.isInteger(day) && day >= 1 && day <= lengths[month - 1]!, 'day')
  expect(Number.isInteger(hour) && hour >= 0 && hour <= 23, 'hour')
  expect(Number.isInteger(minute) && minute >= 0 && minute <= 59, 'minute')
  expect(Number.isFinite(second) && second >= 0 && second < 60, 'second')
  const before = lengths.slice(0, month - 1).reduce((a, b) => a + b, 0)
  const part = (hour * 3600 + minute * 60 + second) / 86400
  return year + (before + day - 1 + part) / (leap ? 366 : 365)
}
