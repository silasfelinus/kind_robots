import { createError, getRequestIP, type H3Event } from 'h3'
import prisma from './prisma'
import {
  encodeMissionEventLog,
  isMissionPitchEventType,
  parseMissionEventLog,
  type MissionEventInput,
  type MissionEventLog,
  type MissionEventType,
} from '~/utils/missionMetricsContract'

const MISSION_LOG_USERNAME = 'rainbow-metrics'
const RATE_WINDOW_MS = 60_000
const RATE_WINDOW_MAX_EVENTS = 30
const PITCH_TALLY_CACHE_MS = 30_000
const PITCH_EVENT_MARKER = '"event":"pitch_'

type RateWindow = {
  count: number
  resetAt: number
}

const rateWindows = new Map<string, RateWindow>()

export type MissionPitchTally = {
  pitch: string
  up: number
  down: number
  shares: number
  sharesByChannel: Array<{
    channel: string
    count: number
  }>
}

export type MissionPitchTallies = {
  pitches: MissionPitchTally[]
  totals: {
    up: number
    down: number
    shares: number
  }
  privacy: {
    visitorIdsStored: false
    ipAddressesStored: false
    exactEventTimesStored: false
    votesTiedToPeople: false
  }
}

export type MissionMetricSummary = {
  period: {
    days: number
    since: string
    through: string
  }
  visits: {
    first: number
    returning: number
    total: number
  }
  fundraiserClicks: {
    total: number
    byAttribution: Array<{
      source: string
      campaign: string
      count: number
    }>
    byPlacement: Array<{
      placement: string
      count: number
    }>
  }
  contributions: {
    human: number
    agent: number
    total: number
  }
  usefulObjects: {
    generatedArt: number
    publicAttachments: number
  }
  pitches: MissionPitchTally[]
  daily: Array<{
    date: string
    visit: number
    returnVisit: number
    fundraiserClick: number
  }>
  privacy: {
    visitorIdsStored: false
    ipAddressesStored: false
    exactEventTimesStored: false
    referrersStored: false
    userAgentsStored: false
    donationIdentitiesKnown: false
    donationAmountsKnown: false
  }
}

function rateLimitKey(event: H3Event): string {
  // The address is held only in process memory for this one-minute anti-abuse
  // window. It is never written to Log, returned by the API, or combined with
  // any other signal to form a visitor identifier.
  return getRequestIP(event, { xForwardedFor: true }) || 'unknown'
}

function sweepExpiredRateWindows(now: number): void {
  for (const [key, value] of rateWindows) {
    if (value.resetAt <= now) rateWindows.delete(key)
  }
}

export function assertMissionEventRateLimit(event: H3Event): void {
  const now = Date.now()
  sweepExpiredRateWindows(now)

  const key = rateLimitKey(event)
  const current = rateWindows.get(key)

  if (!current) {
    rateWindows.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return
  }

  if (current.count >= RATE_WINDOW_MAX_EVENTS) {
    event.node.res.setHeader(
      'Retry-After',
      String(Math.max(1, Math.ceil((current.resetAt - now) / 1000))),
    )
    throw createError({
      statusCode: 429,
      message: 'Too many mission metric events. Please try again shortly.',
    })
  }

  current.count += 1
}

function utcDayBucket(value = new Date()): Date {
  const day = new Date(value)
  day.setUTCHours(0, 0, 0, 0)
  return day
}

export async function recordMissionEvent(
  input: MissionEventInput,
): Promise<void> {
  await prisma.log.create({
    data: {
      message: encodeMissionEventLog(input),
      username: MISSION_LOG_USERNAME,
      userId: null,
      // Mission reporting needs daily trends, not an exact click timestamp.
      timestamp: utcDayBucket(),
    },
  })

  if (isMissionPitchEventType(input.event)) clearMissionPitchTallyCache()
}

function periodStart(days: number): Date {
  const start = utcDayBucket()
  start.setUTCDate(start.getUTCDate() - (days - 1))
  return start
}

