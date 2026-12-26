// /server/utils/forumRoomStore.ts
//
// Making, changing and removing forums, and what the owner writes in one.
import { randomBytes } from 'node:crypto'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { effectiveShowMature } from './contentAccess'
import { refuse } from './forumBotRoute'
import { canOwnForumRooms, type ForumRoomInfo } from './forumRooms'
import { FORUM_ROOMS_PER_OWNER } from '~/utils/forumBots'
import { forumAdultProblem } from '~/utils/forumAdultCheck'

export const ROOM_MAX_PICTURES = 48
const DAY_MS = 86_400_000

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

export type ForumRoomView = {
  slug: string
  label: string
  description: string
  isPrivate: boolean
  isMature: boolean
  /** Pictures a day made from the voted ideas. */
  dailyPictures: number
  /** How many of them were started in the last day. */
  picturesToday: number
}

export async function forumRoomViews(
  rooms: readonly ForumRoomInfo[],
): Promise<ForumRoomView[]> {
  const used = await prisma.forumBotRun.groupBy({
    by: ['room'],
    where: {
      room: { in: rooms.map((room) => room.slug) },
      trigger: 'POOL',
      outcome: { in: ['DRAWING', 'PUBLISHING', 'POSTED'] },
      createdAt: { gte: new Date(Date.now() - DAY_MS) },
    },
    _count: { _all: true },
  })
  return rooms.map((room) => ({
    slug: room.slug,
    label: room.label,
    description: room.description,
    isPrivate: room.isPrivate,
    isMature: room.isMature,
    dailyPictures: room.dailyPictures,
    picturesToday: used.find((row) => row.room === room.slug)?._count._all ?? 0,
  }))
}

function text(value: unknown, label: string, least: number, most: number) {
  const clean =
    typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : ''
  if (clean.length < least) refuse(400, `${label} is too short.`)
  if (clean.length > most) {
    refuse(400, `${label} can be at most ${most} characters.`)
  }
  return clean
}

export function roomPictures(value: unknown): number {
  const pictures = Number(value)
  if (
    !Number.isInteger(pictures) ||
    pictures < 0 ||
    pictures > ROOM_MAX_PICTURES
  ) {
    refuse(400, `Choose between 0 and ${ROOM_MAX_PICTURES} pictures a day.`)
  }
  return pictures
}

type RoomBody = {
  label?: unknown
  description?: unknown
  isMature?: unknown
  dailyPictures?: unknown
}

export async function createForumRoom(
  auth: AuthGuardResult,
  body: RoomBody | undefined,
): Promise<ForumRoomInfo> {
  if (!canOwnForumRooms(auth)) {
    refuse(403, 'Private forums aren’t open to everyone yet.')
  }
  const isMature = body?.isMature === true
  if (isMature && !effectiveShowMature(auth.user)) {
    refuse(
      403,
      'Turn mature content on in your Kind Robots settings before you make a mature forum.',
    )
  }
  const have = await prisma.forumRoom.count({
    where: { userId: auth.user.id, isActive: true },
  })
  if (have >= FORUM_ROOMS_PER_OWNER) {
    refuse(409, `You can have at most ${FORUM_ROOMS_PER_OWNER} private forums.`)
  }
  return prisma.forumRoom.create({
    data: {
      // The address says nothing about what the forum is for.
      slug: `p-${randomBytes(9).toString('hex')}`,
      label: text(body?.label, 'The name', 2, 60),
      description: text(body?.description, 'The description', 0, 300),
      userId: auth.user.id,
      isPrivate: true,
      isMature,
      ...(body?.dailyPictures === undefined
        ? {}
        : { dailyPictures: roomPictures(body.dailyPictures) }),
    },
  })
}

/** A private forum's owner changes it. Whether it is mature is fixed: what is
 * already in it was made under that rule. */
export async function changeForumRoom(
  room: ForumRoomInfo,
  body: RoomBody | undefined,
): Promise<ForumRoomInfo> {
  if (!room.isPrivate || !room.id) refuse(404, 'That forum was not found.')
  return prisma.forumRoom.update({
    where: { id: room.id },
    data: {
      ...(body?.label === undefined
        ? {}
        : { label: text(body.label, 'The name', 2, 60) }),
      ...(body?.description === undefined
        ? {}
        : { description: text(body.description, 'The description', 0, 300) }),
      ...(body?.dailyPictures === undefined
        ? {}
        : {
            dailyPictures: roomPictures(body.dailyPictures),
            nextPictureAt: null,
          }),
    },
  })
}

