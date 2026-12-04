// /server/api/art/slots/review.get.ts
//
// The review queue for the admin chooser (pages/admin/art-slots.vue): only the
// slots that still need a person to choose, a page at a time. A slot with
// fewer than two choosable candidates clears itself and never appears; a
// chosen slot returns when a render arrives after the choice.
// Query: projectSlug?, prefix?, after? (last slot key shown), limit? (max 60).
import { defineEventHandler, getQuery } from 'h3'
import { errorHandler } from '../../../utils/error'
import { requireMachineUser } from '../../../utils/authGuard'
import {
  assertCurator,
  normalizeProjectSlug,
  reviewQueue,
} from '../../../utils/artSlots'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    assertCurator(auth)
    const query = getQuery(event)
    const data = await reviewQueue({
      projectSlug: normalizeProjectSlug(query.projectSlug),
      prefix: query.prefix ? String(query.prefix).slice(0, 300) : null,
      after: query.after ? String(query.after).slice(0, 300) : null,
      limit: Number(query.limit) || 20,
    })
    return {
      success: true,
      message: `${data.counts.remaining} slot(s) need a choice.`,
      data,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Failed to read the art review queue.',
      statusCode: event.node.res.statusCode,
    }
  }
})
