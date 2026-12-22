export type MediaKind = 'audio' | 'video' | 'image' | 'model' | 'document'
export type MediaDocumentFormat = 'pdf' | 'epub' | 'cbz' | 'cbr' | 'text'
export type MediaDocument = { format: MediaDocumentFormat; pages?: number }
export type MediaDiscovery = { query: string; kind?: MediaKind }
export const MEDIA_CATEGORIES = [
  'movies',
  'tv',
  'comics',
  'models',
  'music',
  'photos',
  'videos',
  'folders',
  'mature',
] as const
export type MediaCategory = (typeof MEDIA_CATEGORIES)[number]
export type MediaLibrary = {
  id: string
  label: string
  kinds: MediaKind[]
  category: MediaCategory
}
export type MediaItem = {
  id: string
  kind: MediaKind
  name: string
  folder: string
  bytes: number
  metadata?: { title?: string; artist?: string; album?: string }
  document?: MediaDocument
}
export type MediaFolder = { id: string; name: string; parentId: string | null }
export type MusicGroupBy = 'artist' | 'album'
export type MusicGroup = { id: string; name: string; count: number }
export type MediaSelection = { libraryId: string; itemId: string }
export type GalleryArt =
  | { source: 'poster'; of: 'items' | 'folders'; id: string }
  | { source: 'card'; id: string }
  | { source: 'model'; id: string; name: string; bytes: number }
export type GalleryTile =
  | {
      type: 'folder'
      id: string
      name: string
      count: number
      art?: GalleryArt
    }
  | {
      type: 'item'
      id: string
      title: string
      item: MediaItem
      art?: GalleryArt
    }
export type GalleryCrumb = { id: string; name: string }
export type GalleryPage = {
  revision: string
  folder: GalleryCrumb
  trail: GalleryCrumb[]
  tiles: GalleryTile[]
  total: number
  shape: 'poster' | 'wide' | 'square'
}
export const GALLERY_PAGE_SIZE = 60
export const MEDIA_PAGE_SIZE = 40
const libraryId = /^[a-z][a-z0-9-]{0,63}$/
const opaque = /^[0-9a-f]{64}$/
const kindNames = ['audio', 'video', 'image', 'model', 'document']
const documentFormats = ['pdf', 'epub', 'cbz', 'cbr', 'text']

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid media receipt')
  return value as Record<string, unknown>
}

export function hasMediaControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

function named(value: unknown, max: number): string {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > max ||
    hasMediaControlCharacters(value)
  )
    throw new Error('Invalid media label')
  return value
}

function parseMusicMetadata(value: unknown): MediaItem['metadata'] {
  if (value === undefined) return undefined
  const row = record(value)
  if (
    Object.keys(row).some((key) => !['title', 'artist', 'album'].includes(key))
  )
    throw new Error('Invalid music metadata')
  const metadata: NonNullable<MediaItem['metadata']> = {}
  for (const field of ['title', 'artist', 'album'] as const) {
    if (row[field] !== undefined) {
      const label = named(row[field], 160)
      if (/[\u0080-\u009f\u202a-\u202e\u2066-\u2069]/.test(label))
        throw new Error('Invalid music metadata')
      metadata[field] = label
    }
  }
  return Object.keys(metadata).length ? metadata : undefined
}

function parseDocument(value: unknown): MediaDocument {
  const row = record(value)
  if (
    Object.keys(row).some((key) => !['format', 'pages'].includes(key)) ||
    typeof row.format !== 'string' ||
    !documentFormats.includes(row.format) ||
    (row.pages !== undefined &&
      (row.format !== 'cbz' ||
        typeof row.pages !== 'number' ||
        !Number.isSafeInteger(row.pages) ||
        row.pages < 1 ||
        row.pages > 10_000))
  )
    throw new Error('Invalid document metadata')
  return {
    format: row.format as MediaDocumentFormat,
    ...(row.pages !== undefined ? { pages: row.pages as number } : {}),
  }
}

function identifier(value: unknown, pattern: RegExp): string {
  if (typeof value !== 'string' || !pattern.test(value))
    throw new Error('Invalid media identifier')
  return value
}

function mediaKind(value: unknown): MediaKind {
  if (typeof value !== 'string' || !kindNames.includes(value))
    throw new Error('Invalid media kind')
  return value as MediaKind
}

export function trustedMediaOrigin(raw: unknown): URL | null {
  if (typeof raw !== 'string' || !raw.trim()) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
      ? url
      : null
  } catch {
    return null
  }
}

