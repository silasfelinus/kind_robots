// server/utils/livingPortraits.ts
//
// Where the living portraits keep their drawings and clips. Approved ones live
// in the existing expression tables, owned by the character's Bot: stills and
// loops as ExpressionMedia, travelling clips as ExpressionTransition. Tries are
// ordinary private ArtJobs, found again by their request key.
import { createError } from 'h3'
import sharp from 'sharp'
import prisma from './prisma'
import { companionBotId } from './chatFriendService'
import { enqueueArtForUser } from './artEnqueueForUser'
import { artRequestKeyFingerprint } from './artRequestKey'
import { readArtImageBytes, readArtImageDataUrl } from './artImageBytes'
import type { ArtEnqueueRequest } from './artEnqueuePayload'
import {
  actionClips,
  LIVING_PORTRAITS,
  portraitSlot,
  slotNeeds,
  type PortraitSlot,
  type PortraitWho,
} from '@/utils/livingPortrait/cast'
import {
  slotIsReady,
  slotReport,
  type SlotReports,
} from '@/utils/livingPortrait/status'
import {
  clipPrompt,
  PORTRAIT_CLIP_NEGATIVE,
  PORTRAIT_CLIP_SIZE,
  PORTRAIT_FPS,
  PORTRAIT_STILL_SIZE,
  stillPrompt,
} from '@/utils/livingPortrait/prompts'

const MAX_TAKES = 12
const EXPRESSION_PREFIX = 'living:'
const LOOK_MAX_BYTES = 12 * 1024 * 1024
const LOOK_MAX_PIXELS = 24_000_000
const DESIGNER = 'living-portraits'

type NewestTry = { status: string; artImageId: number | null; take: number }

function requestKey(who: PortraitWho, slot: string, take: number) {
  return `living-portrait:${who}/${slot}@${take}`
}

function imageUrl(id: number) {
  return `/api/art/images/${id}/file`
}

