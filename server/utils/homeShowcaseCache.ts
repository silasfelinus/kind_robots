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

export type SingleFlightTtlCache<T> = {
  get: () => Promise<T>
  clear: () => void
}

export function createSingleFlightTtlCache<T>(
  load: () => Promise<T>,
  options: SingleFlightTtlCacheOptions,
): SingleFlightTtlCache<T> {
  const { ttlMs, now = Date.now } = options
  let cached: { value: T; expiresAt: number } | null = null
  let inFlight: Promise<T> | null = null

  function get(): Promise<T> {
    if (cached) {
      if (now() < cached.expiresAt) {
        return Promise.resolve(cached.value)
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
        if (inFlight === request) {
          if (ttlMs > 0) {
            cached = { value, expiresAt: now() + ttlMs }
          }
          inFlight = null
        }
        return value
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

  function clear(): void {
    cached = null
    inFlight = null
  }

  return { get, clear }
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

export function createHomeShowcaseHandler(
  loadShowcase: () => Promise<HomeShowcase>,
  options: HomeShowcaseHandlerOptions,
) {
  const cache = createSingleFlightTtlCache(loadShowcase, {
    ttlMs: options.ttlMs ?? HOME_SHOWCASE_CACHE_TTL_MS,
    now: options.now,
  })

  return defineEventHandler(async (event): Promise<HomeShowcaseResponse> => {
    try {
      const data = await cache.get()
      setHeader(event, 'cache-control', HOME_SHOWCASE_CACHE_CONTROL)
      event.node.res.statusCode = 200

      return {
        success: true,
        message: 'Home showcase loaded successfully.',
        data,
      }
    } catch (error: unknown) {
      const handled = options.onError(error)
      event.node.res.statusCode = handled.statusCode || 500

      return {
        success: false,
        message: HOME_SHOWCASE_ERROR_MESSAGE,
        data: null,
      }
    }
  })
}
