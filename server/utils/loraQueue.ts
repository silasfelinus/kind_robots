import { createError } from 'h3'
import type { LoraTrainingKind } from '../../utils/loraTraining'
import type prisma from './prisma'

export const LORA_TRAINING_STALE_MINUTES = 45
export const LORA_TRAINING_MAX_ATTEMPTS = 3
export const LORA_TRAINING_CLAIM_RETRIES = 5
export const LORA_DOWNLOAD_MAX_ATTEMPTS = 3

export const LORA_TRAINING_ABANDONED_REASON =
  'Released by the queue: the render box polled for new work while this training was still marked TRAINING, so its outcome report never arrived.'

type LoraQueuePrisma = typeof prisma
export type LoraTrainingClaimDb = Pick<LoraQueuePrisma, '$transaction'>
export type LoraTrainingCompleteDb = Pick<LoraQueuePrisma, '$transaction'>
export type LoraTrainingMutationDb = Pick<LoraQueuePrisma, 'loraTraining'>
export type LoraDownloadCompleteDb = Pick<LoraQueuePrisma, 'downloadRequest'>

export function abandonedLoraTrainingError(
  priorError: string | null | undefined,
): string {
  const prior = priorError?.trim()
  return (
    prior
      ? `${LORA_TRAINING_ABANDONED_REASON} Previous error: ${prior}`
      : LORA_TRAINING_ABANDONED_REASON
  ).slice(0, 4000)
}

export function isSerializableConflictError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const candidate = error as {
    code?: unknown
    errno?: unknown
    meta?: { driverAdapterError?: { cause?: { originalCode?: unknown } } }
  }
  if (candidate.code === 'P2034' || candidate.code === 'ER_LOCK_DEADLOCK') {
    return true
  }
  if (candidate.errno === 1213) return true
  const originalCode = candidate.meta?.driverAdapterError?.cause?.originalCode
  return originalCode === '1213' || originalCode === 'ER_LOCK_DEADLOCK'
}

export async function claimLoraTraining(
  db: LoraTrainingClaimDb,
  claimedBy: string,
  now: () => Date = () => new Date(),
) {
  for (let attempt = 0; attempt < LORA_TRAINING_CLAIM_RETRIES; attempt += 1) {
    try {
      const result = await db.$transaction(
        async (tx) => {
          const currentTime = now()
          const staleBefore = new Date(
            currentTime.getTime() - LORA_TRAINING_STALE_MINUTES * 60_000,
          )

          await tx.loraTraining.updateMany({
            where: {
              status: 'TRAINING',
              updatedAt: { lt: staleBefore },
              attempts: { gte: LORA_TRAINING_MAX_ATTEMPTS },
            },
            data: {
              status: 'FAILED',
              error: 'The render box stopped reporting progress.',
              claimedAt: null,
              claimedBy: null,
              finishedAt: currentTime,
            },
          })
          await tx.loraTraining.updateMany({
            where: {
              status: 'TRAINING',
              updatedAt: { lt: staleBefore },
              attempts: { lt: LORA_TRAINING_MAX_ATTEMPTS },
            },
            data: { status: 'PENDING', claimedAt: null, claimedBy: null },
          })

          const held = await tx.loraTraining.findMany({
            where: { status: 'TRAINING', claimedBy },
            orderBy: { id: 'asc' },
            select: {
              id: true,
              attempts: true,
              claimedAt: true,
              claimedBy: true,
              error: true,
            },
          })

          const releasedIds: number[] = []
          for (const row of held) {
            const exhausted = row.attempts >= LORA_TRAINING_MAX_ATTEMPTS
            const released = await tx.loraTraining.updateMany({
              where: {
                id: row.id,
                status: 'TRAINING',
                claimedBy,
                claimedAt: row.claimedAt,
                attempts: row.attempts,
              },
              data: {
                status: exhausted ? 'FAILED' : 'PENDING',
                error: abandonedLoraTrainingError(row.error),
                claimedAt: null,
                claimedBy: null,
                ...(exhausted ? { finishedAt: currentTime } : {}),
              },
            })
            if (released.count === 1) {
              releasedIds.push(row.id)
            }
          }

          const running = await tx.loraTraining.findFirst({
            where: { status: 'TRAINING' },
            orderBy: { id: 'asc' },
            select: { id: true, claimedBy: true },
          })
          if (running) {
            return { status: 'busy' as const, running, releasedIds }
          }

          const candidate = await tx.loraTraining.findFirst({
            where: {
              status: 'PENDING',
              attempts: { lt: LORA_TRAINING_MAX_ATTEMPTS },
            },
            orderBy: [{ priority: 'desc' }, { id: 'asc' }],
          })
          if (!candidate) {
            return { status: 'empty' as const, releasedIds }
          }

          const won = await tx.loraTraining.updateMany({
            where: {
              id: candidate.id,
              status: 'PENDING',
              attempts: candidate.attempts,
            },
            data: {
              status: 'TRAINING',
              claimedAt: currentTime,
              claimedBy,
              startedAt: currentTime,
              attempts: { increment: 1 },
              error: null,
              progress: JSON.stringify({
                phase: 'claimed',
                message: `Claimed by ${claimedBy}.`,
                at: currentTime.toISOString(),
              }),
            },
          })
          if (won.count !== 1) {
            return { status: 'contended' as const }
          }

          const training = await tx.loraTraining.findUniqueOrThrow({
            where: { id: candidate.id },
          })
          return { status: 'claimed' as const, training, releasedIds }
        },
        { isolationLevel: 'Serializable', timeout: 10_000 },
      )

      if (result.status !== 'contended') {
        return result
      }
    } catch (error) {
      if (!isSerializableConflictError(error)) {
        throw error
      }
    }
  }

  return { status: 'contended' as const }
}

