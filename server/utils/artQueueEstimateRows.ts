// /server/utils/artQueueEstimateRows.ts
//
// Reads what the art queue's time estimate needs: the waiting jobs in the order
// the relay will take them, and how long finished ones took. Payloads hold whole
// ComfyUI workflows, so each one is read once, without its pictures, and only
// its model, size and steps are kept. A read stops when its time is up and the
// next request goes on from there.
import { createHash } from 'node:crypto'
import { Prisma } from '~/prisma/generated/prisma/client'
import { artJobFinishedAt } from '~/utils/artJobFields'
import {
  isMesh3dArtJobPayload,
  isVideoRestyleArtJobPayload,
} from '~/utils/artJobMedia'
import { artJobGroupName, artJobSlugGroupName } from '~/utils/artJobQueueGroups'
import {
  artJobClock,
  artJobWork,
  checkArtClock,
  drawingOrder,
  estimateArtQueue,
  type ArtJobTiming,
  type ArtQueueEstimate,
  type ArtQueueStop,
  type FinishedArtJob,
  type QueuedArtJob,
} from '~/utils/artQueueEstimate'
import {
  artJobQueueAffinityKey,
  artJobQueueModelKey,
  keepLoadedModel,
  ART_JOB_MAX_ATTEMPTS,
  SMART_QUEUE_MAX_BYPASS,
} from './artJobQueueAffinity'
import { parseArtJobPayload } from './artJobPayload'
import { chatArtDelay } from './chatArtDelay'
import { chatArtHold } from './chatArtHold'
import { artHeldForCall } from './chatFriendCallService'
import prisma from './prisma'
import { getQueueControl } from './queueControl'
import { listRelayAgents } from './relayAgentRegistry'
import { openArtJobPayload } from './sealedJob'

const READ_MS = 3_000
const CHUNK = 100
const RECENT_FINISHED = 400
const MAX_FINISHED = 8_000
const RELAY_AWAY_MS = 10 * 60_000

type JobRow = {
  id: number
  engine: string
  projectSlug: string | null
  userId: number
  updatedAt: Date | null
}

type JobFacts = {
  timing: ArtJobTiming | null
  affinity: string
  modelKey: string | null
  mesh: boolean
  first: boolean
  name: string
  finishedAt: string | Date | null
  startedAt: string | null
}

const waitingFacts = new Map<number, { version: number; facts: JobFacts }>()
const finishedJobs = new Map<number, FinishedArtJob>()
let newestSeen: Date | null = null
let oldestSeen: { updatedAt: Date; id: number } | null = null
let readAll = false
let reading: Promise<ArtQueueEstimate> | null = null

function digest(value: string) {
  return createHash('sha1').update(value).digest('base64').slice(0, 16)
}

function version(row: JobRow) {
  return row.updatedAt?.getTime() ?? 0
}

function jobFacts(row: JobRow, stored: string | null): JobFacts {
  const payload = openArtJobPayload(stored)
  const modelKey = artJobQueueModelKey(row.engine, payload)
  const mesh = isMesh3dArtJobPayload(payload)
  const work = mesh ? { key: 'mesh', work: 1 } : artJobWork(payload)
  const model = digest(
    [modelKey ?? row.engine, String(payload.media ?? '')].join('|'),
  )
  const shown = parseArtJobPayload(stored)
  return {
    timing: work
      ? { model, work: work.work, kind: `${model}|${work.key}` }
      : null,
    affinity: digest(artJobQueueAffinityKey(row.engine, payload)),
    modelKey,
    mesh,
    first:
      row.projectSlug === 'coat-dance' && isVideoRestyleArtJobPayload(payload),
    name: artJobGroupName({
      id: row.id,
      priority: 0,
      projectSlug: row.projectSlug,
      title: shown.title,
      label: shown.label,
      name: shown.name,
    }),
    finishedAt: artJobFinishedAt({ ...row, payload }),
    startedAt:
      mesh && typeof payload.processingStartedAt === 'string'
        ? payload.processingStartedAt
        : null,
  }
}

