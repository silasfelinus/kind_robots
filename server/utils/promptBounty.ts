import { createError } from 'h3'

export const BOUNTY_MANA_FULFILLER = 50
export const BOUNTY_MANA_POSTER = 25

export type PromptBountyStatus =
  'OPEN' | 'CLAIMED' | 'FULFILLED' | 'EXPIRED' | 'CANCELLED'

export type PromptBountyRecord = {
  id: number
  isBounty: boolean
  bountyStatus: PromptBountyStatus | null
  userId: number | null
  claimerId: number | null
}

export type PromptBountyClaimArgs = {
  where: {
    id: number
    isBounty: true
    bountyStatus: 'OPEN'
    OR: Array<{ userId: null } | { userId: { not: number } }>
  }
  data: {
    bountyStatus: 'CLAIMED'
    claimerId: number
  }
}

export type PromptBountyFulfillArgs = {
  where: {
    id: number
    isBounty: true
    bountyStatus: { in: Array<'OPEN' | 'CLAIMED'> }
  }
  data: {
    bountyStatus: 'FULFILLED'
  }
}

export async function claimPromptBounty<
  TPrompt extends PromptBountyRecord,
  TTx,
>(opts: {
  promptId: number
  userId: number
  findPrompt: (id: number) => Promise<TPrompt | null>
  runInTransaction: (fn: (tx: TTx) => Promise<TPrompt>) => Promise<TPrompt>
  claimPromptInTx: (
    tx: NoInfer<TTx>,
    args: PromptBountyClaimArgs,
  ) => Promise<{ count: number }>
  findPromptOrThrowInTx: (tx: NoInfer<TTx>, id: number) => Promise<TPrompt>
  awardKarma: (args: {
    userId: number
    reason: 'BOUNTY_CLAIMED'
    refId: string
    tx: NoInfer<TTx>
  }) => Promise<unknown>
}): Promise<TPrompt> {
  const prompt = await opts.findPrompt(opts.promptId)
  if (!prompt) {
    throw createError({ statusCode: 404, message: 'Prompt not found.' })
  }
  if (!prompt.isBounty) {
    throw createError({ statusCode: 400, message: 'Prompt is not a bounty.' })
  }
  if (prompt.bountyStatus !== 'OPEN') {
    throw createError({
      statusCode: 409,
      message: `Bounty is not open (status: ${prompt.bountyStatus}).`,
    })
  }
  if (prompt.userId === opts.userId) {
    throw createError({
      statusCode: 400,
      message: 'Cannot claim your own bounty.',
    })
  }

  return opts.runInTransaction(async (tx) => {
    const transition = await opts.claimPromptInTx(tx, {
      where: {
        id: opts.promptId,
        isBounty: true,
        bountyStatus: 'OPEN',
        OR: [{ userId: null }, { userId: { not: opts.userId } }],
      },
      data: {
        bountyStatus: 'CLAIMED',
        claimerId: opts.userId,
      },
    })

    if (transition.count !== 1) {
      throw createError({
        statusCode: 409,
        message: 'Bounty is no longer open.',
      })
    }

    const updated = await opts.findPromptOrThrowInTx(tx, opts.promptId)

    await opts.awardKarma({
      userId: opts.userId,
      reason: 'BOUNTY_CLAIMED',
      refId: String(opts.promptId),
      tx,
    })

    return updated
  })
}

export async function fulfillPromptBounty<
  TPrompt extends PromptBountyRecord,
  TTx,
>(opts: {
  promptId: number
  userId: number
  isAdmin: boolean
  findPrompt: (id: number) => Promise<TPrompt | null>
  runInTransaction: (fn: (tx: TTx) => Promise<TPrompt>) => Promise<TPrompt>
  fulfillPromptInTx: (
    tx: NoInfer<TTx>,
    args: PromptBountyFulfillArgs,
  ) => Promise<{ count: number }>
  findPromptOrThrowInTx: (tx: NoInfer<TTx>, id: number) => Promise<TPrompt>
  applyMana: (args: {
    userId: number
    amount: number
    reason: 'BOUNTY_REWARD'
    refId: string
    note: string
    tx: NoInfer<TTx>
  }) => Promise<unknown>
  awardKarma: (args: {
    userId: number
    reason: 'BOUNTY_FULFILLED'
    refId: string
    tx: NoInfer<TTx>
  }) => Promise<unknown>
}): Promise<TPrompt> {
  const prompt = await opts.findPrompt(opts.promptId)
  if (!prompt) {
    throw createError({ statusCode: 404, message: 'Prompt not found.' })
  }
  if (!prompt.isBounty) {
    throw createError({ statusCode: 400, message: 'Prompt is not a bounty.' })
  }
  if (prompt.bountyStatus !== 'CLAIMED' && prompt.bountyStatus !== 'OPEN') {
    throw createError({
      statusCode: 409,
      message: `Bounty cannot be fulfilled (status: ${prompt.bountyStatus}).`,
    })
  }

  const isAuthorized =
    opts.userId === prompt.claimerId ||
    opts.userId === prompt.userId ||
    opts.isAdmin
  if (!isAuthorized) {
    throw createError({
      statusCode: 403,
      message: 'Only the claimer, poster, or an admin may fulfill this bounty.',
    })
  }

  return opts.runInTransaction(async (tx) => {
    const transition = await opts.fulfillPromptInTx(tx, {
      where: {
        id: opts.promptId,
        isBounty: true,
        bountyStatus: { in: ['OPEN', 'CLAIMED'] },
      },
      data: {
        bountyStatus: 'FULFILLED',
      },
    })

    if (transition.count !== 1) {
      throw createError({
        statusCode: 409,
        message: 'Bounty has already been fulfilled or is no longer open.',
      })
    }

    const updated = await opts.findPromptOrThrowInTx(tx, opts.promptId)

    const stillAuthorized =
      opts.userId === updated.claimerId ||
      opts.userId === updated.userId ||
      opts.isAdmin
    if (!stillAuthorized) {
      throw createError({
        statusCode: 403,
        message:
          'Only the claimer, poster, or an admin may fulfill this bounty.',
      })
    }

    const fulfillerId = updated.claimerId ?? opts.userId
    const posterId = updated.userId
    const refId = String(opts.promptId)

    await opts.applyMana({
      userId: fulfillerId,
      amount: BOUNTY_MANA_FULFILLER,
      reason: 'BOUNTY_REWARD',
      refId,
      note: 'bounty fulfilled — house award',
      tx,
    })
    await opts.awardKarma({
      userId: fulfillerId,
      reason: 'BOUNTY_FULFILLED',
      refId,
      tx,
    })

    if (posterId && posterId !== fulfillerId) {
      await opts.applyMana({
        userId: posterId,
        amount: BOUNTY_MANA_POSTER,
        reason: 'BOUNTY_REWARD',
        refId,
        note: 'bounty poster reward — house award',
        tx,
      })
    }

    return updated
  })
}
