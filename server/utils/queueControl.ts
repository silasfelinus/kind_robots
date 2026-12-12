// /server/utils/queueControl.ts
//
// Read/write the ArtJob queue pause flag (QueueControl id = 1) and the
// TextJob lane pause flag (QueueControl id = 2, text-generation/t-017). Both
// rows share one table; no migration is needed for the text lane.
// Every read is graceful: if the table does not exist yet (deploy landed before
// `prisma migrate deploy` ran), the database is slow, or any DB error occurs,
// return the last known state. A missing control row must never wedge the
// pipeline or hold the queue dashboard open until its client timeout.
import prisma from './prisma'

export type QueueControlState = {
  paused: boolean
  pausedBy: string | null
  pausedAt: string | null
  note: string | null
  updatedAt: string | null
}

const DEFAULT_STATE: QueueControlState = {
  paused: false,
  pausedBy: null,
  pausedAt: null,
  note: null,
  updatedAt: null,
}

const READ_DEADLINE_MS = 2_000
const CACHE_TTL_MS = 5_000

export const ART_QUEUE_CONTROL_ID = 1
export const TEXT_LANE_CONTROL_ID = 2
type ControlId = typeof ART_QUEUE_CONTROL_ID | typeof TEXT_LANE_CONTROL_ID

const cache = new Map<ControlId, { state: QueueControlState; at: number }>()

function cached(id: ControlId) {
  return cache.get(id) ?? { state: DEFAULT_STATE, at: 0 }
}

function serializeQueueControl(row: {
  paused: boolean
  pausedBy: string | null
  pausedAt: Date | null
  note: string | null
  updatedAt: Date
}): QueueControlState {
  return {
    paused: row.paused,
    pausedBy: row.pausedBy ?? null,
    pausedAt: row.pausedAt ? row.pausedAt.toISOString() : null,
    note: row.note ?? null,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
  }
}

async function readQueueControlWithDeadline(id: ControlId) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), READ_DEADLINE_MS)
  })

  try {
    return await Promise.race([
      prisma.queueControl.findUnique({ where: { id } }),
      timeout,
    ])
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

async function readControl(id: ControlId): Promise<QueueControlState> {
  const entry = cached(id)
  if (Date.now() - entry.at < CACHE_TTL_MS) return entry.state

  try {
    const row = await readQueueControlWithDeadline(id)
    if (!row) return entry.state

    const state = serializeQueueControl(row)
    cache.set(id, { state, at: Date.now() })
    return state
  } catch {
    return entry.state
  }
}

async function writeControl(
  id: ControlId,
  paused: boolean,
  pausedBy: string | null,
  note: string | null,
): Promise<QueueControlState> {
  const data = {
    paused,
    pausedBy: paused ? pausedBy : null,
    pausedAt: paused ? new Date() : null,
    note: note ?? null,
  }
  const row = await prisma.queueControl.upsert({
    where: { id },
    create: { id, ...data },
    update: data,
  })

  const state = serializeQueueControl(row)
  cache.set(id, { state, at: Date.now() })
  return state
}

export async function getQueueControl(): Promise<QueueControlState> {
  return readControl(ART_QUEUE_CONTROL_ID)
}

export async function isQueuePaused(): Promise<boolean> {
  return (await getQueueControl()).paused
}

export async function setQueuePaused(
  paused: boolean,
  pausedBy: string | null,
  note: string | null,
): Promise<QueueControlState> {
  return writeControl(ART_QUEUE_CONTROL_ID, paused, pausedBy, note)
}

/** TextJob lane pause (t-017). A paused lane keeps jobs queued; workers get
 * no claim and the summary reports `paused` so schedulers yield the GPU. */
export async function getTextLaneControl(): Promise<QueueControlState> {
  return readControl(TEXT_LANE_CONTROL_ID)
}

export async function setTextLanePaused(
  paused: boolean,
  pausedBy: string | null,
  note: string | null,
): Promise<QueueControlState> {
  return writeControl(TEXT_LANE_CONTROL_ID, paused, pausedBy, note)
}