function addCount(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1)
}

function eventKeyForDay(
  event: MissionEventType,
): 'visit' | 'returnVisit' | 'fundraiserClick' | null {
  if (event === 'visit') return 'visit'
  if (event === 'return_visit') return 'returnVisit'
  if (event === 'fundraiser_click') return 'fundraiserClick'
  return null
}

type PitchCounter = {
  up: number
  down: number
  shares: number
  channels: Map<string, number>
}

function addPitchEvent(
  counters: Map<string, PitchCounter>,
  parsed: MissionEventLog,
  count: number,
): void {
  if (!isMissionPitchEventType(parsed.event) || parsed.pitch === 'none') return

  const counter = counters.get(parsed.pitch) ?? {
    up: 0,
    down: 0,
    shares: 0,
    channels: new Map<string, number>(),
  }

  if (parsed.event === 'pitch_upvote') counter.up += count
  if (parsed.event === 'pitch_upvote_undo') counter.up -= count
  if (parsed.event === 'pitch_downvote') counter.down += count
  if (parsed.event === 'pitch_downvote_undo') counter.down -= count
  if (parsed.event === 'pitch_share') {
    counter.shares += count
    counter.channels.set(
      parsed.channel,
      (counter.channels.get(parsed.channel) ?? 0) + count,
    )
  }

  counters.set(parsed.pitch, counter)
}

function finishPitchTallies(
  counters: Map<string, PitchCounter>,
): MissionPitchTally[] {
  return [...counters.entries()]
    .map(([pitch, counter]) => ({
      pitch,
      up: Math.max(0, counter.up),
      down: Math.max(0, counter.down),
      shares: Math.max(0, counter.shares),
      sharesByChannel: [...counter.channels.entries()]
        .map(([channel, count]) => ({ channel, count }))
        .sort(
          (a, b) => b.count - a.count || a.channel.localeCompare(b.channel),
        ),
    }))
    .sort((a, b) => a.pitch.localeCompare(b.pitch))
}

let pitchTallyCache: { expiresAt: number; value: MissionPitchTallies } | null =
  null

export async function tallyMissionPitches(): Promise<MissionPitchTallies> {
  const now = Date.now()
  if (pitchTallyCache && pitchTallyCache.expiresAt > now) {
    return pitchTallyCache.value
  }

  // Each stored row is one of a small set of fixed label combinations, so
  // grouping by message keeps this all-time tally bounded.
  const groups = await prisma.log.groupBy({
    by: ['message'],
    where: {
      username: MISSION_LOG_USERNAME,
      message: { contains: PITCH_EVENT_MARKER },
    },
    _count: { _all: true },
  })

  const counters = new Map<string, PitchCounter>()
  for (const group of groups) {
    const parsed = parseMissionEventLog(group.message)
    if (parsed) addPitchEvent(counters, parsed, group._count._all)
  }

  const pitches = finishPitchTallies(counters)
  const value: MissionPitchTallies = {
    pitches,
    totals: {
      up: pitches.reduce((sum, row) => sum + row.up, 0),
      down: pitches.reduce((sum, row) => sum + row.down, 0),
      shares: pitches.reduce((sum, row) => sum + row.shares, 0),
    },
    privacy: {
      visitorIdsStored: false,
      ipAddressesStored: false,
      exactEventTimesStored: false,
      votesTiedToPeople: false,
    },
  }

  pitchTallyCache = { expiresAt: now + PITCH_TALLY_CACHE_MS, value }
  return value
}

export function clearMissionPitchTallyCache(): void {
  pitchTallyCache = null
}

function decodeAttributionKey(key: string): {
  source: string
  campaign: string
} {
  const separator = key.indexOf('\u0000')
  if (separator < 0) {
    return { source: key || 'direct', campaign: 'none' }
  }

  return {
    source: key.slice(0, separator) || 'direct',
    campaign: key.slice(separator + 1) || 'none',
  }
}

