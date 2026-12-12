// /server/api/admin/fundraisers/index.get.ts
//
// Admin-only review queue for Rainbow Butterflies community fundraisers:
// new or edited ones waiting for a first look, and live ones paused after
// reports. ?view=live lists approved ones instead, so an admin can pull one.
import { defineEventHandler, getQuery } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  fundraiserFailure,
  fundraiserSelect,
  noStore,
  toOwnerFundraiserView,
  usernamesFor,
} from '@/server/utils/fundraisers'

export default defineEventHandler(async (event) => {
  try {
    noStore(event)
    await requireAdminApiUser(event)
    const view = getQuery(event).view === 'live' ? 'live' : 'queue'
    const rows = await prisma.fundraiser.findMany({
      where:
        view === 'live'
          ? { status: 'approved' }
          : { status: { in: ['pending', 'hidden'] } },
      orderBy: { submittedAt: 'asc' },
      take: 100,
      select: {
        ...fundraiserSelect,
        Reports: {
          where: { resolvedAt: null },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            reason: true,
            details: true,
            createdAt: true,
            reporterUserId: true,
          },
        },
      },
    })
    const names = await usernamesFor([
      ...rows.map((row) => row.userId),
      ...rows.flatMap((row) => row.Reports.map((r) => r.reporterUserId)),
    ])
    const history = await prisma.fundraiser.groupBy({
      by: ['userId', 'status'],
      where: { userId: { in: [...new Set(rows.map((row) => row.userId))] } },
      _count: { _all: true },
    })
    return {
      success: true,
      statusCode: 200,
      view,
      fundraisers: rows.map((row) => ({
        ...toOwnerFundraiserView(row, names.get(row.userId) ?? null),
        isOwner: false,
        userId: row.userId,
        reviewNote: row.reviewNote,
        ownerHistory: Object.fromEntries(
          history
            .filter((entry) => entry.userId === row.userId)
            .map((entry) => [entry.status, entry._count._all]),
        ),
        reports: row.Reports.map((report) => ({
          id: report.id,
          reason: report.reason,
          details: report.details,
          createdAt: report.createdAt.toISOString(),
          reporter: names.get(report.reporterUserId) ?? null,
        })),
      })),
    }
  } catch (error) {
    return fundraiserFailure(event, error, 'Failed to load the review queue.')
  }
})