export type CompleteLoraTrainingInput = {
  id: number
  expectedClaim: {
    status: string
    claimedAt: Date | null
    claimedBy: string | null
    attempts: number
    outputFile: string | null
  }
  resourceId: number
  resourceUpdate: {
    customLabel: string
    defaultTrigger: string
    triggerWords: string
    description: string
    loraCategory: LoraTrainingKind
    loraCategorySource: 'HUMAN'
    loraTarget: 'BOTH' | 'MODEL'
    isMature: boolean
    isPublic: false
    isActive: true
  }
  outputFile?: string
  logTail?: string
}

export async function completeLoraTraining(
  db: LoraTrainingCompleteDb,
  input: CompleteLoraTrainingInput,
  now: () => Date = () => new Date(),
) {
  if (input.expectedClaim.status !== 'TRAINING') {
    throw createError({
      statusCode: 409,
      message: `Training is ${input.expectedClaim.status.toLowerCase()}, not running.`,
    })
  }

  return db.$transaction(async (tx) => {
    const resource = await tx.resource.findUnique({
      where: { id: input.resourceId },
      select: { id: true, resourceType: true },
    })
    if (!resource || !['LORA', 'LYCORIS'].includes(resource.resourceType)) {
      throw createError({
        statusCode: 404,
        message: `Resource #${input.resourceId} is not a registered LoRA.`,
      })
    }

    const currentTime = now()
    const won = await tx.loraTraining.updateMany({
      where: {
        id: input.id,
        status: 'TRAINING',
        claimedAt: input.expectedClaim.claimedAt,
        claimedBy: input.expectedClaim.claimedBy,
        attempts: input.expectedClaim.attempts,
      },
      data: {
        status: 'DONE',
        resourceId: input.resourceId,
        outputFile:
          input.outputFile !== undefined
            ? input.outputFile.slice(0, 512)
            : input.expectedClaim.outputFile,
        finishedAt: currentTime,
        error: null,
        progress: JSON.stringify({
          phase: 'done',
          message: `Registered as Resource #${input.resourceId}.`,
          at: currentTime.toISOString(),
        }),
        ...(input.logTail !== undefined
          ? { logTail: input.logTail.slice(-12000) }
          : {}),
      },
    })
    if (won.count !== 1) {
      throw createError({
        statusCode: 409,
        message: 'Training is no longer running under this claim.',
      })
    }

    await tx.resource.update({
      where: { id: input.resourceId },
      data: input.resourceUpdate,
    })

    return tx.loraTraining.findUniqueOrThrow({ where: { id: input.id } })
  })
}

export type FailLoraTrainingInput = {
  id: number
  expectedClaim: {
    status: string
    claimedAt: Date | null
    claimedBy: string | null
    attempts: number
  }
  errorMessage: string
  retryable: boolean
  logTail?: string
}

