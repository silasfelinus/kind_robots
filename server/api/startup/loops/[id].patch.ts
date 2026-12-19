// /server/api/startup/loops/[id].patch.ts
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  invalidateStartupBootConfig,
  loopView,
  publishLoopArt,
  startupFailure,
} from '@/server/utils/startupManager'
import {
  LOOP_COMMENT_MAX,
  isSafeStartupSource,
  isStartupLoopStatus,
  loopIsPlayable,
} from '@/utils/startupManager'

type LoopPatch = {
  status?: unknown
  comment?: unknown
  src?: unknown
  durationMs?: unknown
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid loop id.' })
    }
    const body = ((await readBody(event)) ?? {}) as LoopPatch
    const current = await prisma.startupLoop.findUnique({ where: { id } })
    if (!current) {
      throw createError({ statusCode: 404, message: 'Loop not found.' })
    }

    const data: Parameters<typeof prisma.startupLoop.update>[0]['data'] = {}

    if (body.comment !== undefined) {
      if (body.comment !== null && typeof body.comment !== 'string') {
        throw createError({ statusCode: 400, message: 'Comment must be text.' })
      }
      const comment = (body.comment ?? '').trim()
      if (comment.length > LOOP_COMMENT_MAX) {
        throw createError({ statusCode: 400, message: 'Comment is too long.' })
      }
      data.comment = comment || null
    }

    if (body.src !== undefined) {
      if (body.src === null || body.src === '') data.src = null
      else if (isSafeStartupSource(body.src)) data.src = body.src.trim()
      else {
        throw createError({
          statusCode: 400,
          message:
            'An exported loop must be an /images/... file or an ArtImage file URL.',
        })
      }
    }

    if (body.durationMs !== undefined) {
      const duration = Number(body.durationMs)
      if (!Number.isInteger(duration) || duration < 500 || duration > 30_000) {
        throw createError({
          statusCode: 400,
          message: 'Clip length must be 500 to 30000 ms.',
        })
      }
      data.durationMs = duration
    }

    if (body.status !== undefined) {
      if (!isStartupLoopStatus(body.status)) {
        throw createError({ statusCode: 400, message: 'Unknown loop status.' })
      }
      const nextSrc =
        data.src === undefined ? current.src : (data.src as string | null)
      if (
        body.status === 'APPROVED' &&
        !loopIsPlayable({ src: nextSrc, clipAbImageId: current.clipAbImageId })
      ) {
        throw createError({
          statusCode: 409,
          message: 'This loop has no finished clip yet.',
        })
      }
      data.status = body.status
      data.reviewedAt = new Date()
      data.reviewedById = auth.user?.id ?? null
    }

    const updated = await prisma.startupLoop.update({ where: { id }, data })
    if (updated.status === 'APPROVED') await publishLoopArt(updated)
    invalidateStartupBootConfig()
    return { success: true, data: loopView(updated) }
  } catch (error) {
    return startupFailure(event, error, 'Failed to update the loop.')
  }
})
