// /server/utils/newsfeed.ts
//
// RSS/Atom aggregation for the newsfeed feature (conductor projects/newsfeed
// t-005, per DESIGN-BRIEF.md). Deliberately dependency-free: feeds are simple,
// well-formed RSS 2.0 / Atom documents and a handful of known tags don't
// justify a full XML parser dependency yet ("smallest reliable ingestion
// approach", DESIGN-BRIEF.md). Never throws -- a broken or slow source must
// not blank the rest of the feed, so failures are captured as data, not
// exceptions.
// Relative import (not the `@/` alias) so this module -- and its regression
// test, utils/scripts/verifyNewsfeedAggregation.ts -- can be run directly via
// tsx without a Nuxt build step.
import type {
  FeedDefinition,
  FeedSourceDefinition,
  NewsFeedItem,
} from '../../stores/helpers/newsfeed'
import { FEED_SOURCES, getFeedSources } from '../../stores/helpers/newsfeed'
import type { ResearchSnapshot } from '../../utils/serendipityNewsResearch'

const MAX_SUMMARY_LENGTH = 280
const MAX_TITLE_LENGTH = 200
const FETCH_TIMEOUT_MS = 8000
// Stale-source tolerance: when a source's live fetch fails, serve its last
// successful result instead of dropping it to zero items -- as long as that
// result isn't older than this bound. Beyond the bound we'd rather show
// nothing than pass off week-old headlines as current, so the fallback
// expires like the live fetch would have anyway. In-memory only (per
// process), so it's a pure improvement over always-empty on a warm instance
// and a no-op (same as before) on a cold one.
const STALE_FALLBACK_MAX_AGE_MS = 24 * 60 * 60 * 1000

interface SourceCacheEntry {
  items: NewsFeedItem[]
  fetchedAt: number
}

const lastGoodSourceItems = new Map<string, SourceCacheEntry>()

export function readCachedNewsResearchSources(): ResearchSnapshot[] {
  return FEED_SOURCES.flatMap((source) => {
    const cached = lastGoodSourceItems.get(source.id)
    return source.verified && cached ? [{ source, ...cached }] : []
  })
}

/** What one source gave last, for a caller with a source of its own. */
export function cachedSourceItems(sourceId: string): NewsFeedItem[] {
  return lastGoodSourceItems.get(sourceId)?.items ?? []
}

interface RawFeedEntry {
  title?: string
  link?: string
  description?: string
  pubDate?: string
  guid?: string
  image?: string
  categories: string[]
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

function stripCdata(value: string): string {
  const match = value.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/)
  return match ? (match[1] ?? '') : value
}

function extractTag(block: string, tag: string): string | undefined {
  const match = block.match(
    new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'),
  )
  return match ? decodeEntities(stripCdata(match[1] ?? '').trim()) : undefined
}

function extractAttr(
  block: string,
  tag: string,
  attr: string,
): string | undefined {
  const match = block.match(
    new RegExp(`<${tag}[^>]*\\b${attr}=["']([^"']+)["'][^>]*/?>`, 'i'),
  )
  return match ? match[1] : undefined
}

function extractCategories(block: string): string[] {
  const categories: string[] = []
  const re =
    /<category\b[^>]*>([\s\S]*?)<\/category>|<category\b[^>]*\bterm=["']([^"']+)["'][^>]*\/?>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(block))) {
    const value = match[1]
      ? decodeEntities(stripCdata(match[1]).trim())
      : match[2]
    if (value) categories.push(value)
  }
  return categories
}

/** Strips tags/entities and truncates -- feed HTML is never rendered raw. */
export function sanitizeText(
  html: string,
  maxLength = MAX_SUMMARY_LENGTH,
): string {
  const collapsed = decodeEntities(stripCdata(html))
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (collapsed.length <= maxLength) return collapsed
  return `${collapsed.slice(0, maxLength - 1).trimEnd()}…`
}

/**
 * Several RSS generators repeat the headline as the first sentence of the
 * description. The card already renders the headline, so remove only an exact
 * case-insensitive prefix at a word/punctuation boundary.
 */
export function stripLeadingDuplicateTitle(
  summary: string,
  title: string,
): string {
  const cleanSummary = summary.trim()
  const cleanTitle = title.trim()
  if (!cleanSummary || !cleanTitle) return cleanSummary

  const prefix = cleanSummary.slice(0, cleanTitle.length)
  if (prefix.toLocaleLowerCase() !== cleanTitle.toLocaleLowerCase()) {
    return cleanSummary
  }

  const boundary = cleanSummary.charAt(cleanTitle.length)
  if (boundary && !/[\s:|–—-]/.test(boundary)) return cleanSummary

  return cleanSummary
    .slice(cleanTitle.length)
    .replace(/^[\s:|–—-]+/, '')
    .trim()
}

