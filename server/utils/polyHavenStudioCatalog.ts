import type { StudioCatalogModel } from '../../utils/studioModelCatalog.ts'

const endpoint = 'https://api.polyhaven.com/assets?t=models'
const userAgent =
  'KindRobots/1.0 (https://kindrobots.org/; Animator Studio 3D model catalog)'
const idPattern = /^[a-zA-Z0-9_-]{1,120}$/
const maxResponseBytes = 4 * 1024 * 1024

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function labels(value: unknown) {
  const parts = typeof value === 'string' ? value.split('/') : value
  return Array.isArray(parts)
    ? [
        ...new Set(
          parts
            .filter(
              (s): s is string =>
                typeof s === 'string' && !!s.trim() && s.length <= 120,
            )
            .map((s) => s.trim()),
        ),
      ]
    : []
}

function thumbnail(value: unknown, id: string) {
  if (typeof value !== 'string' || value.length > 500) return null
  try {
    const url = new URL(value)
    if (
      url.origin === 'https://cdn.polyhaven.com' &&
      !url.username &&
      !url.password &&
      url.pathname === `/asset_img/thumbs/${id}.png`
    )
      return url.href
  } catch {
    return null
  }
  return null
}

export function parsePolyHavenModels(payload: unknown): StudioCatalogModel[] {
  const catalog = asRecord(payload)
  if (!catalog) throw new Error('Invalid Poly Haven catalog response.')
  const result: StudioCatalogModel[] = []
  for (const [id, value] of Object.entries(catalog)) {
    if (!idPattern.test(id)) continue
    const model = asRecord(value)
    if (!model || model.type !== 2 || typeof model.name !== 'string') continue
    const title = model.name.trim()
    if (!title || title.length > 200) continue
    result.push({
      id,
      title,
      categories: labels(model.categories ?? model.category),
      tags: labels(model.tags),
      thumbnail: thumbnail(model.thumbnail_url, id),
      sourceUrl: `https://polyhaven.com/a/${id}`,
    })
  }
  if (!result.length) throw new Error('No usable Poly Haven models returned.')
  return result.sort(
    (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  )
}

export async function requestPolyHavenModels(fetcher: typeof fetch = fetch) {
  const response = await fetcher(endpoint, {
    headers: { Accept: 'application/json', 'User-Agent': userAgent },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok || !response.body)
    throw new Error('Poly Haven is unavailable.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let body = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxResponseBytes) {
        await reader.cancel()
        throw new Error('Poly Haven response exceeds the catalog limit.')
      }
      body += decoder.decode(value, { stream: true })
    }
    body += decoder.decode()
  } finally {
    reader.releaseLock()
  }
  return parsePolyHavenModels(JSON.parse(body))
}

let cache: { expires: number; models: StudioCatalogModel[] } | undefined
let pending: Promise<StudioCatalogModel[]> | undefined

export function getPolyHavenModels(): Promise<StudioCatalogModel[]> {
  if (cache && cache.expires > Date.now()) return Promise.resolve(cache.models)
  pending ??= requestPolyHavenModels()
    .then((models) => {
      cache = { models, expires: Date.now() + 30 * 60 * 1000 }
      return models
    })
    .finally(() => {
      pending = undefined
    })
  return pending
}
