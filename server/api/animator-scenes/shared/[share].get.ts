import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { openSharedScene } from '~/server/utils/animatorSceneSharing'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'

const SHARE_ID = /^[1-9]\d{0,8}$/

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const id = getRouterParam(event, 'share') ?? ''
    if (!SHARE_ID.test(id))
      throw createError({ statusCode: 404, message: 'Scene not found.' })
    const auth = await getOptionalApiUser(event)
    const data = await openSharedScene(Number(id), auth?.user.id ?? null)
    return { success: true, data, statusCode: 200 }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
