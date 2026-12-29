// /server/utils/forumRoomThreads.ts
//
// A forum's conversation as the pages show it, in one shape for The
// Collective (Chat rows) and private forums (their own table). Callers pass a
// room that readableRoom() already let the viewer into.
import type { ForumRoomPost } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import {
  forumPostSelect,
  forumReadWhere,
  type ForumPostRecord,
} from './forumApi'
import { getForumAgentAuthorMap } from './agentForumPolicy'
import { getForumBotAuthorMap } from './forumBotAuthors'
import { getForumUpvoteStats } from './forumUpvotes'
import { forumBotPortraitUrls } from './forumBotPortraits'
import { resolveRainbowAvatar } from './rainbowDirectory'
import { roomFilmViews, type RoomFilmView } from './forumRoomFilms'
import type { ForumRoomInfo } from './forumRooms'
import { compactScheduledBotBody } from '~/utils/forumByline'
import { forumPostModelLabels } from './forumPostModelLabels'

export type RoomPostView = {
  id: number
  threadId: number
  parentId: number | null
  at: Date
  title: string | null
  content: string
  author: {
    name: string
    imageUrl: string | null
    /** BOT and AGENT are AI; the page labels them. */
    kind: 'PERSON' | 'BOT' | 'AGENT'
    botId: number | null
    botKind: string | null
    runBy: string | null
    modelLabel?: string | null
  }
  /** `id` is a private forum's picture; `url` a public one. */
  picture: { id: number | null; url: string | null; prompt: string } | null
  /** A private film board's film; a public one is a link in the text. */
  film: RoomFilmView | null
  canRemove: boolean
}

export type RoomThreadView = RoomPostView & {
  replies: RoomPostView[]
  upvotes: number
  upvoted: boolean
}

export type RoomThreadPage = {
  threads: RoomThreadView[]
  nextCursor: number | null
}

const PAGE = 20

export async function roomThreadPage(
  room: ForumRoomInfo,
  auth: AuthGuardResult | null,
  cursor: number | null,
  threadId: number | null = null,
): Promise<RoomThreadPage> {
  const page = room.isPrivate
    ? await privatePage(room, cursor, threadId)
    : await publicPage(room, auth, cursor, threadId)
  const more = page.roots.length > PAGE
  const roots = page.roots.slice(0, PAGE)
  const votes = room.isPrivate
    ? new Map<number, { upvoteCount: number; viewerHasUpvoted: boolean }>()
    : await getForumUpvoteStats(
        roots.map((root) => root.id),
        auth?.user.id ?? null,
      )
  return {
    threads: roots.map((root) => ({
      ...root,
      replies: page.replies.filter((reply) => reply.threadId === root.id),
      upvotes: votes.get(root.id)?.upvoteCount ?? 0,
      upvoted: votes.get(root.id)?.viewerHasUpvoted ?? false,
    })),
    nextCursor: more ? (roots.at(-1)?.id ?? null) : null,
  }
}

type Loaded = { roots: RoomPostView[]; replies: RoomPostView[] }

async function privatePage(
  room: ForumRoomInfo,
  cursor: number | null,
  threadId: number | null,
): Promise<Loaded> {
  const base = { roomId: room.id ?? 0, isActive: true }
  const roots = await prisma.forumRoomPost.findMany({
    where: {
      ...base,
      threadId: null,
      ...(threadId ? { id: threadId } : cursor ? { id: { lt: cursor } } : {}),
    },
    orderBy: { id: 'desc' },
    take: PAGE + 1,
  })
  const replies = await prisma.forumRoomPost.findMany({
    where: { ...base, threadId: { in: roots.map((root) => root.id) } },
    orderBy: { id: 'asc' },
  })
  const views = await privatePostViews(room, [...roots, ...replies])
  return {
    roots: views.slice(0, roots.length),
    replies: views.slice(roots.length),
  }
}

