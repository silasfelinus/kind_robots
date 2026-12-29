// /server/utils/forumBotPresets.ts
//
// Makes the ready-made bots of utils/forumBotPresets on the site owner's
// account, and has their portraits drawn through his own art queue.
//
// Safe to run any number of times. A preset is made once: its ForumBotPreset
// row outlives the bot, so an edited bot is never touched and a removed one
// never comes back. A portrait is set only on a bot that still has none.
import prisma from './prisma'
import { startingForumBotMind } from './forumBotMinds'
import { userIsAdmin } from './authUser'
import { enqueueArtForUser } from './artEnqueueForUser'
import { forumArtModels } from './forumBotArt'
import { parseForumBotInput, type ForumBotInput } from '~/utils/forumBots'
import { suggestForumBotLook } from '~/utils/forumBotLooks'
import { FORUM_BOT_PRESETS, type ForumBotPreset } from '~/utils/forumBotPresets'
import { FORUM_BOT_PRESET_CRAFTS } from '~/utils/forumBotPresets/crafts'

const SITE_OWNER = 1
/** Pictures a day an artist may make on its own turns, once it has any. */
const OWN_PICTURES = 12
const PORTRAIT_TRIES = 3
/** Ahead of the ordinary backlog, behind the films. */
const PORTRAIT_PRIORITY = 105
const PORTRAITS_AT_ONCE = 60
const TEND_EVERY_MS = 10 * 60_000

type Models = Awaited<ReturnType<typeof forumArtModels>>

function presetInput(preset: ForumBotPreset, models: Models): ForumBotInput {
  const mature = preset.isMature === true
  const look =
    preset.kind === 'TEXT'
      ? { loras: [], checkpoints: [] }
      : suggestForumBotLook(preset, models, mature)
  const parsed = parseForumBotInput({
    ...preset,
    ...look,
    isPublic: !mature,
    schedules: [],
  })
  if (!parsed.ok) throw new Error(`${preset.key}: ${parsed.reason}`)
  return parsed.value
}

/** Make the presets that were never made. Returns how many were new. */
export async function plantForumBotPresets(): Promise<number> {
  const made = new Set(
    (await prisma.forumBotPreset.findMany({ select: { key: true } })).map(
      (row) => row.key,
    ),
  )
  const missing = FORUM_BOT_PRESETS.filter((preset) => !made.has(preset.key))
  if (!missing.length) return 0
  const owner = await prisma.user.findUnique({
    where: { id: SITE_OWNER },
    include: { UserRoles: { select: { role: true } } },
  })
  if (!owner?.isActive || !userIsAdmin(owner)) return 0
  const models = await forumArtModels({
    userId: owner.id,
    isAdmin: true,
    showMature: true,
  })
  let planted = 0
  for (const preset of missing) {
    const input = presetInput(preset, models)
    const {
      film,
      mind: _unasked,
      crafts: _later,
      schedules: _none,
      loras,
      checkpoints,
      ...bot
    } = input
    try {
      await prisma.$transaction(async (tx) => {
        const { id } = await tx.forumBot.create({
          data: {
            ...bot,
            ...startingForumBotMind(bot, preset.key),
            userId: owner.id,
            loras: JSON.stringify(loras),
            checkpoints: JSON.stringify(checkpoints),
            dailyPictures: OWN_PICTURES,
            enabled: true,
            approvedAt: new Date(),
          },
          select: { id: true },
        })
        if (film) {
          await tx.forumBotFilmLook.create({
            data: {
              botId: id,
              shots: film.shots,
              music: film.music,
              videoLoras: JSON.stringify(film.videoLoras),
            },
          })
        }
        // The key is unique: a second server making the same bot rolls back.
        await tx.forumBotPreset.create({ data: { key: preset.key, botId: id } })
      })
      planted += 1
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code !== 'P2002') throw error
    }
  }
  return planted
}

/** Give the ready-made bots the two crafts they are not known for, with LoRAs
 * out of the owner's library. Only what is missing is made, so whatever was
 * changed since stays. Returns how many were new. */