/** Erase private forums and everything in them. */
export async function eraseForumRooms(
  tx: Tx,
  rooms: ReadonlyArray<{ id: number; slug: string }>,
): Promise<void> {
  const ids = rooms.map((room) => room.id)
  const slugs = rooms.map((room) => room.slug)
  const ideas = await tx.forumArtIdea.findMany({
    where: { room: { in: slugs } },
    select: { id: true },
  })
  await tx.forumArtIdeaVote.deleteMany({
    where: { ideaId: { in: ideas.map((idea) => idea.id) } },
  })
  await tx.forumArtIdea.deleteMany({ where: { room: { in: slugs } } })
  await tx.forumBotSchedule.deleteMany({ where: { room: { in: slugs } } })
  await tx.forumBotRun.deleteMany({ where: { room: { in: slugs } } })
  await tx.forumRoomPost.deleteMany({ where: { roomId: { in: ids } } })
  await tx.forumRoomPicture.deleteMany({ where: { roomId: { in: ids } } })
  await tx.forumRoom.deleteMany({ where: { id: { in: ids } } })
}

export async function eraseForumRoom(room: ForumRoomInfo): Promise<void> {
  if (!room.isPrivate || !room.id) refuse(404, 'That forum was not found.')
  const target = { id: room.id, slug: room.slug }
  await prisma.$transaction((tx) => eraseForumRooms(tx, [target]))
}

/** The owner writes a thread or a reply in a private forum. */
export async function writeRoomPost(
  room: ForumRoomInfo,
  auth: AuthGuardResult,
  body: { title?: unknown; content?: unknown; parentId?: unknown } | undefined,
): Promise<{ id: number; threadId: number }> {
  if (!room.isPrivate || !room.id) refuse(404, 'That forum was not found.')
  const content = text(body?.content, 'The post', 1, 10_000)
  const parent = body?.parentId
    ? await prisma.forumRoomPost.findFirst({
        where: { id: Number(body.parentId), roomId: room.id, isActive: true },
      })
    : null
  if (body?.parentId && !parent) refuse(404, 'That post is gone.')
  const title = parent ? null : text(body?.title, 'The title', 1, 200)
  if (room.isMature) {
    const problem = forumAdultProblem(`${title ?? ''}\n${content}`)
    if (problem) refuse(400, problem)
  }
  const threadId = parent ? (parent.threadId ?? parent.id) : null
  const post = await prisma.forumRoomPost.create({
    data: {
      roomId: room.id,
      threadId,
      parentId: parent?.id ?? null,
      userId: auth.user.id,
      authorName: auth.user.username,
      title,
      content,
    },
    select: { id: true },
  })
  return { id: post.id, threadId: threadId ?? post.id }
}

/** Erase one post of a private forum; its opening post takes the thread. */
export async function eraseRoomPost(
  room: ForumRoomInfo,
  postId: number,
): Promise<void> {
  if (!room.isPrivate || !room.id) refuse(404, 'That forum was not found.')
  const roomId = room.id
  await prisma.$transaction(async (tx) => {
    const post = await tx.forumRoomPost.findFirst({
      where: { id: postId, roomId },
    })
    if (!post) refuse(404, 'That post is gone.')
    const posts = post.threadId
      ? [post]
      : [
          post,
          ...(await tx.forumRoomPost.findMany({
            where: { threadId: post.id, roomId },
          })),
        ]
    const ids = posts.map((entry) => entry.id)
    if (post.threadId) {
      // Answers to it now answer what it answered.
      await tx.forumRoomPost.updateMany({
        where: { parentId: post.id, roomId },
        data: { parentId: post.parentId },
      })
    }
    await tx.forumRoomPicture.deleteMany({
      where: { roomId, id: { in: posts.flatMap((p) => p.pictureId ?? []) } },
    })
    await tx.forumBotRun.updateMany({
      where: { room: room.slug, postId: { in: ids } },
      data: { title: null, body: null, prompt: null, sources: null },
    })
    await tx.forumRoomPost.deleteMany({ where: { id: { in: ids } } })
  })
}
