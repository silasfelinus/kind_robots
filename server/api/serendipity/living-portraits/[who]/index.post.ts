// POST /api/serendipity/living-portraits/:who
//   { action: 'make', key: <action> }   queue what can be drawn for an action
//   { action: 'start' }                 queue her front pose, or her idle loops
//   { action: 'redo', key: <slot> }     one more try at a drawing or clip
//   { action: 'keep', key: <slot> }     put the newest finished try on stage,
//                                       and queue the clips a new pose opens up
//   { action: 'look', image: <data> }   the picture that shows how she looks
import { createError, defineEventHandler, readBody } from 'h3'
import { errorHandler } from '@/server/utils/error'
import { livingPortraitRequest } from '@/server/utils/livingPortraitRoute'
import {
  keepSlot,
  livingPortraitReport,
  makeAction,
  makeClipsFor,
  makeSlots,
  redoSlot,
  saveLook,
} from '@/server/utils/livingPortraits'
import { BREATHE } from '@/utils/livingPortrait/cast'

const START = ['still:front', BREATHE, 'loop:glance', 'loop:sway']

export default defineEventHandler(async (event) => {
  try {
    const { who, viewer } = await livingPortraitRequest(event, true)
    const body = await readBody<Record<string, unknown> | null>(event)
    const key = typeof body?.key === 'string' ? body.key : ''
    let message = ''
    if (body?.action === 'look') {
      await saveLook(who, body.image, viewer.userId)
      message = 'Her look is saved.'
    } else if (body?.action === 'keep') {
      await keepSlot(who, key, viewer.userId)
      const clips = await makeClipsFor(who, key, viewer.userId)
      message = clips
        ? `Kept. ${clips} of her clips for it joined the art queue.`
        : 'Kept.'
    } else if (body?.action === 'redo') {
      message = (await redoSlot(who, key, viewer.userId))
        ? 'One more try is in the art queue.'
        : 'That one is already being drawn.'
    } else if (body?.action === 'make' || body?.action === 'start') {
      const { queued, open } =
        body.action === 'make'
          ? await makeAction(who, key, viewer.userId)
          : await makeSlots(
              who,
              START,
              await livingPortraitReport(who, viewer),
              viewer.userId,
            )
      if (queued) message = `${queued} added to the art queue.`
      else if (open)
        message =
          'Nothing new to queue yet. It waits on a look, a drawing in progress or your review.'
      else message = 'Everything for that is already made.'
    } else {
      throw createError({ statusCode: 400, message: 'Unknown request.' })
    }
    return {
      success: true,
      message,
      data: await livingPortraitReport(who, viewer),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'That could not be saved.',
      statusCode: event.node.res.statusCode,
    }
  }
})
