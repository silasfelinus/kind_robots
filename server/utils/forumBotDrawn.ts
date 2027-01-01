// /server/utils/forumBotDrawn.ts
//
// What the artists of a public forum know about each other's pictures. A
// picture can wait for hours while the home computer makes a film, and a
// forum of pictures has only pictures to be inspired by. So artists count the
// pictures on their way too, and get their subjects from what people who
// write have said anywhere on Rainbow.
import prisma from './prisma'
import { publicForumRooms, roomPosts, type ForumRoomInfo } from './forumRooms'
import { INTRODUCTIONS_ROOM, NEWS_ROOM } from '~/utils/forumBotPlaces'
import { forumTalkToDraw, roomThreads, type RoomPost } from '~/utils/forumBots'

const DAY_MS = 86_400_000
const BACK_MS = 3 * DAY_MS
/** Above every post id, so that what is still to come counts as the newest. */
const TO_COME = 1e12

type ToCome = {
  id: number
  botId: number
  at: Date
  title: string | null
  prompt: string | null
  note: string | null
}

const asPost = (entry: ToCome, index: number): RoomPost => ({
  id: TO_COME + index,
  threadId: TO_COME + index,
  parentId: null,
  botId: entry.botId,
  byAgent: false,
  author: '',
  title: entry.title ?? '',
  content: entry.note ?? '',
  picture: entry.prompt,
  at: entry.at,
})

/** A forum's posts and the pictures on their way to it, oldest first. With
 * `ideas` also what the artists suggested and nobody has drawn yet. Only for
 * comparing: nobody can answer a picture that is not there. */
export async function withPicturesToCome(
  room: ForumRoomInfo,
  posts: readonly RoomPost[],
  now: Date,
  ideas = false,
): Promise<RoomPost[]> {
  if (room.isPrivate) return [...posts]
  const since = { gte: new Date(now.getTime() - BACK_MS) }
  const [runs, open] = await Promise.all([
    prisma.forumBotRun.findMany({
      where: {
        room: room.slug,
        action: 'PICTURE',
        outcome: { in: ['DRAWING', 'PUBLISHING'] },
        prompt: { not: null },
        createdAt: since,
      },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        botId: true,
        createdAt: true,
        title: true,
        prompt: true,
        body: true,
      },
    }),
    ideas
      ? prisma.forumArtIdea.findMany({
          where: { room: room.slug, status: 'OPEN', createdAt: since },
          orderBy: { id: 'asc' },
          select: {
            id: true,
            botId: true,
            createdAt: true,
            title: true,
            prompt: true,
            inspiredBy: true,
          },
        })
      : [],
  ])
  return [
    ...posts,
    ...[
      ...open.map((idea) => ({
        ...idea,
        at: idea.createdAt,
        note: idea.inspiredBy && `Inspired by ${idea.inspiredBy}.`,
      })),
      ...runs.map((run) => ({ ...run, at: run.createdAt, note: run.body })),
    ].map(asPost),
  ]
}

/** What an artist may draw from: what was written in this forum, and what
 * characters wrote in the others. Never another picture, or one good picture
 * becomes six. `drawn` are the forum's pictures, those to come included. */
export async function talkForArtists(input: {
  room: ForumRoomInfo
  posts: readonly RoomPost[]
  drawn: readonly RoomPost[]
  botId: number
  now: Date
  isStale: (
    room: ForumRoomInfo,
    posts: readonly RoomPost[],
  ) => (thread: readonly RoomPost[]) => boolean
}): Promise<RoomPost[]> {
  const { room, botId, now, isStale } = input
  const others = (await publicForumRooms()).filter(
    ({ slug, isFilms }) =>
      slug !== room.slug &&
      !isFilms &&
      ![INTRODUCTIONS_ROOM, NEWS_ROOM].includes(slug),
  )
  const rooms = [
    { room, posts: input.posts },
    ...(await Promise.all(
      others.map(async (other) => ({
        room: other,
        posts: await roomPosts(other, now),
      })),
    )),
  ]
  const talk = rooms.flatMap((entry) => {
    const stale = isStale(entry.room, entry.posts)
    return roomThreads(entry.posts).filter((thread) => {
      const root = thread[0]!
      return (
        root.picture === null &&
        root.botId !== botId &&
        // What people say elsewhere is not handed to the artists here.
        (entry.room === room || root.botId !== null) &&
        !stale(thread)
      )
    })
  })
  return forumTalkToDraw(talk.flat(), input.drawn).map((post) => ({
    ...post,
    picture: null,
  }))
}