export async function failLoraTraining(
  db: LoraTrainingMutationDb,
  input: FailLoraTrainingInput,
  now: () => Date = () => new Date(),
) {
  if (input.expectedClaim.status !== 'TRAINING') {
    throw createError({
      statusCode: 409,
      message: `Training is ${input.expectedClaim.status.toLowerCase()}, not running.`,
    })
  }

  const retry =
    input.retryable &&
    input.expectedClaim.attempts < LORA_TRAINING_MAX_ATTEMPTS
  const nextStatus = retry ? 'PENDING' : 'FAILED'
  const won = await db.loraTraining.updateMany({
    where: {
      id: input.id,
      status: 'TRAINING',
      claimedAt: input.expectedClaim.claimedAt,
      claimedBy: input.expectedClaim.claimedBy,
      attempts: input.expectedClaim.attempts,
    },
    data: {
      status: nextStatus,
      error: input.errorMessage,
      claimedAt: null,
      claimedBy: null,
      finishedAt: retry ? null : now(),
      ...(input.logTail !== undefined
        ? { logTail: input.logTail.slice(-12000) }
        : {}),
    },
  })
  if (won.count !== 1) {
    throw createError({
      statusCode: 409,
      message: 'Training is no longer running under this claim.',
    })
  }

  return { status: nextStatus, retry }
}

export type RecordLoraTrainingProgressInput = {
  id: number
  expectedClaim: {
    status: string
    claimedAt: Date | null
    claimedBy: string | null
    attempts: number
  }
  progress: string
  logTail?: string
}

export async function recordLoraTrainingProgress(
  db: LoraTrainingMutationDb,
  input: RecordLoraTrainingProgressInput,
) {
  if (input.expectedClaim.status !== 'TRAINING') {
    return { cancelled: true, status: input.expectedClaim.status }
  }

  const won = await db.loraTraining.updateMany({
    where: {
      id: input.id,
      status: 'TRAINING',
      claimedAt: input.expectedClaim.claimedAt,
      claimedBy: input.expectedClaim.claimedBy,
      attempts: input.expectedClaim.attempts,
    },
    data: {
      progress: input.progress,
      ...(input.logTail !== undefined
        ? { logTail: input.logTail.slice(-12000) }
        : {}),
    },
  })
  if (won.count !== 1) {
    const current = await db.loraTraining.findUnique({
      where: { id: input.id },
      select: { status: true },
    })
    return { cancelled: true, status: current?.status ?? 'CANCELLED' }
  }

  return { cancelled: false, status: 'TRAINING' }
}

export type CompleteLoraDownloadInput = {
  id: number
  ok: boolean
  resourceId: number | null
  errorText: string | null
  final?: boolean
}

export async function completeLoraDownload(
  db: LoraDownloadCompleteDb,
  input: CompleteLoraDownloadInput,
) {
  const existing = await db.downloadRequest.findUnique({
    where: { id: input.id },
  })
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Download not found.' })
  }

  if (existing.resourceType === 'LANGUAGE_MODEL') {
    throw createError({
      statusCode: 409,
      message: 'Language models require a verified import receipt.',
    })
  }

  if (existing.status !== 'CLAIMED') {
    throw createError({
      statusCode: 409,
      message: `Download is ${existing.status.toLowerCase()}, not claimed.`,
    })
  }

  const exhausted =
    !input.ok &&
    (input.final === true || existing.attempts >= LORA_DOWNLOAD_MAX_ATTEMPTS)
  const failureStatus: 'FAILED' | 'PENDING' = exhausted ? 'FAILED' : 'PENDING'

  const won = await db.downloadRequest.updateMany({
    where: {
      id: input.id,
      status: 'CLAIMED',
      claimedAt: existing.claimedAt,
      claimedBy: existing.claimedBy,
      attempts: existing.attempts,
    },
    data: input.ok
      ? {
          status: 'DONE',
          resourceId: input.resourceId,
          error: null,
          claimedAt: null,
        }
      : {
          status: failureStatus,
          error: input.errorText || 'Download failed.',
          claimedAt: null,
          claimedBy: null,
        },
  })
  if (won.count !== 1) {
    throw createError({
      statusCode: 409,
      message: 'Download claim changed before completion.',
    })
  }

  const request = await db.downloadRequest.findUniqueOrThrow({
    where: { id: input.id },
  })
  return {
    request,
    requeued: !input.ok && !exhausted,
  }
}
