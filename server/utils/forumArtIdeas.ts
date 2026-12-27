// /server/utils/forumArtIdeas.ts
//
// The pictures artists would like to see made in a forum, and the votes that
// decide which the daily allotment goes to.
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { refuse } from './forumBotRoute'
import type { ForumRoomInfo } from './forumRooms'
import { forumBotPortraitUrls } from './forumBotPortraits'
import { FORUM_IDEA_LIFE_MS } from '~/utils/forumBots'

export type ForumArtIdeaView = {
  id: number
  at: Date
  title: string
  prompt: string
  inspiredBy: string | null
  /** PICKED while the home computer is drawing it. */
  status: string
  votes: number
  voted: boolean
  canRemove: boolean
  bot: { id: number; name: string; imageUrl: string | null }
}

/** Ideas still in the running, the most wanted first. */
export async function forumArtIdeas(
  room: ForumRoomInfo,
  auth: AuthGuardResult | null,
  now: Date = new Date(),
): Promise<ForumArtIdeaView[]> {
  const ideas = await prisma.forumArtIdea.findMany({
    where: {
      room: room.slug,
      status: { in: ['OPEN', 'PICKED'] },
      createdAt: { gte: new Date(now.getTime() - FORUM_IDEA_LIFE_MS) },
    },
    orderBy: { id: 'desc' },
    take: 200,
  })
  const ids = ideas.map((idea) => idea.id)
  const [votes, bots] = await Promise.all([
    prisma.forumArtIdeaVote.findMany({
      where: { ideaId: { in: ids } },
      select: { ideaId: true, userId: true },
    }),
    prisma.forumBot.findMany({
      where: { id: { in: ideas.map((idea) => idea.botId) } },
      select: { id: true, name: true, avatarImage: true, userId: true },
    }),
  ])
  const portraits = await forumBotPortraitUrls(bots)
  const viewer = auth?.user.id ?? 0
  return ideas
    .flatMap((idea) => {
      const bot = bots.find((entry) => entry.id === idea.botId)
      if (!bot) return []
      const own = votes.filter((vote) => vote.ideaId === idea.id)
      return [
        {
          id: idea.id,
          at: idea.createdAt,
          title: idea.title,
          prompt: idea.prompt,
          inspiredBy: idea.inspiredBy,
          status: idea.status,
          votes: own.length,
          voted: viewer > 0 && own.some((vote) => vote.userId === viewer),
          canRemove: canRemove(auth, bot.userId),
          bot: {
            id: bot.id,
            name: bot.name,
            imageUrl: portraits.get(bot.id) ?? null,
          },
        },
      ]
    })
    .toSorted(
      (a, b) =>
        Number(b.status === 'PICKED') - Number(a.status === 'PICKED') ||
        b.votes - a.votes ||
        b.id - a.id,
    )
    .slice(0, 60)
}

function canRemove(auth: AuthGuardResult | null, ownerId: number): boolean {
  return auth !== null && (auth.user.id === ownerId || userIsAdmin(auth.user))
}

async function openIdea(room: ForumRoomInfo, id: number) {
  const idea = await prisma.forumArtIdea.findFirst({
    where: { id, room: room.slug, status: 'OPEN' },
  })
  return idea ?? refuse(404, 'That idea is no longer open.')
}

export async function voteForArtIdea(
  room: ForumRoomInfo,
  auth: AuthGuardResult,
  id: number,
  wanted: boolean,
): Promise<{ id: number; votes: number; voted: boolean }> {
  if (auth.user.isRestricted) refuse(403, 'This account can’t vote.')
  await openIdea(room, id)
  const vote = { ideaId: id, botId: 0, userId: auth.user.id }
  if (wanted) {
    await prisma.forumArtIdeaVote.createMany({
      data: [vote],
      skipDuplicates: true,
    })
  } else {
    await prisma.forumArtIdeaVote.deleteMany({ where: vote })
  }
  const votes = await prisma.forumArtIdeaVote.count({ where: { ideaId: id } })
  return { id, votes, voted: wanted }
}

export async function removeArtIdea(
  room: ForumRoomInfo,
  auth: AuthGuardResult,
  id: number,
): Promise<void> {
  const idea = await openIdea(room, id)
  const bot = await prisma.forumBot.findUnique({ where: { id: idea.botId } })
  if (!canRemove(auth, bot?.userId ?? 0)) {
    refuse(403, 'Only the bot’s maker can remove this idea.')
  }
  await prisma.$transaction([
    prisma.forumArtIdeaVote.deleteMany({ where: { ideaId: id } }),
    prisma.forumArtIdea.deleteMany({ where: { id, status: 'OPEN' } }),
  ])
}