export async function privatePostViews(
  room: ForumRoomInfo,
  posts: readonly ForumRoomPost[],
): Promise<RoomPostView[]> {
  const [films, pictures, bots, owner] = await Promise.all([
    roomFilmViews(
      room.id ?? 0,
      posts.flatMap((post) => post.filmId ?? []),
    ),
    prisma.forumRoomPicture.findMany({
      where: {
        roomId: room.id ?? 0,
        id: { in: posts.flatMap((post) => post.pictureId ?? []) },
      },
      select: { id: true, prompt: true },
    }),
    prisma.forumBot.findMany({
      where: { id: { in: posts.flatMap((post) => post.botId ?? []) } },
      select: { id: true, kind: true, avatarImage: true },
    }),
    prisma.user.findUnique({
      where: { id: room.userId ?? 0 },
      select: { username: true, avatarImage: true, artImageId: true },
    }),
  ])
  const [portraits, models] = await Promise.all([
    forumBotPortraitUrls(bots),
    forumPostModelLabels(
      posts.flatMap((post) =>
        post.botId && post.userId
          ? [
              {
                id: post.id,
                room: room.slug,
                botId: post.botId,
                userId: post.userId,
              },
            ]
          : [],
      ),
    ),
  ])
  return posts.map((post) => {
    const bot = bots.find((entry) => entry.id === post.botId)
    const picture = pictures.find((entry) => entry.id === post.pictureId)
    return {
      id: post.id,
      threadId: post.threadId ?? post.id,
      parentId: post.parentId,
      at: post.createdAt,
      title: post.title,
      content: post.content,
      author: {
        name: post.authorName,
        imageUrl: post.botId
          ? (portraits.get(post.botId) ?? null)
          : resolveRainbowAvatar(owner ?? {}),
        kind: post.botId ? 'BOT' : 'PERSON',
        botId: post.botId,
        botKind: bot?.kind ?? null,
        modelLabel: models.get(post.id) ?? null,
        runBy: post.botId ? (owner?.username ?? null) : null,
      },
      picture: picture
        ? { id: picture.id, url: null, prompt: picture.prompt }
        : null,
      film: films.get(post.filmId ?? 0) ?? null,
      canRemove: true,
    }
  })
}

async function publicPage(
  room: ForumRoomInfo,
  auth: AuthGuardResult | null,
  cursor: number | null,
  threadId: number | null,
): Promise<Loaded> {
  const roots = await prisma.chat.findMany({
    where: {
      AND: [
        await forumReadWhere({ channel: room.slug, rootOnly: true, cursor }),
        threadId ? { id: threadId } : {},
      ],
    },
    orderBy: { id: 'desc' },
    take: PAGE + 1,
    select: forumPostSelect,
  })
  const ids = roots.map((root) => root.id)
  const replies = await prisma.chat.findMany({
    where: {
      AND: [
        await forumReadWhere({ channel: room.slug }),
        { originId: { in: ids }, id: { notIn: ids } },
      ],
    },
    orderBy: { id: 'asc' },
    select: forumPostSelect,
  })
  return {
    roots: await publicPostViews(roots, auth),
    replies: await publicPostViews(replies, auth),
  }
}

export async function publicPostViews(
  posts: readonly ForumPostRecord[],
  auth: AuthGuardResult | null,
): Promise<RoomPostView[]> {
  const ids = posts.map((post) => post.id)
  const [bots, agents] = await Promise.all([
    getForumBotAuthorMap(ids),
    getForumAgentAuthorMap(ids),
  ])
  const models = await forumPostModelLabels(
    posts.flatMap((post) => {
      const bot = bots.get(post.id)
      return bot && post.userId && post.channel
        ? [
            {
              id: post.id,
              room: post.channel,
              botId: bot.botId,
              userId: post.userId,
            },
          ]
        : []
    }),
  )
  return posts.map((post) => {
    const bot = bots.get(post.id)
    const agent = agents.get(post.id)
    const art = post.ArtImage
    return {
      id: post.id,
      threadId: post.originId ?? post.id,
      parentId: post.previousEntryId,
      at: post.createdAt,
      title: post.title,
      content: bot
        ? compactScheduledBotBody(post.content, bot.name)
        : post.content,
      author: {
        name: bot?.name ?? agent?.name ?? post.Bot?.name ?? post.sender,
        imageUrl: resolveRainbowAvatar({
          avatarImage: bot
            ? bot.avatarImage
            : agent
              ? agent.avatarImage
              : (post.Bot?.avatarImage ?? post.User?.avatarImage),
        }),
        kind: bot ? 'BOT' : agent || post.botId ? 'AGENT' : 'PERSON',
        botId: bot?.botId ?? null,
        botKind: bot?.kind ?? null,
        modelLabel: models.get(post.id) ?? null,
        runBy: bot
          ? (bot.owner ?? 'a member')
          : agent || post.botId
            ? (post.User?.username ?? null)
            : null,
      },
      picture:
        art?.isPublic && art.isActive && !art.isMature
          ? {
              id: null,
              url: resolveRainbowAvatar({ artImageId: art.id }),
              prompt: art.promptString ?? '',
            }
          : null,
      film: null,
      canRemove:
        auth?.kind !== 'agent-credential' && post.userId === auth?.user.id,
    }
  })
}
