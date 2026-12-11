import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
  resolveDailyDreamDraft,
} from '~/server/utils/dailyDreamRequests'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireDailyDreamMember(event)
    const id = Number(getRouterParam(event, 'id'))
    const body = await readBody<Record<string, unknown>>(event)
    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body)
    ) {
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    }
    const { revision, action, ...raw } = body
    if (
      typeof revision !== 'number' ||
      !Number.isSafeInteger(revision) ||
      revision < 1 ||
      (action !== 'edit' && action !== 'cancel')
    ) {
      throw createError({
        statusCode: 400,
        message: 'Invalid draft action or revision.',
      })
    }
    const where = { id, ...dailyDreamDraftWhere(auth) }
    const existing = await prisma.dailyDreamRequest.findFirst({ where })
    if (!existing) {
      throw createError({ statusCode: 404, message: 'Request not found.' })
    }
    if (action === 'cancel' && Object.keys(raw).length) {
      throw createError({
        statusCode: 400,
        message: 'Cancellation accepts no draft fields.',
      })
    }
    if (
      action === 'cancel' &&
      existing.status === 'CANCELLED' &&
      existing.revision === revision + 1
    ) {
      return {
        success: true,
        data: existing,
        statusCode: 200,
        message: 'Draft cancelled.',
      }
    }
    if (existing.revision !== revision || existing.status !== 'DRAFT') {
      throw createError({
        statusCode: 409,
        message: 'Draft changed; reload it.',
      })
    }
    const draft =
      action === 'edit' ? await resolveDailyDreamDraft(raw, auth) : null
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.dailyDreamRequest.updateMany({
        where: { ...where, revision, status: 'DRAFT' },
        data: draft
          ? { ...draft, revision: { increment: 1 } }
          : { status: 'CANCELLED', revision: { increment: 1 } },
      })
      if (!result.count) {
        throw createError({
          statusCode: 409,
          message: 'Draft changed; reload it.',
        })
      }
      return tx.dailyDreamRequest.findUniqueOrThrow({ where: { id } })
    })
    return {
      success: true,
      data: updated,
      statusCode: 200,
      message: 'Draft updated.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
