// /server/utils/refill.ts — call from a daily cron or lazily on user load
import { createError } from 'h3'
import { prisma } from './prisma'
import { applyMana } from './mana'

const CYCLE_MS = 1000 * 60 * 60 * 24

export async function maybeRefill(userId: number) {
  await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id
      FROM \`User\`
      WHERE id = ${userId}
      FOR UPDATE
    `
    if (locked.length !== 1) {
      throw createError({
        statusCode: 404,
        message: 'User not found.',
      })
    }

    const u = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        mana: true,
        manaCap: true,
        lastManaRefill: true,
        Role: true,
        isGuest: true,
        signupBonusGiven: true,
      },
    })

    let currentMana = u.mana

    if (!u.isGuest && !u.signupBonusGiven) {
      const bonus = await applyMana({
        userId,
        amount: 250,
        reason: 'SIGNUP_BONUS',
        tx,
      })
      currentMana = bonus.balance
      await tx.user.update({
        where: { id: userId },
        data: { signupBonusGiven: true },
      })
    }

    const now = new Date()
    const due =
      !u.lastManaRefill ||
      now.getTime() - u.lastManaRefill.getTime() >= CYCLE_MS
    if (!due) return

    if (currentMana < u.manaCap) {
      await applyMana({
        userId,
        amount: u.manaCap - currentMana,
        reason: 'CYCLE_REFILL',
        tx,
      })
    }
    await tx.user.update({
      where: { id: userId },
      data: { lastManaRefill: now },
    })
  })
}
