// POST /api/game-appearances/add-to-game (admin)
// The "Add to a game" pick on a resource card: records a PLANNED link to the
// game in the chosen role and leaves an AGENT Todo on the game's Project, so
// a Conductor worker picks it up and wires the resource into the game.
// A resource already in the game, or already queued with an open Todo, is
// reported back instead of queued twice.
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import {
  gameAppearanceSelect,
  loadGameAppearanceSubjectSummary,
} from '~/server/utils/gameAppearance'
import {
  defaultGameRole,
  findGame,
  isGameAppearanceEntityType,
  isGameRole,
} from '~/utils/gameRegistry'
import { buildGameAppearanceTodo } from '~/utils/gameAppearanceTodo'

type AddToGameBody = {
  entityType?: unknown
  entityId?: unknown
  gameKey?: unknown
  role?: unknown
  note?: unknown
}

const todoSelect = { id: true, title: true, status: true } as const

function readNote(value: unknown): string | null {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  if (!text) return null
  if (text.length > 512) {
    throw createError({
      statusCode: 400,
      message: 'The note must be 512 characters or fewer.',
    })
  }
  return text
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = (await readBody<AddToGameBody>(event)) ?? {}

    const entityType = String(body.entityType ?? '')
    const entityId = Number(body.entityId)
    const game = findGame(String(body.gameKey ?? ''))

    if (!isGameAppearanceEntityType(entityType)) {
      throw createError({ statusCode: 400, message: 'Unknown entityType.' })
    }
    if (!Number.isInteger(entityId) || entityId <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid entityId.' })
    }
    if (!game) {
      throw createError({ statusCode: 400, message: 'Unknown gameKey.' })
    }

    const requestedRole = String(body.role ?? '').trim()
    const role = requestedRole || defaultGameRole(game.key, entityType)
    if (!isGameRole(game.key, role)) {
      throw createError({
        statusCode: 400,
        message: `${game.title} has no ${role} role.`,
      })
    }
    const note = readNote(body.note)

    const subject = await loadGameAppearanceSubjectSummary(entityType, entityId)
    if (!subject) {
      throw createError({
        statusCode: 404,
        message: `No ${entityType} with id ${entityId}.`,
      })
    }

    const key = { entityType, entityId, gameKey: game.key, role }
    const existing = await prisma.gameAppearance.findUnique({
      where: { entityType_entityId_gameKey_role: key },
      select: gameAppearanceSelect,
    })

    if (existing && existing.status !== 'PLANNED') {
      event.node.res.statusCode = 200
      return {
        success: true,
        message: `${subject.name} is already in ${game.title}.`,
        data: { outcome: 'already-in-game', appearance: existing, todo: null },
        statusCode: 200,
      }
    }

    if (existing?.todoId) {
      const openTodo = await prisma.todo.findFirst({
        where: { id: existing.todoId, status: 'OPEN' },
        select: todoSelect,
      })
      if (openTodo) {
        event.node.res.statusCode = 200
        return {
          success: true,
          message: `${subject.name} is already queued for ${game.title}.`,
          data: {
            outcome: 'already-queued',
            appearance: existing,
            todo: openTodo,
          },
          statusCode: 200,
        }
      }
    }

    const project = await prisma.project.findFirst({
      where: { conductorSlug: game.conductorSlug },
      select: { id: true },
    })
    const projectId = project?.id ?? null

    const result = await prisma.$transaction(async (tx) => {
      const link = await tx.gameAppearance.upsert({
        where: { entityType_entityId_gameKey_role: key },
        create: {
          ...key,
          status: 'PLANNED',
          source: 'CARD',
          note,
          projectId,
          userId: auth.user.id,
        },
        update: {
          projectId,
          ...(note ? { note } : {}),
        },
        select: { id: true },
      })

      const draft = buildGameAppearanceTodo({
        subject: {
          entityType,
          id: subject.id,
          name: subject.name,
          slug: subject.slug,
        },
        gameKey: game.key,
        role,
        linkId: link.id,
        note,
      })

      const todo = await tx.todo.create({
        data: {
          ...draft,
          imagePath: game.image,
          userId: auth.user.id,
          projectId,
        },
        select: todoSelect,
      })

      const appearance = await tx.gameAppearance.update({
        where: { id: link.id },
        data: { todoId: todo.id },
        select: gameAppearanceSelect,
      })

      return { appearance, todo }
    })

    event.node.res.statusCode = 200
    return {
      success: true,
      message: `Queued ${subject.name} for ${game.title}.`,
      data: { outcome: 'queued', ...result },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
