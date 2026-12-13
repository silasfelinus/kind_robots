// POST /api/game-appearances (admin)
// Records that a resource appears in a Play game in a cast role. Posting the
// same resource, game and role again updates that link in place, changing
// only the fields the body names (a worker marking a link WIRED keeps its
// note).
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import {
  gameAppearanceSelect,
  loadGameAppearanceSubject,
} from '~/server/utils/gameAppearance'
import {
  GAME_APPEARANCE_SOURCES,
  GAME_APPEARANCE_STATUSES,
  isGameAppearanceEntityType,
  isGameKey,
  isGameRole,
  type GameAppearanceSourceValue,
  type GameAppearanceStatusValue,
} from '~/utils/gameRegistry'

type GameAppearanceBody = {
  entityType?: unknown
  entityId?: unknown
  gameKey?: unknown
  role?: unknown
  gameEntityKey?: unknown
  status?: unknown
  source?: unknown
  note?: unknown
}

function optionalText(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  if (!text) return null
  if (text.length > max) {
    throw createError({
      statusCode: 400,
      message: `Text must be ${max} characters or fewer.`,
    })
  }
  return text
}

function pick<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  if (value === undefined || value === null || value === '') return fallback
  const text = String(value).toUpperCase() as T
  if (!allowed.includes(text)) {
    throw createError({
      statusCode: 400,
      message: `Expected one of ${allowed.join(', ')}.`,
    })
  }
  return text
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = (await readBody<GameAppearanceBody>(event)) ?? {}

    const entityType = String(body.entityType ?? '')
    const entityId = Number(body.entityId)
    const gameKey = String(body.gameKey ?? '')
    const role = String(body.role ?? '')

    if (!isGameAppearanceEntityType(entityType)) {
      throw createError({ statusCode: 400, message: 'Unknown entityType.' })
    }
    if (!Number.isInteger(entityId) || entityId <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid entityId.' })
    }
    if (!isGameKey(gameKey)) {
      throw createError({ statusCode: 400, message: 'Unknown gameKey.' })
    }
    if (!isGameRole(gameKey, role)) {
      throw createError({
        statusCode: 400,
        message: `That game has no ${role || 'empty'} role.`,
      })
    }

    const subject = await loadGameAppearanceSubject(entityType, entityId)
    if (!subject) {
      throw createError({
        statusCode: 404,
        message: `No ${entityType} with id ${entityId}.`,
      })
    }

    const status = pick<GameAppearanceStatusValue>(
      body.status,
      GAME_APPEARANCE_STATUSES,
      'PLANNED',
    )
    const source = pick<GameAppearanceSourceValue>(
      body.source,
      GAME_APPEARANCE_SOURCES,
      'CARD',
    )
    const gameEntityKey = optionalText(body.gameEntityKey, 128)
    const note = optionalText(body.note, 512)

    const data = await prisma.gameAppearance.upsert({
      where: {
        entityType_entityId_gameKey_role: {
          entityType,
          entityId,
          gameKey,
          role,
        },
      },
      create: {
        entityType,
        entityId,
        gameKey,
        role,
        gameEntityKey,
        status,
        source,
        note,
        userId: auth.user.id,
      },
      update: {
        ...(body.status !== undefined ? { status } : {}),
        ...(body.gameEntityKey !== undefined ? { gameEntityKey } : {}),
        ...(body.note !== undefined ? { note } : {}),
      },
      select: gameAppearanceSelect,
    })

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Game appearance saved.',
      data,
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
