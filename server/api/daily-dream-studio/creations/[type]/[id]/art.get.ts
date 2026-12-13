import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import sharp from 'sharp'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { getEntityArtRecord } from '~/server/utils/entityArt'
import { readDreamCardBytes } from '~/server/utils/dreamStudioCardBytes'
import { getImageStorageRoot } from '~/server/utils/imageStorageRoot'
import {
  dreamStudioFamilyRequestWhere,
  dreamStudioFamilyViewer,
} from '~/server/utils/dreamStudioFamily'
import { studioDeliveryEntityType } from '~/utils/dailyDreamDelivery'

function unavailable(): never {
  throw createError({ statusCode: 404, message: 'Creation art unavailable.' })
}

/** Family/admin art for one Dream Studio catalog creation, private included.
 * Only an entity a Studio output created, in its owner's scope, with that
 * entity's current active art. Mature needs the viewer's adult preference. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Cookie, Authorization')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  try {
    const viewer = await dreamStudioFamilyViewer(event)
    if (!viewer) unavailable()
    const type = getRouterParam(event, 'type')
    const id = Number(getRouterParam(event, 'id'))
    if (
      !studioDeliveryEntityType(type) ||
      !Number.isSafeInteger(id) ||
      id < 1 ||
      id > 2147483647
    )
      unavailable()
    const output = await prisma.dailyDreamOutput.findFirst({
      where: {
        entityType: type,
        entityId: id,
        status: { in: ['RENDERING', 'DELIVERED'] },
        Request: { is: dreamStudioFamilyRequestWhere(viewer) },
      },
      select: { Request: { select: { userId: true } } },
    })
    if (!output) unavailable()
    const entity = await getEntityArtRecord(prisma, type, id)
    if (
      !entity?.artImageId ||
      entity.userId !== output.Request.userId ||
      entity.isActive === false ||
      (entity.isMature === true && !viewer.showMature)
    )
      unavailable()
    const image = await prisma.artImage.findFirst({
      where: {
        id: entity.artImageId,
        userId: output.Request.userId,
        isActive: true,
        ...(viewer.showMature ? {} : { isMature: false }),
      },
      select: { imageData: true, imagePath: true },
    })
    if (!image) unavailable()
    const source = await readDreamCardBytes(image, getImageStorageRoot())
    if (!source) unavailable()
    const bytes = await sharp(source, { limitInputPixels: 16000000 })
      .resize({ width: 1024, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer()
    setHeader(event, 'Content-Type', 'image/webp')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Creation art unavailable.',
      statusCode: handled.statusCode || 500,
    }
  }
})
