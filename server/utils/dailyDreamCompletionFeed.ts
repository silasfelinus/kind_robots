import prisma from './prisma'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { viewerShowsMature } from './contentAccess'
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
 * successful siblings of a partially failed request. Owner direction (Silas,
 * 2026-12-13): the digest is for Family and admins, so every active member's
 * submitted creations appear, private included; mature only for viewers whose
 * own adult preference allows it. Each receipt is still checked against its
 * own owner. The cursor advances over scanned receipts, including revoked ones. */
export async function readDailyDreamCompletionFeed(
  auth: DailyDreamMemberAuth,
  day: string,
  before: number,
) {
  return readScopedCatalogCompletions(
    dailyDreamFamilyCompletionScope(viewerShowsMature(auth.user)),
    day,
    before,
  )
}

export function dailyDreamFamilyCompletionScope(showMature: boolean) {
  return {
    submittedAt: { not: null },
    User: { is: { isActive: true } },
    ...(showMature ? {} : { isMature: false }),
  }
}

/** Shared by the feed and the Family thumbnail route. */
export async function readScopedCatalogCompletions(
  scope: ReturnType<typeof dailyDreamFamilyCompletionScope>,
  day: string,
  before: number,
  onlyId?: number,
) {
  const range = day === 'all' && !onlyId ? null : studioCompletionDayRange(day)
  const rows = await prisma.dailyDreamOutput.findMany({
    where: {
      status: 'DELIVERED',
      ...(range ? { updatedAt: { gte: range.start, lt: range.end } } : {}),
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
        select: {
          id: true,
          userId: true,
          isPublic: true,
          isMature: true,
          User: { select: { username: true } },
        },
      },
    },
  })
  const page = rows.slice(0, 25)
  const owners = [...new Set(page.map((row) => row.Request.userId))]
  const fingerprints = page.map((row) =>
    artRequestKeyFingerprint(dailyDreamCreationArtKey(row.Request.id, row.id)),
  )
  const jobs = await prisma.artJob.findMany({
    where: {
      userId: { in: owners },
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
      userId: { in: owners },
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
    if (card) items.push({ ...card, by: row.Request.User?.username ?? null })
  }
  return {
    day,
    items,
    nextBefore: rows.length > 25 ? (page[24]?.id ?? null) : null,
  }
}
