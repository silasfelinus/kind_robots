// POST /api/prompts/:id/bounty/claim
// Lets an authenticated user claim an open bounty prompt.
import { createError, defineEventHandler } from 'h3'
import prisma from '../../../../utils/prisma'
import { errorHandler } from '../../../../utils/error'
import { validateApiKey } from '../../../../utils/validateKey'
import { awardKarma } from '../../../../utils/karma'
import {
  claimPromptBounty,
  type PromptBountyClaimArgs,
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

    const updated = await claimPromptBounty({
      promptId: id,
      userId: user.id,
      findPrompt: (promptId: number) =>
        prisma.prompt.findUnique({ where: { id: promptId } }),
      runInTransaction,
      claimPromptInTx: (tx: TransactionClient, args: PromptBountyClaimArgs) =>
        tx.prompt.updateMany(args),
      findPromptOrThrowInTx: (tx: TransactionClient, promptId: number) =>
        tx.prompt.findUniqueOrThrow({ where: { id: promptId } }),
      awardKarma,
    })

    event.node.res.statusCode = 200
    return { success: true, message: 'Bounty claimed.', data: updated }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return { success: false, message: message || 'Failed to claim bounty.' }
  }
})
