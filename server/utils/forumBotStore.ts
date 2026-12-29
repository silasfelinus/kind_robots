// /server/utils/forumBotStore.ts
//
// Saving and showing the bots people make. Anyone signed in may make one, but
// it runs only once an admin has approved it; an admin's own bot is approved
// as it is saved, and someone else's edit asks again. A bot's place in a
// private forum is shown to that forum's owner and to nobody else, an admin's
// list included.
//
// WHO MAY SEE A BOT is decided in one place, forumBotsShownTo(): its maker
// always, everyone else once it is shared and approved, and a mature one only
// when they see mature content. Copying goes through the same gate, and so
// does texting one in Serendipity. A character's creative profile also follows
// its character (creativeProfiles.ts).
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { effectiveShowMature, viewerShowsMature } from './contentAccess'
import { notInRestricted } from './restriction'
import { forumArtModels } from './forumBotArt'
import { forumBotFilmLooks } from './forumBotFilms'
import { refuse } from './forumBotRoute'
import {
  ownForumRooms,
  everyForumRoom,
  publicForumRooms,
  type ForumRoomInfo,
} from './forumRooms'
import {
  forumBotCrafts,
  suggestedFilm,
  type StoredCraft,
} from './forumBotCrafts'
import { startingForumBotMind } from './forumBotMinds'
import { suggestForumBotMind, type ForumBotMind } from '~/utils/forumBotMind'
import { forumBotPortraitUrls } from './forumBotPortraits'
import {
  asTheyAre,
  creativeCharacters,
  creativeIdentityOf,
  isLinked,
  mayBringOver,
  withdrawnProfiles,
  type CreativeCharacter,
  type CreativeIdentity,
  type CreativeLink,
} from './creativeProfiles'
import {
  EVERY_FORUM,
  FORUM_BOT_LONG_INTERVALS,
  FORUM_BOT_MAX_PICTURES,
  firstForumBotTurn,
  FORUM_BOT_MAX_ROOMS,
  FORUM_BOTS_PER_ADMIN,
  FORUM_BOTS_PER_PERSON,
  forumBotCraftTwins,
  forumBotPictureDemand,
  forumBotRoomProblem,
  forumRoomJobProblem,
  isForumBotPublicRoom,
  parseForumBotInput,
  storedForumBotCheckpoints,
  storedForumBotLoras,
  type ForumBotAction,
  type ForumBotCraftInput,
  type ForumBotFilm,
  type ForumBotInput,
  type ForumBotScheduleInput,
} from '~/utils/forumBots'

/** Pictures a day a new bot may make on its own turns. */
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

/** One craft as everyone may see it. */
export type ForumBotCraftView = {
  kind: string
  inspirations: string
  style: string
  statement: string
  role: string
  loraCount: number
  /** Filled in to start with; nobody wrote it yet. */
  isSuggested: boolean
}

export type ForumBotCard = {
  id: number
  /** The craft it is known for. Its own fields below belong to that one. */
  kind: string
  /** Everything it can do, the craft it is known for first. */
  crafts: ForumBotCraftView[]
  name: string
  imageUrl: string | null
  bio: string
  inspirations: string
  style: string
  statement: string
  role: string
  education: string
  philosophers: string
  philosophies: string
  isPublic: boolean
  isMature: boolean
  /** How many LoRAs it may use; which ones is its maker's business. */
  loraCount: number
  madeBy: string
  mine: boolean
  enabled: boolean
  approved: boolean
  schedules: ForumBotScheduleView[]
  /** Set when it is a character of Kind Robots. */
  character: CreativeCharacter | null
  /** Whether this viewer can text it on Serendipity's own page. */
  canText: boolean
}

/** What its maker, or an admin, also sees. */
export type ForumBotDetail = Omit<ForumBotCard, 'crafts'> & {
  crafts: Array<
    ForumBotCraftView & Pick<ForumBotCraftInput, 'loras' | 'checkpoints'>
  >
  avatarImage: string | null
  loras: Array<{ id: number; strength: number }>
  checkpoints: number[]
  film: ForumBotFilm
  dailyPictures: number
  /** Pictures a day its own schedules ask for. */
  picturesAsked: number
}

