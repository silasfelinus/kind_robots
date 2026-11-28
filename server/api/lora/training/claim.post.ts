// /server/api/lora/training/claim.post.ts
//
// kr-lora-train claims the next PENDING training on its poll loop (pull model:
// the server never dials the render box). Highest priority first, then oldest,
// like the ArtJob relay. One training runs at a time: the GPU is the limit, so
// a live TRAINING row blocks the next claim. A training whose progress reports
// stopped for STALE_MINUTES is handed back (or failed after MAX_ATTEMPTS).
import { defineEventHandler, readBody } from 'h3'
import prisma from '../../../utils/prisma'
import {
  loraErrorResponse,
  machineDataset,
  requireLoraOperator,
} from '../../../utils/loraTraining'

const STALE_MINUTES = 45
const MAX_ATTEMPTS = 3

export default defineEventHandler(async (event) => {
  try {
    await requireLoraOperator(event)
    const body = (await readBody(event).catch(() => null)) as {
      agentId?: string | null
    } | null
    const claimedBy = body?.agentId?.trim().slice(0, 255) || 'kr-lora-train'
    const staleBefore = new Date(Date.now() - STALE_MINUTES * 60_000)

    await prisma.loraTraining.updateMany({
      where: {
        status: 'TRAINING',
        updatedAt: { lt: staleBefore },
        attempts: { gte: MAX_ATTEMPTS },
      },
      data: {
        status: 'FAILED',
        error: 'The render box stopped reporting progress.',
        finishedAt: new Date(),
      },
    })
    await prisma.loraTraining.updateMany({
      where: {
        status: 'TRAINING',
        updatedAt: { lt: staleBefore },
        attempts: { lt: MAX_ATTEMPTS },
      },
      data: { status: 'PENDING', claimedAt: null, claimedBy: null },
    })

    const running = await prisma.loraTraining.findFirst({
      where: { status: 'TRAINING' },
      select: { id: true, claimedBy: true },
    })
    if (running && running.claimedBy !== claimedBy) {
      return {
        success: true,
        message: `Training #${running.id} is already running on ${running.claimedBy || 'another agent'}.`,
        data: { training: null },
        statusCode: 200,
      }
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = await prisma.loraTraining.findFirst({
        where: { status: 'PENDING', attempts: { lt: MAX_ATTEMPTS } },
        orderBy: [{ priority: 'desc' }, { id: 'asc' }],
      })
      if (!candidate) {
        return {
          success: true,
          message: 'No pending LoRA trainings.',
          data: { training: null },
          statusCode: 200,
        }
      }
      const won = await prisma.loraTraining.updateMany({
        where: { id: candidate.id, status: 'PENDING' },
        data: {
          status: 'TRAINING',
          claimedAt: new Date(),
          claimedBy,
          startedAt: new Date(),
          attempts: { increment: 1 },
          error: null,
          progress: JSON.stringify({
            phase: 'claimed',
            message: `Claimed by ${claimedBy}.`,
            at: new Date().toISOString(),
          }),
        },
      })
      if (won.count === 1) {
        const row = await prisma.loraTraining.findUniqueOrThrow({
          where: { id: candidate.id },
        })
        return {
          success: true,
          message: `Claimed ${row.trigger} v${row.version}.`,
          data: { training: machineDataset(row) },
          statusCode: 200,
        }
      }
    }

    return {
      success: true,
      message: 'Queue contended; retry shortly.',
      data: { training: null },
      statusCode: 200,
    }
  } catch (error) {
    return loraErrorResponse(event, error, 'Failed to claim LoRA training.')
  }
})