export function mediaDiscovery(text: string): MediaDiscovery | null {
  const match =
    /^(?:serendipity\s*[:,]?\s*)?find\s+(media|music|audio|videos?|images?|artwork|3d\s+models?|models?|books?|comics?|documents?|pdfs?)\s+(.+)$/i.exec(
      text.trim(),
    )
  if (
    !match ||
    !match[2] ||
    match[2].length > 120 ||
    hasMediaControlCharacters(match[2])
  )
    return null
  const query = match[2].trim()
  if (!query) return null
  const subject = match[1]?.toLowerCase()
  if (subject === 'music' || subject === 'audio')
    return { query, kind: 'audio' }
  if (subject === 'video' || subject === 'videos')
    return { query, kind: 'video' }
  if (subject === 'image' || subject === 'images' || subject === 'artwork')
    return { query, kind: 'image' }
  if (subject?.includes('model')) return { query, kind: 'model' }
  if (subject && subject !== 'media') return { query, kind: 'document' }
  return { query }
}

function parseLibrary(value: unknown): MediaLibrary {
  const row = record(value)
  if (
    !Array.isArray(row.kinds) ||
    !row.kinds.length ||
    row.kinds.length > 16 ||
    row.kinds.some(
      (kind) =>
        typeof kind !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(kind),
    )
  )
    throw new Error('Invalid media library kinds')
  const kinds = [
    ...new Set(
      (row.kinds as string[]).filter((kind) => kindNames.includes(kind)),
    ),
  ] as MediaKind[]
  if (!kinds.length) throw new Error('Unsupported media library kinds')
  const label = named(row.label, 80)
  return {
    id: identifier(row.id, libraryId),
    label,
    kinds,
    category: libraryCategory(row.category, row.mature === true, label, kinds),
  }
}

function libraryCategory(
  value: unknown,
  mature: boolean,
  label: string,
  kinds: MediaKind[],
): MediaCategory {
  if (mature) return 'mature'
  if (
    typeof value === 'string' &&
    value !== 'mature' &&
    (MEDIA_CATEGORIES as readonly string[]).includes(value)
  )
    return value as MediaCategory
  if (/\b(?:comics?|manga|graphic ?novels?)\b/i.test(label)) return 'comics'
  if (kinds.length === 1 && kinds[0] === 'document') return 'comics'
  if (
    kinds.includes('model') &&
    !kinds.includes('video') &&
    !kinds.includes('audio')
  )
    return 'models'
  if (kinds.every((kind) => kind === 'audio')) return 'music'
  if (kinds.every((kind) => kind === 'video')) return 'videos'
  return kinds.includes('image') && !kinds.includes('audio')
    ? 'photos'
    : 'folders'
}

function parseArt(value: unknown): GalleryArt | undefined {
  if (value === undefined) return undefined
  const art = record(value)
  const id = identifier(art.id, opaque)
  if (art.source === 'poster' && (art.of === 'items' || art.of === 'folders'))
    return { source: 'poster', of: art.of, id }
  if (art.source === 'card') return { source: 'card', id }
  if (
    art.source === 'model' &&
    typeof art.bytes === 'number' &&
    Number.isSafeInteger(art.bytes) &&
    art.bytes > 0
  )
    return { source: 'model', id, name: named(art.name, 512), bytes: art.bytes }
  return undefined
}

function parseCrumb(value: unknown): GalleryCrumb {
  const row = record(value)
  return { id: identifier(row.id, opaque), name: named(row.name, 512) }
}

function galleryItem(value: unknown, library: MediaLibrary): MediaItem {
  const item = record(value)
  const kind = mediaKind(item.kind)
  if (
    !library.kinds.includes(kind) ||
    typeof item.bytes !== 'number' ||
    !Number.isSafeInteger(item.bytes) ||
    item.bytes < 1 ||
    item.bytes > 32 * 1024 ** 3
  )
    throw new Error('Invalid gallery item')
  const metadata =
    kind === 'audio' ? parseMusicMetadata(item.metadata) : undefined
  const document =
    kind === 'document' && item.document !== undefined
      ? parseDocument(item.document)
      : undefined
  return {
    id: identifier(item.id, opaque),
    kind,
    name: named(item.name, 512),
    folder: identifier(item.folder, opaque),
    bytes: item.bytes,
    ...(metadata ? { metadata } : {}),
    ...(document ? { document } : {}),
  }
}

