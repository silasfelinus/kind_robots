import { defineEventHandler, setHeader } from 'h3'
import {
  companionStorage,
  requireCompanionViewer,
} from '~/server/utils/holodeckCompanionAvatar'
import { loadCompanionAvatars } from '~/utils/holodeck/companionAvatar'
import { errorHandler } from '~/server/utils/error'

// The sisters' shared Holodeck looks this account may see. Sabrina is left
// out entirely (not hidden or blurred) unless the account allows mature.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const viewer = await requireCompanionViewer(event)
    const data = await loadCompanionAvatars(
      companionStorage,
      viewer.slugs,
      viewer.editable,
    )
    return { success: true, data }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return {
      success: false,
      message: 'Companion looks could not be loaded.',
      statusCode: event.node.res.statusCode,
    }
  }
})
