// /server/utils/forumBotWorks.ts
//
// Everything one bot has made, for the gallery on its page: posts, art and
// films, newest first. A bot being shared says nothing about where it works,
// so each piece is asked about on its own: a public post passes the same
// filter as the forum itself, and one from a private forum is there only for
// the person readableRoom() would let into that forum.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { viewerShowsMature } from './contentAccess'
import { forumPostSelect, forumReadWhere } from './forumApi'
import {
  ownForumRooms,
  publicForumRooms,
  type ForumRoomInfo,
} from './forumRooms'
import {
  privatePostViews,
  publicPostViews,
  type RoomPostView,
} from './forumRoomThreads'
import { PUBLIC_FILM } from './fifteenSecondsFilms'

export const FORUM_BOT_WORK_TYPES = ['all', 'posts', 'art', 'films'] as const
export type ForumBotWorkType = (typeof FORUM_BOT_WORK_TYPES)[number]

export type ForumBotWork = {
  type: Exclude<ForumBotWorkType, 'all'>
  room: { slug: string; label: string; isPrivate: boolean }
  post: RoomPostView
  film: { id: number; title: string | null } | null
}

export type ForumBotWorkPage = {
  works: ForumBotWork[]
  /** Pass back as `before` for the next page. */
  next: string | null
}

const PAGE = 24
/** How many of a bot's public posts one page looks through. */
const LOOK = 600

export async function forumBotWorks(input: {
  botId: number
  auth: AuthGuardResult | null
  type: ForumBotWorkType
  before: Date | null
}): Promise<ForumBotWorkPage> {
  const [open, own] = await Promise.all([
    publicWorks(input),
    privateWorks(input),
  ])
  const works = [...open.works, ...own].sort(
    (a, b) => b.post.at.getTime() - a.post.at.getTime(),
  )
  const page = works.slice(0, PAGE)
  const last = page.at(-1)
  return {
    works: page,
    next:
      works.length > PAGE && last
        ? last.post.at.toISOString()
        : (open.lookedTo?.toISOString() ?? null),
  }
}

async function publicWorks({
  botId,
  auth,
  type,
  before,
}: Parameters<typeof forumBotWorks>[0]): Promise<{
  works: ForumBotWork[]
  /** Set when older posts were not looked at yet. */
  lookedTo: Date | null
}> {
  const written = await prisma.forumBotAuthor.findMany({
    where: { botId, ...(before ? { createdAt: { lt: before } } : {}) },
    orderBy: { chatId: 'desc' },
    take: LOOK,
    select: { chatId: true, createdAt: true },
  })
  if (!written.length) return { works: [], lookedTo: null }
  const ids = written.map((row) => row.chatId)
  const [films, rooms] = await Promise.all([
    prisma.fifteenSecondsFilm.findMany({
      where: { ...PUBLIC_FILM, chatId: { in: ids } },
      select: { id: true, title: true, chatId: true },
    }),
    publicForumRooms(),
  ])
  const filmed = films.flatMap((film) => film.chatId ?? [])
  const only: Prisma.ChatWhereInput =
    type === 'films'
      ? { id: { in: filmed } }
      : type === 'art'
        ? {
            id: { notIn: filmed },
            ArtImage: { isPublic: true, isActive: true, isMature: false },
          }
        : type === 'posts'
          ? { artImageId: null }
          : {}
  const posts = await prisma.chat.findMany({
    where: {
      AND: [
        await forumReadWhere({}),
        { id: { in: ids }, channel: { in: rooms.map((room) => room.slug) } },
        only,
        ...(before ? [{ createdAt: { lt: before } }] : []),
      ],
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    select: forumPostSelect,
  })
  const views = await publicPostViews(posts, auth)
  return {
    works: views.flatMap((post, index) => {
      const room = rooms.find((entry) => entry.slug === posts[index]!.channel)
      const film = films.find((entry) => entry.chatId === post.id)
      return room ? [workOf(post, room, film ?? null)] : []
    }),
    lookedTo:
      written.length === LOOK && posts.length <= PAGE
        ? written.at(-1)!.createdAt
        : null,
  }
}

async function privateWorks({
  botId,
  auth,
  type,
  before,
}: Parameters<typeof forumBotWorks>[0]): Promise<ForumBotWork[]> {
  if (!auth) return []
  const mature = viewerShowsMature(auth.user)
  const rooms = (await ownForumRooms(auth)).filter(
    (room) => mature || !room.isMature,
  )
  if (!rooms.length) return []
  const posts = await prisma.forumRoomPost.findMany({
    where: {
      botId,
      isActive: true,
      roomId: { in: rooms.flatMap((room) => room.id ?? []) },
      ...(before ? { createdAt: { lt: before } } : {}),
      ...(type === 'art'
        ? { pictureId: { not: null } }
        : type === 'films'
          ? { filmId: { not: null } }
          : type === 'posts'
            ? { pictureId: null, filmId: null }
            : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
  })
  const pages = await Promise.all(
    rooms.map(async (room) => {
      const here = posts.filter((post) => post.roomId === room.id)
      return here.length
        ? (await privatePostViews(room, here)).map((post) =>
            workOf(post, room, post.film),
          )
        : []
    }),
  )
  return pages.flat()
}

function workOf(
  post: RoomPostView,
  room: ForumRoomInfo,
  film: ForumBotWork['film'],
): ForumBotWork {
  return {
    type: film ? 'films' : post.picture ? 'art' : 'posts',
    room: { slug: room.slug, label: room.label, isPrivate: room.isPrivate },
    post,
    film: film && { id: film.id, title: film.title },
  }
}
