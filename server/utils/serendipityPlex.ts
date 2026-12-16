import {
  plexCounts,
  plexFailure,
  plexSnapshot,
  type PlexSummary,
} from '../../utils/plexSummary'

const TTL_MS = 30_000
const MAX_STALE_MS = 5 * 60_000
let cache: { value: PlexSummary; expires: number } | null = null
let pending: Promise<PlexSummary> | null = null
let scope = ''
let generation = 0

export async function readPlexSummary(
  endpoint: string,
  token: string,
): Promise<PlexSummary> {
  // Configuration is server-owned. Never accept URLs or tokens from requests.
  // The token stays in a request header and never appears in a URL or response.
  const key = endpoint + '\n' + token
  if (scope !== key) {
    scope = key
    generation++
    cache = null
    pending = null
  }
  if (!endpoint || !token) return plexFailure('unconfigured', null)
  let url: URL
  try {
    url = new URL(endpoint)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.pathname !== '/' && url.pathname !== '')
    )
      return plexFailure('unconfigured', null)
    url.pathname = '/status/sessions'
  } catch {
    return plexFailure('unconfigured', null)
  }

  if (cache && cache.expires > Date.now()) return cache.value
  if (pending) return pending
  const version = generation
  const previous = cache?.value ?? null
  const stale =
    previous?.refreshedAt &&
    Date.now() - Date.parse(previous.refreshedAt) <= MAX_STALE_MS
      ? previous
      : null
  const request = (async (): Promise<PlexSummary> => {
    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: { Accept: 'application/json', 'X-Plex-Token': token },
      })
      if (response.status === 401 || response.status === 403)
        return plexFailure('unauthorized', null)
      if (!response.ok) return plexFailure('unavailable', stale)
      const counts = plexCounts(await response.json())
      return counts
        ? plexSnapshot(counts, new Date().toISOString())
        : plexFailure('unavailable', stale)
    } catch {
      return plexFailure('unavailable', stale)
    }
  })()
  pending = request
  try {
    const value = await request
    if (generation !== version) return plexFailure('unconfigured', null)
    cache = { value, expires: Date.now() + TTL_MS }
    return value
  } finally {
    if (generation === version) pending = null
  }
}
