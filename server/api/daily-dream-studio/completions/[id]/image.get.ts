import {
  createError,
  defineEventHandler,
  getCookie,
  getQuery,
  getRouterParam,
  setHeader,
} from 'h3'
import sharp from 'sharp'
import prisma from '~/server/utils/prisma'
import {
  validateApiKey,
  validateApiKeyString,
} from '~/server/utils/validateKey'
import { userHasRole, userIsAdmin } from '~/server/utils/authUser'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { readDreamCardBytes } from '~/server/utils/dreamStudioCardBytes'
import { getImageStorageRoot } from '~/server/utils/imageStorageRoot'
import {
  dailyDreamFamilyCompletionScope,
  readScopedCatalogCompletions,
} from '~/server/utils/dailyDreamCompletionFeed'
import { studioCompletionDayRange } from '~/utils/dailyDreamCompletionFeed'
import { errorHandler } from '~/server/utils/error'

function unavailable(): never {
  throw createError({
    statusCode: 404,
    message: 'Creation artwork unavailable.',
  })
}
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Cookie, Authorization')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  try {
    let auth = await validateApiKey(event)
    if (!auth.isValid) {
      const cookie = getCookie(event, 'kind-session')
      if (cookie) auth = await validateApiKeyString(cookie)
    }
    if (
      !auth.isValid ||
      !auth.user ||
      !['jwt', 'user-api-key'].includes(auth.kind ?? '')
    )
      unavailable()
    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: {
        id: true,
        isActive: true,
        Role: true,
        showMature: true,
        UserRoles: { select: { role: true } },
      },
    })
    if (!user?.isActive || (!userHasRole(user, 'FAMILY') && !userIsAdmin(user)))
      unavailable()
    const id = Number(getRouterParam(event, 'id'))
    const day = getQuery(event).day
    if (
      !Number.isSafeInteger(id) ||
      id < 1 ||
      id > 2147483647 ||
      typeof day !== 'string'
    )
      unavailable()
    try {
      studioCompletionDayRange(day)
    } catch {
      unavailable()
    }
    const scope = dailyDreamFamilyCompletionScope(viewerShowsMature(user))
    const card = (await readScopedCatalogCompletions(scope, day, 0, id))
      .items[0]
    if (!card) unavailable()
    const owner = (
      await prisma.dailyDreamOutput.findUnique({
        where: { id },
        select: { Request: { select: { userId: true } } },
      })
    )?.Request.userId
    if (!owner) unavailable()
    const image = await prisma.artImage.findFirst({
      where: {
        id: card.artImageId,
        userId: owner,
        isActive: true,
        isPublic: card.isPublic,
        isMature: card.isMature,
      },
      select: { id: true, imageData: true, imagePath: true, updatedAt: true },
    })
    if (!image) unavailable()
    const source = await readDreamCardBytes(image, getImageStorageRoot())
    if (!source) unavailable()
    const bytes = await sharp(source, { limitInputPixels: 16000000 })
      .resize({ width: 640, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
    const checked = (await readScopedCatalogCompletions(scope, day, 0, id))
      .items[0]
    if (!checked || checked.artImageId !== image.id) unavailable()
    if (
      (await prisma.artImage.count({
        where: {
          id: image.id,
          updatedAt: image.updatedAt,
          userId: owner,
          isActive: true,
          isPublic: card.isPublic,
          isMature: card.isMature,
        },
      })) !== 1
    )
      unavailable()
    setHeader(event, 'Content-Type', 'image/webp')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Creation artwork unavailable.',
      statusCode: handled.statusCode || 500,
    }
  }
})
