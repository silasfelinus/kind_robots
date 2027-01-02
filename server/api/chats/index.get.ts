// /server/api/chats/index.get.ts
import { defineEventHandler } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { validateApiKey } from '@/server/utils/validateKey'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { withholdMatureEntities } from '@/server/utils/matureArtRefs'
import { handleListChats } from '@/server/utils/chatList'

export default defineEventHandler((event) =>
  handleListChats(event, {
    validateApiKey,
    viewerShowsMature,
    withholdMatureEntities,
    errorHandler,
    findDream: (id) =>
      prisma.dream.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          isPublic: true,
        },
      }),
    findProject: (id) =>
      prisma.project.findUnique({
        where: { id },
        select: {
          id: true,
          userId: true,
          isPublic: true,
          isActive: true,
        },
      }),
    findChats: ({ where, take, skip }) =>
      prisma.chat.findMany({
        where,
        ...(take ? { take } : {}),
        ...(skip ? { skip } : {}),
        orderBy: {
          id: 'asc',
        },
        include: {
          User: {
            select: {
              id: true,
              username: true,
              avatarImage: true,
            },
          },
          ArtImage: {
            select: {
              id: true,
              imagePath: true,
              fileName: true,
              thumbnailData: true,
              isMature: true,
            },
          },
        },
      }),
  }),
)
