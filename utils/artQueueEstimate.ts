// /utils/artQueueEstimate.ts
//
// How long the art queue will take, from how long finished jobs of the same
// kind took. Pure, so the server, the page and the tests share one set of rules.
//
// A kind is one model at one size, frame count and step count. A kind with too
// few finished jobs borrows the same model's times, scaled by how much there is
// to draw. A model with none is never guessed at: those jobs are counted apart.
//
// The result is drawing time. Pauses, voice calls and the art delay stop the
// drawing without changing how much is left, so a finish time is only offered
// while art is free to run.

import { asRecord } from './artJobFields'

export type ArtJobTiming = {
  model: string
  work: number
  kind: string
}

export type FinishedArtJob = ArtJobTiming & {
  id: number
  startedAt: number
  finishedAt: number
}

export type QueuedArtJob = {
  id: number
  priority: number
  first: boolean
  source: string
  createdAt: number
  affinity: string
  modelKey: string | null
  timing: ArtJobTiming
}

export type RunningArtJob = QueuedArtJob & { startedAt: number }

export type ArtQueueStop =
  'queue-paused' | 'call' | 'chat-hold' | 'art-delay' | 'offline'

/** `seconds` is null when most of the jobs have no past times to go by. */
export type ArtTimeLeft = {
  jobs: number
  seconds: number | null
  unknown: number
}

export type ArtQueueEstimate = {
  stopped: ArtQueueStop | null
  /** Still reading past jobs, so there is no answer yet. */
  reading: boolean
  batch: (ArtTimeLeft & { name: string | null; ahead: number }) | null
  all: ArtTimeLeft
  /** Waiting jobs that nothing can draw at the moment. */
  notDrawable: number
  /** The same method tried on the newest finished jobs. */
  check: { jobs: number; guessed: number; took: number } | null
}

const FRAME_KEYS = ['length', 'num_frames', 'frames', 'frames_number']
const COUNT_KEYS = {
  steps: ['steps'],
  batch: ['batch_size'],
  frames: FRAME_KEYS,
}

/** How much a job has to draw. ComfyUI jobs say so inside their workflow,
 * the others at the top of the payload. Null when a job doesn't say. */
export function artJobWork(payload: unknown) {
  const body = asRecord(payload)
  const root = body.workflow ?? body
  const found = { area: 0, steps: 0, batch: 0, frames: 0 }
  const visit = (value: unknown, depth: number) => {
    if (!value || typeof value !== 'object' || depth > 8) return
    if (Array.isArray(value)) {
      for (const child of value) visit(child, depth + 1)
      return
    }
    const record = value as Record<string, unknown>
    const area = Number(record.width) * Number(record.height)
    if (area > found.area) found.area = area
    for (const [name, keys] of Object.entries(COUNT_KEYS))
      for (const key of keys) {
        const count = Number(record[key])
        const at = name as keyof typeof COUNT_KEYS
        if (Number.isFinite(count) && count > found[at]) found[at] = count
      }
    for (const [key, child] of Object.entries(record))
      if (key !== 'provenance' && key !== 'images') visit(child, depth + 1)
  }
  visit(root, 0)
  if (!found.area && !found.steps) return null
  const { area, steps, batch, frames } = found
  return {
    key: [area, steps, batch, frames].join('|'),
    work:
      (area || 1_000_000) *
      Math.max(steps, 1) *
      Math.max(batch, 1) *
      Math.max(frames, 1),
  }
}

const MIN_SAMPLES = 3
const MAX_SAMPLES = 20
const MAX_SCALE = 4
const OUTLIER = 4
const GAP_LIMIT_SECONDS = 180
const CHECK_JOBS = 30
export const BATCH_GAP_MS = 10 * 60_000

