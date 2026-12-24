import { defineEventHandler, setHeader } from 'h3'
import {
  companionStorage,
  requireCompanionViewer,
} from '~/server/utils/holodeckCompanionAvatar'
import { loadCompanionAvatars } from '~/utils/holodeck/companionAvatar'
import { errorHandler } from '~/server/utils/error'

// The sisters' Holodeck looks as this account sees them: its own, or the
// owner's where it has none. Sabrina is left out entirely (not hidden or
// blurred) unless the account allows mature.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const viewer = await requireCompanionViewer(event)
    const data = await loadCompanionAvatars(
      companionStorage,
      viewer.slugs,
      viewer.own,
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
