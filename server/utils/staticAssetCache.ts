// /server/utils/staticAssetCache.ts
//
// Browser and proxy caching for the art, audio and video files in public/.
//
// Nitro gives hashed build output (/_nuxt/) a year-long immutable header and
// every other public file none at all, so each revisit revalidated every
// painting: a MONSTRIQUE room view alone loads about twenty
// (PLAYTHROUGH-REPORT-2026-12-02). These filenames are not content-hashed and
// art is retouched in place under the same name, so the rule is a week with a
// day of stale-while-revalidate, never `immutable`.
//
// Only a successful static file gets it. HTML, /api, the access-checked
// /images/ ArtImage route, Nuxt internals and any response that already chose
// its own Cache-Control (the MONSTRIQUE mature splash and cutscene routes pin
// `private, no-store`) are left exactly as they were.
export const STATIC_MEDIA_CACHE_CONTROL =
  'public, max-age=604800, stale-while-revalidate=86400'

export const STATIC_MEDIA_EXTENSIONS = [
  'avif',
  'gif',
  'ico',
  'jpeg',
  'jpg',
  'mp3',
  'mp4',
  'ogg',
  'png',
  'svg',
  'wav',
  'webm',
  'webp',
] as const

const MEDIA_PATH = new RegExp(
  `\\.(?:${STATIC_MEDIA_EXTENSIONS.join('|')})$`,
  'i',
)

const NEVER_CACHED_PREFIXES = ['/api/', '/images/', '/_']

export type StaticMediaResponse = {
  method: string | undefined
  path: string
  status: number
  matchedRoute: boolean
  existingCacheControl: string | number | string[] | undefined | null
}

export function staticMediaCacheControl(
  response: StaticMediaResponse,
): string | null {
  if (response.method !== 'GET' && response.method !== 'HEAD') return null
  if (response.status !== 200 && response.status !== 304) return null
  if (response.matchedRoute) return null
  if (response.existingCacheControl) return null
  const pathname = (response.path.split('?')[0] ?? '').toLowerCase()
  if (NEVER_CACHED_PREFIXES.some((prefix) => pathname.startsWith(prefix)))
    return null
  if (!MEDIA_PATH.test(pathname)) return null
  return STATIC_MEDIA_CACHE_CONTROL
}