function mean(values: readonly number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

/** The average, without the rare job that sat through a sleep or a restart.
 * A sum of many jobs needs the average; the median reads low for it. */
function typical(values: readonly number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted[Math.floor((sorted.length - 1) / 2)]!
  return mean(sorted.filter((value) => value <= middle * OUTLIER))
}

function secondsTaken(job: FinishedArtJob) {
  return (job.finishedAt - job.startedAt) / 1000
}

export type ArtJobClock = {
  seconds: (timing: ArtJobTiming) => number | null
  gap: number
}

/** `finished` is newest first. */
export function artJobClock(finished: readonly FinishedArtJob[]): ArtJobClock {
  const byKind = new Map<string, number[]>()
  const byModel = new Map<string, { work: number; seconds: number }[]>()
  for (const job of finished) {
    const seconds = secondsTaken(job)
    if (!(seconds > 0)) continue
    const kind = byKind.get(job.kind) ?? []
    if (kind.length < MAX_SAMPLES) kind.push(seconds)
    byKind.set(job.kind, kind)
    const model = byModel.get(job.model) ?? []
    if (model.length < MAX_SAMPLES * 5) model.push({ work: job.work, seconds })
    byModel.set(job.model, model)
  }

  const inOrder = [...finished].sort((a, b) => a.startedAt - b.startedAt)
  const gaps = inOrder
    .slice(1)
    .map((job, index) => (job.startedAt - inOrder[index]!.finishedAt) / 1000)
    .filter((gap) => gap >= 0 && gap <= GAP_LIMIT_SECONDS)
    .slice(-MAX_SAMPLES * 5)

  const known = new Map<string, number | null>()
  function seconds(timing: ArtJobTiming) {
    const cached = known.get(timing.kind)
    if (cached !== undefined) return cached
    const same = byKind.get(timing.kind) ?? []
    const near = (byModel.get(timing.model) ?? [])
      .filter(
        (sample) =>
          sample.work <= timing.work * MAX_SCALE &&
          sample.work * MAX_SCALE >= timing.work,
      )
      .slice(0, MAX_SAMPLES)
      .map((sample) => (sample.seconds * timing.work) / sample.work)
    const value =
      same.length >= MIN_SAMPLES
        ? typical(same)
        : near.length >= MIN_SAMPLES
          ? typical(near)
          : null
    known.set(timing.kind, value)
    return value
  }

  return { seconds, gap: gaps.length ? mean(gaps) : 0 }
}

/** The jobs queued together with the newest one: same source, with no break
 * longer than ten minutes between one and the next. */
export function latestBatch<
  T extends Pick<QueuedArtJob, 'id' | 'source' | 'createdAt'>,
>(jobs: readonly T[]): T[] {
  const newestFirst = [...jobs].sort((a, b) => b.id - a.id)
  const newest = newestFirst[0]
  if (!newest) return []
  const batch = [newest]
  let last = newest.createdAt
  for (const job of newestFirst.slice(1)) {
    if (last - job.createdAt > BATCH_GAP_MS) break
    if (job.source !== newest.source) continue
    batch.push(job)
    last = job.createdAt
  }
  return batch
}

type QueueKeys = Pick<QueuedArtJob, 'affinity' | 'modelKey'>

/** The order the claim route hands jobs out. `pick` is its own rule for
 * keeping one model loaded, given the next few jobs of equal priority. */
export function drawingOrder<T extends QueuedArtJob>(
  waiting: readonly T[],
  previous: QueueKeys | null,
  pick: (next: readonly QueueKeys[], previous: QueueKeys | null) => number,
  window: number,
): T[] {
  const ordered = [...waiting].sort(
    (a, b) =>
      Number(b.first) - Number(a.first) ||
      b.priority - a.priority ||
      a.id - b.id,
  )
  const result: T[] = []
  let next: T[] = []
  let at = 0
  let last = previous
  const joins = (job: T | undefined) =>
    !!job &&
    (!next.length ||
      (job.priority === next[0]!.priority && job.first === next[0]!.first))
  while (at < ordered.length || next.length) {
    while (next.length < window && joins(ordered[at])) next.push(ordered[at++]!)
    const index = next[0]!.first ? 0 : pick(next, last)
    const job = next[index] ?? next[0]!
    next = next.filter((entry) => entry !== job)
    result.push(job)
    last = job
  }
  return result
}

function timeLeft(
  jobs: number,
  seconds: number,
  unknown: number,
  counted: number,
): ArtTimeLeft {
  const enough = counted === 0 || unknown * 2 <= counted
  return { jobs, seconds: enough ? Math.round(seconds) : null, unknown }
}

export function estimateArtQueue(input: {
  running: readonly RunningArtJob[]
  order: readonly QueuedArtJob[]
  finished: readonly FinishedArtJob[]
  now: number
}) {
  const { running, order, finished, now } = input
  const clock = artJobClock(finished)
  const batch = latestBatch([...running, ...order])
  const inBatch = new Set(batch.map((job) => job.id))

  let seconds = 0
  let unknown = 0
  let counted = 0
  let batchLeft = 0
  let batchUnknown = 0
  let batchTime: ArtTimeLeft | null = null
  let ahead = 0
  const finish = (job: QueuedArtJob, value: number | null) => {
    counted++
    if (value === null) unknown++
    else seconds += value
    if (!inBatch.has(job.id)) return
    batchLeft++
    if (value === null) batchUnknown++
    if (batchLeft < batch.length) return
    batchTime = timeLeft(batch.length, seconds, unknown, counted)
    if (batchUnknown * 2 > batch.length) batchTime.seconds = null
    ahead = counted - batch.length
  }

  for (const job of running) {
    const expected = clock.seconds(job.timing)
    const spent = (now - job.startedAt) / 1000
    finish(job, expected === null ? null : Math.max(expected - spent, 0))
  }
  for (const job of order) {
    const expected = clock.seconds(job.timing)
    finish(job, expected === null ? null : expected + clock.gap)
  }

  return {
    batch: batchTime ? { ...(batchTime as ArtTimeLeft), ahead } : null,
    batchJobs: batch,
    all: timeLeft(counted, seconds, unknown, counted),
  }
}

/** Guesses the newest finished jobs from the ones before them. */
export function checkArtClock(
  finished: readonly FinishedArtJob[],
): ArtQueueEstimate['check'] {
  const clock = artJobClock(finished.slice(CHECK_JOBS))
  let jobs = 0
  let guessed = 0
  let took = 0
  for (const job of finished.slice(0, CHECK_JOBS)) {
    const guess = clock.seconds(job)
    if (guess === null) continue
    jobs++
    guessed += guess
    took += secondsTaken(job)
  }
  return jobs >= 10
    ? { jobs, guessed: Math.round(guessed), took: Math.round(took) }
    : null
}

export function artTimeLabel(seconds: number): string {
  const minutes = seconds / 60
  if (minutes < 1) return 'under a minute'
  if (minutes < 20) return `${Math.round(minutes)} min`
  const rounded = Math.round(minutes / 5) * 5
  if (rounded < 60) return `${rounded} min`
  if (rounded < 600) {
    const rest = rounded % 60
    return `${Math.floor(rounded / 60)} h${rest ? ` ${rest} min` : ''}`
  }
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} h`
  const days = Math.floor(hours / 24)
  return `${days} days${hours % 24 ? ` ${hours % 24} h` : ''}`
}

/** A finish time, to five minutes, with the day once it isn't today. Further
 * off than a day and a half, the day alone. */
export function artFinishLabel(seconds: number, now: Date): string {
  const step = 5 * 60_000
  const at = new Date(Math.ceil((now.getTime() + seconds * 1000) / step) * step)
  const time = at.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  if (at.toDateString() === now.toDateString()) return time
  const far = at.getTime() - now.getTime() > 6 * 86_400_000
  const day = at.toLocaleDateString(
    [],
    far ? { month: 'short', day: 'numeric' } : { weekday: 'short' },
  )
  return seconds > 36 * 3600 ? day : `${day} ${time}`
}

export function artTimeLeftLabel(
  left: ArtTimeLeft,
  stopped: ArtQueueStop | null,
  now: Date,
): string {
  if (left.seconds === null) return 'too few past jobs to tell'
  const time = `${left.unknown ? 'at least' : 'about'} ${artTimeLabel(left.seconds)}`
  return stopped
    ? `${time} of drawing`
    : `${time}, ${artFinishLabel(left.seconds, now)}`
}
