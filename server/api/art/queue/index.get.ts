// /server/api/art/queue/index.get.ts
//
// List queued jobs. Regular users see their own; admin/server credentials
// see everything. Filterable by status and projectSlug for dashboards and
// the conductor consumer's batch bookkeeping. Dashboard callers can page
// through the complete result set instead of silently losing older jobs.
import { createError, defineEventHandler, getQuery } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireMachineUser } from '../../../utils/authGuard'
import { decodeArtJobPayload } from '../../../utils/artJobPayload'
import { applyCurrentArtImageState } from '../../../utils/artJobImageState'
import { readGalleryMaturityFilter } from '../../../utils/artImageAccess'
import { buildArtJobMaturityWhere } from '../../../utils/artJobMaturityFilter'

const STATUSES = new Set(['PENDING', 'RUNNING', 'DONE', 'FAILED', 'CANCELLED'])
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 200

function positiveInteger(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    const query = getQuery(event)

    const where: Prisma.ArtJobWhereInput = buildArtJobMaturityWhere(
      readGalleryMaturityFilter(query.maturity as string | undefined),
    )

    if (!auth.isAdmin && !auth.isServerKey) {
      where.userId = auth.user.id
    }

    const status = String(query.status || '').toUpperCase()

    if (status) {
      if (!STATUSES.has(status)) {
        throw createError({
          statusCode: 400,
          message: `Invalid status "${status}".`,
        })
      }
      where.status = status as Prisma.ArtJobWhereInput['status']
    }

    if (query.jobId !== undefined) {
      const jobId = Number(query.jobId)
      if (!Number.isSafeInteger(jobId) || jobId < 1) {
        throw createError({ statusCode: 400, message: 'Invalid ArtJob ID.' })
      }
      where.id = jobId
    }

    const projectSlug = String(query.projectSlug || '')
      .trim()
      .toLowerCase()

    if (projectSlug) {
      where.projectSlug = projectSlug
    }

    if (status === 'DONE' && query.view === 'gallery') {
      const pageSize = Math.min(positiveInteger(query.pageSize, 100), 100)
      const page = Math.min(positiveInteger(query.page, 1), 100000)
      const rows = await prisma.artJob.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
        select: { id: true },
      })
      const ids = rows.slice(0, pageSize).map((row) => row.id)
      const records = ids.length
        ? await prisma.artJob.findMany({
            where: { AND: [where, { id: { in: ids } }] },
          })
        : []
      const byId = new Map(records.map((record) => [record.id, record]))
      const jobs = await applyCurrentArtImageState(
        ids.flatMap((id) => {
          const record = byId.get(id)
          return record ? [decodeArtJobPayload(record)] : []
        }),
      )
      return {
        success: true,
        data: { jobs, hasNextPage: rows.length > pageSize },
        statusCode: 200,
      }
    }

    const requestedPageSize = positiveInteger(
      query.pageSize ?? query.limit,
      DEFAULT_PAGE_SIZE,
    )
    const pageSize = Math.min(requestedPageSize, MAX_PAGE_SIZE)
    const requestedPage = positiveInteger(query.page, 1)
    const totalCount = await prisma.artJob.count({ where })
    const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))
    const page = Math.min(requestedPage, pageCount)
    const orderBy: Prisma.ArtJobOrderByWithRelationInput[] =
      status === 'PENDING'
        ? [{ priority: 'desc' }, { id: 'asc' }]
        : status === 'DONE'
          ? [{ updatedAt: 'desc' }, { id: 'desc' }]
          : [{ id: 'desc' }]

    const storedJobs = await prisma.artJob.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
    const jobs = await applyCurrentArtImageState(
      storedJobs.map(decodeArtJobPayload),
    )

    return {
      success: true,
      message: `${jobs.length} of ${totalCount} job(s).`,
      data: {
        jobs,
        pagination: {
          page,
          pageSize,
          totalCount,
          pageCount,
          hasPreviousPage: page > 1,
          hasNextPage: page < pageCount,
        },
      },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500

    event.node.res.statusCode = statusCode

    return {
      success: false,
      message: handled.message || 'Failed to list art jobs.',
      statusCode,
    }
  }
})
