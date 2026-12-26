// /server/utils/forumBotStore.ts
//
// Saving and showing the bots people make. Anyone signed in may make one, but
// it runs only once an admin has approved it; an admin's own bot is approved
// as it is saved, and someone else's edit asks again. A bot's place in a
// private forum is shown to that forum's owner and to nobody else, an admin's
// list included.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { effectiveShowMature } from './contentAccess'
import { forumArtModels } from './forumBotArt'
import { forumBotFilmLooks } from './forumBotFilms'
import { refuse } from './forumBotRoute'
import {
  ownForumRooms,
  publicForumRooms,
  type ForumRoomInfo,
} from './forumRooms'
import { resolveRainbowAvatar } from './rainbowDirectory'
import {
  FORUM_BOT_ADMIN_KINDS,
  FORUM_BOT_MAX_PICTURES,
  FORUM_BOTS_PER_ADMIN,
  FORUM_BOTS_PER_PERSON,
  forumBotPictureDemand,
  parseForumBotInput,
  storedForumBotCheckpoints,
  storedForumBotLoras,
  type ForumBotFilm,
  type ForumBotInput,
} from '~/utils/forumBots'

/** Pictures a day a new artist may make on its own turns. */
const OWN_PICTURES = { admin: 12, person: 2 }

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]
type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>
type ScheduleRow = Prisma.ForumBotScheduleGetPayload<Record<string, never>>

export type ForumBotScheduleView = {
  id: number
  room: string
  roomLabel: string
  isPrivate: boolean
  action: string
  everyMinutes: number
  count: number
  /** The maker's own words for this forum; null for anyone else. */
  brief: string | null
  nextRunAt: Date | null
}

export type ForumBotCard = {
  id: number
  kind: string
  name: string
  imageUrl: string | null
  bio: string
  inspirations: string
  style: string
  madeBy: string
  mine: boolean
  enabled: boolean
  approved: boolean
  schedules: ForumBotScheduleView[]
}

/** What its maker, or an admin, also sees. */
export type ForumBotDetail = ForumBotCard & {
  avatarImage: string | null
  loras: Array<{ id: number; strength: number }>
  checkpoints: number[]
  /** Set for a director. */
  film: ForumBotFilm | null
  dailyPictures: number
  /** Pictures a day its own schedules ask for. */
  picturesAsked: number
}

/** Rooms whose schedules this viewer may be told about. */
export async function visibleRooms(
  auth: AuthGuardResult | null,
): Promise<Map<string, ForumRoomInfo>> {
  const rooms = [...(await publicForumRooms()), ...(await ownForumRooms(auth))]
  return new Map(rooms.map((room) => [room.slug, room]))
}

export async function forumBotDetails(
  bots: readonly BotRow[],
  auth: AuthGuardResult | null,
): Promise<ForumBotDetail[]> {
  const [films, rooms, schedules, owners] = await Promise.all([
    forumBotFilmLooks(bots.map((bot) => bot.id)),
    visibleRooms(auth),
    prisma.forumBotSchedule.findMany({
      where: { botId: { in: bots.map((bot) => bot.id) } },
      orderBy: { id: 'asc' },
    }),
    prisma.user.findMany({
      where: { id: { in: [...new Set(bots.map((bot) => bot.userId))] } },
      select: { id: true, username: true },
    }),
  ])
  return bots.map((bot) => {
    const mine = bot.userId === auth?.user.id
    const own = schedules.filter((schedule) => schedule.botId === bot.id)
    return {
      id: bot.id,
      kind: bot.kind,
      name: bot.name,
      imageUrl: resolveRainbowAvatar({ avatarImage: bot.avatarImage }),
      avatarImage: bot.avatarImage,
      bio: bot.bio,
      inspirations: bot.inspirations,
      style: bot.style,
      madeBy:
        owners.find((owner) => owner.id === bot.userId)?.username ?? 'a member',
      mine,
      enabled: bot.enabled,
      approved: bot.approvedAt !== null,
      loras: storedForumBotLoras(bot.loras),
      checkpoints: storedForumBotCheckpoints(bot.checkpoints),
      film: films.get(bot.id) ?? null,
      dailyPictures: bot.dailyPictures,
      picturesAsked: Math.round(forumBotPictureDemand(own)),
      schedules: own.flatMap((schedule) => {
        const room = rooms.get(schedule.room)
        return room
          ? [
              {
                id: schedule.id,
                room: room.slug,
                roomLabel: room.label,
                isPrivate: room.isPrivate,
                action: schedule.action,
                everyMinutes: schedule.everyMinutes,
                count: schedule.count,
                brief: schedule.brief,
                nextRunAt: schedule.nextRunAt,
              },
            ]
          : []
      }),
    }
  })
}