export function parseFeedXml(xml: string): RawFeedEntry[] {
  const rssItems = xml.match(/<item\b[\s\S]*?<\/item>/gi)
  if (rssItems) {
    return rssItems.map((block) => ({
      title: extractTag(block, 'title'),
      link: extractTag(block, 'link') || extractAttr(block, 'link', 'href'),
      description:
        extractTag(block, 'description') ||
        extractTag(block, 'content:encoded'),
      pubDate: extractTag(block, 'pubDate') || extractTag(block, 'dc:date'),
      guid: extractTag(block, 'guid'),
      image:
        extractAttr(block, 'enclosure', 'url') ||
        extractAttr(block, 'media:content', 'url') ||
        extractAttr(block, 'media:thumbnail', 'url'),
      categories: extractCategories(block),
    }))
  }

  const atomEntries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi)
  if (atomEntries) {
    return atomEntries.map((block) => ({
      title: extractTag(block, 'title'),
      link: extractAttr(block, 'link', 'href') || extractTag(block, 'link'),
      description: extractTag(block, 'summary') || extractTag(block, 'content'),
      pubDate: extractTag(block, 'updated') || extractTag(block, 'published'),
      guid: extractTag(block, 'id'),
      categories: extractCategories(block),
    }))
  }

  return []
}

function stableId(sourceId: string, raw: RawFeedEntry): string {
  const basis = raw.guid || raw.link || `${sourceId}:${raw.title ?? ''}`
  let hash = 0
  for (let i = 0; i < basis.length; i += 1) {
    hash = (hash * 31 + basis.charCodeAt(i)) | 0
  }
  return `${sourceId}-${(hash >>> 0).toString(36)}`
}

function parseDate(value: string | undefined): string {
  if (!value) return new Date(0).toISOString()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime())
    ? new Date(0).toISOString()
    : parsed.toISOString()
}

export function normalizeEntry(
  raw: RawFeedEntry,
  source: FeedSourceDefinition,
): NewsFeedItem | null {
  if (!raw.title || !raw.link) return null

  const title = sanitizeText(raw.title, MAX_TITLE_LENGTH)
  const fullSummary = raw.description
    ? sanitizeText(raw.description, Number.MAX_SAFE_INTEGER)
    : ''
  const summary = sanitizeText(stripLeadingDuplicateTitle(fullSummary, title))

  return {
    id: stableId(source.id, raw),
    title,
    summary,
    source: source.name,
    sourceId: source.id,
    url: raw.link,
    publishedAt: parseDate(raw.pubDate),
    category: raw.categories,
    image: raw.image,
    perspective: source.perspective
      ? {
          label: source.perspective.label,
          source: source.perspective.source,
          confidence: source.perspective.confidence,
        }
      : undefined,
  }
}

export interface SourceFetchResult {
  sourceId: string
  items: NewsFeedItem[]
  error?: string
  /** True when `items` came from the last-known-good cache, not this fetch. */
  stale?: boolean
}

/** Falls back to the last successful fetch for this source, if any and not too old. */
function staleFallback(
  sourceId: string,
  error: string,
): SourceFetchResult | null {
  const cached = lastGoodSourceItems.get(sourceId)
  if (!cached) return null
  if (Date.now() - cached.fetchedAt > STALE_FALLBACK_MAX_AGE_MS) return null

  return { sourceId, items: cached.items, error, stale: true }
}

export async function fetchSourceItems(
  source: FeedSourceDefinition,
): Promise<SourceFetchResult> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    let res: Response
    let xml = ''
    try {
      res = await fetch(source.url, {
        signal: controller.signal,
        headers: {
          Accept:
            'application/rss+xml, application/atom+xml, application/xml, text/xml',
        },
      })
      if (res.ok) xml = await res.text()
    } finally {
      clearTimeout(timeout)
    }

    if (!res.ok) {
      const error = `HTTP ${res.status}`
      return (
        staleFallback(source.id, error) || {
          sourceId: source.id,
          items: [],
          error,
        }
      )
    }

    const items = parseFeedXml(xml)
      .map((raw) => normalizeEntry(raw, source))
      .filter((item): item is NewsFeedItem => item !== null)

    lastGoodSourceItems.set(source.id, { items, fetchedAt: Date.now() })
    return { sourceId: source.id, items }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown fetch error'
    console.warn(`📰 Newsfeed source "${source.id}" failed: ${message}`)
    return (
      staleFallback(source.id, message) || {
        sourceId: source.id,
        items: [],
        error: message,
      }
    )
  }
}

