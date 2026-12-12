import { defineEventHandler, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { galleryThumbnailUrl } from '~/server/utils/artGalleryArchiveMedia'
import { chaosWorkspaceMediaUrl } from '~/server/utils/checkmateChaosWorkspaceMedia'
import { CHAOS_WORKSPACE_ART } from '~/utils/checkmateChaos/workspaceArt'
import { COLLECTION_AWARDS } from '~/utils/checkmateChaos/collectionAwards'
import { chaosAwardCode } from '~/utils/checkmateChaos/achievementProjection'
import { awardBadgePath } from '~/utils/checkmateChaos/artPaths'
import {
  CHAOS_ART_RECEIPTS,
  previewArtSources,
} from '~/server/utils/checkmateChaosArtReceipts'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await getOptionalApiUser(event)
    const badgeRows = await prisma.achievement.findMany({
      where: {
        isActive: true,
        triggerCode: {
          in: COLLECTION_AWARDS.map((award) => chaosAwardCode(award.id)),
        },
        artImageId: { not: null },
      },
      select: { triggerCode: true, artImageId: true },
    })
    const publishedIds = CHAOS_ART_RECEIPTS.map((receipt) => receipt.imageId)
    const rows = await prisma.artImage.findMany({
      where: {
        id: {
          in: [
            ...publishedIds,
            ...badgeRows.flatMap((badge) =>
              badge.artImageId === null ? [] : [badge.artImageId],
            ),
          ],
        },
        isActive: true,
        isMature: false,
        ...(auth?.isAdmin
          ? {}
          : { OR: [{ id: { in: publishedIds } }, { isPublic: true }] }),
      },
      select: { id: true },
    })
    const now = Date.now()
    const available = new Set(rows.map((row) => row.id))
    const sources = previewArtSources([...available], (id) =>
      galleryThumbnailUrl(id, now),
    )
    for (const variant of ['icon', 'card', 'hero'] as const) {
      const path = CHAOS_WORKSPACE_ART[variant]
      if (sources[path]) sources[path] = chaosWorkspaceMediaUrl(variant, now)
    }
    const root = '/images/checkmate-chaos/achievements/'
    if (sources[root + 'deck-architect.webp']) {
      sources[root + 'first-deck.webp'] = sources[root + 'deck-architect.webp']!
    }
    for (const award of COLLECTION_AWARDS) {
      const path = awardBadgePath(award.id)
      const badge = badgeRows.find(
        (entry) => entry.triggerCode === chaosAwardCode(award.id),
      )
      if (
        !sources[path] &&
        badge?.artImageId &&
        available.has(badge.artImageId)
      ) {
        sources[path] = galleryThumbnailUrl(badge.artImageId, now)
      }
    }
    return { success: true, data: sources }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
