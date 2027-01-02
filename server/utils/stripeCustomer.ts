import { createError } from 'h3'
import type Stripe from 'stripe'
import prisma from './prisma'

export async function ensureStripeCustomerId(
  stripe: Stripe,
  user: {
    id: number
    email?: string | null
    stripeCustomerId?: string | null
  },
): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId

  const existing = await prisma.user.findUnique({
    where: { id: user.id },
    select: { stripeCustomerId: true },
  })
  if (existing?.stripeCustomerId) return existing.stripeCustomerId

  const email = user.email || `user-${user.id}@kindrobots.org`
  const created = await stripe.customers.create({
    email,
    metadata: { krUserId: String(user.id) },
  })

  const claimed = await prisma.user.updateMany({
    where: { id: user.id, stripeCustomerId: null },
    data: { stripeCustomerId: created.id },
  })
  if (claimed.count === 1) return created.id

  const winner = await prisma.user.findUnique({
    where: { id: user.id },
    select: { stripeCustomerId: true },
  })
  if (winner?.stripeCustomerId) {
    if (winner.stripeCustomerId !== created.id) {
      await stripe.customers.del(created.id).catch(() => {})
    }
    return winner.stripeCustomerId
  }

  await stripe.customers.del(created.id).catch(() => {})
  throw createError({
    statusCode: 404,
    message: 'User not found.',
  })
}