/** What everyone may see of a bot. */
export function forumBotCard(bot: ForumBotDetail): ForumBotCard {
  return {
    id: bot.id,
    kind: bot.kind,
    name: bot.name,
    imageUrl: bot.imageUrl,
    bio: bot.bio,
    inspirations: bot.inspirations,
    style: bot.style,
    madeBy: bot.madeBy,
    mine: bot.mine,
    enabled: bot.enabled,
    approved: bot.approved,
    schedules: bot.schedules
      .filter((schedule) => bot.mine || !schedule.isPrivate)
      .map((schedule) => ({
        ...schedule,
        brief: bot.mine ? schedule.brief : null,
      })),
  }
}

async function checkRooms(
  auth: AuthGuardResult,
  input: ForumBotInput,
): Promise<void> {
  const rooms = await visibleRooms(auth)
  for (const { room: slug } of input.schedules) {
    if (!rooms.has(slug)) refuse(400, 'Choose forums from the list.')
  }
}

async function checkModels(
  auth: AuthGuardResult,
  input: ForumBotInput,
): Promise<void> {
  const videoLoras = input.film?.videoLoras ?? []
  if (!input.loras.length && !input.checkpoints.length && !videoLoras.length) {
    return
  }
  const models = await forumArtModels(artAccess(auth))
  const known = (list: Array<{ id: number }>, id: number) =>
    list.some((model) => model.id === id)
  if (
    input.loras.some(({ id }) => !known(models.loras, id)) ||
    videoLoras.some(({ id }) => !known(models.videoLoras, id))
  ) {
    refuse(400, 'One of those LoRAs can’t be used.')
  }
  if (input.checkpoints.some((id) => !known(models.checkpoints, id))) {
    refuse(400, 'One of those checkpoints can’t be used.')
  }
}

export function artAccess(auth: AuthGuardResult) {
  return {
    userId: auth.user.id,
    isAdmin: userIsAdmin(auth.user),
    showMature: effectiveShowMature(auth.user),
  }
}

export function parsedPictures(value: unknown): number {
  const pictures = Number(value)
  if (
    !Number.isInteger(pictures) ||
    pictures < 0 ||
    pictures > FORUM_BOT_MAX_PICTURES
  ) {
    refuse(
      400,
      `Choose between 0 and ${FORUM_BOT_MAX_PICTURES} pictures a day.`,
    )
  }
  return pictures
}

/** Create a bot, or replace what an existing one is made of. */
export async function saveForumBot(
  auth: AuthGuardResult,
  body: unknown,
  existing: BotRow | null,
): Promise<BotRow> {
  if (auth.user.isRestricted) refuse(403, 'This account can’t make bots.')
  const parsed = parseForumBotInput(body)
  if (!parsed.ok) refuse(400, parsed.reason)
  const input = parsed.value
  if (existing && existing.kind !== input.kind) {
    refuse(400, 'A writer can’t become an artist. Make a new bot instead.')
  }
  if (!userIsAdmin(auth.user) && FORUM_BOT_ADMIN_KINDS.includes(input.kind)) {
    refuse(403, 'Only an admin can make a director for now.')
  }
  await checkRooms(auth, input)
  await checkModels(auth, input)
  const isAdmin = userIsAdmin(auth.user)
  const raw = body as { dailyPictures?: unknown; enabled?: unknown }
  const now = new Date()
  const data = {
    name: input.name,
    avatarImage: input.avatarImage,
    bio: input.bio,
    inspirations: input.inspirations,
    style: input.style,
    loras: JSON.stringify(input.loras),
    checkpoints: JSON.stringify(input.checkpoints),
    approvedAt: isAdmin ? (existing?.approvedAt ?? now) : null,
    ...(typeof raw.enabled === 'boolean' ? { enabled: raw.enabled } : {}),
    ...(isAdmin && raw.dailyPictures !== undefined
      ? { dailyPictures: parsedPictures(raw.dailyPictures) }
      : {}),
  }
  return prisma.$transaction(async (tx) => {
    if (!existing) {
      // Lock the maker's row, so two saves at once can't pass the limit.
      await tx.$queryRaw`SELECT id FROM User WHERE id = ${auth.user.id} FOR UPDATE`
      const most = isAdmin ? FORUM_BOTS_PER_ADMIN : FORUM_BOTS_PER_PERSON
      const have = await tx.forumBot.count({
        where: { userId: auth.user.id, isActive: true },
      })
      if (have >= most) refuse(409, `You can have at most ${most} bots.`)
    }
    const bot = existing
      ? await tx.forumBot.update({ where: { id: existing.id }, data })
      : await tx.forumBot.create({
          data: {
            dailyPictures:
              input.kind === 'ART'
                ? OWN_PICTURES[isAdmin ? 'admin' : 'person']
                : 0,
            ...data,
            userId: auth.user.id,
            kind: input.kind,
          },
        })
    await saveSchedules(tx, bot, input, now)
    if (input.film) {
      const look = {
        shots: input.film.shots,
        music: input.film.music,
        videoLoras: JSON.stringify(input.film.videoLoras),
      }
      await tx.forumBotFilmLook.upsert({
        where: { botId: bot.id },
        create: { botId: bot.id, ...look },
        update: look,
      })
    }
    return bot
  })
}

