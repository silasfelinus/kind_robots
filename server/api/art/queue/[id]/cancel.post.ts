// /server/api/art/queue/[id]/cancel.post.ts
//
// Admin action: cancel a job so the relay stops considering it. Sets status to
// CANCELLED (a terminal state no claim query matches). Used by the ArtJob
// dashboard to clear out jobs that should never run (bad prompt, wrong engine,
// duplicate). Already-DONE jobs are left alone.
//
// Admin/server credentials only.
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { isMesh3dArtJobPayload } from '~/utils/artJobMedia'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'

type CancelBody = {
  reason?: string | null
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)

    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to cancel jobs.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))

    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid job id.' })
    }

    const body = (await readBody(event).catch(() => null)) as CancelBody | null
    const reason =
      typeof body?.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 4000)
        : 'Cancelled by admin.'

    const job = await prisma.artJob.findUnique({ where: { id } })

    if (!job) {
      throw createError({ statusCode: 404, message: `Job ${id} not found.` })
    }

    if (isMesh3dArtJobPayload(job.payload)) {
      // A mesh whose relay gave up ("blocked") holds the only GPU slot and
      // stops every other art job. It has no delivery to reconcile, so an
      // admin may fail it to free the queue. The relay keeps its own local
      // reservation until that file is removed and the relay restarted.
      const progress = (
        parseArtJobPayload(job.payload) as {
          meshProgress?: { stage?: unknown; attempt?: unknown }
        }
      ).meshProgress
      if (
        job.status === 'RUNNING' &&
        progress?.stage === 'blocked' &&
        progress.attempt === job.attempts
      ) {
        const failed = await prisma.artJob.updateMany({
          where: {
            id,
            status: 'RUNNING',
            attempts: job.attempts,
            payload: job.payload,
            artImageId: null,
          },
          data: {
            status: 'FAILED',
            claimedAt: null,
            claimedBy: null,
            error: `Blocked mesh attempt released by admin. ${reason}`.slice(
              0,
              4000,
            ),
          },
        })
        if (failed.count !== 1)
          throw createError({
            statusCode: 409,
            message: 'Mesh job changed; refresh.',
          })
        return {
          success: true,
          message: 'Blocked mesh attempt failed; the art queue is free.',
          data: { job: await prisma.artJob.findUnique({ where: { id } }) },
          statusCode: 200,
        }
      }
      if (
        job.status !== 'PENDING' &&
        (job.status !== 'FAILED' ||
          job.claimedAt !== null ||
          job.claimedBy !== null ||
          job.artImageId !== null ||
          parseArtJobPayload(job.payload).meshDelivery != null)
      )
        throw createError({
          statusCode: 409,
          message:
            'Only pending or fully reconciled failed mesh jobs can be dismissed.',
        })
      const cancelled = await prisma.artJob.updateMany({
        where: {
          id,
          status: job.status,
          attempts: job.attempts,
          payload: job.payload,
          ...(job.status === 'FAILED'
            ? { artImageId: null, claimedAt: null, claimedBy: null }
            : {}),
        },
        data: {
          status: 'CANCELLED',
          claimedAt: null,
          claimedBy: null,
          ...(job.status === 'FAILED' ? {} : { error: reason }),
        },
      })
      if (cancelled.count !== 1)
        throw createError({
          statusCode: 409,
          message: 'Mesh job changed; refresh.',
        })
      return {
        success: true,
        message:
          job.status === 'FAILED'
            ? 'Failed mesh dismissed; its receipt was retained.'
            : 'Pending mesh job cancelled.',
        data: { job: await prisma.artJob.findUnique({ where: { id } }) },
        statusCode: 200,
      }
    }

    if (job.status === 'DONE') {
      throw createError({
        statusCode: 409,
        message: `Job ${id} is already DONE — cannot cancel.`,
      })
    }

    const cancelled = await prisma.artJob.updateMany({
      where: {
        id,
        status: job.status,
        attempts: job.attempts,
        claimedAt: job.claimedAt,
        claimedBy: job.claimedBy,
      },
      data: {
        status: 'CANCELLED',
        claimedAt: null,
        claimedBy: null,
        ...(job.status === 'FAILED' ? {} : { error: reason }),
      },
    })
    if (cancelled.count !== 1)
      throw createError({ statusCode: 409, message: 'Job changed; refresh.' })
    const updated = await prisma.artJob.findUnique({ where: { id } })

    return {
      success: true,
      message: `Job ${id} cancelled.`,
      data: { job: updated },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to cancel art job.',
      statusCode,
    }
  }
})
