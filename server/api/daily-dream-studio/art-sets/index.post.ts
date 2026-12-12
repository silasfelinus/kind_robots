import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { resolveDreamArtSetPlan } from '~/server/utils/dreamArtSetPlan'
import { normalizeDreamArtSet } from '~/utils/dreamArtSet'
import { viewerShowsMature } from '~/server/utils/contentAccess'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const raw = await readBody(event)
    let input
    try {
      input = normalizeDreamArtSet(raw)
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid art-set request.',
      })
    }
    if (input.isMature && !viewerShowsMature(auth.user))
      throw createError({
        statusCode: 403,
        message: 'Mature requests unavailable.',
      })
    const where = {
      userId_requestKey: { userId: auth.user.id, requestKey: input.requestKey },
    }
    const prior = await prisma.dailyDreamArtSet.findUnique({ where })
    if (prior) {
      if (
        (prior.isMature && !viewerShowsMature(auth.user)) ||
        JSON.stringify(normalizeDreamArtSet(prior.input)) !==
          JSON.stringify(input)
      )
        throw createError({
          statusCode: 409,
          message: 'Request key already used.',
        })
      // Do not disclose frozen restricted clauses after access is revoked.
      // A later read/dispatch endpoint must revalidate exact stored IDs.
      return {
        success: true,
        data: { id: prior.id, existing: true },
        statusCode: 200,
        message: 'Art set already saved.',
      }
    }
    const plan = await resolveDreamArtSetPlan(input, auth)
    const row = await prisma.dailyDreamArtSet.upsert({
      where,
      create: {
        userId: auth.user.id,
        requestKey: input.requestKey,
        input,
        plan: JSON.parse(JSON.stringify(plan)),
        isPublic: input.isPublic,
        isMature: input.isMature,
      },
      update: {},
    })
    if (
      (row.isMature && !viewerShowsMature(auth.user)) ||
      JSON.stringify(normalizeDreamArtSet(row.input)) !== JSON.stringify(input)
    )
      throw createError({
        statusCode: 409,
        message: 'Request key already used.',
      })
    // A concurrent winner may have a different frozen roll. Return only an
    // ID rather than revealing its snapshots or replacing the saved plan.
    const matches = JSON.stringify(row.plan) === JSON.stringify(plan)
    return {
      success: true,
      data: { id: row.id, existing: !matches, ...(matches ? { plan } : {}) },
      statusCode: 200,
      message: 'Art set saved. No images queued.',
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
