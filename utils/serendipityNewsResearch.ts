import type {
  FeedSourceDefinition,
  NewsFeedItem,
} from '../stores/helpers/newsfeed'

export const NEWS_RESEARCH_QUERY_LIMIT = 120
export const NEWS_RESEARCH_BODY_LIMIT = 1024
const MATCH_LIMIT = 10
const ITEMS_PER_SOURCE_LIMIT = 150
const CACHE_MAX_AGE_MS = 24 * 60 * 60_000

export type ResearchSnapshot = {
  source: FeedSourceDefinition
  fetchedAt: number
  items: readonly NewsFeedItem[]
}

export type NewsResearchResult = {
  title: string
  snippet: string
  source: string
  url: string
  publishedAt: string | null
  cachedAt: string
}

export type NewsResearchResponse = {
  status: 'results' | 'no-match' | 'empty-cache'
  sourceCount: number
  items: NewsResearchResult[]
}

export function parseNewsResearchQuery(value: unknown): string[] | null {
  if (typeof value !== 'string' || value.length > NEWS_RESEARCH_QUERY_LIMIT)
    return null
  const normalized = value.normalize('NFKC').toLowerCase()
  if (normalized.length > NEWS_RESEARCH_QUERY_LIMIT) return null
  const terms = [...new Set(normalized.match(/[\p{L}\p{N}]+/gu) ?? [])]
  return terms.length > 0 && terms.length <= 10 ? terms : null
}

function outletHost(host: string) {
  return host.toLowerCase().replace(/^www\./, '')
}

function articleLink(candidate: string, source: FeedSourceDefinition) {
  if (!source.verified || candidate.length > 600) return null
  try {
    const trusted = new URL(source.url)
    const url = new URL(candidate)
    if (
      trusted.protocol !== 'https:' ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      outletHost(url.hostname) !== outletHost(trusted.hostname) ||
      !/^([a-z\d-]+\.)+[a-z]{2,63}$/.test(url.hostname) ||
      /\.(?:localhost|internal|local|test|example|invalid|lan)$/i.test(
        url.hostname,
      )
    )
      return null
    return url.href
  } catch {
    return null
  }
}

function plain(value: string, bound: number) {
  return value
    .slice(0, bound * 2)
    .replace(/<[^>]*>/g, '')
    .replace(/[\p{Cc}\p{Cf}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, bound)
}

function presentDate(value: string, now: number) {
  const ms = Date.parse(value)
  return Number.isFinite(ms) && ms > 0 && ms <= now + CACHE_MAX_AGE_MS
    ? new Date(ms).toISOString()
    : null
}

export function searchCachedNews(
  snapshots: readonly ResearchSnapshot[],
  terms: readonly string[],
  now: number,
): NewsResearchResponse {
  const sources = snapshots.filter(
    ({ source, fetchedAt, items }) =>
      source.verified &&
      source.url.startsWith('https://') &&
      !!items.length &&
      Number.isFinite(fetchedAt) &&
      fetchedAt > 0 &&
      fetchedAt <= now &&
      now - fetchedAt <= CACHE_MAX_AGE_MS,
  )
  if (!sources.length)
    return { status: 'empty-cache', sourceCount: 0, items: [] }

  const unique = new Map<
    string,
    { result: NewsResearchResult; weight: number }
  >()
  for (const { source, fetchedAt, items } of sources) {
    for (const item of items.slice(0, ITEMS_PER_SOURCE_LIMIT)) {
      if (item.sourceId !== source.id) continue
      const url = articleLink(item.url, source)
      if (!url) continue
      const title = plain(item.title, 180)
      const snippet = plain(item.summary, 260)
      if (!title) continue
      const normalizedTitle = title.normalize('NFKC').toLowerCase()
      const haystack =
        normalizedTitle + ' ' + snippet.normalize('NFKC').toLowerCase()
      if (!terms.length || !terms.every((term) => haystack.includes(term)))
        continue
      const weight = terms.filter((term) =>
        normalizedTitle.includes(term),
      ).length
      const result: NewsResearchResult = {
        title,
        snippet,
        source: plain(source.name, 80),
        url,
        publishedAt: presentDate(item.publishedAt, now),
        cachedAt: new Date(fetchedAt).toISOString(),
      }
      if ((unique.get(url)?.weight ?? -1) < weight)
        unique.set(url, { result, weight })
    }
  }
  const items = [...unique.values()]
    .sort(
      (a, b) =>
        b.weight - a.weight ||
        (b.result.publishedAt ?? '').localeCompare(
          a.result.publishedAt ?? '',
        ) ||
        a.result.url.localeCompare(b.result.url),
    )
    .slice(0, MATCH_LIMIT)
    .map(({ result }) => result)
  return {
    status: items.length ? 'results' : 'no-match',
    sourceCount: sources.length,
    items,
  }
}
