export type RangeRead = (start: number, end: number) => Promise<Uint8Array>
export type Inflate = (data: Uint8Array, size: number) => Promise<Uint8Array>
export type ZipEntry = {
  name: string
  method: 0 | 8
  compressedSize: number
  size: number
  offset: number
}
export type EpubChapter = { path: string; title: string }
export type MediaCommand =
  | {
      action: 'play'
      query: string
      kind: 'audio' | 'video' | 'image' | 'document'
    }
  | {
      action:
        | 'pause'
        | 'resume'
        | 'next'
        | 'previous'
        | 'close'
        | 'shuffle'
        | 'mute'
        | 'unmute'
    }

export const MEDIA_CHUNK = 4 * 1024 * 1024
export const MAX_ZIP_DIRECTORY = 8 * 1024 * 1024
export const MAX_ZIP_ENTRIES = 10_000
export const MAX_ZIP_MEMBER = 64 * 1024 * 1024
const pageImage = /\.(?:jpe?g|png|webp|gif|avif)$/i
const imageTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  svg: 'image/svg+xml',
}

function hasControl(value: string) {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

function view(data: Uint8Array) {
  return new DataView(data.buffer, data.byteOffset, data.byteLength)
}

function latin1(data: Uint8Array, start: number, end: number) {
  let text = ''
  for (let at = start; at < end; at++) text += String.fromCharCode(data[at]!)
  return text
}

export function safeMemberName(name: string) {
  if (
    !name ||
    name.length > 1024 ||
    hasControl(name) ||
    name.includes('\\') ||
    name.startsWith('/') ||
    /^[a-z]:/i.test(name)
  )
    return false
  return name
    .replace(/\/$/, '')
    .split('/')
    .every((part) => part !== '' && part !== '.' && part !== '..')
}

export async function readRanges(
  read: RangeRead,
  start: number,
  end: number,
): Promise<Uint8Array> {
  const out = new Uint8Array(end - start + 1)
  for (let at = start; at <= end;) {
    const last = Math.min(end, at + MEDIA_CHUNK - 1)
    const chunk = await read(at, last)
    if (chunk.byteLength !== last - at + 1)
      throw new Error('Media read was cut short')
    out.set(chunk, at - start)
    at = last + 1
  }
  return out
}

export async function readZipDirectory(
  size: number,
  read: RangeRead,
): Promise<ZipEntry[]> {
  if (!Number.isSafeInteger(size) || size < 22)
    throw new Error('Not a readable archive')
  const tailLength = Math.min(size, 0xffff + 22)
  const tail = await readRanges(read, size - tailLength, size - 1)
  const tailView = view(tail)
  let end = -1
  for (let at = tail.length - 22; at >= 0; at--) {
    if (
      tailView.getUint32(at, true) === 0x06054b50 &&
      at + 22 + tailView.getUint16(at + 20, true) === tail.length
    ) {
      end = at
      break
    }
  }
  if (end < 0) throw new Error('Not a readable archive')
  const count = tailView.getUint16(end + 10, true)
  const directorySize = tailView.getUint32(end + 12, true)
  const directoryOffset = tailView.getUint32(end + 16, true)
  const endOffset = size - tailLength + end
  if (
    tailView.getUint16(end + 4, true) !== 0 ||
    tailView.getUint16(end + 6, true) !== 0 ||
    tailView.getUint16(end + 8, true) !== count ||
    count === 0 ||
    count > MAX_ZIP_ENTRIES ||
    directorySize > MAX_ZIP_DIRECTORY ||
    directoryOffset + directorySize > endOffset
  )
    throw new Error('Archive directory is unsupported')
  const directory = await readRanges(
    read,
    directoryOffset,
    directoryOffset + directorySize - 1,
  )
  const directoryView = view(directory)
  const entries: ZipEntry[] = []
  const names = new Set<string>()
  let at = 0
  for (let index = 0; index < count; index++) {
    if (
      at + 46 > directory.length ||
      directoryView.getUint32(at, true) !== 0x02014b50
    )
      throw new Error('Archive directory is damaged')
    const flags = directoryView.getUint16(at + 8, true)
    const method = directoryView.getUint16(at + 10, true)
    const compressedSize = directoryView.getUint32(at + 20, true)
    const uncompressed = directoryView.getUint32(at + 24, true)
    const nameLength = directoryView.getUint16(at + 28, true)
    const extraLength = directoryView.getUint16(at + 30, true)
    const commentLength = directoryView.getUint16(at + 32, true)
    const offset = directoryView.getUint32(at + 42, true)
    const next = at + 46 + nameLength + extraLength + commentLength
    if (next > directory.length) throw new Error('Archive directory is damaged')
    const raw = directory.subarray(at + 46, at + 46 + nameLength)
    const name =
      flags & 0x800 ? new TextDecoder().decode(raw) : latin1(raw, 0, raw.length)
    if (
      flags & 1 ||
      (method !== 0 && method !== 8) ||
      compressedSize === 0xffffffff ||
      uncompressed === 0xffffffff ||
      offset >= directoryOffset ||
      !safeMemberName(name) ||
      names.has(name.toLowerCase())
    )
      throw new Error('Archive member is unsupported')
    names.add(name.toLowerCase())
    if (!name.endsWith('/'))
      entries.push({
        name,
        method: method as 0 | 8,
        compressedSize,
        size: uncompressed,
        offset,
      })
    at = next
  }
  return entries
}

export async function readZipEntry(
  entry: ZipEntry,
  read: RangeRead,
  inflate: Inflate,
  limit = MAX_ZIP_MEMBER,
): Promise<Uint8Array> {
  if (entry.size > limit || entry.compressedSize > limit)
    throw new Error('Archive page is too large')
  const header = await readRanges(read, entry.offset, entry.offset + 29)
  const headerView = view(header)
  if (headerView.getUint32(0, true) !== 0x04034b50)
    throw new Error('Archive member is damaged')
  const start =
    entry.offset +
    30 +
    headerView.getUint16(26, true) +
    headerView.getUint16(28, true)
  const data = entry.compressedSize
    ? await readRanges(read, start, start + entry.compressedSize - 1)
    : new Uint8Array(0)
  const output = entry.method === 0 ? data : await inflate(data, entry.size)
  if (output.byteLength !== entry.size)
    throw new Error('Archive member is damaged')
  return output
}

export function naturalCompare(left: string, right: string) {
  return left.localeCompare(right, undefined, {
    numeric: true,
    sensitivity: 'base',
  })
}

export function comicPages(entries: ZipEntry[]) {
  return entries
    .filter(
      (entry) =>
        pageImage.test(entry.name) &&
        !entry.name
          .split('/')
          .some((part) => part.startsWith('.') || part === '__MACOSX'),
    )
    .sort((left, right) => naturalCompare(left.name, right.name))
}

export function imageType(name: string) {
  return imageTypes[name.split('.').pop()?.toLowerCase() ?? '']
}

function attributes(tag: string) {
  const values: Record<string, string> = {}
  for (const match of tag.matchAll(
    /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,
  ))
    values[match[1]!.toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? '')
  return values
}

function decodeEntities(value: string) {
  return value.replace(
    /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(amp|lt|gt|quot|apos));/gi,
    (whole, decimal, hex, name) => {
      if (decimal || hex) {
        const code = Number.parseInt(decimal ?? hex, decimal ? 10 : 16)
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
      }
      return (
        { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[
          String(name).toLowerCase()
        ] ?? whole
      )
    },
  )
}

export function resolveMemberPath(base: string, href: string) {
  const clean = href.split('#')[0]!.split('?')[0]!
  if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith('/'))
    return null
  let decoded: string
  try {
    decoded = decodeURIComponent(clean)
  } catch {
    return null
  }
  const parts = base.split('/').slice(0, -1)
  for (const part of decoded.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (!parts.length) return null
      parts.pop()
    } else parts.push(part)
  }
  const path = parts.join('/')
  return safeMemberName(path) ? path : null
}

