import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { requireApiUser } from '@/server/utils/authGuard'
import { userHasRole } from '@/server/utils/authUser'
import { errorHandler } from '@/server/utils/error'
import { parseCommandMapping } from '@/utils/serendipityCommands'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireApiUser(event)
    if (
      auth.kind !== 'jwt' ||
      (!auth.isAdmin && !userHasRole(auth.user, 'FAMILY'))
    )
      throw createError({
        statusCode: 403,
        message: 'Family or administrator session required.',
      })
    let mapping: ReturnType<typeof parseCommandMapping>
    try {
      mapping = parseCommandMapping(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid command mapping.',
      })
    }
    const userId = auth.user.id
    const command = await prisma.$transaction(
      async (tx) => {
        // Serialize this account's registry writes while enforcing the limit.
        // A concurrent save may be retried by the user, never executed as a command.
        const key = { userId, phrase: mapping.phrase }
        const existing = await tx.serendipityCommand.findUnique({
          where: { userId_phrase: key },
        })
        if (
          !existing &&
          (await tx.serendipityCommand.count({ where: { userId } })) >= 100
        )
          throw createError({
            statusCode: 409,
            message: 'Command registry is full.',
          })
        return tx.serendipityCommand.upsert({
          where: { userId_phrase: key },
          create: { ...mapping, userId },
          update: { action: mapping.action, instruction: mapping.instruction },
          select: { phrase: true, action: true, instruction: true },
        })
      },
      { isolationLevel: 'Serializable' },
    )
    return { success: true, data: { userId, command } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: 'Command mapping not confirmed.',
      statusCode: event.node.res.statusCode,
    }
  }
})