export async function summarizeMissionMetrics(
  days: number,
): Promise<MissionMetricSummary> {
  const since = periodStart(days)
  const through = new Date()

  const [
    eventRows,
    humanContributions,
    agentContributions,
    generatedArt,
    publicAttachments,
  ] = await Promise.all([
    prisma.log.findMany({
      where: {
        username: MISSION_LOG_USERNAME,
        timestamp: { gte: since },
      },
      orderBy: { timestamp: 'asc' },
      select: { message: true, timestamp: true },
    }),
    prisma.chat.count({
      where: {
        type: 'ToForum',
        isPublic: true,
        isActive: true,
        botId: null,
        createdAt: { gte: since },
      },
    }),
    prisma.chat.count({
      where: {
        type: 'ToForum',
        isPublic: true,
        isActive: true,
        botId: { not: null },
        createdAt: { gte: since },
      },
    }),
    prisma.artJob.count({
      where: {
        projectSlug: 'rainbow-butterflies',
        status: 'DONE',
        artImageId: { not: null },
        createdAt: { gte: since },
      },
    }),
    prisma.chat.count({
      where: {
        type: 'ToForum',
        isPublic: true,
        isActive: true,
        createdAt: { gte: since },
        OR: [
          { artImageId: { not: null } },
          { projectId: { not: null } },
          { characterId: { not: null } },
        ],
      },
    }),
  ])

  let firstVisits = 0
  let returnVisits = 0
  let fundraiserClicks = 0
  const attribution = new Map<string, number>()
  const placements = new Map<string, number>()
  const pitchCounters = new Map<string, PitchCounter>()
  const daily = new Map<
    string,
    { visit: number; returnVisit: number; fundraiserClick: number }
  >()

  for (const row of eventRows) {
    const parsed = parseMissionEventLog(row.message)
    if (!parsed) continue

    if (parsed.event === 'visit') firstVisits += 1
    if (parsed.event === 'return_visit') returnVisits += 1
    if (parsed.event === 'fundraiser_click') {
      fundraiserClicks += 1
      addCount(attribution, `${parsed.source}\u0000${parsed.campaign}`)
      addCount(placements, parsed.placement)
    }

    addPitchEvent(pitchCounters, parsed, 1)

    const dayKey = eventKeyForDay(parsed.event)
    if (!dayKey) continue

    const date = row.timestamp.toISOString().slice(0, 10)
    const bucket = daily.get(date) ?? {
      visit: 0,
      returnVisit: 0,
      fundraiserClick: 0,
    }
    bucket[dayKey] += 1
    daily.set(date, bucket)
  }

  return {
    period: {
      days,
      since: since.toISOString(),
      through: through.toISOString(),
    },
    visits: {
      first: firstVisits,
      returning: returnVisits,
      total: firstVisits + returnVisits,
    },
    fundraiserClicks: {
      total: fundraiserClicks,
      byAttribution: [...attribution.entries()]
        .map(([key, count]) => ({ ...decodeAttributionKey(key), count }))
        .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source)),
      byPlacement: [...placements.entries()]
        .map(([placement, count]) => ({ placement, count }))
        .sort(
          (a, b) => b.count - a.count || a.placement.localeCompare(b.placement),
        ),
    },
    contributions: {
      human: humanContributions,
      agent: agentContributions,
      total: humanContributions + agentContributions,
    },
    usefulObjects: {
      generatedArt,
      publicAttachments,
    },
    pitches: finishPitchTallies(pitchCounters),
    daily: [...daily.entries()].map(([date, counts]) => ({ date, ...counts })),
    privacy: {
      visitorIdsStored: false,
      ipAddressesStored: false,
      exactEventTimesStored: false,
      referrersStored: false,
      userAgentsStored: false,
      donationIdentitiesKnown: false,
      donationAmountsKnown: false,
    },
  }
}
