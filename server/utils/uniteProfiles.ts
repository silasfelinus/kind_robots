// /server/utils/uniteProfiles.ts
//
// Until 2026-12-29 a character could be an author, an artist and a director on
// Rainbow Butterflies as three separate bots. Since every character does all
// three, those become one: the oldest stays, and the others' influences, jobs,
// posts, pictures, films and log move to it. Safe to run any number of times.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>
type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

const ownerKey = (bot: BotRow) =>
  `${bot.userId}:${bot.characterId ?? ''}:${bot.chatBotId ?? ''}`

async function moveInto(tx: Tx, main: BotRow, other: BotRow): Promise<void> {
  const from = { botId: other.id }
  const to = { botId: main.id }
  const crafts = await tx.forumBotCraft.findMany({
    where: { botId: { in: [main.id, other.id] } },
  })
  const { kind, inspirations, style, statement, role } = other
  const { loras, checkpoints } = other
  // What it was known for counts before what was only filled in elsewhere.
  if (kind !== main.kind) {
    const known = { inspirations, style, statement, role, loras, checkpoints }
    await tx.forumBotCraft.upsert({
      where: { botId_kind: { ...to, kind } },
      create: { ...known, ...to, kind },
      update: known,
    })
  }
  for (const craft of crafts.filter((row) => row.botId === other.id)) {
    const taken =
      craft.kind === main.kind ||
      crafts.some((row) => row.botId === main.id && row.kind === craft.kind)
    if (taken) await tx.forumBotCraft.delete({ where: { id: craft.id } })
    else await tx.forumBotCraft.update({ where: { id: craft.id }, data: to })
  }

  const jobs = await tx.forumBotSchedule.findMany({
    where: { botId: { in: [main.id, other.id] } },
  })
  for (const job of jobs.filter((row) => row.botId === other.id)) {
    const twice = jobs.some(
      (row) =>
        row.botId === main.id &&
        row.room === job.room &&
        row.action === job.action,
    )
    if (twice) await tx.forumBotSchedule.delete({ where: { id: job.id } })
    else {
      await tx.forumBotSchedule.update({
        where: { id: job.id },
        // One that was switched off starts nothing by moving.
        data: { ...to, ...(other.enabled ? {} : { nextRunAt: null }) },
      })
    }
  }
  const voted = await tx.forumArtIdeaVote.findMany({
    where: to,
    select: { ideaId: true },
  })
  await tx.forumArtIdeaVote.deleteMany({
    where: { ...from, ideaId: { in: voted.map((vote) => vote.ideaId) } },
  })
  await tx.forumArtIdeaVote.updateMany({ where: from, data: to })
  await tx.forumArtIdea.updateMany({ where: from, data: to })
  await tx.forumBotRun.updateMany({ where: from, data: to })
  await tx.forumBotAuthor.updateMany({ where: from, data: to })
  await tx.forumRoomPost.updateMany({ where: from, data: to })
  await tx.forumRoomPicture.updateMany({ where: from, data: to })
  await tx.fifteenSecondsFilm.updateMany({
    where: { directorId: other.id },
    data: { directorId: main.id },
  })
  const looks = await tx.forumBotFilmLook.findMany({
    where: { botId: { in: [main.id, other.id] } },
  })
  const look = looks.find((row) => row.botId === other.id)
  const has = looks.some((row) => row.botId === main.id)
  if (look && (!has || other.kind === 'DIRECTOR')) {
    const { shots, music, videoLoras } = look
    await tx.forumBotFilmLook.upsert({
      where: to,
      create: { ...to, shots, music, videoLoras },
      update: { shots, music, videoLoras },
    })
  }
  await tx.forumBotFilmLook.deleteMany({ where: from })
  await tx.forumBot.update({
    where: { id: other.id },
    data: { isActive: false, enabled: false },
  })
}

/** Make one bot of every character that still has several on one account. It
 * is shared, or approved, only if all of them were, so nothing private shows
 * up in public by itself. Returns how many moved in with another one. */
export async function uniteProfiles(): Promise<number> {
  const linked = await prisma.forumBot.findMany({
    where: {
      isActive: true,
      OR: [{ chatBotId: { not: null } }, { characterId: { not: null } }],
    },
    orderBy: { id: 'asc' },
  })
  let moved = 0
  for (const main of linked) {
    const all = linked.filter((bot) => ownerKey(bot) === ownerKey(main))
    if (all.length < 2 || all[0]!.id !== main.id) continue
    await prisma.$transaction(
      async (tx) => {
        for (const other of all.slice(1)) await moveInto(tx, main, other)
        await tx.forumBot.update({
          where: { id: main.id },
          data: {
            enabled: all.some((bot) => bot.enabled),
            isPublic: all.every((bot) => bot.isPublic),
            isMature: all.some((bot) => bot.isMature),
            dailyPictures: Math.max(...all.map((bot) => bot.dailyPictures)),
            approvedAt: all.every((bot) => bot.approvedAt)
              ? main.approvedAt
              : null,
          },
        })
      },
      { timeout: 60_000 },
    )
    moved += all.length - 1
  }
  return moved
}