export function epubRootfile(containerXml: string) {
  for (const match of containerXml.matchAll(/<(?:\w+:)?rootfile\b[^>]*>/gi)) {
    const values = attributes(match[0])
    const path = values['full-path']
    if (
      path &&
      (!values['media-type'] ||
        values['media-type'] === 'application/oebps-package+xml')
    )
      return resolveMemberPath('', path)
  }
  return null
}

export function epubChapters(opfXml: string, opfPath: string): EpubChapter[] {
  const manifest = new Map<string, { href: string; type: string }>()
  for (const match of opfXml.matchAll(/<(?:\w+:)?item\b[^>]*>/gi)) {
    const values = attributes(match[0])
    if (values.id && values.href)
      manifest.set(values.id, {
        href: values.href,
        type: values['media-type'] ?? '',
      })
  }
  const chapters: EpubChapter[] = []
  const seen = new Set<string>()
  for (const match of opfXml.matchAll(/<(?:\w+:)?itemref\b[^>]*>/gi)) {
    const values = attributes(match[0])
    const item = values.idref ? manifest.get(values.idref) : undefined
    if (
      !item ||
      values.linear === 'no' ||
      !/^(?:application\/xhtml\+xml|text\/html)$/.test(item.type)
    )
      continue
    const path = resolveMemberPath(opfPath, item.href)
    if (!path || seen.has(path)) continue
    seen.add(path)
    chapters.push({
      path,
      title: path
        .split('/')
        .pop()!
        .replace(/\.x?html?$/i, ''),
    })
    if (chapters.length >= 2000) break
  }
  return chapters
}