function videoTitle(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const video = value as Record<string, unknown>
  const title =
    typeof video.title === 'string' &&
    video.title.length <= 200 &&
    !hasMediaControlCharacters(video.title)
      ? video.title.trim()
      : ''
  const year =
    typeof video.year === 'number' && Number.isSafeInteger(video.year)
      ? ' · ' + video.year
      : ''
  return title ? title + year : ''
}

function plainTitle(name: string) {
  const stem = name.replace(/\.[a-z0-9]{1,5}$/i, '')
  return stem.replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim() || name
}

export function galleryShape(library: MediaLibrary, poster: boolean) {
  if (poster || library.category === 'comics') return 'poster' as const
  if (library.kinds.every((kind) => kind === 'video')) return 'wide' as const
  return 'square' as const
}

export function parseGalleryPage(
  value: unknown,
  library: MediaLibrary,
  offset: number,
  expectedRevision?: string,
): GalleryPage {
  const row = record(value)
  const received = parseLibrary(row.library)
  const revision = identifier(row.revision, opaque)
  if (
    received.id !== library.id ||
    (expectedRevision && revision !== expectedRevision) ||
    !Array.isArray(row.tiles) ||
    row.tiles.length > 200 ||
    !Array.isArray(row.trail) ||
    row.trail.length > 64 ||
    typeof row.total !== 'number' ||
    !Number.isSafeInteger(row.total) ||
    row.total < 0 ||
    row.total > 250_000 ||
    row.tiles.length > Math.max(0, row.total - offset)
  )
    throw new Error('Invalid gallery page')
  const tiles = row.tiles.map((value): GalleryTile => {
    const tile = record(value)
    if (tile.type === 'folder') {
      if (
        typeof tile.count !== 'number' ||
        !Number.isSafeInteger(tile.count) ||
        tile.count < 0
      )
        throw new Error('Invalid gallery folder')
      return {
        type: 'folder',
        id: identifier(tile.id, opaque),
        name: named(tile.name, 512),
        count: tile.count,
        ...(parseArt(tile.art) ? { art: parseArt(tile.art)! } : {}),
      }
    }
    if (tile.type !== 'item') throw new Error('Invalid gallery tile')
    const item = galleryItem(tile.item, library)
    const title =
      (typeof tile.title === 'string' &&
      tile.title.length <= 512 &&
      !hasMediaControlCharacters(tile.title)
        ? tile.title
        : '') ||
      videoTitle(record(tile.item).video) ||
      item.metadata?.title ||
      plainTitle(item.name)
    const art = parseArt(tile.art)
    return { type: 'item', id: item.id, title, item, ...(art ? { art } : {}) }
  })
  if (new Set(tiles.map((tile) => tile.type + tile.id)).size !== tiles.length)
    throw new Error('Duplicate gallery tile')
  return {
    revision,
    folder: parseCrumb(row.folder),
    trail: row.trail.map(parseCrumb),
    tiles,
    total: row.total,
    shape: galleryShape(library, row.shape === 'poster'),
  }
}

export function parseGalleryCover(value: unknown) {
  const row = record(value)
  if (
    typeof row.count !== 'number' ||
    !Number.isSafeInteger(row.count) ||
    row.count < 0
  )
    throw new Error('Invalid library cover')
  return { art: parseArt(row.art), count: row.count }
}

function supportedLibrary(value: unknown) {
  const row = record(value)
  return (
    !Array.isArray(row.kinds) ||
    !row.kinds.length ||
    row.kinds.some(
      (kind) =>
        typeof kind !== 'string' ||
        !/^[a-z][a-z0-9-]{0,31}$/.test(kind) ||
        kindNames.includes(kind),
    )
  )
}

export function parseMediaLibraries(value: unknown, account: number) {
  const row = record(value)
  if (
    row.actorId !== account ||
    !Array.isArray(row.libraries) ||
    row.libraries.length > 32
  )
    throw new Error('Media catalog account or library mismatch')
  const libraries = row.libraries.filter(supportedLibrary).map(parseLibrary)
  if (new Set(libraries.map((library) => library.id)).size !== libraries.length)
    throw new Error('Duplicate media library')
  return libraries
}