/** Bots this viewer may see, their own included. */
export async function forumBotsShownTo(
  auth: AuthGuardResult | null,
): Promise<Prisma.ForumBotWhereInput> {
  const shared: Prisma.ForumBotWhereInput = {
    isPublic: true,
    approvedAt: { not: null },
    ...(auth && viewerShowsMature(auth.user) ? {} : { isMature: false }),
    ...(await notInRestricted('userId')),
    AND: [await withdrawnProfiles()],
  }
  return {
    isActive: true,
    OR: auth ? [{ userId: auth.user.id }, shared] : [shared],
  }
}

/** Rooms whose schedules this viewer may be told about. */
export async function visibleRooms(
  auth: AuthGuardResult | null,
): Promise<Map<string, ForumRoomInfo>> {
  const rooms = [
    everyForumRoom,
    ...(await publicForumRooms()),
    ...(await ownForumRooms(auth)),
  ]
  return new Map(rooms.map((room) => [room.slug, room]))
}

export async function forumBotDetails(
  rows: readonly BotRow[],
  auth: AuthGuardResult | null,
): Promise<ForumBotDetail[]> {
  const bots = await asTheyAre(rows)
  const linked = bots.filter(isLinked)
  const [crafts, characters, portraits, films, rooms, schedules, owners] =
    await Promise.all([
      forumBotCrafts(bots),
      creativeCharacters(linked),
      forumBotPortraitUrls(bots),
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
  // Serendipity's page is for admins, so nobody else gets a link to it.
  const texts = auth !== null && userIsAdmin(auth.user)
  return bots.map((bot) => {
    const mine = bot.userId === auth?.user.id
    const own = schedules.filter((schedule) => schedule.botId === bot.id)
    return {
      id: bot.id,
      kind: bot.kind,
      crafts: (crafts.get(bot.id) ?? []).map(craftView),
      name: bot.name,
      imageUrl: portraits.get(bot.id) ?? null,
      avatarImage: bot.avatarImage,
      bio: bot.bio,
      inspirations: bot.inspirations,
      style: bot.style,
      statement: bot.statement,
      role: bot.role,
      education: bot.education ?? '',
      philosophers: bot.philosophers ?? '',
      philosophies: bot.philosophies ?? '',
      isPublic: bot.isPublic,
      isMature: bot.isMature,
      loraCount: storedForumBotLoras(bot.loras).length,
      madeBy:
        owners.find((owner) => owner.id === bot.userId)?.username ?? 'a member',
      mine,
      enabled: bot.enabled,
      approved: bot.approvedAt !== null,
      loras: storedForumBotLoras(bot.loras),
      checkpoints: storedForumBotCheckpoints(bot.checkpoints),
      film: films.get(bot.id) ?? { ...suggestedFilm(bot.name), videoLoras: [] },
      character: characters.get(bot.id) ?? null,
      canText:
        texts && (!bot.isMature || viewerShowsMature(auth?.user ?? null)),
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

function craftView(craft: StoredCraft) {
  const loras = storedForumBotLoras(craft.loras)
  return {
    ...craft,
    loras,
    checkpoints: storedForumBotCheckpoints(craft.checkpoints),
    loraCount: loras.length,
  }
}

/** What everyone may see of a bot. */
export function forumBotCard(bot: ForumBotDetail): ForumBotCard {
  return {
    id: bot.id,
    kind: bot.kind,
    crafts: bot.crafts.map(
      ({ loras: _loras, checkpoints: _checkpoints, ...craft }) => craft,
    ),
    name: bot.name,
    imageUrl: bot.imageUrl,
    bio: bot.bio,
    inspirations: bot.inspirations,
    style: bot.style,
    statement: bot.statement,
    role: bot.role,
    education: bot.education,
    philosophers: bot.philosophers,
    philosophies: bot.philosophies,
    isPublic: bot.isPublic,
    isMature: bot.isMature,
    loraCount: bot.loraCount,
    madeBy: bot.madeBy,
    mine: bot.mine,
    enabled: bot.enabled,
    approved: bot.approved,
    character: bot.character,
    canText: bot.canText,
    schedules: bot.schedules
      .filter((schedule) => bot.mine || !schedule.isPrivate)
      .map((schedule) => ({
        ...schedule,
        brief: bot.mine ? schedule.brief : null,
      })),
  }
}

function checkJob(
  room: ForumRoomInfo | undefined,
  action: ForumBotAction,
): void {
  if (!room) refuse(400, 'Choose forums from the list.')
  const problem = forumRoomJobProblem(room, action)
  if (problem) refuse(400, problem)
}

async function checkRooms(
  auth: AuthGuardResult,
  input: ForumBotInput,
): Promise<void> {
  const rooms = await visibleRooms(auth)
  for (const { room: slug, action } of input.schedules) {
    checkJob(rooms.get(slug), action)
  }
}

async function checkModels(
  auth: AuthGuardResult,
  input: ForumBotInput,
): Promise<void> {
  const videoLoras = input.film?.videoLoras ?? []
  const loras = [input, ...input.crafts].flatMap((craft) => craft.loras)
  const checkpoints = [input, ...input.crafts].flatMap(
    (craft) => craft.checkpoints,
  )
  if (!loras.length && !checkpoints.length && !videoLoras.length) return
  const models = await forumArtModels(artAccess(auth))
  const known = (list: Array<{ id: number }>, id: number) =>
    list.some((model) => model.id === id)
  if (
    loras.some(({ id }) => !known(models.loras, id)) ||
    videoLoras.some(({ id }) => !known(models.videoLoras, id))
  ) {
    refuse(400, 'One of those LoRAs can’t be used.')
  }
  if (checkpoints.some((id) => !known(models.checkpoints, id))) {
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
  sent: unknown,
  existing: BotRow | null,
  /** The character a new creative profile belongs to. */
  newLink: CreativeLink | null = null,
): Promise<BotRow> {
  if (auth.user.isRestricted) refuse(403, 'This account can’t make characters.')
  const link = existing ?? newLink
  const character = link && isLinked(link) ? await activeCharacter(link) : null
  const body = character ? asCharacter(character, sent) : sent
  const parsed = parseForumBotInput(body)
  if (!parsed.ok) refuse(400, parsed.reason)
  const input = parsed.value
  if (existing && existing.kind !== input.kind) {
    refuse(
      400,
      'What a character is known for stays. They can do the rest as well.',
    )
  }
  if (input.isMature && !effectiveShowMature(auth.user)) {
    refuse(
      403,
      'Turn mature content on in your Kind Robots settings to make a mature character.',
    )
  }
  await checkRooms(auth, input)
  await checkModels(auth, input)
  if (existing) await checkCrafts(existing, input)
  const isAdmin = userIsAdmin(auth.user)
  const raw = body as { dailyPictures?: unknown; enabled?: unknown }
  const now = new Date()
  const mind = character?.link.characterId
    ? characterMind(auth, character, input)
    : null
  const data = {
    name: input.name,
    avatarImage: input.avatarImage,
    bio: input.bio,
    inspirations: input.inspirations,
    style: input.style,
    statement: input.statement,
    role: input.role,
    ...(mind ?? mindToSave(input, existing)),
    isPublic: input.isPublic,
    isMature: input.isMature,
    loras: JSON.stringify(input.loras),
    checkpoints: JSON.stringify(input.checkpoints),
    approvedAt: isAdmin ? (existing?.approvedAt ?? now) : null,
    ...(typeof raw.enabled === 'boolean' ? { enabled: raw.enabled } : {}),
    ...(isAdmin && raw.dailyPictures !== undefined
      ? { dailyPictures: parsedPictures(raw.dailyPictures) }
      : {}),
  }
  return prisma.$transaction(async (tx) => {
    if (character && mind && mayBringOver(auth, character)) {
      await saveCharacterMind(tx, character, mind)
    }
    if (!existing) {
      await makeRoomForBots(tx, auth.user.id, isAdmin, 1)
      if (newLink) await refuseSecondBot(tx, auth, newLink)
    }
    const bot = existing
      ? await tx.forumBot.update({ where: { id: existing.id }, data })
      : await tx.forumBot.create({
          data: {
            dailyPictures: OWN_PICTURES[isAdmin ? 'admin' : 'person'],
            ...data,
            userId: auth.user.id,
            kind: input.kind,
            chatBotId: newLink?.chatBotId ?? null,
            characterId: newLink?.characterId ?? null,
          },
        })
    await saveSchedules(tx, bot, input, now)
    for (const { kind, loras, checkpoints, ...words } of input.crafts) {
      const craft = {
        ...words,
        loras: JSON.stringify(loras),
        checkpoints: JSON.stringify(checkpoints),
      }
      await tx.forumBotCraft.upsert({
        where: { botId_kind: { botId: bot.id, kind } },
        create: { ...craft, botId: bot.id, kind },
        update: craft,
      })
    }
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

/** What a save can't know about the crafts it left out: that their influences
 * stay apart from the new ones. */
async function checkCrafts(bot: BotRow, input: ForumBotInput): Promise<void> {
  const have = (await forumBotCrafts([bot])).get(bot.id) ?? []
  const sent = [input, ...input.crafts]
  const twins = forumBotCraftTwins([
    ...have.filter(
      (craft) =>
        !craft.isSuggested && !sent.some(({ kind }) => kind === craft.kind),
    ),
    ...sent,
  ])
  if (twins) refuse(400, twins)
}

/** What was sent, and for a new bot whose maker sent nothing, one that suits
 * its life. */
function mindToSave(input: ForumBotInput, existing: BotRow | null) {
  const sent = Object.fromEntries(
    Object.entries(input.mind).filter(([, text]) => text !== null),
  )
  return existing || Object.keys(sent).length
    ? sent
    : startingForumBotMind(input)
}

async function activeCharacter(link: CreativeLink): Promise<CreativeIdentity> {
  const character = await creativeIdentityOf(link)
  if (!character?.isActive) refuse(404, 'That character was not found.')
  return character
}

/** What was sent for a character of Kind Robots, with the parts it decides
 * itself: who it is, and that it is no less private or mature. */
function asCharacter(character: CreativeIdentity, sent: unknown) {
  const body = (sent ?? {}) as Record<string, unknown>
  return {
    ...body,
    name: character.name,
    avatarImage: character.avatarImage,
    isPublic: character.isPublic && body.isPublic === true,
    isMature: character.isMature || body.isMature === true,
  }
}

/** What a character believes after this save. Its own page and this one show
 * the same, so whoever may not change the Character changes nothing here. */
function characterMind(
  auth: AuthGuardResult,
  character: CreativeIdentity,
  input: ForumBotInput,
): ForumBotMind {
  const before = character.mind ?? suggestForumBotMind(character)
  if (!mayBringOver(auth, character)) return before
  return {
    education: input.mind.education ?? before.education,
    philosophers: input.mind.philosophers ?? before.philosophers,
    philosophies: input.mind.philosophies ?? before.philosophies,
  }
}

async function saveCharacterMind(
  tx: Tx,
  { link, mind }: CreativeIdentity,
  { education, philosophers, philosophies }: ForumBotMind,
): Promise<void> {
  if (
    mind?.education === education &&
    mind?.philosophers === philosophers &&
    mind?.philosophies === philosophies
  ) {
    return
  }
  await tx.character.update({
    where: { id: link.characterId! },
    data: { education, philosophers, philosophies },
  })
}

async function refuseSecondBot(
  tx: Tx,
  auth: AuthGuardResult,
  link: CreativeLink,
): Promise<void> {
  const have = await tx.forumBot.count({
    where: {
      userId: auth.user.id,
      chatBotId: link.chatBotId,
      characterId: link.characterId,
      isActive: true,
    },
  })
  if (have) refuse(409, 'They are on Rainbow Butterflies already.')
}

/** Lock the maker's row, so two saves at once can't pass the limit. */
async function makeRoomForBots(
  tx: Tx,
  userId: number,
  isAdmin: boolean,
  more: number,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`
  const most = isAdmin ? FORUM_BOTS_PER_ADMIN : FORUM_BOTS_PER_PERSON
  const have = await tx.forumBot.count({ where: { userId, isActive: true } })
  if (have + more > most) {
    refuse(
      409,
      `You can have at most ${most} characters, and you have ${have}.`,
    )
  }
}

/** Make private copies of bots this person may see, for them to change. A
 * copy has no jobs yet, and keeps only the models its new maker may use. */
export async function copyForumBots(
  auth: AuthGuardResult,
  ids: readonly number[],
): Promise<BotRow[]> {
  if (auth.user.isRestricted) refuse(403, 'This account can’t make characters.')
  const found = await prisma.forumBot.findMany({
    where: { AND: [{ id: { in: [...ids] } }, await forumBotsShownTo(auth)] },
    orderBy: { id: 'asc' },
  })
  if (found.length !== ids.length) refuse(404, 'That character was not found.')
  const access = artAccess(auth)
  const [models, films, crafts] = await Promise.all([
    forumArtModels(access),
    forumBotFilmLooks(ids),
    forumBotCrafts(found),
  ])
  const usable = (list: Array<{ id: number }>) => {
    const known = new Set(list.map((model) => model.id))
    return (id: number) => known.has(id)
  }
  const loraOk = usable(models.loras)
  const checkpointOk = usable(models.checkpoints)
  const videoLoraOk = usable(models.videoLoras)
  const usableModels = (craft: Pick<StoredCraft, 'loras' | 'checkpoints'>) => ({
    loras: JSON.stringify(
      storedForumBotLoras(craft.loras).filter(({ id }) => loraOk(id)),
    ),
    checkpoints: JSON.stringify(
      storedForumBotCheckpoints(craft.checkpoints).filter(checkpointOk),
    ),
  })
  const isAdmin = access.isAdmin
  return prisma.$transaction(async (tx) => {
    await makeRoomForBots(tx, auth.user.id, isAdmin, found.length)
    const copies: BotRow[] = []
    for (const bot of found) {
      const copy = await tx.forumBot.create({
        data: {
          userId: auth.user.id,
          kind: bot.kind,
          name: bot.name,
          avatarImage: bot.avatarImage,
          bio: bot.bio,
          inspirations: bot.inspirations,
          style: bot.style,
          statement: bot.statement,
          role: bot.role,
          education: bot.education,
          philosophers: bot.philosophers,
          philosophies: bot.philosophies,
          isPublic: false,
          isMature: bot.isMature,
          ...usableModels(bot),
          dailyPictures: OWN_PICTURES[isAdmin ? 'admin' : 'person'],
          enabled: true,
          approvedAt: isAdmin ? new Date() : null,
        },
      })
      await tx.forumBotCraft.createMany({
        data: (crafts.get(bot.id) ?? [])
          .filter((craft) => craft.kind !== bot.kind)
          .map(({ isSuggested: _suggested, ...craft }) => ({
            ...craft,
            ...usableModels(craft),
            botId: copy.id,
          })),
      })
      const film = films.get(bot.id)
      if (film) {
        await tx.forumBotFilmLook.create({
          data: {
            botId: copy.id,
            shots: film.shots,
            music: film.music,
            videoLoras: JSON.stringify(
              film.videoLoras.filter(({ id }) => videoLoraOk(id)),
            ),
          },
        })
      }
      copies.push(copy)
    }
    return copies
  })
}

export type ForumBotJobResult = {
  changed: number
  skipped: Array<{ name: string; reason: string }>
}

/** Give several of one's own bots the same job. Their first turns are spread
 * over one round, so they don't all want the home computer at once. */
export async function giveForumBotsJob(
  auth: AuthGuardResult,
  ids: readonly number[],
  job: ForumBotScheduleInput,
  /** Take the place of the same job in other public forums. */
  replace = false,
): Promise<ForumBotJobResult> {
  checkJob((await visibleRooms(auth)).get(job.room), job.action)
  const bots = await ownForumBots(auth, ids)
  const isAdmin = userIsAdmin(auth.user)
  const skipped: ForumBotJobResult['skipped'] = []
  const able = bots.filter((bot) => {
    const reason = forumBotRoomProblem(bot, job.room)
    if (reason) skipped.push({ name: bot.name, reason })
    return !reason
  })
  const busy = await prisma.forumBotSchedule.findMany({
    where: { botId: { in: able.map((bot) => bot.id) } },
    select: { id: true, botId: true, room: true, action: true },
  })
  const replaced = replace
    ? busy.filter(
        (row) =>
          row.action === job.action &&
          row.room !== job.room &&
          (row.room === EVERY_FORUM || isForumBotPublicRoom(row.room)),
      )
    : []
  const ready = able.filter((bot) => {
    const rooms = new Set(
      busy
        .filter((row) => row.botId === bot.id && !replaced.includes(row))
        .map((row) => row.room),
    )
    if (rooms.add(job.room).size <= FORUM_BOT_MAX_ROOMS) return true
    skipped.push({
      name: bot.name,
      reason: `It already works in ${FORUM_BOT_MAX_ROOMS} forums.`,
    })
    return false
  })
  const now = new Date()
  const { room, action, everyMinutes, count, brief } = job
  const giving = new Set(ready.map((bot) => bot.id))
  const gone = replaced.filter((row) => giving.has(row.botId))
  await prisma.$transaction([
    prisma.forumBotSchedule.deleteMany({
      where: { id: { in: gone.map((row) => row.id) } },
    }),
    ...ready.flatMap((bot, index) => {
      const data = {
        everyMinutes,
        count,
        brief,
        nextRunAt: firstForumBotTurn(now, everyMinutes, index, ready.length),
        beatAt: null,
        calledTo: null,
      }
      return [
        prisma.forumBotSchedule.upsert({
          where: { botId_room_action: { botId: bot.id, room, action } },
          create: { ...data, botId: bot.id, room, action },
          update: data,
        }),
        prisma.forumBot.update({
          where: { id: bot.id },
          data: { enabled: true, ...(isAdmin ? {} : { approvedAt: null }) },
        }),
      ]
    }),
  ])
  return { changed: ready.length, skipped }
}

/** Take every job away from several of one's own bots. */
export async function restForumBots(
  auth: AuthGuardResult,
  ids: readonly number[],
): Promise<ForumBotJobResult> {
  const bots = await ownForumBots(auth, ids)
  await prisma.forumBotSchedule.deleteMany({
    where: { botId: { in: bots.map((bot) => bot.id) } },
  })
  return { changed: bots.length, skipped: [] }
}

/** Keep an unchanged job on its existing beat. */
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
    const data = {
      everyMinutes,
      count,
      brief,
      nextRunAt: kept ?? firstForumBotTurn(now, everyMinutes),
      ...(kept ? {} : { beatAt: null, calledTo: null }),
    }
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
  const now = new Date()
  await prisma.$transaction([
    prisma.forumBotSchedule.updateMany({
      where: {
        botId,
        nextRunAt: null,
        everyMinutes: { notIn: [...FORUM_BOT_LONG_INTERVALS] },
      },
      data: { nextRunAt: now },
    }),
    ...FORUM_BOT_LONG_INTERVALS.map((everyMinutes) =>
      prisma.forumBotSchedule.updateMany({
        where: { botId, nextRunAt: null, everyMinutes },
        data: { nextRunAt: firstForumBotTurn(now, everyMinutes) },
      }),
    ),
  ])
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
  return bot ?? refuse(404, 'That character was not found.')
}

async function ownForumBots(
  auth: AuthGuardResult,
  ids: readonly number[],
): Promise<BotRow[]> {
  const bots = await prisma.forumBot.findMany({
    where: { id: { in: [...ids] }, userId: auth.user.id, isActive: true },
    orderBy: { id: 'asc' },
  })
  if (bots.length !== ids.length) refuse(404, 'That character was not found.')
  return bots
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
