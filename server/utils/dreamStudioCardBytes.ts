import { open, realpath } from 'node:fs/promises'
import path from 'node:path'
import { resolveConfinedExistingPath } from './artArchiveFileOps'

const MAX_BYTES = 12_000_000

/** Only the canonical local storage namespace. No URL decoding, external
 * requests, redirects, query-string injection or traversal segments. */
export function dreamCardRelativePath(value: string | null): string | null {
  if (!value?.startsWith('/images/')) return null
  const relative = value.slice('/images/'.length)
  if (
    !relative ||
    relative
      .split('/')
      .some(
        (segment) =>
          !segment ||
          segment === '.' ||
          segment === '..' ||
          !/^[a-zA-Z0-9._-]+$/.test(segment),
      )
  )
    return null
  if (!/\.(?:png|jpe?g|webp)$/i.test(relative)) return null
  return relative
}

/** Accept the already-authorized row rather than performing a second
 * unrestricted database lookup by ID. Offload may have removed imageData.
 * Check realpath confinement and bound the bytes before Sharp decodes them. */
export async function readDreamCardBytes(
  image: { imageData: string | null; imagePath: string | null },
  storageRoot: string,
): Promise<Buffer | null> {
  if (image.imageData) {
    const raw = image.imageData
    if (raw.length > 16_000_100) return null
    const base64 = raw.replace(/^data:image\/(?:png|jpe?g|webp);base64,/i, '')
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null
    const bytes = Buffer.from(base64, 'base64')
    return bytes.length > 0 && bytes.length <= MAX_BYTES ? bytes : null
  }
  const relative = dreamCardRelativePath(image.imagePath)
  if (!relative) return null
  try {
    const root = await realpath(path.resolve(storageRoot))
    const absolute = await resolveConfinedExistingPath(root, relative)
    const handle = await open(absolute, 'r')
    try {
      const stat = await handle.stat()
      if (!stat.isFile() || stat.size < 1 || stat.size > MAX_BYTES) return null
      const bytes = Buffer.alloc(stat.size)
      let offset = 0
      while (offset < bytes.length) {
        const result = await handle.read(
          bytes,
          offset,
          bytes.length - offset,
          offset,
        )
        if (!result.bytesRead) return null
        offset += result.bytesRead
      }
      // Reject a concurrently changed file rather than serving partial bytes.
      if ((await handle.stat()).size !== stat.size) return null
      return bytes
    } finally {
      await handle.close()
    }
  } catch {
    return null
  }
}
