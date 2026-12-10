import { createError } from 'h3'
import prisma from './prisma'
import { readClaimedCollectionAwards } from './checkmateChaosCollection'
import {
  chaosAwardCode,
  earnedChaosAchievement,
} from '../../utils/checkmateChaos/achievementProjection'

type AwardUser = { id: number; username?: string | null; name?: string | null }

// The legacy table lacks a unique user/achievement key. Serialize all Chaos
// record creation on the user row, including global POST and reconciliation.
export async function projectChaosAchievementRecords(
  user: AwardUser,
  onlyCode?: string,
) {
  const claimed = await readClaimedCollectionAwards(
    prisma.arcadeCabinetSave,
    user.id,
  )
  if (onlyCode && !earnedChaosAchievement(onlyCode, claimed)) {
    throw createError({
      statusCode: 403,
      message: 'Claim the earned Checkmate Chaos award in the game first.',
    })
  }
  const codes = onlyCode
    ? [onlyCode.toLowerCase()]
    : claimed.map(chaosAwardCode)
  if (!codes.length) return []
  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM \`User\` WHERE id = ${user.id} FOR UPDATE
    `
    if (!locked.length)
      throw createError({ statusCode: 401, message: 'Account unavailable.' })
    const definitions = await tx.achievement.findMany({
      where: { triggerCode: { in: codes }, isActive: true },
      select: { id: true },
    })
    const records = []
    for (const definition of definitions) {
      const existing = await tx.achievementRecord.findFirst({
        where: { userId: user.id, achievementId: definition.id },
      })
      records.push(
        existing ??
          (await tx.achievementRecord.create({
            data: {
              userId: user.id,
              achievementId: definition.id,
              username: user.username || user.name || `user-${user.id}`,
            },
          })),
      )
    }
    return records
  })
}

// A catalog outage must not obscure an already committed wallet receipt.
// The next collection load repairs the mirror.
export async function reconcileChaosAchievementRecords(user: AwardUser) {
  try {
    await projectChaosAchievementRecords(user)
  } catch (error) {
    console.warn(
      'Checkmate Chaos achievement mirror unavailable',
      error instanceof Error ? error.message : 'unknown error',
    )
  }
}
