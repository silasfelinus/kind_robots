// /server/api/art/queue/command-summary.get.ts
//
// Compact ArtQueue habitat for the Admin Command Center: live status counts,
// the active renders with real elapsed time since their claim, failures and
// completions inside the window (by updatedAt, not createdAt), and measured
// render/wait durations from recent DONE jobs. Every number comes from
// existing ArtJob rows; nothing is estimated.
//
// Query: ?window=<hours> (default 24, max 168)
import { defineEventHandler, getQuery } from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { getQueueControl } from '../../../utils/queueControl'

const STALE_CLAIM_MINUTES = 15
const ACTIVE_LIMIT = 6
const FAILURE_LIMIT = 5
const DURATION_SAMPLE = 50
const ERROR_EXCERPT = 160

function seconds(from?: Date | null, to?: Date | null): number | null {
  if (!from || !to) return null
  const value = (to.getTime() - from.getTime()) / 1000
  return value >= 0 ? Math.round(value * 10) / 10 : null
}

function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const value =
    sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
  return Math.round(value * 10) / 10
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)

    const query = getQuery(event)
    const windowHours = Math.min(Math.max(Number(query.window) || 24, 1), 168)
    const now = new Date()
    const since = new Date(now.getTime() - windowHours * 3_600_000)
    const staleBefore = new Date(now.getTime() - STALE_CLAIM_MINUTES * 60_000)

    const [
      statusGroups,
      running,
      oldestPending,
      failedInWindow,
      doneInWindow,
      recentFailed,
      recentDone,
      control,
    ] = await Promise.all([
      prisma.artJob.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.artJob.findMany({
        where: { status: 'RUNNING' },
        orderBy: { claimedAt: 'asc' },
        take: ACTIVE_LIMIT,
        select: {
          id: true,
          engine: true,
          attempts: true,
          claimedAt: true,
          claimedBy: true,
          projectSlug: true,
        },
      }),
      prisma.artJob.findFirst({
        where: { status: 'PENDING' },
        orderBy: { id: 'asc' },
        select: { id: true, createdAt: true },
      }),
      prisma.artJob.count({
        where: { status: 'FAILED', updatedAt: { gte: since } },
      }),
      prisma.artJob.count({
        where: { status: 'DONE', updatedAt: { gte: since } },
      }),
      prisma.artJob.findMany({
        where: { status: 'FAILED' },
        orderBy: { updatedAt: 'desc' },
        take: FAILURE_LIMIT,
        select: {
          id: true,
          engine: true,
          attempts: true,
          error: true,
          updatedAt: true,
          projectSlug: true,
        },
      }),
      prisma.artJob.findMany({
        where: {
          status: 'DONE',
          updatedAt: { gte: since },
          claimedAt: { not: null },
        },
        orderBy: { updatedAt: 'desc' },
        take: DURATION_SAMPLE,
        select: { createdAt: true, claimedAt: true, updatedAt: true },
      }),
      getQueueControl(),
    ])

    const counts = statusGroups.reduce<Record<string, number>>((acc, group) => {
      acc[group.status] = group._count._all
      return acc
    }, {})
    const renderSeconds = recentDone
      .map((job) => seconds(job.claimedAt, job.updatedAt))
      .filter((value): value is number => value !== null)
    const waitSeconds = recentDone
      .map((job) => seconds(job.createdAt, job.claimedAt))
      .filter((value): value is number => value !== null)

    return {
      success: true,
      message: 'ArtQueue command summary.',
      data: {
        refreshedAt: now.toISOString(),
        windowHours,
        paused: control.paused,
        counts: {
          PENDING: counts.PENDING ?? 0,
          RUNNING: counts.RUNNING ?? 0,
          FAILED: counts.FAILED ?? 0,
          DONE: counts.DONE ?? 0,
          CANCELLED: counts.CANCELLED ?? 0,
        },
        active: running.map((job) => ({
          id: job.id,
          engine: job.engine,
          attempts: job.attempts,
          claimedBy: job.claimedBy,
          projectSlug: job.projectSlug,
          claimedAt: job.claimedAt?.toISOString() ?? null,
          elapsedSeconds: seconds(job.claimedAt, now),
          stale: Boolean(job.claimedAt && job.claimedAt < staleBefore),
        })),
        oldestPendingSeconds: oldestPending
          ? seconds(oldestPending.createdAt, now)
          : null,
        window: {
          done: doneInWindow,
          failed: failedInWindow,
          sampled: renderSeconds.length,
          medianRenderSeconds: median(renderSeconds),
          medianWaitSeconds: median(waitSeconds),
        },
        recentFailures: recentFailed.map((job) => ({
          id: job.id,
          engine: job.engine,
          attempts: job.attempts,
          projectSlug: job.projectSlug,
          updatedAt: job.updatedAt?.toISOString() ?? null,
          error: job.error ? job.error.slice(0, ERROR_EXCERPT) : null,
        })),
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to load the ArtQueue summary.',
      statusCode,
    }
  }
})