export async function plantForumBotPresetCrafts(): Promise<number> {
  const rows = await prisma.forumBotPreset.findMany({
    select: { key: true, botId: true },
  })
  const botId = { in: rows.map((row) => row.botId) }
  const [bots, have, films] = await Promise.all([
    prisma.forumBot.findMany({
      where: { id: botId, isActive: true, userId: SITE_OWNER },
      select: { id: true, isMature: true },
    }),
    prisma.forumBotCraft.findMany({
      where: { botId },
      select: { botId: true, kind: true },
    }),
    prisma.forumBotFilmLook.findMany({
      where: { botId },
      select: { botId: true },
    }),
  ])
  const missing = bots.flatMap(({ id, isMature }) => {
    const key = rows.find((row) => row.botId === id)!.key
    return Object.entries(FORUM_BOT_PRESET_CRAFTS[key] ?? {})
      .filter(
        ([kind]) => !have.some((row) => row.botId === id && row.kind === kind),
      )
      .map(([kind, craft]) => ({ id, isMature, kind, craft }))
  })
  if (!missing.length) return 0
  const models = await forumArtModels({
    userId: SITE_OWNER,
    isAdmin: true,
    showMature: true,
  })
  const { count } = await prisma.forumBotCraft.createMany({
    data: missing.map(({ id, isMature, kind, craft }) => {
      const look =
        kind === 'TEXT'
          ? { loras: [], checkpoints: [] }
          : suggestForumBotLook(craft, models, isMature)
      return {
        botId: id,
        kind,
        inspirations: craft.inspirations,
        style: craft.style,
        role: craft.role ?? '',
        loras: JSON.stringify(look.loras),
        checkpoints: JSON.stringify(look.checkpoints),
      }
    }),
    skipDuplicates: true,
  })
  await prisma.forumBotFilmLook.createMany({
    data: missing.flatMap(({ id, craft }) =>
      craft.film && !films.some((film) => film.botId === id)
        ? [{ botId: id, ...craft.film, videoLoras: '[]' }]
        : [],
    ),
    skipDuplicates: true,
  })
  return count
}

let tending: Promise<void> | null = null

/** Take in the portrait of one finished ArtJob, or without an id queue every
 * portrait still missing. Never throws. */
export function tendForumBotPortraits(artJobId?: number): Promise<void> {
  if (artJobId) return tendPortraits(artJobId)
  // One round at a time, so no portrait is queued twice.
  tending ??= tendPortraits().finally(() => {
    tending = null
  })
  return tending
}

async function tendPortraits(artJobId?: number): Promise<void> {
  try {
    const rows = await prisma.forumBotPreset.findMany({
      where: {
        avatarDone: false,
        ...(artJobId ? { avatarJobId: artJobId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: PORTRAITS_AT_ONCE,
    })
    for (const row of rows) await tendPortrait(row)
  } catch (error) {
    console.warn('[forum-bots] portraits:', error)
  }
}

async function tendPortrait(row: {
  key: string
  botId: number
  avatarJobId: number | null
  avatarTries: number
}): Promise<void> {
  const settle = (data: {
    avatarDone?: boolean
    avatarJobId?: number | null
    avatarTries?: number
  }) =>
    prisma.forumBotPreset.updateMany({
      where: { key: row.key, avatarJobId: row.avatarJobId, avatarDone: false },
      data,
    })
  const bot = await prisma.forumBot.findUnique({ where: { id: row.botId } })
  const preset = FORUM_BOT_PRESETS.find((entry) => entry.key === row.key)
  if (!bot?.isActive || bot.avatarImage || !preset) {
    await settle({ avatarDone: true })
    return
  }
  if (row.avatarJobId) {
    const job = await prisma.artJob.findUnique({
      where: { id: row.avatarJobId },
      select: { status: true, artImageId: true },
    })
    if (job?.status === 'PENDING' || job?.status === 'RUNNING') return
    const image = job?.artImageId
      ? await prisma.artImage.findUnique({
          where: { id: job.artImageId },
          select: { id: true, imagePath: true },
        })
      : null
    if (!image) return void (await settle({ avatarJobId: null }))
    await prisma.forumBot.updateMany({
      where: { id: bot.id, avatarImage: null },
      data: {
        avatarImage: image.imagePath || `/api/art/images/${image.id}/file`,
      },
    })
    await settle({ avatarDone: true })
    return
  }
  if (row.avatarTries >= PORTRAIT_TRIES) return
  await settle({ avatarTries: row.avatarTries + 1 })
  const { jobId } = await enqueueArtForUser(bot.userId, {
    engine: 'krea2',
    promptString: preset.avatar,
    width: 1024,
    height: 1024,
    isPublic: bot.isPublic,
    isMature: false,
    designer: 'Bot portraits',
    priority: PORTRAIT_PRIORITY,
    projectSlug: 'rainbow-butterflies',
    requestKey: `forum-bot-portrait:${row.key}:${row.avatarTries + 1}`,
  })
  await prisma.forumBotPreset.update({
    where: { key: row.key },
    data: { avatarJobId: jobId },
  })
}

let tendedAt = 0

/** From the home computer's polls: catches portraits whose completion or
 * queueing was missed. */
export async function tendForumBotPortraitsSometimes(now: Date): Promise<void> {
  if (now.getTime() - tendedAt < TEND_EVERY_MS) return
  tendedAt = now.getTime()
  await tendForumBotPortraits()
}
