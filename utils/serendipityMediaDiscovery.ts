export type MediaKind = 'audio' | 'video' | 'image' | 'model' | 'document'
export type MediaDocumentFormat = 'pdf' | 'epub' | 'cbz' | 'cbr' | 'text'
export type MediaDocument = { format: MediaDocumentFormat; pages?: number }
export type MediaDiscovery = { query: string; kind?: MediaKind }
export type MediaLibrary = { id: string; label: string; kinds: MediaKind[] }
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
  return {
    id: identifier(row.id, libraryId),
    label: named(row.label, 80),
    kinds,
  }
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
