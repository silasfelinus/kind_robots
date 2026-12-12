// /server/api/text-jobs/control.post.ts
//
// Pause or resume the TextJob lane (admin, text-generation/t-017). While
// paused, `claim` on /api/text-jobs/worker hands out nothing and the worker
// summary reports `paused`, so the shared GPU scheduler keeps the GPU for art.
// Queued TextJobs are preserved (deadlines still apply). Body:
// { paused: boolean, note?: string }. Independent of the ArtJob queue pause.
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '../../utils/error'
import { requireMachineUser } from '../../utils/authGuard'
import { setTextLanePaused } from '../../utils/queueControl'

type ControlBody = { paused?: unknown; note?: unknown }

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to pause/resume the text lane.',
      })
    }

    const body = (await readBody(event).catch(() => null)) as ControlBody | null
    if (typeof body?.paused !== 'boolean') {
      throw createError({
        statusCode: 400,
        message: 'Missing required boolean field "paused".',
      })
    }

    const note =
      typeof body.note === 'string' && body.note.trim()
        ? body.note.trim().slice(0, 500)
        : null
    const pausedBy = auth.user?.username || auth.user?.id?.toString() || 'admin'

    const state = await setTextLanePaused(body.paused, pausedBy, note)

    return {
      success: true,
      message: state.paused
        ? 'Text lane paused. TextJobs stay queued; workers will not claim new text work until resumed.'
        : 'Text lane resumed.',
      data: state,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to update text lane control.',
      statusCode,
    }
  }
})
