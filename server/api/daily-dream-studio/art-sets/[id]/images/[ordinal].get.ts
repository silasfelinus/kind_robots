import { defineEventHandler, getCookie, getRouterParam, setHeader } from 'h3'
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
  readArtSetDeliveredImage,
  artSetDeliveryUnavailable,
} from '~/server/utils/dreamArtSetDelivery'
import { errorHandler } from '~/server/utils/error'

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
      !['jwt', 'user-api-key'].includes(auth.kind ?? '') ||
      (!userHasRole(auth.user, 'FAMILY') && !userIsAdmin(auth.user))
    )
      artSetDeliveryUnavailable()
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
      artSetDeliveryUnavailable()
    const viewer = { id: user.id, showMature: viewerShowsMature(user) }
    const setId = Number(getRouterParam(event, 'id'))
    const ordinal = Number(getRouterParam(event, 'ordinal'))
    if (!Number.isSafeInteger(setId) || setId < 1 || setId > 2147483647)
      artSetDeliveryUnavailable()
    const image = await readArtSetDeliveredImage(setId, ordinal, viewer)
    const source = await readDreamCardBytes(image, getImageStorageRoot())
    if (!source) artSetDeliveryUnavailable()
    const bytes = await sharp(source, { limitInputPixels: 16000000 })
      .resize({ width: 640, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
    const checked = await readArtSetDeliveredImage(setId, ordinal, viewer)
    if (
      checked.id !== image.id ||
      checked.updatedAt?.getTime() !== image.updatedAt?.getTime()
    )
      artSetDeliveryUnavailable()
    setHeader(event, 'Content-Type', 'image/webp')
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Art Set image unavailable.',
      statusCode: handled.statusCode || 500,
    }
  }
})
