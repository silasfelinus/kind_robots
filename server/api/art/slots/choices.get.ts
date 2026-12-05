// /server/api/art/slots/choices.get.ts
//
// Every slot with a chosen render, for Conductor to deliver into the games
// (conductor scripts/sync_art_choices.py). Each row names the chosen render
// and the slot's other choosable renders by ArtImage and ArtJob id. Read-only.
// Query: projectSlug?, after? (last slot key read), limit? (default 500, max 1000).
import { defineEventHandler, getQuery } from 'h3'
import { errorHandler } from '../../../utils/error'
import { requireMachineUser } from '../../../utils/authGuard'
import {
  assertCurator,
  normalizeProjectSlug,
  slotChoices,
} from '../../../utils/artSlots'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    assertCurator(auth)
    const query = getQuery(event)
    const data = await slotChoices({
      projectSlug: normalizeProjectSlug(query.projectSlug),
      after: query.after ? String(query.after).slice(0, 300) : null,
      limit: Number(query.limit) || 500,
    })
    return {
      success: true,
      message: `${data.slots.length} chosen slot(s).`,
      data,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Failed to read art slot choices.',
      statusCode: event.node.res.statusCode,
    }
  }
})
