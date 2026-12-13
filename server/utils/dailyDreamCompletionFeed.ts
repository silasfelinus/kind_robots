import prisma from './prisma'
import type { Prisma } from '~/prisma/generated/prisma/client'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { dailyDreamDraftWhere } from './dailyDreamRequests'
import { getEntityArtRecord } from './entityArt'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dailyDreamCreationArtKey } from './dailyDreamCreationPlan'
import { studioDeliveryEntityType } from '~/utils/dailyDreamDelivery'
import {
  studioCompletionCard,
  studioCompletionDayRange,
  type StudioCompletionCard,
} from '~/utils/dailyDreamCompletionFeed'

/** Read-only canonical completion directory, not an archive generator.
 * Stable per-output identity and the DELIVERED transition's updatedAt
 * attribute each successful resource to its Pacific completion day, including
 * successful siblings of a partially failed request. No private cross-owner
 * access even for admins. Filter again against current catalog and image state.
 * The cursor advances over scanned receipts, including revoked ones. */
export async function readDailyDreamCompletionFeed(
  auth: DailyDreamMemberAuth,
  day: string,
  before: number,
) {
  return readScopedCatalogCompletions(dailyDreamDraftWhere(auth), day, before)
}

/** Shared by the feed and exact owner thumbnail route. */
export async function readScopedCatalogCompletions(scope: { userId: number; isMature?: boolean }, day: string, before: number, onlyId?: number) {
  const range = studioCompletionDayRange(day)
  const rows = await prisma.dailyDreamOutput.findMany({
    where: {
      status: 'DELIVERED',
      updatedAt: { gte: range.start, lt: range.end },
      Request: { is: scope },
      ...(onlyId ? { id: onlyId } : before ? { id: { lt: before } } : {}),
    },
    orderBy: { id: 'desc' },
    take: 26,
    select: {
      id: true,
      status: true,
      outputKey: true,
      kind: true,
      entityType: true,
      entityId: true,
      updatedAt: true,
      Request: {
        select: { id: true, userId: true, isPublic: true, isMature: true },
      },
    },
  })
  const page = rows.slice(0, 25)
  const fingerprints = page.map((row) =>
    artRequestKeyFingerprint(dailyDreamCreationArtKey(row.Request.id, row.id)),
  )
  const jobs = await prisma.artJob.findMany({
    where: {
      userId: scope.userId,
      projectSlug: 'daily-dream-studio',
      attemptFingerprint: { in: fingerprints },
      status: 'DONE',
    },
    orderBy: { id: 'desc' },
    select: {
      id: true,
      userId: true,
      projectSlug: true,
      attemptFingerprint: true,
      status: true,
      artImageId: true,
      payload: true,
    },
  })
  const byFingerprint = new Map<string, (typeof jobs)[number]>()
  for (const job of jobs)
    if (job.attemptFingerprint && !byFingerprint.has(job.attemptFingerprint))
      byFingerprint.set(job.attemptFingerprint, job)
  const images = await prisma.artImage.findMany({
    where: {
      id: {
        in: jobs.flatMap((job) => (job.artImageId ? [job.artImageId] : [])),
      },
      userId: scope.userId,
    },
    select: {
      id: true,
      userId: true,
      isActive: true,
      isPublic: true,
      isMature: true,
      fileType: true,
    },
  })
  const imageById = new Map(images.map((image) => [image.id, image]))
  const items: StudioCompletionCard[] = []
  for (const row of page) {
    if (!studioDeliveryEntityType(row.entityType) || !row.entityId) continue
    const fingerprint = artRequestKeyFingerprint(
      dailyDreamCreationArtKey(row.Request.id, row.id),
    )
    const job = byFingerprint.get(fingerprint)
    if (!job?.artImageId) continue
    const entity = await getEntityArtRecord(
      prisma,
      row.entityType,
      row.entityId,
    )
    const card = studioCompletionCard(
      row.Request,
      row,
      entity,
      imageById.get(job.artImageId) ?? null,
      job,
      fingerprint,
    )
    if (card) items.push(card)
  }
  return {
    day,
    items,
    nextBefore: rows.length > 25 ? (page[24]?.id ?? null) : null,
  }
}