export function mediaCommand(text: string): MediaCommand | null {
  const phrase = text
    .trim()
    .replace(/^(?:serendipity\s*[:,]?\s*)/i, '')
    .replace(/[.!?]+$/, '')
    .trim()
  const control =
    /^(pause|resume|next|previous|skip|close|stop|shuffle|mute|unmute)(?:\s+(?:the\s+)?(?:media|music|song|track|video|movie|slideshow|book|comic|reader|playback|player))?$/i.exec(
      phrase,
    )
  if (control) {
    const verb = control[1]!.toLowerCase()
    if (verb === 'skip') return { action: 'next' }
    if (verb === 'stop') return { action: 'close' }
    return { action: verb as Exclude<MediaCommand['action'], 'play'> }
  }
  const play =
    /^(play|read|open|show)\s+(?:the\s+)?(?:(music|songs?|album|track|audio|videos?|movies?|films?|images?|photos?|pictures?|slideshow|books?|comics?|documents?|pdfs?)\s+)?(?:called\s+|named\s+)?(.+)$/i.exec(
      phrase,
    )
  if (!play) return null
  const verb = play[1]!.toLowerCase()
  const subject = play[2]?.toLowerCase()
  const query = play[3]!.replace(/^(?:by|of|from)\s+/i, '').trim()
  if (
    !query ||
    query.length > 120 ||
    hasControl(query) ||
    !subject ||
    (verb === 'read' && !/^(?:books?|comics?|documents?|pdfs?)$/.test(subject))
  )
    return null
  if (/^(?:music|songs?|album|track|audio)$/.test(subject))
    return { action: 'play', query, kind: 'audio' }
  if (/^(?:videos?|movies?|films?)$/.test(subject))
    return { action: 'play', query, kind: 'video' }
  if (/^(?:images?|photos?|pictures?|slideshow)$/.test(subject))
    return { action: 'play', query, kind: 'image' }
  return { action: 'play', query, kind: 'document' }
}
