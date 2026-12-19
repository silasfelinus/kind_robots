// Tokens the signed-in human spent on art recently, for Rainbow's spend meter.
// Free daily images cost nothing and live in the Krea 2 quota instead; this
// shows the token side: what was charged, what came back (an admin's
// pay-then-refund), and the last few entries.
import { defineEventHandler, setHeader } from 'h3'
import { requireApiUser } from '@/server/utils/authGuard'
import prisma from '@/server/utils/prisma'

const WINDOW_DAYS = 30

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const auth = await requireApiUser(event)
  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000)

  const rows = await prisma.manaTransaction.findMany({
    where: {
      userId: auth.user.id,
      createdAt: { gte: since },
      OR: [
        { reason: 'GENERATION_ART' },
        { reason: 'ADMIN_REFUND', note: { startsWith: 'auto-refund for ' } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true,
      createdAt: true,
      amount: true,
      reason: true,
      resource: true,
      refId: true,
    },
  })

  let charged = 0
  let refunded = 0
  for (const row of rows) {
    if (row.reason === 'GENERATION_ART' && row.amount < 0) charged -= row.amount
    if (row.reason === 'ADMIN_REFUND' && row.amount > 0) refunded += row.amount
  }

  return {
    success: true,
    spend: {
      windowDays: WINDOW_DAYS,
      charged,
      refunded,
      net: charged - refunded,
      images: rows.filter((row) => row.reason === 'GENERATION_ART').length,
      recent: rows.slice(0, 8).map((row) => ({
        id: row.id,
        createdAt: row.createdAt,
        amount: row.amount,
        kind: row.reason === 'ADMIN_REFUND' ? 'refund' : 'charge',
        resource: row.resource,
      })),
    },
  }
})