function imageIdOf(path: string | null | undefined) {
  const id = Number(/^\/api\/art\/images\/(\d+)\/file$/.exec(path ?? '')?.[1])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

async function ownerBotId(who: PortraitWho, create: boolean) {
  if (who === 'serendipity' || who === 'sabrina') return companionBotId(who)
  const { name } = LIVING_PORTRAITS[who]
  const slug = 'living-portrait-' + who
  const known = await prisma.bot.findFirst({
    where: { slug },
    select: { id: true },
  })
  if (known || !create) return known?.id ?? null
  const row = await prisma.bot.upsert({
    where: { slug },
    update: {},
    create: {
      slug,
      BotType: 'CHATBOT',
      name: name + ' (living portrait)',
      subtitle: 'Living portrait',
      description: 'Holds the living portrait drawings for ' + name + '.',
      botIntro: `You are ${name}.`,
      userIntro: 'Say hi.',
      prompt: `You are ${name}.`,
      modules: 'LivingPortrait',
      userId: null,
      isPublic: false,
      isActive: false,
    },
    select: { id: true },
  })
  return row.id
}

async function approvedImages(who: PortraitWho) {
  const botId = await ownerBotId(who, false)
  const approved = new Map<string, number>()
  if (!botId) return { botId, approved }
  const [media, moves] = await Promise.all([
    prisma.expressionMedia.findMany({
      where: {
        botId,
        isActive: true,
        expressionKey: { startsWith: EXPRESSION_PREFIX },
      },
      select: { expressionKey: true, artImageId: true },
    }),
    prisma.expressionTransition.findMany({
      where: { botId, isActive: true, designer: DESIGNER },
      select: { fromKey: true, toKey: true, videoPath: true },
    }),
  ])
  for (const row of media)
    if (row.artImageId)
      approved.set(
        row.expressionKey.slice(EXPRESSION_PREFIX.length),
        row.artImageId,
      )
  for (const row of moves) {
    const id = imageIdOf(row.videoPath)
    if (id) approved.set(`move:${row.fromKey}:${row.toKey}`, id)
  }
  return { botId, approved }
}

async function newestTries(who: PortraitWho, userId: number) {
  const names = new Map<string, { slot: string; take: number }>()
  for (const slot of Object.keys(LIVING_PORTRAITS[who].slots))
    for (let take = 1; take <= MAX_TAKES; take++)
      names.set(artRequestKeyFingerprint(requestKey(who, slot, take)), {
        slot,
        take,
      })
  const jobs = await prisma.artJob.findMany({
    where: { userId, attemptFingerprint: { in: [...names.keys()] } },
    orderBy: { id: 'asc' },
    select: { status: true, artImageId: true, attemptFingerprint: true },
  })
  const newest = new Map<string, NewestTry>()
  for (const job of jobs) {
    const name = names.get(job.attemptFingerprint ?? '')
    if (!name) continue
    const held = newest.get(name.slot)
    if (held && held.take > name.take) continue
    newest.set(name.slot, {
      status: job.status,
      artImageId: job.artImageId,
      take: name.take,
    })
  }
  return newest
}

/** What is made, what is being made and what is only wanted. */
export async function livingPortraitReport(
  who: PortraitWho,
  viewer: { userId: number; isAdmin: boolean },
) {
  const { approved } = await approvedImages(who)
  const tries = viewer.isAdmin
    ? await newestTries(who, viewer.userId)
    : new Map<string, NewestTry>()
  const slots: SlotReports = {}
  for (const key of Object.keys(LIVING_PORTRAITS[who].slots))
    slots[key] = slotReport(approved.get(key) ?? null, tries.get(key) ?? null)
  return { who, look: approved.get('look') ?? null, slots }
}

export type LivingPortraitReport = Awaited<
  ReturnType<typeof livingPortraitReport>
>

async function sourceDataUrl(imageId: number, label: string) {
  const source = await readArtImageDataUrl(imageId)
  if (!source)
    throw createError({
      statusCode: 409,
      message: `Her ${label} picture could not be read.`,
    })
  return source
}

async function slotRequest(
  who: PortraitWho,
  entry: PortraitSlot,
  report: LivingPortraitReport,
): Promise<ArtEnqueueRequest> {
  const character = LIVING_PORTRAITS[who]
  const shared = {
    isPublic: false,
    isMature: character.mature,
    designer: DESIGNER,
    projectSlug: 'serendipity',
  }
  if (entry.kind === 'still') {
    const needs = slotNeeds(entry)[0]
    const from = needs ? report.slots[needs]?.version : report.look
    if (!from)
      throw createError({
        statusCode: 409,
        message: needs
          ? 'Approve her front pose first.'
          : 'Choose the picture that shows her look first.',
      })
    return {
      ...shared,
      engine: 'kontext',
      promptString: stillPrompt(character, entry),
      sourceImageBase64: await sourceDataUrl(from, 'starting'),
      ...PORTRAIT_STILL_SIZE,
      steps: 24,
      guidance: 2.5,
    }
  }
  const first = report.slots['still:' + entry.from]?.version
  const last = report.slots['still:' + entry.to]?.version
  if (!first || !last)
    throw createError({
      statusCode: 409,
      message: 'Approve both of its poses first.',
    })
  return {
    ...shared,
    engine: 'wan',
    videoWanMode: 'a14b',
    promptString: clipPrompt(entry),
    negativePrompt: PORTRAIT_CLIP_NEGATIVE,
    firstImageBase64: await sourceDataUrl(first, 'first'),
    secondImageBase64: await sourceDataUrl(last, 'last'),
    ...PORTRAIT_CLIP_SIZE,
    durationSeconds: entry.seconds,
    fps: PORTRAIT_FPS,
    loop: false,
    outputFormat: 'mp4',
  }
}

function canStart(report: LivingPortraitReport, entry: PortraitSlot) {
  if (entry.key === 'still:front') return report.look !== null
  return slotNeeds(entry).every((key) => slotIsReady(report.slots, key))
}

async function queueSlot(
  who: PortraitWho,
  entry: PortraitSlot,
  report: LivingPortraitReport,
  userId: number,
) {
  const held = report.slots[entry.key]
  if (held?.state === 'drawing' || held?.state === 'waiting') return false
  const take = (held?.take ?? 0) + 1
  if (take > MAX_TAKES)
    throw createError({
      statusCode: 409,
      message: `That one has had ${MAX_TAKES} tries. Its wording needs a change first.`,
    })
  const body = await slotRequest(who, entry, report)
  await enqueueArtForUser(userId, {
    ...body,
    requestKey: requestKey(who, entry.key, take),
  })
  return true
}

/**
 * Queues the parts of an action that can be drawn now. Her pose comes first;
 * the clips follow once that pose is approved.
 */
export async function makeAction(
  who: PortraitWho,
  actionKey: string,
  userId: number,
) {
  const character = LIVING_PORTRAITS[who]
  const action = character.actions.find((entry) => entry.key === actionKey)
  if (!action)
    throw createError({ statusCode: 400, message: 'Unknown action.' })
  const report = await livingPortraitReport(who, { userId, isAdmin: true })
  const wanted = ['still:front', 'still:' + action.pose, ...actionClips(action)]
  return makeSlots(who, wanted, report, userId)
}

export async function makeSlots(
  who: PortraitWho,
  keys: readonly string[],
  report: LivingPortraitReport,
  userId: number,
) {
  let queued = 0
  let open = 0
  for (const key of keys) {
    const entry = portraitSlot(who, key)
    const state = report.slots[key]?.state
    if (!entry || state === 'ready') continue
    open++
    if (state === 'review' || !canStart(report, entry)) continue
    if (await queueSlot(who, entry, report, userId)) queued++
  }
  return { queued, open }
}

/** Keeping an action's pose is the go-ahead for the clips that use it. */
export async function makeClipsFor(
  who: PortraitWho,
  key: string,
  userId: number,
) {
  const action = LIVING_PORTRAITS[who].actions.find(
    (entry) => 'still:' + entry.pose === key,
  )
  return action ? (await makeAction(who, action.key, userId)).queued : 0
}

/** Another try at one slot. The approved one stays until a new one is kept. */
export async function redoSlot(who: PortraitWho, key: string, userId: number) {
  const entry = portraitSlot(who, key)
  if (!entry) throw createError({ statusCode: 400, message: 'Unknown clip.' })
  const report = await livingPortraitReport(who, { userId, isAdmin: true })
  return queueSlot(who, entry, report, userId)
}

async function keepImage(who: PortraitWho, key: string, artImageId: number) {
  const botId = (await ownerBotId(who, true))!
  const entry = portraitSlot(who, key)
  if (entry?.kind === 'move') {
    const data = {
      videoPath: imageUrl(artImageId),
      fps: PORTRAIT_FPS,
      designer: DESIGNER,
      isActive: true,
    }
    await prisma.expressionTransition.upsert({
      where: {
        botId_fromKey_toKey: { botId, fromKey: entry.from, toKey: entry.to },
      },
      create: { botId, fromKey: entry.from, toKey: entry.to, ...data },
      update: data,
    })
    return
  }
  const still = !entry || entry.kind === 'still'
  const data = {
    artImageId,
    imagePath: still ? imageUrl(artImageId) : null,
    videoPath: still ? null : imageUrl(artImageId),
    designer: DESIGNER,
    isActive: true,
  }
  const expressionKey = EXPRESSION_PREFIX + key
  await prisma.expressionMedia.upsert({
    where: { botId_expressionKey: { botId, expressionKey } },
    create: {
      botId,
      expressionKey,
      expression: 'CUSTOM',
      kind: 'ACTION',
      ...data,
    },
    update: data,
  })
}

/** Puts the newest finished try on stage. */
export async function keepSlot(who: PortraitWho, key: string, userId: number) {
  if (!portraitSlot(who, key))
    throw createError({ statusCode: 400, message: 'Unknown clip.' })
  const report = await livingPortraitReport(who, { userId, isAdmin: true })
  const candidate = report.slots[key]?.candidate
  if (!candidate)
    throw createError({
      statusCode: 409,
      message: 'There is no finished try to keep.',
    })
  await keepImage(who, key, candidate)
}

/** Saves the picture that shows how she looks, private to the site. */
export async function saveLook(
  who: PortraitWho,
  dataUrl: unknown,
  userId: number,
) {
  const invalid = () =>
    createError({
      statusCode: 400,
      message: 'Choose a PNG, JPEG or WebP picture up to 12 MB.',
    })
  const encoded =
    typeof dataUrl === 'string' &&
    dataUrl.length <= Math.ceil(LOOK_MAX_BYTES / 3) * 4 + 40
      ? /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
          dataUrl,
        )?.[1]
      : null
  if (!encoded) throw invalid()
  let bytes: Buffer
  try {
    bytes = await sharp(Buffer.from(encoded, 'base64'), {
      limitInputPixels: LOOK_MAX_PIXELS,
    })
      .rotate()
      .resize(1536, 1536, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#d9d6dd' })
      .webp({ quality: 95 })
      .toBuffer()
  } catch {
    throw invalid()
  }
  const image = await prisma.artImage.create({
    data: {
      imageData: bytes.toString('base64'),
      fileType: 'webp',
      fileName: `living-portrait-${who}-look-${Date.now()}.webp`,
      designer: DESIGNER,
      isPublic: false,
      isMature: LIVING_PORTRAITS[who].mature,
      User: { connect: { id: userId } },
    },
    select: { id: true },
  })
  await keepImage(who, 'look', image.id)
}

const MEDIA_TYPES: Record<string, string> = {
  webp: 'image/webp',
  png: 'image/png',
  jpeg: 'image/jpeg',
  mp4: 'video/mp4',
  webm: 'video/webm',
}

export async function livingPortraitMedia(
  who: PortraitWho,
  key: string,
  viewer: { userId: number; isAdmin: boolean },
  candidate: boolean,
) {
  if (key === 'look' ? !viewer.isAdmin : !portraitSlot(who, key)) return null
  const id =
    candidate && viewer.isAdmin
      ? (await livingPortraitReport(who, viewer)).slots[key]?.candidate
      : (await approvedImages(who)).approved.get(key)
  const media = await readArtImageBytes(id)
  const type = media ? MEDIA_TYPES[media.fileType] : null
  return media && type
    ? { type, bytes: Buffer.from(media.base64, 'base64') }
    : null
}
