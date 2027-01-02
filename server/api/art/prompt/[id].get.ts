// /server/api/art/prompt/[id].get.ts
import { createError, defineEventHandler, getQuery } from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import { visibilityWhere } from '@/server/utils/contentAccess'
import {
  buildArtImageSelect,
  readArtImagePageWindow,
  type QueryValue,
} from '~/server/utils/artImageAccess'
import { attachGalleryArchiveMediaPaths } from '~/server/utils/artGalleryArchiveMedia'

export default defineEventHandler(async (event) => {
  const promptId = Number(event.context.params?.id)

  try {
    if (!Number.isInteger(promptId) || promptId <= 0) {
      throw createError({
        statusCode: 400,
        message: 'Invalid or missing prompt ID.',
      })
    }

    const query = getQuery(event) as Record<string, QueryValue>
    const { take, skip } = readArtImagePageWindow(query)
    const auth = await getOptionalApiUser(event)
    const artImages = await prisma.artImage.findMany({
      where: {
        AND: [
          { isActive: true },
          await visibilityWhere(
            auth?.user,
            { isPublic: true, isMature: true },
            auth?.isAdmin,
          ),
        ],
        Prompts: {
          some: {
            id: promptId,
          },
        },
      },
      select: buildArtImageSelect(query),
      orderBy: {
        createdAt: 'desc',
      },
      take,
      skip,
    })

    attachGalleryArchiveMediaPaths(artImages)
    event.node.res.statusCode = 200

    return {
      success: true,
      data: {
        artImages,
      },
      message: artImages.length
        ? 'Art images fetched successfully.'
        : `No art images found for prompt ID ${promptId}.`,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      data: {
        artImages: [],
      },
      message:
        handled.message ||
        `Failed to fetch art images for prompt ID ${promptId}.`,
    }
  }
})