const rowSelect = {
  id: true,
  engine: true,
  projectSlug: true,
  userId: true,
  updatedAt: true,
} as const

async function readFacts<T extends JobRow>(rows: readonly T[]) {
  if (!rows.length) return []
  const payloads = await prisma.$queryRaw<
    { id: number | bigint; payload: string | null }[]
  >`
    SELECT
      id,
      IF(JSON_VALID(payload), JSON_REMOVE(payload, '$.images'), NULL) AS payload
    FROM ArtJob
    WHERE id IN (${Prisma.join(rows.map((row) => row.id))})
  `
  const byId = new Map(payloads.map((row) => [Number(row.id), row.payload]))
  return rows.map((row) => ({
    row,
    facts: jobFacts(row, byId.get(row.id) ?? null),
  }))
}

async function readWaitingFacts(rows: readonly JobRow[], until: number) {
  const ids = new Set(rows.map((row) => row.id))
  for (const id of waitingFacts.keys())
    if (!ids.has(id)) waitingFacts.delete(id)
  const unread = rows.filter(
    (row) => waitingFacts.get(row.id)?.version !== version(row),
  )
  for (let start = 0; start < unread.length; start += CHUNK) {
    if (Date.now() > until) return false
    for (const { row, facts } of await readFacts(
      unread.slice(start, start + CHUNK),
    ))
      waitingFacts.set(row.id, { version: version(row), facts })
  }
  return true
}

type DoneRow = JobRow & { claimedAt: Date | null; updatedAt: Date }

async function keepFinished(rows: readonly DoneRow[]) {
  for (const { row, facts } of await readFacts(
    rows.filter((row) => row.claimedAt),
  )) {
    const startedAt = facts.startedAt
      ? Date.parse(facts.startedAt)
      : row.claimedAt!.getTime()
    const finishedAt = facts.finishedAt
      ? new Date(facts.finishedAt).getTime()
      : Number.NaN
    if (facts.timing && finishedAt > startedAt)
      finishedJobs.set(row.id, {
        ...facts.timing,
        id: row.id,
        startedAt,
        finishedAt,
      })
  }
}

function newestFinished() {
  const jobs = [...finishedJobs.values()].sort(
    (a, b) => b.finishedAt - a.finishedAt,
  )
  for (const job of jobs.splice(MAX_FINISHED)) finishedJobs.delete(job.id)
  return jobs
}

/** The newest finished jobs, then further back while a waiting job's kind has
 * no times yet. */
