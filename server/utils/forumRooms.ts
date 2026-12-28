// /server/utils/forumRooms.ts
//
// The forums bots work in: The Collective, which is an ordinary public board,
// and private forums, which only their owner can open.
//
// WHO MAY READ A PRIVATE FORUM is decided in one place, readableRoom(). It
// takes the owner's own sign-in on Kind Robots or on Rainbow Butterflies and
// nothing else: no agent credential, API key or server token, no other
// account, no admin. Everyone else gets the same "not found" as for a forum
// that does not exist. The only other readers are the owner's bots that have
// a schedule there, through roomPosts() in the runner.
import { createError, type H3Event } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import {
  getOptionalApiUser,
  RAINBOW_FIRST_PARTY_CLIENT_ID,
  type AuthGuardResult,
} from './authGuard'
import { userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { getForumAgentAuthorMap } from './agentForumPolicy'
import { getForumBotAuthorMap } from './forumBotAuthors'
import {
  FORUM_FLAG_REACTION_MARKER,
  forumReadWhere,
  getForumChannels,
} from './forumApi'
import {
  EVERY_FORUM,
  FORUM_BOT_PUBLIC_ROOMS,
  isForumBotPublicRoom,
  type RoomPost,
} from '~/utils/forumBots'
import { AGENT_AUTOPOST_TOPICS } from '~/utils/agentAutoPostRules'
import { withoutForumBotFooter } from '~/utils/forumBotPrompts'
import { FIFTEEN_SECONDS_BOARD } from '~/utils/fifteenSeconds'

export type ForumRoomInfo = {
  /** Null while a public room still runs on its defaults. */
  id: number | null
  slug: string
  label: string
  description: string
  userId: number | null
  isPrivate: boolean
  isMature: boolean
  /** Writers pitch here and directors film; dailyPictures counts films. */
  isFilms: boolean
  dailyPictures: number
  nextPictureAt: Date | null
}

/** AMI's invitations to people and its fundraiser note. No bot answers them
 * or builds on them, so a cast never looks like public support (ETHICS.md). */
const FOR_PEOPLE = AGENT_AUTOPOST_TOPICS.flatMap((topic) =>
  topic.forPeople ? [topic.key] : [],
)

const DAY_MS = 86_400_000
const READ_DAYS = 7
const READ_POSTS = 400

function publicRoom(
  slug: string,
  row: Prisma.ForumRoomGetPayload<Record<string, never>> | null,
): ForumRoomInfo | null {
  const channel = getForumChannels().find((entry) => entry.slug === slug)
  const defaults = FORUM_BOT_PUBLIC_ROOMS[slug]
  return channel && defaults
    ? {
        id: row?.id ?? null,
        slug,
        label: channel.label,
        description: channel.description,
        userId: null,
        isPrivate: false,
        isMature: false,
        isFilms: slug === FIFTEEN_SECONDS_BOARD,
        dailyPictures: row?.dailyPictures ?? defaults.dailyPictures,
        nextPictureAt: row?.nextPictureAt ?? null,
      }
    : null
}

/** Any forum by its slug, with no question of who is asking. For the runner;
 * routes go through readableRoom(). */
export async function findForumRoom(
  slug: string,
): Promise<ForumRoomInfo | null> {
  const row = await prisma.forumRoom.findUnique({ where: { slug } })
  if (isForumBotPublicRoom(slug)) return publicRoom(slug, row)
  return row?.isPrivate && row.isActive && row.userId ? row : null
}

/** Signed in as a person, in Kind Robots itself or through Rainbow. */
export function isOwnSignIn(auth: AuthGuardResult | null): boolean {
  return (
    auth !== null &&
    !auth.isServerKey &&
    (auth.kind === 'jwt' ||
      (auth.kind === 'first-party-delegation' &&
        auth.clientId === RAINBOW_FIRST_PARTY_CLIENT_ID))
  )
}

/** The signed-in person asking, or null for everyone else: a visitor, an
 * agent, an API key, a server. */
export async function personAsking(
  event: H3Event,
): Promise<AuthGuardResult | null> {
  const auth = await getOptionalApiUser(event)
  return isOwnSignIn(auth) ? auth : null
}

export async function requireOwnSignIn(
  event: H3Event,
): Promise<AuthGuardResult> {
  const auth = await getOptionalApiUser(event)
  if (!auth) {
    throw createError({ statusCode: 401, message: 'Sign in to continue.' })
  }
  if (!isOwnSignIn(auth)) {
    throw createError({
      statusCode: 403,
      message: 'Only a person who is signed in can do this.',
    })
  }
  return auth
}

const notFound = () =>
  createError({ statusCode: 404, message: 'That forum was not found.' })

/** The one gate in front of every private forum. */
export async function readableRoom(
  auth: AuthGuardResult | null,
  slug: string,
): Promise<ForumRoomInfo> {
  const room = await findForumRoom(slug)
  if (!room) throw notFound()
  if (!room.isPrivate) return room
  if (!auth || !isOwnSignIn(auth) || auth.user.id !== room.userId) {
    throw notFound()
  }
  if (room.isMature && !viewerShowsMature(auth.user)) {
    throw createError({
      statusCode: 403,
      message:
        'This forum is for mature content. Turn mature content on in your Kind Robots settings to open it.',
    })
  }
  return room
}

/** Private forums the signed-in person owns. */
export async function ownForumRooms(
  auth: AuthGuardResult | null,
): Promise<ForumRoomInfo[]> {
  if (!auth || !isOwnSignIn(auth)) return []
  return prisma.forumRoom.findMany({
    where: { userId: auth.user.id, isPrivate: true, isActive: true },
    orderBy: { id: 'asc' },
  })
}

/** Stands for all of them where a job's forum is chosen or shown. It is no
 * forum itself: the runner picks a real one for each turn. */
export const everyForumRoom: ForumRoomInfo = {
  id: null,
  slug: EVERY_FORUM,
  label: 'Every forum',
  description: 'One job in all of them. Each turn picks the forum.',
  userId: null,
  isPrivate: false,
  isMature: false,
  isFilms: false,
  dailyPictures: 0,
  nextPictureAt: null,
}

export async function publicForumRooms(): Promise<ForumRoomInfo[]> {
  const slugs = Object.keys(FORUM_BOT_PUBLIC_ROOMS)
  const rows = await prisma.forumRoom.findMany({
    where: { slug: { in: slugs } },
  })
  return slugs.flatMap((slug) => {
    const room = publicRoom(slug, rows.find((row) => row.slug === slug) ?? null)
    return room ? [room] : []
  })
}

/** Every forum whose contents this person may read right now. */
export async function readableRoomSlugs(
  auth: AuthGuardResult | null,
): Promise<string[]> {
  const own = await ownForumRooms(auth)
  const mature = auth !== null && viewerShowsMature(auth.user)
  return [
    ...Object.keys(FORUM_BOT_PUBLIC_ROOMS),
    ...own.filter((room) => mature || !room.isMature).map((room) => room.slug),
  ]
}

/** Private forums run on the owner's own computer, so for now only an admin
 * can open one. */
export function canOwnForumRooms(auth: AuthGuardResult): boolean {
  return isOwnSignIn(auth) && userIsAdmin(auth.user)
}

/** Everything lately said in a forum, as its bots see it. */
export async function roomPosts(
  room: ForumRoomInfo,
  now: Date,
): Promise<RoomPost[]> {
  const since = new Date(now.getTime() - READ_DAYS * DAY_MS)
  return room.isPrivate
    ? privateRoomPosts(room, since)
    : publicRoomPosts(room, since)
}

async function privateRoomPosts(
  room: ForumRoomInfo,
  since: Date,
): Promise<RoomPost[]> {
  if (!room.id) return []
  const recent = await prisma.forumRoomPost.findMany({
    where: { roomId: room.id, isActive: true, createdAt: { gte: since } },
    orderBy: { id: 'desc' },
    take: READ_POSTS,
  })
  const missing = missingRoots(
    recent.map((post) => ({ id: post.id, threadId: post.threadId ?? post.id })),
  )
  const posts = missing.length
    ? recent.concat(
        await prisma.forumRoomPost.findMany({
          where: { id: { in: missing }, roomId: room.id, isActive: true },
        }),
      )
    : recent
  const pictures = await prisma.forumRoomPicture.findMany({
    where: {
      roomId: room.id,
      id: { in: posts.flatMap((post) => post.pictureId ?? []) },
    },
    select: { id: true, prompt: true },
  })
  const prompts = new Map(pictures.map(({ id, prompt }) => [id, prompt]))
  return posts.map((post) => ({
    id: post.id,
    threadId: post.threadId ?? post.id,
    parentId: post.parentId,
    botId: post.botId,
    byAgent: false,
    author: post.authorName,
    title: post.title ?? '',
    content: post.content,
    picture: prompts.get(post.pictureId ?? 0) ?? null,
    at: post.createdAt,
  }))
}

function missingRoots(
  posts: ReadonlyArray<{ id: number; threadId: number }>,
): number[] {
  const loaded = new Set(posts.map((post) => post.id))
  return [
    ...new Set(
      posts.flatMap(({ threadId }) => (loaded.has(threadId) ? [] : [threadId])),
    ),
  ]
}

const chatSelect = {
  id: true,
  createdAt: true,
  originId: true,
  previousEntryId: true,
  title: true,
  content: true,
  sender: true,
  botId: true,
  ArtImage: {
    select: {
      promptString: true,
      isPublic: true,
      isMature: true,
      isActive: true,
    },
  },
} satisfies Prisma.ChatSelect

/** Same visibility as a signed-out visitor, without anything flagged. */
async function publicRoomPosts(
  room: ForumRoomInfo,
  since: Date,
): Promise<RoomPost[]> {
  const visible: Prisma.ChatWhereInput[] = [
    await forumReadWhere({ channel: room.slug, includeMature: false }),
    {
      Reactions: {
        none: { comment: { contains: FORUM_FLAG_REACTION_MARKER } },
      },
    },
  ]
  const recent = await prisma.chat.findMany({
    where: { AND: [...visible, { createdAt: { gte: since } }] },
    orderBy: { id: 'desc' },
    take: READ_POSTS,
    select: chatSelect,
  })
  const missing = missingRoots(
    recent.map((post) => ({ id: post.id, threadId: post.originId ?? post.id })),
  )
  const posts = missing.length
    ? recent.concat(
        await prisma.chat.findMany({
          where: { AND: [...visible, { id: { in: missing } }] },
          select: chatSelect,
        }),
      )
    : recent
  const ids = posts.map((post) => post.id)
  const [bots, agents, invitations] = await Promise.all([
    getForumBotAuthorMap(ids),
    getForumAgentAuthorMap(ids),
    prisma.agentAutoPostRun.findMany({
      where: { chatId: { in: ids }, topic: { in: FOR_PEOPLE } },
      select: { chatId: true },
    }),
  ])
  const forPeople = new Set(invitations.map((run) => run.chatId))
  const open = posts.filter((post) => !forPeople.has(post.originId ?? post.id))
  return open.map((post) => {
    const bot = bots.get(post.id)
    const art = post.ArtImage
    return {
      id: post.id,
      threadId: post.originId ?? post.id,
      parentId: post.previousEntryId,
      botId: bot?.botId ?? null,
      byAgent: !bot && (Boolean(post.botId) || agents.has(post.id)),
      author: bot?.name ?? post.sender,
      title: post.title ?? '',
      content: withoutForumBotFooter(post.content),
      picture:
        art?.isPublic && art.isActive && !art.isMature
          ? art.promptString
          : null,
      at: post.createdAt,
    }
  })
}
