import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import type { H3Event } from 'h3'
import { syncDreamStudioAgentTodo } from '~/server/utils/dreamStudioAgentTodo'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
  resolveDailyDreamDraft,
} from '~/server/utils/dailyDreamRequests'
import {
  cancelDailyDreamRequest,
  dailyDreamOwnerOmit,
  dailyDreamRequestInclude,
  rerouteDailyDreamRequest,
  retryDailyDreamRequest,
  reviseDailyDreamPitchReview,
  submitDailyDreamRequest,
} from '~/server/utils/dailyDreamRequestState'
import { isDailyDreamProvider } from '~/utils/dailyDreamQueue'
import {
  editQueuedDailyDream,
  swapDailyDreamQueue,
} from '~/server/utils/dailyDreamQueueEdit'
import { parseDailyDreamSwap } from '~/utils/dailyDreamQueueEdit'

async function handle(event: H3Event) {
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
      (action !== 'edit' &&
        action !== 'edit-queued' &&
        action !== 'swap' &&
        action !== 'cancel' &&
        action !== 'submit' &&
        action !== 'reroute' &&
        action !== 'retry' &&
        action !== 'regenerate' &&
        action !== 'defer')
    ) {
      throw createError({
        statusCode: 400,
        message: 'Invalid draft action or revision.',
      })
    }
    if (action === 'swap') {
      let swap
      try {
        swap = parseDailyDreamSwap(raw)
      } catch {
        throw createError({ statusCode: 400, message: 'Invalid queue swap.' })
      }
      return {
        success: true,
        data: await swapDailyDreamQueue(
          id,
          revision,
          swap.otherId,
          swap.otherRevision,
          auth,
        ),
        statusCode: 200,
      }
    }
    if (action === 'edit-queued') {
      return {
        success: true,
        data: await editQueuedDailyDream(id, revision, raw, auth),
        statusCode: 200,
        message: 'Queued request updated.',
      }
    }
    if (action === 'reroute') {
      const { provider, ...extra } = raw
      if (!isDailyDreamProvider(provider) || Object.keys(extra).length) {
        throw createError({
          statusCode: 400,
          message: 'Reroute accepts only provider agent or local.',
        })
      }
      return {
        success: true,
        data: await rerouteDailyDreamRequest(id, revision, provider, auth),
        statusCode: 200,
        message: 'Text engine changed.',
      }
    }
    if (action !== 'edit' && Object.keys(raw).length) {
      throw createError({
        statusCode: 400,
        message: 'This action accepts no draft fields.',
      })
    }
    if (action === 'regenerate' || action === 'defer') {
      return {
        success: true,
        data: await reviseDailyDreamPitchReview(id, revision, action, auth),
        statusCode: 200,
        message:
          action === 'regenerate'
            ? 'New pitch round queued.'
            : 'Review deferred.',
      }
    }
    if (action === 'retry') {
      return {
        success: true,
        data: await retryDailyDreamRequest(id, revision, auth),
        statusCode: 200,
        message: 'Request queued to retry.',
      }
    }
    if (action === 'cancel') {
      return {
        success: true,
        data: await cancelDailyDreamRequest(id, revision, auth),
        statusCode: 200,
        message: 'Request cancelled.',
      }
    }
    if (action === 'submit') {
      return {
        success: true,
        data: await submitDailyDreamRequest(id, revision, auth),
        statusCode: 200,
        message: 'Request submitted.',
      }
    }
    const where = { id, ...dailyDreamDraftWhere(auth) }
    const existing = await prisma.dailyDreamRequest.findFirst({ where })
    if (!existing) {
      throw createError({ statusCode: 404, message: 'Request not found.' })
    }
    if (existing.revision !== revision || existing.status !== 'DRAFT') {
      throw createError({
        statusCode: 409,
        message: 'Draft changed; reload it.',
      })
    }
    const draft = await resolveDailyDreamDraft(raw, auth)
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.dailyDreamRequest.updateMany({
        where: { ...where, revision, status: 'DRAFT' },
        data: { ...draft, revision: { increment: 1 } },
      })
      if (!result.count) {
        throw createError({
          statusCode: 409,
          message: 'Draft changed; reload it.',
        })
      }
      return tx.dailyDreamRequest.findUniqueOrThrow({
        where: { id },
        include: dailyDreamRequestInclude,
        omit: dailyDreamOwnerOmit,
      })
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
}

// Keep the Conductor agent to-do in step with whatever this call changed.
export default defineEventHandler(async (event) => {
  const result = await handle(event)
  const id = Number(getRouterParam(event, 'id'))
  if (result?.success && Number.isSafeInteger(id) && id > 0)
    await syncDreamStudioAgentTodo(id)
  return result
})