async function readFinished(
  needed: readonly (ArtJobTiming | null)[],
  until: number,
) {
  while (newestSeen && Date.now() <= until) {
    const rows = (await prisma.artJob.findMany({
      where: { status: 'DONE', updatedAt: { gt: newestSeen } },
      orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
      take: CHUNK,
      select: { ...rowSelect, claimedAt: true },
    })) as DoneRow[]
    await keepFinished(rows)
    if (rows.length) newestSeen = rows[rows.length - 1]!.updatedAt
    if (rows.length < CHUNK) break
  }
  while (!readAll && Date.now() <= until) {
    if (finishedJobs.size >= RECENT_FINISHED) {
      const { seconds } = artJobClock(newestFinished())
      if (needed.every((timing) => !timing || seconds(timing) !== null)) break
    }
    const rows = (await prisma.artJob.findMany({
      where: {
        status: 'DONE',
        ...(oldestSeen
          ? {
              OR: [
                { updatedAt: { lt: oldestSeen.updatedAt } },
                { updatedAt: oldestSeen.updatedAt, id: { lt: oldestSeen.id } },
              ],
            }
          : { updatedAt: { not: null } }),
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: CHUNK,
      select: { ...rowSelect, claimedAt: true },
    })) as DoneRow[]
    await keepFinished(rows)
    newestSeen ??= rows[0]?.updatedAt ?? null
    const last = rows[rows.length - 1]
    if (last) oldestSeen = { updatedAt: last.updatedAt, id: last.id }
    readAll = rows.length < CHUNK || finishedJobs.size >= MAX_FINISHED
  }
}

async function artStop(busy: boolean, now: Date): Promise<ArtQueueStop | null> {
  const [queue, call, hold, delay] = await Promise.all([
    getQueueControl(),
    artHeldForCall(),
    chatArtHold(now),
    chatArtDelay(now),
  ])
  if (queue.paused) return 'queue-paused'
  if (call) return 'call'
  if (hold.held) return 'chat-hold'
  if (delay.waiting) return 'art-delay'
  if (busy) return null
  const seen = listRelayAgents()[0]?.lastSeenAt.getTime()
  const quiet =
    seen === undefined ? process.uptime() * 1000 : now.getTime() - seen
  return quiet > RELAY_AWAY_MS ? 'offline' : null
}

const UNREAD_TIMING: ArtJobTiming = { model: '', kind: '', work: 1 }

async function readEstimate(): Promise<ArtQueueEstimate> {
  const until = Date.now() + READ_MS
  const rows = await prisma.artJob.findMany({
    where: { status: { in: ['PENDING', 'RUNNING'] } },
    select: {
      ...rowSelect,
      status: true,
      priority: true,
      attempts: true,
      createdAt: true,
      claimedAt: true,
    },
  })
  const complete = await readWaitingFacts(rows, until)
  if (complete)
    await readFinished(
      rows.map((row) => waitingFacts.get(row.id)?.facts.timing ?? null),
      until,
    )

  const now = new Date()
  const running = rows.filter((row) => row.status === 'RUNNING')
  const stopped = await artStop(running.length > 0, now)
  if (!complete)
    return {
      stopped,
      reading: true,
      batch: null,
      all: { jobs: rows.length, seconds: null, unknown: 0 },
      notDrawable: 0,
      check: null,
    }

  const queued = (row: (typeof rows)[number]): QueuedArtJob => {
    const facts = waitingFacts.get(row.id)!.facts
    const slug = artJobSlugGroupName(row.projectSlug)
    return {
      id: row.id,
      priority: row.priority,
      first: facts.first,
      source: `${row.userId}|${slug}`,
      createdAt: row.createdAt.getTime(),
      affinity: facts.affinity,
      modelKey: facts.modelKey,
      timing: facts.timing ?? UNREAD_TIMING,
    }
  }
  const meshOn = process.env.KR_MESH3D_QUEUE_ENABLED === 'true'
  const pending = rows.filter((row) => row.status === 'PENDING')
  const drawable = pending.filter(
    (row) =>
      row.attempts < ART_JOB_MAX_ATTEMPTS &&
      (meshOn || !waitingFacts.get(row.id)!.facts.mesh),
  )
  const drawing = running
    .map((row) => ({
      ...queued(row),
      startedAt: (row.claimedAt ?? now).getTime(),
    }))
    .sort((a, b) => a.startedAt - b.startedAt)
  const order = drawingOrder(
    drawable.map(queued),
    drawing[drawing.length - 1] ?? null,
    (next, loaded) =>
      loaded ? (keepLoadedModel(next, loaded)?.index ?? 0) : 0,
    SMART_QUEUE_MAX_BYPASS + 1,
  )
  const finished = newestFinished()
  const { batch, batchJobs, all } = estimateArtQueue({
    running: drawing,
    order,
    finished,
    now: now.getTime(),
  })
  const names = new Set(
    batchJobs.map((job) => waitingFacts.get(job.id)!.facts.name),
  )
  const slug = batchJobs[0]?.source.split('|').slice(1).join('|')
  return {
    stopped,
    reading: !readAll && all.unknown > 0,
    batch: batch && {
      ...batch,
      name: names.size === 1 ? [...names][0]! : slug || null,
    },
    all,
    notDrawable: pending.length - drawable.length,
    check: checkArtClock(finished),
  }
}

/** Everyone asking at the same moment shares one read. */
export function artQueueEstimate(): Promise<ArtQueueEstimate> {
  reading ??= readEstimate().finally(() => {
    reading = null
  })
  return reading
}
