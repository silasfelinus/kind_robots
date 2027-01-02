// /server/api/art/user/[id]/collected.get.ts
import { createError, defineEventHandler, getQuery } from 'h3'
import { errorHandler } from '../../../../utils/error'
import prisma from '../../../../utils/prisma'
import {
  buildArtCollectionWhere,
  buildArtImageSelect,
  buildArtImageWhere,
  getArtImageAccessContext,
  readArtImagePageWindow,
  type ArtImageAccessContext,
  type QueryValue,
} from '~/server/utils/artImageAccess'
import { attachGalleryArchiveMediaPaths } from '~/server/utils/artGalleryArchiveMedia'

export default defineEventHandler(async (event) => {
  const userId = Number(event.context.params?.id)

  try {
    if (!Number.isInteger(userId) || userId <= 0) {
      throw createError({
        statusCode: 400,
        message: 'Invalid user ID.',
      })
    }

    /*
     * Was unfiltered in both directions: any caller could name any user id and
     * receive that person's private collections, including their private and
     * mature images. The viewer -- not the subject -- decides what comes back
     * now, on both the ArtCollection rows and the ArtImages inside them.
     */
    const query = getQuery(event) as Record<string, QueryValue>
    const access = await getArtImageAccessContext(event)
    const collectedArt = await fetchUserCollectedArt(userId, access, query)

    return {
      success: true,
      data: {
        collectedArt,
      },
      message: 'Collected art images fetched successfully.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      data: {
        collectedArt: [],
      },
      message:
        handled.message ||
        `Failed to fetch collected art images for user ${userId}.`,
    }
  }
})

async function fetchUserCollectedArt(
  ownerId: number,
  access: ArtImageAccessContext,
  query: Record<string, QueryValue>,
) {
  const { take, skip } = readArtImagePageWindow(query, { maxSkip: 2000 })
  const imageSelect = buildArtImageSelect(query)
  const collections = await prisma.artCollection.findMany({
    where: {
      AND: [
        { userId: ownerId, isActive: true },
        buildArtCollectionWhere(access),
      ],
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      id: true,
      ArtImages: {
        where: buildArtImageWhere(access),
        select: imageSelect,
        orderBy: {
          createdAt: 'desc',
        },
        take: take + skip,
      },
    },
  })

  type CollectedImage = (typeof collections)[number]['ArtImages'][number]
  const imageMap = new Map<number, CollectedImage>()

  for (const collection of collections) {
    for (const image of collection.ArtImages) {
      if (!imageMap.has(image.id)) {
        imageMap.set(image.id, image)
      }
      if (imageMap.size >= take + skip) break
    }
    if (imageMap.size >= take + skip) break
  }

  const rows = Array.from(imageMap.values()).slice(skip, skip + take)
  attachGalleryArchiveMediaPaths(rows)
  return rows
}
