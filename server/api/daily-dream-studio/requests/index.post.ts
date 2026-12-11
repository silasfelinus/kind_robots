import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
  resolveDailyDreamDraft,
} from '~/server/utils/dailyDreamRequests'
import {
  dailyDreamKey,
  normalizeDailyDreamInput,
} from '~/utils/dailyDreamRequest'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireDailyDreamMember(event)
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'Invalid draft.' })
    }
    const { requestKey: rawKey, ...raw } = body
    let requestKey: string
    try {
      requestKey = dailyDreamKey(rawKey)
    } catch {
      throw createError({ statusCode: 400, message: 'Invalid request key.' })
    }
    const draft = await resolveDailyDreamDraft(raw, auth)
    const where = { userId_requestKey: { userId: auth.user.id, requestKey } }
    const row = await prisma.dailyDreamRequest.upsert({
      where,
      create: { userId: auth.user.id, requestKey, ...draft },
      update: {},
    })
    if (
      (dailyDreamDraftWhere(auth).isMature === false && row.isMature) ||
      row.revision !== 1 ||
      row.status !== 'DRAFT' ||
      row.isPublic !== draft.isPublic ||
      row.isMature !== draft.isMature ||
      JSON.stringify(normalizeDailyDreamInput(row.input)) !==
        JSON.stringify(draft.input)
    ) {
      throw createError({
        statusCode: 409,
        message: 'Request key already used.',
      })
    }
    return {
      success: true,
      data: row,
      statusCode: 200,
      message: 'Draft saved.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
