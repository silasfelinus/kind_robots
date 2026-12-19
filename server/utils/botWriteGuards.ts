// Checks every Bot write route runs before it touches the database.
import { createError } from 'h3'
import prisma from '~/server/utils/prisma'

export function assertOwnershipIsServerManaged(body: Record<string, unknown>) {
  if (Object.prototype.hasOwnProperty.call(body, 'userId')) {
    throw createError({
      statusCode: 400,
      message: 'Unsupported Bot field: userId. Ownership is server-owned.',
    })
  }
}

export async function assertRelatedRecordsExist(options: {
  serverId?: number
  artImageId?: number
}) {
  const { serverId, artImageId } = options

  if (serverId) {
    const server = await prisma.server.findUnique({
      where: { id: serverId },
      select: { id: true },
    })

    if (!server) {
      throw createError({
        statusCode: 404,
        message: `Server ID not found: ${serverId}.`,
      })
    }
  }

  if (artImageId) {
    const artImage = await prisma.artImage.findUnique({
      where: { id: artImageId },
      select: { id: true },
    })

    if (!artImage) {
      throw createError({
        statusCode: 404,
        message: `ArtImage ID not found: ${artImageId}.`,
      })
    }
  }
}
