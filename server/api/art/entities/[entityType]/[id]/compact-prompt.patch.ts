import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { getEntityArtRecord } from '~/server/utils/entityArt'
import { errorHandler } from '~/server/utils/error'
import prisma from '~/server/utils/prisma'
import {
  isCompactArtEntityType,
  normalizeCompactArtPrompt,
} from '~/utils/compactArtPrompt'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireHumanApiUser(event)
    const type = getRouterParam(event, 'entityType')
    const id = Number(getRouterParam(event, 'id'))
    if (!isCompactArtEntityType(type) || !Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 404, message: 'Resource not found.' })
    }
    const record = await getEntityArtRecord(prisma, type, id)
    if (
      !record ||
      (record.isMature && !viewerShowsMature(auth.user)) ||
      (!auth.isAdmin && record.userId !== auth.user.id)
    ) {
      throw createError({ statusCode: 404, message: 'Resource not found.' })
    }

    const body = await readBody<unknown>(event)
    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      !('compactArtPrompt' in body)
    ) {
      throw createError({
        statusCode: 400,
        message: 'Provide only compactArtPrompt (text or null).',
      })
    }

    let compactArtPrompt: string | null
    try {
      compactArtPrompt = normalizeCompactArtPrompt(body.compactArtPrompt)
    } catch (error) {
      throw createError({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Invalid prompt.',
      })
    }

    const where = {
      id,
      userId: record.userId ?? null,
      isMature: record.isMature === true,
    }
    const data = { compactArtPrompt }
    const result = await prisma.$transaction(async (tx) => {
      switch (type) {
        case 'bot':
          return tx.bot.updateMany({ where, data })
        case 'character':
          return tx.character.updateMany({ where, data })
        case 'dream':
          return tx.dream.updateMany({ where, data })
        case 'facet':
          return tx.facet.updateMany({ where, data })
        case 'project':
          return tx.project.updateMany({ where, data })
        case 'reward':
          return tx.reward.updateMany({ where, data })
        case 'scenario':
          return tx.scenario.updateMany({ where, data })
      }
    })
    if (!result?.count) {
      throw createError({
        statusCode: 409,
        message: 'Resource changed; reload before editing.',
      })
    }
    return {
      success: true,
      message: 'Compact visual prompt saved.',
      data: { id, compactArtPrompt },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message,
      data: null,
      statusCode: event.node.res.statusCode,
    }
  }
})
