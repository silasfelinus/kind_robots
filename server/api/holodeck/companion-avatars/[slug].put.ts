import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import {
  companionStorage,
  requireCompanionViewer,
} from '~/server/utils/holodeckCompanionAvatar'
import {
  CompanionAvatarConflict,
  parseCompanionSlug,
  parseCompanionUpdate,
  saveCompanionAvatar,
} from '~/utils/holodeck/companionAvatar'
import { errorHandler } from '~/server/utils/error'

// Owner-only: dress one sister. Revision compare-and-set, like a player
// avatar, so two devices can't silently overwrite each other.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const viewer = await requireCompanionViewer(event)
    const slug = parseCompanionSlug(getRouterParam(event, 'slug'))
    if (!slug || !viewer.slugs.includes(slug))
      throw createError({ statusCode: 404, message: 'Companion not found.' })
    if (!viewer.editable)
      throw createError({
        statusCode: 403,
        message: 'Only an administrator can dress the companions.',
      })
    let input: ReturnType<typeof parseCompanionUpdate>
    try {
      input = parseCompanionUpdate(await readBody(event))
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid look update.' })
    }
    const data = await saveCompanionAvatar(
      companionStorage,
      slug,
      viewer.userId,
      input,
    )
    return { success: true, data }
  } catch (error) {
    if (error instanceof CompanionAvatarConflict) {
      event.node.res.statusCode = 409
      return {
        success: false,
        message: 'This look changed on another device. Reload before saving.',
        statusCode: 409,
      }
    }
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Companion look not saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
