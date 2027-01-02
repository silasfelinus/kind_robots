import { promises as fs } from 'node:fs'
import path from 'node:path'
import { getImageStorageRoot } from './imageStorageRoot'
import { safeFetch } from './safeFetch'

const SITE_IMAGE = /^\/images\/[A-Za-z0-9_\-/]+\.(webp|png|jpe?g)$/
const MAX_SITE_IMAGE_BYTES = 15 * 1024 * 1024
const SITE_IMAGE_FETCH_TIMEOUT_MS = 15_000

export const DEFAULT_MEDIA_ORIGIN = 'https://media.acrocatranch.com'

export function resolveSiteImageFallbackUrl(
  sitePath: string,
  mediaOrigin = process.env.MEDIA_ORIGIN,
): string | null {
  if (!SITE_IMAGE.test(sitePath) || sitePath.includes('..')) return null
  const rawOrigin = mediaOrigin?.trim() || DEFAULT_MEDIA_ORIGIN
  try {
    const parsed = new URL(rawOrigin)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return `${parsed.origin}${sitePath}`
  } catch {
    return null
  }
}

export async function loadSiteImage(sitePath: string): Promise<Buffer | null> {
  if (!SITE_IMAGE.test(sitePath) || sitePath.includes('..')) return null
  const root = getImageStorageRoot()
  const rootPrefix = root.endsWith(path.sep) ? root : `${root}${path.sep}`
  const absolute = path.resolve(root, sitePath.slice('/images/'.length))
  if (absolute.startsWith(rootPrefix)) {
    try {
      const bytes = await fs.readFile(absolute)
      if (bytes.length && bytes.length <= MAX_SITE_IMAGE_BYTES) return bytes
    } catch {
      // Not on this host's disk; fall back to the configured media origin.
    }
  }

  const fallbackUrl = resolveSiteImageFallbackUrl(sitePath)
  if (!fallbackUrl) return null

  try {
    const response = await safeFetch(
      fallbackUrl,
      {},
      {
        connectTimeoutMs: SITE_IMAGE_FETCH_TIMEOUT_MS,
        signal: AbortSignal.timeout(SITE_IMAGE_FETCH_TIMEOUT_MS),
      },
    )
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      return null
    }
    const declaredLength = Number(response.headers.get('content-length') || 0)
    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_SITE_IMAGE_BYTES
    ) {
      await response.body?.cancel().catch(() => {})
      return null
    }
    const bytes = Buffer.from(await response.arrayBuffer())
    return bytes.length && bytes.length <= MAX_SITE_IMAGE_BYTES ? bytes : null
  } catch {
    return null
  }
}
