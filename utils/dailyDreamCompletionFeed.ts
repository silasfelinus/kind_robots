import { addPacificDays, pacificDayKey } from './dailyDreamQueue'
import {
  studioDeliveryEntityType,
  studioDeliveryScopeMatches,
  type StudioDeliveryScope,
} from './dailyDreamDelivery'

/** Convert Pacific civil midnight to an instant without assuming UTC-8 or a
 * 24-hour day. Binary search uses the same calendar formatter as scheduling. */
export function studioCompletionDayRange(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day))
    throw new Error('Invalid completion day.')
  const anchor = Date.parse(day + 'T00:00:00.000Z')
  if (
    !Number.isFinite(anchor) ||
    new Date(anchor).toISOString().slice(0, 10) !== day ||
    day < '2000-01-01' ||
    day > '2099-12-31'
  )
    throw new Error('Invalid completion day.')
  function start(key: string) {
    const utc = Date.parse(key + 'T00:00:00.000Z')
    let lo = utc - 36 * 3600000,
      hi = utc + 36 * 3600000
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      if (pacificDayKey(new Date(mid)) < key) lo = mid + 1
      else hi = mid
    }
    return new Date(lo)
  }
  return { start: start(day), end: start(addPacificDays(day, 1)) }
}
export type StudioCompletionCard = {
  key: string
  requestId: number
  outputId: number
  kind: string
  entityType: 'dream' | 'character' | 'scenario' | 'reward'
  entityId: number
  title: string
  completedAt: string
  day: string
  artImageId: number
  artUrl: string
  isPublic: boolean
  isMature: boolean
  /** Creator's username, for the Family digest. */
  by?: string | null
}
type ScopeRow = {
  userId?: number | null
  isPublic?: unknown
  isMature?: unknown
  isActive?: unknown
}
type Parent = StudioDeliveryScope & { id: number }
type Output = {
  id: number
  outputKey: string
  status: string
  kind: string
  entityType: string | null
  entityId: number | null
  updatedAt: Date
}
type Entity = ScopeRow & {
  id: number
  slug?: unknown
  artImageId?: number | null
  title?: unknown
  name?: unknown
}
type Image = ScopeRow & { id: number; fileType: string }
type Job = {
  userId: number
  projectSlug: string | null
  status: string
  artImageId: number | null
  attemptFingerprint: string | null
  payload: string
}

/** No draft, pending/failed output, unrelated image, changed ownership,
 * visibility, revoked content or substituted primary art becomes a receipt. */
export function studioCompletionCard(
  parent: Parent,
  output: Output,
  entity: Entity | null,
  image: Image | null,
  job: Job | null,
  fingerprint: string,
): StudioCompletionCard | null {
  if (
    output.status !== 'DELIVERED' ||
    !studioDeliveryEntityType(output.entityType) ||
    !output.entityId ||
    !entity ||
    !image ||
    !job ||
    !studioDeliveryScopeMatches(parent, entity) ||
    !studioDeliveryScopeMatches(parent, image) ||
    entity.id !== output.entityId ||
    entity.slug !== 'dream-studio-' + parent.id + '-' + output.id ||
    entity.artImageId !== image.id ||
    job.artImageId !== image.id ||
    job.status !== 'DONE' ||
    job.userId !== parent.userId ||
    job.projectSlug !== 'daily-dream-studio' ||
    job.attemptFingerprint !== fingerprint ||
    !['png', 'jpeg', 'jpg', 'webp'].includes(image.fileType.toLowerCase())
  )
    return null
  try {
    const payload = JSON.parse(job.payload)
    const tag = payload.dreamStudioCreation
    if (
      tag?.version !== 1 ||
      tag.requestId !== parent.id ||
      tag.outputId !== output.id ||
      tag.outputKey !== output.outputKey ||
      tag.entityType !== output.entityType ||
      tag.entityId !== output.entityId ||
      !/^[a-f0-9]{64}$/.test(tag.contextDigest ?? '') ||
      payload.requestKey !== 'ddcreate:' + parent.id + ':' + output.id ||
      payload.entityArt != null ||
      payload.save?.isPublic !== parent.isPublic ||
      payload.save?.isMature !== parent.isMature
    )
      return null
  } catch {
    return null
  }
  const rawTitle =
    typeof entity.title === 'string'
      ? entity.title
      : typeof entity.name === 'string'
        ? entity.name
        : ''
  const title = rawTitle.trim().slice(0, 160)
  if (!title || !Number.isFinite(output.updatedAt.getTime())) return null
  return {
    key: 'output:' + output.id,
    requestId: parent.id,
    outputId: output.id,
    kind: output.kind,
    entityType: output.entityType,
    entityId: output.entityId,
    title,
    completedAt: output.updatedAt.toISOString(),
    day: pacificDayKey(output.updatedAt),
    artImageId: image.id,
    artUrl:
      '/api/daily-dream-studio/completions/' +
      output.id +
      '/image?day=' +
      pacificDayKey(output.updatedAt),
    isPublic: parent.isPublic,
    isMature: parent.isMature,
  }
}

export type StudioArtSetCompletionCard = {
  key: string
  setId: number
  ordinal: number
  title: string
  completedAt: string
  day: string
  artImageId: number
  artUrl: string
  isPublic: boolean
  isMature: boolean
}

export function studioArtSetIdentity(
  payload: string,
): { setId: number; ordinal: number } | null {
  try {
    const raw = JSON.parse(payload)
    const setId = raw.dreamArtSet?.id
    const ordinal = raw.dreamArtSet?.ordinal
    if (
      !Number.isSafeInteger(setId) ||
      setId < 1 ||
      setId > 2147483647 ||
      !Number.isSafeInteger(ordinal) ||
      ordinal < 1 ||
      ordinal > 50 ||
      raw.requestKey !== 'ddset:' + setId + ':' + ordinal
    )
      return null
    return { setId, ordinal }
  } catch {
    return null
  }
}

export type StudioCompletionPage<T> = {
  day: string
  items: T[]
  nextBefore: number | null
}

export function mergeStudioCompletionPage<T extends { key: string }>(
  existing: readonly T[],
  next: readonly T[],
): T[] {
  const map = new Map(existing.map((row) => [row.key, row]))
  for (const row of next) map.set(row.key, row)
  return [...map.values()]
}

export function groupStudioTimeline<T extends { day: string }>(
  items: readonly T[],
): { day: string; items: T[] }[] {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(item.day) ?? []
    group.push(item)
    groups.set(item.day, group)
  }
  return [...groups.entries()]
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([day, items]) => ({ day, items }))
}
