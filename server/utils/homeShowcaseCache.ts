import { defineEventHandler, setHeader } from 'h3'
import type { HomeShowcase } from '../../utils/homeShowcase'

export const HOME_SHOWCASE_CACHE_TTL_MS = 60_000
export const HOME_SHOWCASE_CACHE_CONTROL = 'public, max-age=60, s-maxage=60'
export const HOME_SHOWCASE_ERROR_MESSAGE =
  "The showcase couldn't be loaded just now."

export type SingleFlightTtlCacheOptions = {
  ttlMs: number
  now?: () => number
}

export type CachedEntry<T> = {
  value: T
  cachedAt: number
  expiresAt: number
}

export type SingleFlightTtlCache<T> = {
  get: () => Promise<T>
  getEntry: () => Promise<CachedEntry<T>>
  clear: () => void
}

export function createSingleFlightTtlCache<T>(
  load: () => Promise<T>,
  options: SingleFlightTtlCacheOptions,
): SingleFlightTtlCache<T> {
  const { ttlMs, now = Date.now } = options
  let cached: CachedEntry<T> | null = null
  let inFlight: Promise<CachedEntry<T>> | null = null

  function getEntry(): Promise<CachedEntry<T>> {
    if (cached) {
      if (now() < cached.expiresAt) {
        return Promise.resolve(cached)
      }
      cached = null
    }

    if (inFlight) {
      return inFlight
    }

    let pending: Promise<T>
    try {
      pending = Promise.resolve(load())
    } catch (error) {
      return Promise.reject(error)
    }

    const request = pending.then(
      (value) => {
        const cachedAt = now()
        const entry: CachedEntry<T> = {
          value,
          cachedAt,
          expiresAt: cachedAt + ttlMs,
        }
        if (inFlight === request) {
          if (ttlMs > 0) {
            cached = entry
          }
          inFlight = null
        }
        return entry
      },
      (error) => {
        if (inFlight === request) {
          inFlight = null
        }
        throw error
      },
    )

    inFlight = request
    return request
  }

  function get(): Promise<T> {
    return getEntry().then((entry) => entry.value)
  }

  function clear(): void {
    cached = null
    inFlight = null
  }

  return { get, getEntry, clear }
}

export type HomeShowcaseResponse =
  | {
      success: true
      message: string
      data: HomeShowcase
    }
  | {
      success: false
      message: string
      data: null
    }

export type HomeShowcaseHandlerOptions = {
  onError: (error: unknown) => { statusCode?: number }
  ttlMs?: number
  now?: () => number
}

function ttlSecondsOf(ttlMs: number): number {
  return Number.isFinite(ttlMs) ? Math.floor(ttlMs / 1000) : 0
}

export function cacheControlForTtl(ttlMs: number): string {
  const ttlSeconds = ttlSecondsOf(ttlMs)
  if (ttlSeconds <= 0) {
    return 'no-store'
  }
  return `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}`
}

export function createHomeShowcaseHandler(
  loadShowcase: () => Promise<HomeShowcase>,
  options: HomeShowcaseHandlerOptions,
) {
  const rawTtlMs = options.ttlMs ?? HOME_SHOWCASE_CACHE_TTL_MS
  const cachingEnabled = ttlSecondsOf(rawTtlMs) > 0
  const ttlMs = cachingEnabled ? rawTtlMs : 0
  const now = options.now ?? Date.now
  const cacheControl = cacheControlForTtl(ttlMs)
  const cache = createSingleFlightTtlCache(loadShowcase, { ttlMs, now })

  return defineEventHandler(async (event): Promise<HomeShowcaseResponse> => {
    try {
      const entry = await cache.getEntry()
      setHeader(event, 'cache-control', cacheControl)
      if (cachingEnabled) {
        const ageSeconds = Math.max(
          0,
          Math.floor((now() - entry.cachedAt) / 1000),
        )
        setHeader(event, 'age', String(ageSeconds))
      }
      event.node.res.statusCode = 200

      return {
        success: true,
        message: 'Home showcase loaded successfully.',
        data: entry.value,
      }
    } catch (error: unknown) {
      const handled = options.onError(error)
      setHeader(event, 'cache-control', 'no-store')
      event.node.res.statusCode = handled.statusCode || 500

      return {
        success: false,
        message: HOME_SHOWCASE_ERROR_MESSAGE,
        data: null,
      }
    }
  })
}