/** Keep the beat of a job that didn't change; start new ones right away. */
async function saveSchedules(
  tx: Tx,
  bot: BotRow,
  input: ForumBotInput,
  now: Date,
): Promise<void> {
  const before = await tx.forumBotSchedule.findMany({
    where: { botId: bot.id },
  })
  const same = (row: ScheduleRow, wanted: { room: string; action: string }) =>
    row.room === wanted.room && row.action === wanted.action
  await tx.forumBotSchedule.deleteMany({
    where: {
      id: {
        in: before
          .filter((row) => !input.schedules.some((want) => same(row, want)))
          .map((row) => row.id),
      },
    },
  })
  for (const { room, action, everyMinutes, count, brief } of input.schedules) {
    const row = before.find((entry) => same(entry, { room, action }))
    const kept = row?.everyMinutes === everyMinutes ? row.nextRunAt : null
    const data = { everyMinutes, count, brief, nextRunAt: kept ?? now }
    if (row) {
      await tx.forumBotSchedule.update({ where: { id: row.id }, data })
    } else {
      await tx.forumBotSchedule.create({
        data: { ...data, botId: bot.id, room, action },
      })
    }
  }
}

/** Give every job without a next turn one now: the runner clears it when a
 * bot can't work. */
export async function wakeForumBot(botId: number): Promise<void> {
  await prisma.forumBotSchedule.updateMany({
    where: { botId, nextRunAt: null },
    data: { nextRunAt: new Date() },
  })
}

/** Remove a bot. What it said in public stays, under its name. */
export async function removeForumBot(bot: BotRow): Promise<void> {
  await prisma.$transaction([
    prisma.forumBotSchedule.deleteMany({ where: { botId: bot.id } }),
    prisma.forumArtIdea.deleteMany({
      where: { botId: bot.id, status: 'OPEN' },
    }),
    prisma.forumBot.update({
      where: { id: bot.id },
      data: { isActive: false, enabled: false },
    }),
  ])
}

export async function ownForumBot(
  auth: AuthGuardResult,
  id: number,
): Promise<BotRow> {
  const bot = await prisma.forumBot.findFirst({
    where: { id, userId: auth.user.id, isActive: true },
  })
  return bot ?? refuse(404, 'That bot was not found.')
}

export type ForumBotRunView = {
  id: number
  at: Date
  botId: number
  room: string
  action: string
  trigger: string
  outcome: string
  title: string | null
  body: string | null
  prompt: string | null
  detail: string | null
  threadId: number | null
  postId: number | null
}

/** The log of these bots, in the forums the viewer may read. */
export async function forumBotRuns(input: {
  botIds: readonly number[]
  rooms: readonly string[]
  take: number
}): Promise<ForumBotRunView[]> {
  const runs = await prisma.forumBotRun.findMany({
    where: {
      botId: { in: [...input.botIds] },
      room: { in: [...input.rooms] },
    },
    orderBy: { id: 'desc' },
    take: input.take,
  })
  return runs.map((run) => ({
    id: run.id,
    at: run.createdAt,
    botId: run.botId,
    room: run.room,
    action: run.action,
    trigger: run.trigger,
    outcome: run.outcome,
    title: run.title,
    body: run.body,
    prompt: run.prompt,
    detail: run.detail,
    threadId: run.threadId,
    postId: run.postId,
  }))
}
