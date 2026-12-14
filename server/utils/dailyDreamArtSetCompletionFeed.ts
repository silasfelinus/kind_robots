import prisma from './prisma'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { viewerShowsMature } from './contentAccess'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dreamArtSetRequestKey } from '~/utils/dreamArtSetReceipt'
import {
  dreamArtSetAttachmentAllowed,
  dreamArtSetCompletionMatches,
} from '~/utils/dreamArtSetAttachment'
import {
  studioArtSetIdentity,
  studioCompletionDayRange,
  type StudioArtSetCompletionCard,
} from '~/utils/dailyDreamCompletionFeed'
import { pacificDayKey } from '~/utils/dailyDreamQueue'

/** Only exact latest successful Art Set receipts, no payload or prompt
 * in the response. ArtImage.createdAt is the durable render creation instant
 * (not the job's mutable updatedAt); a subsequent gallery edit cannot
 * move a completed image to a different digest date. */
export async function readDailyDreamArtSetCompletionFeed(
  auth: DailyDreamMemberAuth,
  day: string,
  before: number,
) {
  const range = day === 'all' ? null : studioCompletionDayRange(day)
  const userId = auth.user.id
  const showMature = viewerShowsMature(auth.user)
  // Query the indexed owner/project job lane by ID. Bound the scanned page
  // even when some records are not Art Sets or were later revoked.
  const jobs = await prisma.artJob.findMany({
    where: {
      userId,
      projectSlug: 'daily-dream-studio',
      status: 'DONE',
      artImageId: { not: null },
      ...(before ? { id: { lt: before } } : {}),
    },
    orderBy: { id: 'desc' },
    take: 51,
    select: {
      id: true,
      status: true,
      artImageId: true,
      payload: true,
      attemptFingerprint: true,
    },
  })
  const page = jobs.slice(0, 50)
  const candidates = page.flatMap((job) => {
    const identity = studioArtSetIdentity(job.payload)
    if (!identity || !job.artImageId) return []
    const key = dreamArtSetRequestKey(identity.setId, identity.ordinal)
    const fingerprint = artRequestKeyFingerprint(key)
    if (
      job.attemptFingerprint !== fingerprint ||
      !dreamArtSetCompletionMatches(job, identity.setId, identity.ordinal, key)
    )
      return []
    return [{ job, ...identity, fingerprint }]
  })
  const parents = await prisma.dailyDreamArtSet.findMany({
    where: {
      id: { in: [...new Set(candidates.map((row) => row.setId))] },
      userId,
      ...(showMature ? {} : { isMature: false }),
    },
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      input: true,
    },
  })
  const latest = await prisma.artJob.groupBy({
    by: ['attemptFingerprint'],
    where: {
      userId,
      attemptFingerprint: { in: candidates.map((row) => row.fingerprint) },
    },
    _max: { id: true },
  })
  const latestIds = new Map(
    latest.map((row) => [row.attemptFingerprint, row._max.id]),
  )
  const images = await prisma.artImage.findMany({
    where: {
      id: {
        in: candidates.flatMap((row) =>
          row.job.artImageId ? [row.job.artImageId] : [],
        ),
      },
      userId,
      isActive: true,
      ...(range ? { createdAt: { gte: range.start, lt: range.end } } : {}),
      ...(showMature ? {} : { isMature: false }),
    },
    select: {
      id: true,
      userId: true,
      isPublic: true,
      isMature: true,
      isActive: true,
      fileType: true,
      createdAt: true,
    },
  })
  const parentsById = new Map(parents.map((row) => [row.id, row]))
  const imagesById = new Map(images.map((row) => [row.id, row]))
  const items: StudioArtSetCompletionCard[] = []
  for (const candidate of candidates) {
    const { job, setId, ordinal, fingerprint } = candidate
    if (latestIds.get(fingerprint) !== job.id || !job.artImageId) continue
    const parent = parentsById.get(setId)
    const image = imagesById.get(job.artImageId)
    const input = parent?.input as
      | { count?: unknown; isPublic?: unknown; isMature?: unknown }
      | null
      | undefined
    if (
      !parent ||
      !input ||
      typeof input.count !== 'number' ||
      ordinal > input.count ||
      input.isPublic !== parent.isPublic ||
      input.isMature !== parent.isMature ||
      !image ||
      !dreamArtSetAttachmentAllowed(userId, parent, image) ||
      !['png', 'jpeg', 'jpg', 'webp'].includes(image.fileType.toLowerCase())
    )
      continue
    items.push({
      key: 'artset:' + setId + ':' + ordinal,
      setId,
      ordinal,
      title: 'Art Set #' + setId + ' · Image ' + ordinal,
      completedAt: image.createdAt.toISOString(),
      day: pacificDayKey(image.createdAt),
      artImageId: image.id,
      artUrl:
        '/api/daily-dream-studio/art-sets/' + setId + '/images/' + ordinal,
      isPublic: parent.isPublic,
      isMature: parent.isMature,
    })
  }
  return {
    day,
    items,
    nextBefore: jobs.length > 50 ? (page[49]?.id ?? null) : null,
  }
}