const COLLECT_EVERY_MS = 60 * 60 * 1000
const COLLECT_RETRY_MS = 5 * 60 * 1000
const COLLECT_WAIT_MS = 10_000
const lastCollectAttempt = new Map<string, number>()
let collecting: Promise<unknown> | null = null

/**
 * Loads the verified sources that nobody has loaded in the last hour, so a
 * news question has something to search after a restart. Only the fixed source
 * list is contacted and the question itself is never sent. Callers share one
 * run, wait a bounded time, and a silent source is left alone for five minutes.
 */
export async function collectNewsSources(
  sources: readonly FeedSourceDefinition[] = FEED_SOURCES,
  waitMs = COLLECT_WAIT_MS,
): Promise<void> {
  if (!collecting) {
    const now = Date.now()
    const due = sources.filter(
      ({ id, verified }) =>
        verified &&
        now - (lastGoodSourceItems.get(id)?.fetchedAt ?? 0) >=
          COLLECT_EVERY_MS &&
        now - (lastCollectAttempt.get(id) ?? 0) >= COLLECT_RETRY_MS,
    )
    if (!due.length) return
    for (const { id } of due) lastCollectAttempt.set(id, now)
    const run: Promise<unknown> = Promise.all(due.map(fetchSourceItems))
    collecting = run
    void run.finally(() => {
      if (collecting === run) collecting = null
    })
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  await Promise.race([
    collecting,
    new Promise((resolve) => {
      timer = setTimeout(resolve, waitMs)
    }),
  ])
  clearTimeout(timer)
}

export interface AggregatedFeed {
  slug: string
  items: NewsFeedItem[]
  sourceErrors: Array<{ sourceId: string; error: string; stale?: boolean }>
}

/*
 * WHOLE WORDS, NOT SUBSTRINGS. `includeTags` and `excludeTags` were declared but
 * never used by any feed, and a plain `.includes()` is why they could not be:
 * the tag that matters most here is "ai", and as a substring that matches said,
 * maintain, available, again, detail, campaign, and most of the English
 * language. A feed narrowed with it would have filtered nothing.
 *
 * The boundary is non-alphanumeric on both sides, so "ai" matches "AI",
 * "AI-generated", "(AI)" and "about AI." but not "said" -- which is what makes
 * a broad-but-fresh source usable as an AI source.
 */
const tagPatterns = new Map<string, RegExp>()

function tagPattern(tag: string): RegExp {
  const key = tag.toLowerCase()
  let pattern = tagPatterns.get(key)
  if (!pattern) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i')
    tagPatterns.set(key, pattern)
  }
  return pattern
}

function matchesTagFilters(item: NewsFeedItem, feed: FeedDefinition): boolean {
  const haystack = [item.title, item.summary, ...item.category]
    .join(' ')
    .toLowerCase()

  if (feed.excludeTags?.some((tag) => tagPattern(tag).test(haystack))) {
    return false
  }
  if (feed.includeTags?.length) {
    return feed.includeTags.some((tag) => tagPattern(tag).test(haystack))
  }
  return true
}

/**
 * Registry entries marked unverified are retained as research notes, but they
 * are known-dead endpoints and must not become a permanent error banner.
 */
export function getRunnableFeedSources(
  feed: FeedDefinition,
): FeedSourceDefinition[] {
  return getFeedSources(feed).filter((source) => source.verified)
}

/** Fetches every source in a feed in parallel and merges into one sorted, deduped list. */
export async function aggregateFeed(
  feed: FeedDefinition,
): Promise<AggregatedFeed> {
  const sources = getRunnableFeedSources(feed)
  const results = await Promise.all(
    sources.map((source) => fetchSourceItems(source)),
  )

  const seen = new Set<string>()
  const items: NewsFeedItem[] = []
  const sourceErrors: AggregatedFeed['sourceErrors'] = []

  for (const result of results) {
    if (result.error)
      sourceErrors.push({
        sourceId: result.sourceId,
        error: result.error,
        ...(result.stale ? { stale: true } : {}),
      })

    for (const item of result.items) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      if (matchesTagFilters(item, feed)) items.push(item)
    }
  }

  items.sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))

  return { slug: feed.slug, items, sourceErrors }
}
