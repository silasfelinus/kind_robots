// server/api/art/user/[id].get.ts

import { defineEventHandler, getQuery } from 'h3'
import { errorHandler } from '../../../utils/error'
import prisma from '../../../utils/prisma'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import { visibilityWhere } from '@/server/utils/contentAccess'
import {
  buildArtImageSelect,
  readArtImagePageWindow,
  type QueryValue,
} from '~/server/utils/artImageAccess'
import {
  attachGalleryArchiveMediaPaths,
  galleryThumbnailUrl,
} from '~/server/utils/artGalleryArchiveMedia'

const MAX_DESIGNER_PREFIX_LENGTH = 120

function readDesignerPrefix(value: QueryValue): string | null {
  const raw = Array.isArray(value) ? value[0] : value
  const trimmed = String(raw ?? '')
    .trim()
    .slice(0, MAX_DESIGNER_PREFIX_LENGTH)
  return trimmed || null
}

export default defineEventHandler(async (event) => {
  try {
    const userId = Number(event.context.params?.id)

    if (isNaN(userId) || userId <= 0) {
      event.node.res.statusCode = 400
      throw new Error('Invalid user ID')
    }

    const query = getQuery(event) as Record<string, QueryValue>
    const auth = await getOptionalApiUser(event)
    const userArt = await fetchArtByUserId(userId, auth, query)
    return { success: true, data: { art: userArt } }
  } catch (error: unknown) {
    return errorHandler(error)
  }
})

/*
 * Art entries by User ID, as the VIEWER may see them.
 *
 * `/api/art/user/5` returned every ArtImage that user owns -- private and
 * mature included -- to any caller. The viewer is threaded in rather than read
 * from a global, so the visibility rule is part of this function's contract and
 * a future caller cannot forget it. See await visibilityWhere().
 */
export async function fetchArtByUserId(
  userId: number,
  auth: Awaited<ReturnType<typeof getOptionalApiUser>>,
  query: Record<string, QueryValue> = {},
) {
  const designerPrefix = readDesignerPrefix(query.designerPrefix)
  const { take, skip } = readArtImagePageWindow(query)
  const rows = await prisma.artImage.findMany({
    where: {
      AND: [
        {
          userId,
          isActive: true,
          ...(designerPrefix
            ? { designer: { startsWith: designerPrefix } }
            : {}),
        },
        await visibilityWhere(
          auth?.user,
          { isPublic: true, isMature: true },
          auth?.isAdmin,
        ),
      ],
    },
    select: buildArtImageSelect(query),
    orderBy: {
      createdAt: 'desc',
    },
    take,
    skip,
  })

  attachGalleryArchiveMediaPaths(rows)
  return rows.map((row) => ({
    ...row,
    thumbnailUrl: galleryThumbnailUrl(row.id),
  }))
}
