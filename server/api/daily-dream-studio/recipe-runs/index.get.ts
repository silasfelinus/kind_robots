import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  dailyDreamDraftWhere,
  requireDailyDreamMember,
} from '~/server/utils/dailyDreamRequests'
import {
  assertDailyDreamRunReplay,
  planInitialDailyDreamMaterializeUnits,
  type FrozenDailyDreamRun,
} from '~/server/utils/dailyDreamChainRunContract'
import { summarizeDailyDreamPreparedRun } from '~/utils/dailyDreamPreparedRuns'
import { errorHandler } from '~/server/utils/error'
import {
  readSheetSnapshot,
  projectDailyDreamCurrentView,
  type SheetUnit,
} from '~/server/utils/dailyDreamSheetExecutionContract'
import { outstandingDailyDreamMeshUnit } from '~/server/utils/dailyDreamMeshExecution'
import {
  projectDailyDreamMeshView,
  type MeshUnit,
} from '~/server/utils/dailyDreamMeshContract'

const PAGE_SIZE = 12

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const raw = getQuery(event).before
    const before = raw === undefined ? undefined : Number(raw)
    if (
      raw !== undefined &&
      (typeof raw !== 'string' ||
        !/^[1-9][0-9]*$/.test(raw) ||
        !Number.isSafeInteger(before) ||
        before! > 2147483647)
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid recipe run cursor.',
      })
    const rows = await prisma.dailyDreamRecipeRun.findMany({
      where: {
        ...dailyDreamDraftWhere(auth),
        ...(before === undefined ? {} : { id: { lt: before } }),
      },
      orderBy: { id: 'desc' },
      take: PAGE_SIZE + 1,
    })
    const outstanding = new Map<number, SheetUnit>()
    const meshes = new Map<number, { unit: MeshUnit; fingerprint: string }>()
    const items = rows.slice(0, PAGE_SIZE).map((row) => {
      assertDailyDreamRunReplay(row, row.requestKey, row.requestDigest)
      const summary = summarizeDailyDreamPreparedRun(row)
      if (
        planInitialDailyDreamMaterializeUnits(
          row.snapshot as FrozenDailyDreamRun,
        ).length !== summary.materializationUnits
      )
        throw createError({
          statusCode: 409,
          message: 'Frozen recipe materialization receipt changed.',
        })
      if (summary.sheetExecutable && row.status === 'ACTIVE') {
        const unit = readSheetSnapshot(row).execution?.units.at(-1)
        if (unit && unit.deliveredArtImageId === null)
          outstanding.set(row.id, unit)
      }
      if (summary.meshExecutable && row.status === 'ACTIVE') {
        const mesh = outstandingDailyDreamMeshUnit(row as never)
        if (mesh) meshes.set(row.id, mesh)
      }
      return summary
    })
    // At most one outstanding view per displayed run, one owner-scoped query.
    // Never fetch or expose base64 inputs, prompts, worker IDs or error logs.
    const jobs = outstanding.size
      ? await prisma.artJob.findMany({
          where: {
            id: { in: [...outstanding.values()].map((unit) => unit.jobId) },
            userId: auth.user.id!,
            projectSlug: 'daily-dream-studio',
          },
          select: {
            id: true,
            userId: true,
            projectSlug: true,
            engine: true,
            attemptFingerprint: true,
            status: true,
            claimedAt: true,
            claimedBy: true,
            artImageId: true,
          },
        })
      : []
    const byId = new Map(jobs.map((job) => [job.id, job]))
    const meshJobs = meshes.size
      ? await prisma.artJob.findMany({
          where: {
            id: { in: [...meshes.values()].map(({ unit }) => unit.jobId) },
            userId: auth.user.id!,
            projectSlug: 'holodeck',
          },
          select: {
            id: true,
            userId: true,
            projectSlug: true,
            attemptFingerprint: true,
            status: true,
            claimedAt: true,
            claimedBy: true,
            artImageId: true,
          },
        })
      : []
    const meshById = new Map(meshJobs.map((job) => [job.id, job]))
    for (const item of items) {
      const unit = outstanding.get(item.id)
      const mesh = meshes.get(item.id)
      item.currentView = unit
        ? projectDailyDreamCurrentView(unit, byId.get(unit.jobId))
        : mesh
          ? projectDailyDreamMeshView(
              mesh.unit,
              mesh.fingerprint,
              auth.user.id!,
              meshById.get(mesh.unit.jobId),
            )
          : null
    }
    return {
      success: true,
      data: {
        items,
        nextBefore: rows.length > PAGE_SIZE ? items.at(-1)!.id : null,
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