export function parseMediaPage(
  value: unknown,
  library: MediaLibrary,
  offset: number,
  kind?: MediaKind,
  expectedRevision?: string,
) {
  const row = record(value)
  const received = parseLibrary(row.library)
  const revision = identifier(row.revision, opaque)
  if (
    received.id !== library.id ||
    received.kinds.some((entry) => !library.kinds.includes(entry)) ||
    (expectedRevision && revision !== expectedRevision) ||
    !Array.isArray(row.items) ||
    row.items.length > MEDIA_PAGE_SIZE ||
    typeof row.total !== 'number' ||
    !Number.isSafeInteger(row.total) ||
    row.total < 0 ||
    row.total > 250_000
  )
    throw new Error('Invalid media page')
  const items = row.items.map((value): MediaItem => {
    const item = record(value)
    const itemKind = mediaKind(item.kind)
    if (
      !library.kinds.includes(itemKind) ||
      (kind && itemKind !== kind) ||
      typeof item.bytes !== 'number' ||
      !Number.isSafeInteger(item.bytes) ||
      item.bytes < 1 ||
      item.bytes > 32 * 1024 ** 3
    )
      throw new Error('Invalid media item')
    if (itemKind !== 'audio' && item.metadata !== undefined)
      throw new Error('Invalid metadata kind')
    if (itemKind !== 'document' && item.document !== undefined)
      throw new Error('Invalid document kind')
    const metadata = parseMusicMetadata(item.metadata)
    const document =
      itemKind === 'document' ? parseDocument(item.document) : undefined
    return {
      id: identifier(item.id, opaque),
      kind: itemKind,
      name: named(item.name, 512),
      folder: identifier(item.folder, opaque),
      bytes: item.bytes,
      ...(metadata ? { metadata } : {}),
      ...(document ? { document } : {}),
    }
  })
  if (
    new Set(items.map((item) => item.id)).size !== items.length ||
    items.length !== Math.min(MEDIA_PAGE_SIZE, Math.max(0, row.total - offset))
  )
    throw new Error('Invalid media page count')
  const next = offset + items.length < row.total ? offset + items.length : null
  if (row.nextOffset !== next) throw new Error('Invalid media continuation')
  return { items, revision, total: row.total, nextOffset: next }
}

export function parseMusicGroupPage(
  value: unknown,
  offset: number,
  expectedRevision?: string,
) {
  const row = record(value)
  const revision = identifier(row.revision, opaque)
  if (
    (expectedRevision && expectedRevision !== revision) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Array.isArray(row.groups) ||
    row.groups.length > MEDIA_PAGE_SIZE ||
    typeof row.total !== 'number' ||
    !Number.isSafeInteger(row.total) ||
    row.total < 0 ||
    row.total > 250_000
  )
    throw new Error('Invalid music group page')
  const groups = row.groups.map((value): MusicGroup => {
    const group = record(value)
    const name = named(group.name, 323)
    if (
      /[\u0080-\u009f\u202a-\u202e\u2066-\u2069]/.test(name) ||
      typeof group.count !== 'number' ||
      !Number.isSafeInteger(group.count) ||
      group.count < 1 ||
      group.count > 250_000
    )
      throw new Error('Invalid music group')
    return { id: identifier(group.id, opaque), name, count: group.count }
  })
  if (
    new Set(groups.map((group) => group.id)).size !== groups.length ||
    groups.length !== Math.min(MEDIA_PAGE_SIZE, Math.max(0, row.total - offset))
  )
    throw new Error('Invalid music group count')
  const nextOffset =
    offset + groups.length < row.total ? offset + groups.length : null
  if (row.nextOffset !== nextOffset)
    throw new Error('Invalid music group continuation')
  return { groups, revision, total: row.total, nextOffset }
}

export function parseMediaFolderPage(
  value: unknown,
  parentId: string | null,
  offset: number,
  expectedRevision?: string,
) {
  const row = record(value)
  const revision = identifier(row.revision, opaque)
  if (
    (expectedRevision && revision !== expectedRevision) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > 250_000 ||
    !Array.isArray(row.folders) ||
    row.folders.length > MEDIA_PAGE_SIZE
  )
    throw new Error('Invalid folder page')
  const folders = row.folders.map((value): MediaFolder => {
    const folder = record(value)
    const name = named(folder.name, 512)
    if (
      folder.parentId !== parentId ||
      /[/\\\u0080-\u009f\u202a-\u202e\u2066-\u2069]/.test(name) ||
      name === '.' ||
      name === '..'
    )
      throw new Error('Invalid folder')
    return { id: identifier(folder.id, opaque), name, parentId }
  })
  if (
    new Set(folders.map((folder) => folder.id)).size !== folders.length ||
    folders.some((folder) => folder.id === parentId) ||
    (row.nextOffset !== null &&
      (folders.length !== MEDIA_PAGE_SIZE ||
        row.nextOffset !== offset + folders.length ||
        row.nextOffset > 250_000))
  )
    throw new Error('Invalid folder continuation')
  return { folders, revision, nextOffset: row.nextOffset as number | null }
}
