// /server/utils/fundraisers.ts
//
// Storage and views for Rainbow Butterflies community fundraisers. Validation
// lives in utils/fundraiserContract.ts. Routes return only the fields built
// here: the public view never carries review notes, reports or user ids.
import { createError, getRouterParam, setHeader, type H3Event } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import {
  FundraiserInputError,
  causeOf,
  platformLabel,
  type FundraiserStatus,
} from '@/utils/fundraiserContract'

export const fundraiserSelect = {
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
  status: true,
  title: true,
  summary: true,
  story: true,
  cause: true,
  beneficiary: true,
  relation: true,
  donationUrl: true,
  platform: true,
  submittedAt: true,
  approvedAt: true,
  reviewedAt: true,
  reviewNote: true,
  hiddenAt: true,
} as const

export type FundraiserRow = {
  id: number
  createdAt: Date
  updatedAt: Date
  userId: number
  status: string
  title: string
  summary: string
  story: string
  cause: string
  beneficiary: string
  relation: string
  donationUrl: string
  platform: string
  submittedAt: Date
  approvedAt: Date | null
  reviewedAt: Date | null
  reviewNote: string | null
  hiddenAt: Date | null
}

export function toPublicFundraiserView(
  row: FundraiserRow,
  organizer: string | null,
) {
  const cause = causeOf(row.cause)
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    story: row.story,
    cause: cause.key,
    causeLabel: cause.label,
    causeEmoji: cause.emoji,
    beneficiary: row.beneficiary,
    relation: row.relation,
    donationUrl: row.donationUrl,
    platform: row.platform,
    platformLabel: platformLabel(row.platform),
    organizer,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toOwnerFundraiserView(
  row: FundraiserRow,
  organizer: string | null,
) {
  return {
    ...toPublicFundraiserView(row, organizer),
    status: row.status as FundraiserStatus,
    reviewNote:
      row.status === 'changes_requested' || row.status === 'rejected'
        ? row.reviewNote
        : null,
    submittedAt: row.submittedAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    hiddenAt: row.hiddenAt?.toISOString() ?? null,
    isOwner: true,
  }
}

export async function usernamesFor(userIds: number[]) {
  const ids = [...new Set(userIds)].filter((id) => Number.isInteger(id))
  if (!ids.length) return new Map<number, string>()
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, username: true },
  })
  return new Map(users.map((user) => [user.id, user.username]))
}

export function parseFundraiserId(event: H3Event) {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid fundraiser id.' })
  }
  return id
}

export function noStore(event: H3Event) {
  setHeader(event, 'Cache-Control', 'no-store')
}

export function fundraiserFailure(
  event: H3Event,
  error: unknown,
  fallback: string,
) {
  if (error instanceof FundraiserInputError) {
    event.node.res.statusCode = 400
    return {
      success: false,
      message: error.message,
      statusCode: 400,
      field: error.field,
    }
  }
  const handled = errorHandler(error)
  const statusCode = handled.statusCode || 500
  event.node.res.statusCode = statusCode
  return {
    success: false,
    message: handled.message || fallback,
    statusCode,
  }
}
