import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  ABODE_GAME_SLUG,
  ABODE_MAX_BYTES,
  parseAbodeSave,
} from '~/utils/bespokeAbode/save'

const CONFLICT = 'A newer saved home exists. Sync before retrying.'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    if (user.isGuest || user.id === 10)
      throw createError({
        statusCode: 401,
        message: 'Sign in to keep your homes on every device.',
      })
    const raw: unknown = await readBody(event)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      throw createError({ statusCode: 400, message: 'Invalid save request.' })
    const input = raw as { save?: unknown; expectedRevision?: unknown }
    const expected = input.expectedRevision
    if (
      expected !== null &&
      (!Number.isSafeInteger(expected) || (expected as number) < 0)
    )
      throw createError({ statusCode: 400, message: 'Invalid save revision.' })
    const save = parseAbodeSave(input.save)
    if (!save)
      throw createError({ statusCode: 400, message: 'Invalid home save.' })
    const payload = JSON.stringify(save)
    if (new TextEncoder().encode(payload).byteLength > ABODE_MAX_BYTES)
      throw createError({ statusCode: 413, message: 'Home save too large.' })

    if (expected === null) {
      try {
        await prisma.arcadeCabinetSave.create({
          data: { userId: user.id, gameSlug: ABODE_GAME_SLUG, payload },
        })
      } catch (error) {
        if ((error as { code?: string })?.code === 'P2002')
          throw createError({ statusCode: 409, message: CONFLICT })
        throw error
      }
      return { success: true, data: { revision: 0 } }
    }
    const prior = expected as number
    const updated = await prisma.arcadeCabinetSave.updateMany({
      where: { userId: user.id, gameSlug: ABODE_GAME_SLUG, revision: prior },
      data: { payload, revision: { increment: 1 } },
    })
    if (updated.count !== 1)
      throw createError({ statusCode: 409, message: CONFLICT })
    return { success: true, data: { revision: prior + 1 } }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
