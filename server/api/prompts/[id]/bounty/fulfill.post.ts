// POST /api/prompts/:id/bounty/fulfill
// Marks a claimed (or open) bounty as fulfilled; awards mana to claimer and poster from house pool.
// Amounts approved by Silas 2026-07-04 as tunable defaults; KARMA_LIVE is enabled.
import { createError, defineEventHandler } from 'h3'
import prisma from '../../../../utils/prisma'
import { errorHandler } from '../../../../utils/error'
import { validateApiKey } from '../../../../utils/validateKey'
import { userIsAdmin } from '../../../../utils/authUser'
import { awardKarma } from '../../../../utils/karma'
import { applyMana } from '../../../../utils/mana'
import {
  fulfillPromptBounty,
  type PromptBountyFulfillArgs,
} from '../../../../utils/promptBounty'

type TransactionClient = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0]

const runInTransaction = <TResult>(
  fn: (tx: TransactionClient) => Promise<TResult>,
) => prisma.$transaction(fn)

export default defineEventHandler(async (event) => {
  try {
    const id = Number(event.context.params?.id)
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid prompt ID.' })
    }

    const { isValid, user } = await validateApiKey(event)
    if (!isValid || !user) {
      throw createError({
        statusCode: 401,
        message: 'Invalid or expired token.',
      })
    }

    const updated = await fulfillPromptBounty({
      promptId: id,
      userId: user.id,
      isAdmin: userIsAdmin(user),
      findPrompt: (promptId: number) =>
        prisma.prompt.findUnique({ where: { id: promptId } }),
      runInTransaction,
      fulfillPromptInTx: (
        tx: TransactionClient,
        args: PromptBountyFulfillArgs,
      ) => tx.prompt.updateMany(args),
      findPromptOrThrowInTx: (tx: TransactionClient, promptId: number) =>
        tx.prompt.findUniqueOrThrow({ where: { id: promptId } }),
      applyMana,
      awardKarma,
    })

    event.node.res.statusCode = 200
    return { success: true, message: 'Bounty fulfilled.', data: updated }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return { success: false, message: message || 'Failed to fulfill bounty.' }
  }
})
