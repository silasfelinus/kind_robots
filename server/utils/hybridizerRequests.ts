import prisma from '~/server/utils/prisma'
import { createNotification } from '~/server/utils/notify'
import {
  hybridizerArtUrl,
  hybridizerQueueState,
} from '~/server/utils/hybridizerArt'
import { artImageIdsWithStoredBytes } from '~/server/utils/hybridizerVersions'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'

const WAITING = new Set(['PENDING', 'RUNNING'])

export function hybridizerFusionLink(fusionId: string): string {
  return '/play/hybridizer?fusion=' + fusionId
}

// Remember that this player asked for this fusion. A render still in flight
// leaves notifiedAt empty so its completion tells them; one already finished
// (or none queued yet) needs no later notice for this job.
export async function recordHybridizerRequest(
  userId: number,
  fusionId: string,
  artJobId: number | null,
  jobStatus: string | null,
): Promise<void> {
  const waiting = artJobId !== null && WAITING.has(jobStatus ?? 'PENDING')
  const notifiedAt = waiting ? null : new Date()
  try {
    await prisma.hybridizerRequest.upsert({
      where: { userId_fusionId: { userId, fusionId } },
      create: { userId, fusionId, artJobId, notifiedAt },
      update: { artJobId, notifiedAt },
    })
  } catch (error) {
    console.error('[hybridizer] failed to record request:', error)
  }
}

type CompletedJob = {
  id: number
  status: string
  projectSlug: string | null
  artImageId: number | null
  payload: unknown
}

function fusionIdOf(payload: unknown): string | null {
  const meta = parseArtJobPayload(payload).hybridizer
  const id =
    meta && typeof meta === 'object' && !Array.isArray(meta)
      ? (meta as Record<string, unknown>).fusionId
      : null
  return typeof id === 'string' && /^[a-f0-9]{64}$/.test(id) ? id : null
}

// Called once an ArtJob settles. Moves the fusion to its final state without
// waiting for a browser to poll, then tells every player who was waiting on
// this render, exactly once. Best-effort: never fails the completion.
export async function settleHybridizerArtJob(job: CompletedJob): Promise<void> {
  if (!job.projectSlug?.startsWith('hybridizer')) return
  if (job.status !== 'DONE' && job.status !== 'FAILED') return
  try {
    const fusionId = fusionIdOf(job.payload)
    if (!fusionId) return
    const found = await prisma.hybridizerFusion.findUnique({
      where: { id: fusionId },
    })
    const fusion = found?.artJobId === job.id ? found : null
    let state: string = job.status === 'FAILED' ? 'FAILED' : 'DELIVERING'
    if (fusion && job.status === 'DONE' && job.artImageId) {
      const image = await prisma.artImage.findUnique({
        where: { id: job.artImageId },
        select: {
          id: true,
          imagePath: true,
          isPublic: true,
          isMature: true,
          isActive: true,
          userId: true,
        },
      })
      const accessible =
        image &&
        image.isActive !== false &&
        image.isMature !== true &&
        (fusion.isPublic
          ? image.isPublic === true
          : image.userId === fusion.creatorUserId)
      const stored =
        image && accessible && !image.imagePath
          ? (await artImageIdsWithStoredBytes([image.id])).has(image.id)
          : false
      const url = image && accessible ? hybridizerArtUrl(image, stored) : null
      state = hybridizerQueueState('DONE', url)
    }
    if (fusion && fusion.status !== state) {
      await prisma.hybridizerFusion.updateMany({
        where: { id: fusion.id, artJobId: job.id },
        data: {
          status: state,
          ...(state === 'READY' && job.artImageId
            ? { artImageId: job.artImageId }
            : {}),
        },
      })
    }

    const waiting = await prisma.hybridizerRequest.findMany({
      where: { artJobId: job.id, notifiedAt: null },
    })
    if (!waiting.length) return
    const title = found?.title ?? 'Your hybrid'
    const ready = job.status === 'DONE'
    for (const row of waiting) {
      const claimed = await prisma.hybridizerRequest.updateMany({
        where: { id: row.id, notifiedAt: null },
        data: { notifiedAt: new Date() },
      })
      if (claimed.count !== 1) continue
      await createNotification({
        userId: row.userId,
        type: 'SYSTEM',
        title: ready
          ? '🧬 ' + title + ' is ready'
          : title + ' could not be painted',
        body: ready
          ? 'The Hybridizer finished your fusion. It is waiting in My hybrids.'
          : 'The render failed. Open it from My hybrids to try again.',
        linkPath: hybridizerFusionLink(row.fusionId),
        entityId: job.id,
      })
    }
  } catch (error) {
    console.error('[hybridizer] failed to settle art job:', error)
  }
}
