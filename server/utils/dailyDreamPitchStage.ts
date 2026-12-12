import { createError } from 'h3'
import { readDailyDreamStoredInput } from '~/utils/dailyDreamStoredInput'
import { planDailyDreamPitchRound } from '~/utils/dailyDreamQueue'
import prisma from './prisma'
import { assertDailyDreamLease } from './dailyDreamQueue'

function conflict(): never {
  throw createError({ statusCode: 409, message: 'Pitch lease no longer held.' })
}

export async function completeDailyDreamPitchStage(
  id: number,
  leaseToken: string,
  value: unknown,
  expectedProvider: 'agent' | 'local',
  expectedRevision?: number,
) {
  return prisma.$transaction(async (tx) => {
    const locked = await tx.dailyDreamRequest.updateMany({
      where: {
        id,
        leaseToken,
        status: 'PITCHING',
        provider: expectedProvider,
        ...(expectedRevision === undefined
          ? {}
          : { revision: expectedRevision }),
        leaseExpiresAt: { gte: new Date() },
      },
      data: { revision: { increment: 1 } },
    })
    if (!locked.count) {
      const receipt = await tx.dailyDreamClaim.findUnique({
        where: { leaseToken },
        select: { requestId: true, stage: true, outcome: true, provider: true },
      })
      if (
        receipt?.requestId === id &&
        receipt.stage === 'pitch' &&
        receipt.provider === expectedProvider &&
        receipt.outcome === 'completed'
      ) {
        return { requestId: id, completed: true, replayed: true }
      }
      conflict()
    }
    const lease = await assertDailyDreamLease(tx, id, leaseToken, 'pitch')
    const request = await tx.dailyDreamRequest.findUniqueOrThrow({
      where: { id },
      include: { Outputs: true },
    })
    let rounds: ReturnType<typeof planDailyDreamPitchRound>
    try {
      const { input } = readDailyDreamStoredInput(request.input)
      rounds = planDailyDreamPitchRound(
        value,
        {
          outputKeys: input.outputs.map((output) => output.key),
          pitchCount: input.pitchCount,
        },
        request.Outputs,
      )
    } catch (error) {
      throw createError({
        statusCode: 400,
        message:
          error instanceof Error ? error.message : 'Invalid pitch result.',
      })
    }
    for (const round of rounds) {
      const output = await tx.dailyDreamOutput.updateMany({
        where: {
          id: round.outputId,
          requestId: id,
          status: 'PENDING',
          pitchRound: round.round - 1,
        },
        data: {
          pitchRound: round.round,
          status: 'AWAITING_SELECTION',
          selectedPitchId: null,
          revision: { increment: 1 },
        },
      })
      if (!output.count) conflict()
      await tx.dailyDreamPitch.createMany({
        data: round.pitches.map((pitch) => ({
          ...pitch,
          requestId: id,
          outputId: round.outputId,
          round: round.round,
          provider: lease.provider,
        })),
      })
    }
    const finished = await tx.dailyDreamClaim.updateMany({
      where: { leaseToken, requestId: id, stage: 'pitch', outcome: null },
      data: { outcome: 'completed', finishedAt: new Date() },
    })
    if (!finished.count) conflict()
    await tx.dailyDreamRequest.update({
      where: { id },
      data: {
        status: 'AWAITING_SELECTION',
        leaseToken: null,
        leaseOwner: null,
        leaseExpiresAt: null,
        attempts: 0,
        nextAttemptAt: null,
        lastError: null,
        providerState: null,
      },
    })
    return { requestId: id, completed: true, replayed: false }
  })
}
