// server/utils/chatFriendService.ts
//
// Chat Friend texting (chat-friend phase 1). Texts are answered by local
// TextJobs that wait for the next art boundary, so art never pauses. Every
// read of a thread syncs its USER texts with their reply jobs: the job's
// status becomes the receipt (Delivered, Read, typing) and a DONE job lands
// once as the PARTNER reply. The feature switch is QueueControl row 3, and a
// missing row means chat is resting.
import {
  FIRST_REPLY_TITLE_INSTRUCTION,
  splitGeneratedThreadTitle,
} from '@/utils/chatThreadProject'
import type { H3Event } from 'h3'
import prisma from './prisma'
import { requireVoiceSettingUser } from './characterVoiceSettings'
import {
  visibilityWhere,
  viewerShowsMature,
  type MaturityUser,
} from './contentAccess'
import { chatResponders, serendipityChatModels } from './serendipityChatModels'
import { chatWaitReason } from './serendipityChatTurn'
import { chatFailureLine, chatWaitLine } from '@/utils/serendipityChatReceipt'
import { recallForPrompt } from './chatFriendMemoryService'
import {
  answerCompanionToolQuestion,
  chatToolHonesty,
  unlookedReply,
} from './serendipityChatTools'
import {
  belongsToCompanionThread,
  readCompanionProgress,
} from './companionTextProgress'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { replyTokenBudget } from '@/utils/serendipityChatPreset'
import {
  buildBotPersonaPrompt,
  buildCharacterPersonaPrompt,
} from '@/utils/personaPrompt'
import {
  CHAT_FRIEND_REPLY_DEADLINE_MS,
  CHAT_FRIEND_REPLY_PRIORITY,
  awayLine,
  parseAwayLines,
  serializeAwayLines,
  CHAT_EXPRESSIONS,
  historyMessages,
  partnerActivity,
  partnerKey,
  receiptFromJob,
  replyJobKey,
  textingInstruction,
  type ChatMessageStatus,
  type ChatPartnerCard,
  type ChatPartnerKind,
} from '@/utils/chatFriend'
import {
  CHAT_FRIEND_PRESETS,
  CHAT_FRIEND_PRESET_SLUGS,
  presetBySlug,
} from '@/utils/chatFriendPresets'
import { CHAT_TOOL_JOB_PREFIX } from '@/utils/serendipityChatTools'
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'
import {
  CHAT_OPENER_JOB_PREFIX,
  ENCOUNTER_OPENER_DEADLINE_MS,
  ENCOUNTER_OPENER_PRIORITY,
  ENCOUNTER_OPENER_TOKENS,
  crossoverInstruction,
  openerRequest,
  parseScene,
  replyParts,
  sceneInstruction,
  threadPartnerName,
  trimPersona,
  type ChatScene,
} from '@/utils/chatFriendEncounter'
import {
  FRESH_PARTNER_LIMIT,
  FRESH_PARTNER_MODULE,
  freshPartnerBot,
  isFreshPartner,
  type ChatCompanionMode,
  type ChatPartnerSource,
  type FreshPartnerInput,
} from '@/utils/chatFriendPartners'
import { pickedResponder, pictureResponder } from '@/utils/chatResponder'
import { chatReplyTokens } from '@/utils/chatReplyControls'
import { moodReaction, reactionNote } from '@/utils/chatReactions'
import {
  choicesForModel,
  choicesInstruction,
  choicesText,
  parseChoices,
  readChoices,
  serializeChoices,
  withoutOpenChoices,
} from '@/utils/chatChoices'
import { CHAT_TITLE_LINE_TOKENS } from '@/utils/chatThreadTitle'
import {
  fileInstruction,
  type ChatFileCard,
  type ChatFileKind,
} from '@/utils/chatFile'
import { pictureInstruction } from '@/utils/chatPicture'
import { recentChatFile } from './chatFiles'
import { recentChatPicture } from './chatPictures'
import { honestAboutPictures } from './chatDrawings'
import { openTextJobResult } from './sealedJob'
import {
  chatJobRequest,
  creativePersona,
  forumBotPartnerCards,
  listForumBotPartners,
  loadForumBotPartner,
  recentWorkNote,
} from './chatForumBots'
import {
  COMPANION_BOTS,
  VOICE_NOTE_ORIGIN,
  companionOfSlug,
  companionSystem,
  voiceNoteInstruction,
  type Companion,
} from '@/utils/voiceNote'

export const CHAT_FRIEND_CONTROL_ID = 3

const CALL_KIND = CHAT_CALL_TURN_KIND

type ChatAuth = Awaited<ReturnType<typeof requireVoiceSettingUser>>

const characterSelect = {
  id: true,
  name: true,
  honorific: true,
  title: true,
  role: true,
  class: true,
  species: true,
  genre: true,
  alignment: true,
  gender: true,
  personality: true,
  backstory: true,
  quirks: true,
  drive: true,
  education: true,
  philosophers: true,
  philosophies: true,
  presentation: true,
  voice: true,
  sampleResponse: true,
  imagePath: true,
  awayLines: true,
  isMature: true,
} as const

const botSelect = {
  id: true,
  name: true,
  BotType: true,
  subtitle: true,
  description: true,
  prompt: true,
  personality: true,
  narrativeVoice: true,
  sampleResponse: true,
  botIntro: true,
  tagline: true,
  avatarImage: true,
  imagePath: true,
  slug: true,
  awayLines: true,
  isMature: true,
  userId: true,
  modules: true,
  artPrompt: true,
} as const

export async function requireChatFriendUser(event: H3Event) {
  return requireVoiceSettingUser(event)
}

export async function chatFriendEnabled(): Promise<boolean> {
  try {
    const row = await prisma.queueControl.findUnique({
      where: { id: CHAT_FRIEND_CONTROL_ID },
    })
    return row !== null && !row.paused
  } catch {
    return false
  }
}

export async function setChatFriendEnabled(enabled: boolean, by: string) {
  const data = {
    paused: !enabled,
    pausedBy: enabled ? null : by,
    pausedAt: enabled ? null : new Date(),
    note: enabled ? 'Chat Friend on' : 'Chat Friend resting',
  }
  await prisma.queueControl.upsert({
    where: { id: CHAT_FRIEND_CONTROL_ID },
    create: { id: CHAT_FRIEND_CONTROL_ID, ...data },
    update: data,
  })
  return enabled
}

function trimmed(value: string | null | undefined): string {
  return (value ?? '').trim()
}

function characterCard(row: {
  id: number
  name: string
  title?: string | null
  role?: string | null
  species?: string | null
  genre?: string | null
  imagePath?: string | null
  isMature?: boolean | null
}): ChatPartnerCard {
  return {
    kind: 'CHARACTER',
    id: row.id,
    key: partnerKey('CHARACTER', row.id),
    name: row.name,
    label:
      trimmed(row.title) ||
      trimmed(row.role) ||
      trimmed(row.species) ||
      trimmed(row.genre),
    imagePath: row.imagePath || null,
    isPreset: false,
    isMature: row.isMature === true,
  }
}

function botCard(row: {
  id: number
  name: string
  BotType?: string | null
  subtitle?: string | null
  tagline?: string | null
  avatarImage?: string | null
  imagePath?: string | null
  isMature?: boolean | null
  slug?: string | null
}): ChatPartnerCard {
  const companion = companionOfSlug(row.slug)
  return {
    kind: 'BOT',
    id: row.id,
    key: partnerKey('BOT', row.id),
    name: row.name,
    label: trimmed(row.tagline) || trimmed(row.subtitle),
    imagePath: row.avatarImage || row.imagePath || null,
    isPreset: row.BotType === 'CHATBOT' && !companion,
    isMature: row.isMature === true,
    ...(companion ? { companion } : {}),
  }
}

export function characterWhere(auth: ChatAuth) {
  return visibilityWhere(
    auth.user,
    { isPublic: true, isMature: true, packGated: true },
    auth.isAdmin,
  )
}

function eligibleCompanionBots(auth: ChatAuth, mode?: ChatCompanionMode) {
  return COMPANION_BOTS.filter(
    (bot) =>
      !bot.mature || (mode !== 'standard' && viewerShowsMature(auth.user)),
  )
}

async function botWhere(auth: ChatAuth) {
  const visible = await visibilityWhere(
    auth.user,
    { isPublic: true, isMature: true },
    auth.isAdmin,
  )
  const canonicalSlugs = COMPANION_BOTS.map((bot) => bot.slug)
  // Only Chat Friend treats these built-in, private identities as selectable.
  // Requiring their exact slug, ownerless status, and maturity flag avoids
  // exposing any other private Bot or weakening the ordinary catalog filter.
  return {
    OR: [
      {
        AND: [
          visible,
          { OR: [{ slug: null }, { slug: { notIn: canonicalSlugs } }] },
        ],
      },
      ...eligibleCompanionBots(auth).map((bot) => ({
        slug: bot.slug,
        userId: null,
        isMature: bot.mature,
        BotType: 'CHATBOT' as const,
      })),
    ],
  }
}

let presetsReady: Promise<void> | null = null

/** Creates any missing talk-aloud preset Bot rows. Never overwrites one. */
export function ensureChatPresets(): Promise<void> {
  presetsReady ??= (async () => {
    for (const preset of CHAT_FRIEND_PRESETS) {
      await prisma.bot.upsert({
        where: { slug: preset.slug },
        update: {},
        create: {
          slug: preset.slug,
          BotType: 'CHATBOT',
          name: preset.name,
          subtitle: preset.subtitle,
          description: preset.description,
          personality: preset.personality,
          avatarImage: preset.avatarImage,
          botIntro: preset.botIntro,
          userIntro: preset.userIntro,
          prompt: preset.prompt,
          awayLines: serializeAwayLines(preset.awayLines),
          modules: 'ChatFriend',
        },
      })
    }
  })().catch((error) => {
    presetsReady = null
    throw error
  })
  return presetsReady
}

const companionBots = new Map<Companion, Promise<number>>()

/** The Bot row a sister answers as, created the first time she is needed. */
export function companionBotId(companion: Companion): Promise<number> {
  const known = companionBots.get(companion)
  if (known) return known
  const preset = COMPANION_BOTS.find((bot) => bot.companion === companion)!
  const row = prisma.bot
    .upsert({
      where: { slug: preset.slug },
      update: {},
      create: {
        slug: preset.slug,
        BotType: 'CHATBOT',
        name: preset.name,
        subtitle: preset.subtitle,
        description: preset.subtitle,
        botIntro: `You are ${preset.name}.`,
        userIntro: 'Say hi.',
        prompt: `You are ${preset.name}.`,
        modules: 'ChatFriend, Companion',
        userId: null,
        isPublic: false,
        isMature: preset.mature,
      },
      select: { id: true },
    })
    .then((bot) => bot.id)
    .catch((error) => {
      companionBots.delete(companion)
      throw error
    })
  companionBots.set(companion, row)
  return row
}

export async function listChatPartners(
  auth: ChatAuth,
  search: string,
  options: {
    source?: ChatPartnerSource | null
    mode?: ChatCompanionMode
    page?: number
  } = {},
) {
  const query = search.trim().slice(0, 80)
  const source = options.source ?? null
  const pageSize = 36
  const page = source ? Math.max(1, Math.min(9999, options.page ?? 1)) : 1
  if (source === 'companion') {
    const candidates = eligibleCompanionBots(auth, options.mode).filter(
      (bot) => !query || bot.name.toLowerCase().includes(query.toLowerCase()),
    )
    const cards =
      page === 1
        ? await Promise.all(
            candidates.map(async (bot) => {
              const id = await companionBotId(bot.companion)
              return (await loadChatPartner(auth, 'BOT', id))?.card ?? null
            }),
          )
        : []
    return {
      presets: [],
      bots: cards.filter((card) => card !== null),
      narrators: [],
      characters: [],
      page,
      hasNext: false,
    }
  }
  const skip = (page - 1) * pageSize
  if (source === 'rainbow') {
    const rows = await listForumBotPartners(auth, {
      query,
      allAges: options.mode === 'standard',
      skip,
      take: pageSize + 1,
    })
    return {
      presets: [],
      bots: rows.slice(0, pageSize),
      narrators: [],
      characters: [],
      page,
      hasNext: rows.length > pageSize,
    }
  }
  const maturity =
    options.mode === 'standard' ? [{ isMature: false as const }] : []
  const named = query ? [{ name: { contains: query } }] : []
  const namedOrFrom = query
    ? [{ OR: [...named, { genre: { startsWith: query } }] }]
    : []
  if (!query && (!source || source === 'bot')) await ensureChatPresets()
  const characterVisible = await characterWhere(auth)
  const botVisible = await botWhere(auth)
  const botsOf = (type: 'chat' | 'narrator', filter: object[]) =>
    prisma.bot.findMany({
      where: {
        AND: [
          botVisible,
          { isActive: true },
          {
            OR: [
              { slug: null },
              { slug: { notIn: COMPANION_BOTS.map((bot) => bot.slug) } },
            ],
          },
          type === 'narrator'
            ? { BotType: 'NARRATOR' }
            : { BotType: { not: 'NARRATOR' } },
          ...maturity,
          ...filter,
        ],
      },
      select: botSelect,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip,
      take: source ? pageSize + 1 : 60,
    })
  const presetBots =
    !source && !query
      ? botsOf('chat', [{ BotType: 'CHATBOT' }])
      : Promise.resolve([])
  const chatBots =
    source === 'bot' ? botsOf('chat', named) : Promise.resolve([])
  const narrators =
    source === 'narrator' ? botsOf('narrator', named) : Promise.resolve([])
  const characters =
    !source || source === 'character'
      ? prisma.character.findMany({
          where: {
            AND: [
              characterVisible,
              { isActive: true },
              ...maturity,
              ...namedOrFrom,
            ],
          },
          select: characterSelect,
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          skip,
          take: pageSize + (source ? 1 : 0),
        })
      : Promise.resolve([])
  const [presetRows, botRows, narratorRows, characterRows] = await Promise.all([
    presetBots,
    chatBots,
    narrators,
    characters,
  ])
  const presetsFirst = <T extends { slug: string | null }>(rows: T[]) => [
    ...rows.filter((bot) => CHAT_FRIEND_PRESET_SLUGS.has(bot.slug ?? '')),
    ...rows.filter((bot) => !CHAT_FRIEND_PRESET_SLUGS.has(bot.slug ?? '')),
  ]
  return {
    presets: presetsFirst(presetRows).map(botCard),
    bots: botRows.slice(0, pageSize).map(botCard),
    narrators: narratorRows.slice(0, pageSize).map(botCard),
    characters: characterRows.slice(0, pageSize).map(characterCard),
    page,
    hasNext: [botRows, narratorRows, characterRows].some(
      (rows) => rows.length > pageSize,
    ),
  }
}

/** Saves a partner the viewer designed. It stays private to them. */
export async function createFreshPartner(
  auth: ChatAuth,
  input: FreshPartnerInput,
) {
  const count = await prisma.bot.count({
    where: {
      userId: auth.user.id,
      isActive: true,
      modules: { contains: FRESH_PARTNER_MODULE },
    },
  })
  if (count >= FRESH_PARTNER_LIMIT) return null
  const mature = input.mature && viewerShowsMature(auth.user)
  const bot = await prisma.bot.create({
    data: freshPartnerBot(input, auth.user, mature),
    select: botSelect,
  })
  return botCard(bot)
}

export async function loadChatPartner(
  auth: ChatAuth,
  kind: ChatPartnerKind,
  id: number,
) {
  if (kind === 'FORUM_BOT') {
    const bot = await loadForumBotPartner(auth, id)
    return bot
      ? { ...bot, awayLines: [], openers: [] as string[], fresh: null }
      : null
  }
  const creative = await creativePersona(auth, kind, id)
  const persona = (text: string) => (creative ? text + '\n\n' + creative : text)
  if (kind === 'BOT') {
    const visible = await botWhere(auth)
    const bot = await prisma.bot.findFirst({
      where: { AND: [visible, { id, isActive: true }] },
      select: botSelect,
    })
    if (!bot) return null
    const companion = companionOfSlug(bot.slug)
    return {
      card: botCard(bot),
      system: persona(
        companion ? companionSystem(companion) : buildBotPersonaPrompt(bot),
      ),
      awayLines: parseAwayLines(bot.awayLines),
      openers: presetBySlug(bot.slug)?.openers ?? [],
      fresh: isFreshPartner(bot.modules)
        ? {
            canDraw: auth.isAdmin || bot.userId === auth.user.id,
            look: bot.artPrompt ?? '',
          }
        : null,
    }
  }
  const visible = await characterWhere(auth)
  const character = await prisma.character.findFirst({
    where: { AND: [visible, { id, isActive: true }] },
    select: characterSelect,
  })
  if (!character) return null
  return {
    card: characterCard(character),
    system: persona(buildCharacterPersonaPrompt(character)),
    awayLines: parseAwayLines(character.awayLines),
    openers: [] as string[],
    fresh: null,
  }
}

export async function partnerCards(
  auth: ChatAuth,
  threads: readonly {
    botId: number | null
    characterId: number | null
    forumBotId?: number | null
  }[],
) {
  const botIds = [
    ...new Set(threads.map((row) => row.botId).filter((id) => id !== null)),
  ] as number[]
  const characterIds = [
    ...new Set(
      threads.map((row) => row.characterId).filter((id) => id !== null),
    ),
  ] as number[]
  const [botVisible, characterVisible] = await Promise.all([
    botWhere(auth),
    characterWhere(auth),
  ])
  const [bots, characters] = await Promise.all([
    botIds.length
      ? prisma.bot.findMany({
          where: { AND: [botVisible, { id: { in: botIds } }] },
          select: botSelect,
        })
      : Promise.resolve([]),
    characterIds.length
      ? prisma.character.findMany({
          where: { AND: [characterVisible, { id: { in: characterIds } }] },
          select: characterSelect,
        })
      : Promise.resolve([]),
  ])
  const cards = new Map<string, ChatPartnerCard>()
  const forumBotIds = new Set(threads.flatMap((row) => row.forumBotId ?? []))
  for (const card of await forumBotPartnerCards(auth, [...forumBotIds]))
    cards.set(card.key, card)
  for (const bot of bots) cards.set(partnerKey('BOT', bot.id), botCard(bot))
  for (const character of characters)
    cards.set(partnerKey('CHARACTER', character.id), characterCard(character))
  return cards
}

export async function expressionArt(kind: ChatPartnerKind, id: number) {
  if (kind === 'FORUM_BOT') return {}
  const rows = await prisma.expressionMedia.findMany({
    where: {
      ...(kind === 'BOT' ? { botId: id } : { characterId: id }),
      isActive: true,
      imagePath: { not: null },
    },
    select: { expression: true, imagePath: true },
    orderBy: { id: 'asc' },
    take: 60,
  })
  const art: Record<string, string> = {}
  for (const row of rows) {
    if (row.imagePath && !art[row.expression])
      art[row.expression] = row.imagePath
  }
  return art
}

export async function artIsBusy(): Promise<boolean> {
  try {
    return (await prisma.artJob.count({ where: { status: 'RUNNING' } })) > 0
  } catch {
    return false
  }
}

export async function findOwnThread(auth: ChatAuth, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return prisma.chatThread.findFirst({ where: { id, userId: auth.user.id } })
}

export function threadPartnerRef(thread: {
  partnerKind: string
  botId: number | null
  characterId: number | null
  forumBotId?: number | null
}): { kind: ChatPartnerKind; id: number } | null {
  if (thread.partnerKind === 'BOT' && thread.botId)
    return { kind: 'BOT', id: thread.botId }
  if (thread.partnerKind === 'CHARACTER' && thread.characterId)
    return { kind: 'CHARACTER', id: thread.characterId }
  if (thread.partnerKind === 'FORUM_BOT' && thread.forumBotId)
    return { kind: 'FORUM_BOT', id: thread.forumBotId }
  return null
}

export function jobText(result: string | null): string {
  const opened = openTextJobResult(result)
  if (!opened) return ''
  try {
    const parsed = JSON.parse(opened) as { text?: unknown }
    return typeof parsed.text === 'string' ? parsed.text : ''
  } catch {
    return ''
  }
}

async function isCompanionBot(botId: number | null | undefined) {
  if (!botId) return false
  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    select: { slug: true },
  })
  return !!companionOfSlug(bot?.slug)
}

/** Reads each waiting USER text's reply job and applies what it shows. True
 * when a text came back in line and still needs its answer queued. */
export async function syncThreadReplies(threadId: number) {
  let sorted = false
  const waiting = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
      textJobId: { not: null },
    },
    select: { id: true, kind: true, status: true, textJobId: true },
  })
  if (!waiting.length) return false
  const shape = await prisma.chatThread.findUnique({
    where: { id: threadId },
    select: { origin: true, scene: true, botId: true },
  })
  const jobs = await prisma.textJob.findMany({
    where: { id: { in: waiting.map((row) => row.textJobId!) } },
    select: {
      id: true,
      status: true,
      result: true,
      error: true,
      idempotencyKey: true,
    },
  })
  for (const message of waiting) {
    const job = jobs.find((row) => row.id === message.textJobId)
    if (job?.idempotencyKey?.startsWith(CHAT_TOOL_JOB_PREFIX)) {
      // Sorted, not answered: whatever the model picked, the text goes back in
      // line and gets its answer from a tool or from the partner.
      if (!['PENDING', 'CLAIMED'].includes(job.status)) {
        await prisma.chatMessage.updateMany({
          where: { id: message.id, textJobId: job.id },
          data: { status: 'DELIVERED', textJobId: null },
        })
        sorted = true
      }
      continue
    }
    const receipt: ChatMessageStatus = job
      ? receiptFromJob(job.status)
      : 'FAILED'
    if (receipt === 'DONE') {
      const generatedTitle = splitGeneratedThreadTitle(
        jobText(job?.result ?? null),
      )
      const written = replyParts(
        generatedTitle.reply,
        shape ?? { origin: 'DIRECT', scene: null },
      )
      const parts = await honestAboutPictures(threadId, written)
      if (!parts.length) {
        await prisma.chatMessage.updateMany({
          where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
          data: { status: 'FAILED', error: 'The reply came back empty.' },
        })
        continue
      }
      const onCall = message.kind === CALL_KIND
      const honest = await unlookedReply(
        threadId,
        { id: message.id, onCall },
        parts[0]!.content,
      )
      if (honest)
        parts.splice(0, parts.length, {
          content: honest,
          expression: null,
          speaker: null,
        })
      const last = parts.at(-1)!
      const asked =
        !onCall &&
        shape?.origin === 'DIRECT' &&
        (await isCompanionBot(shape.botId))
          ? readChoices(last.content)
          : null
      const choices = asked?.choices ?? null
      if (asked)
        parts[parts.length - 1] = {
          ...last,
          content: choices ? choicesText(choices) : asked.content,
        }
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.chatMessage.updateMany({
          where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
          data: {
            status: 'DONE',
            ...(onCall ? {} : { reaction: moodReaction(parts[0]!.expression) }),
          },
        })
        if (claimed.count !== 1) return
        await tx.chatMessage.updateMany({
          where: {
            threadId,
            sender: 'USER',
            kind: onCall ? CALL_KIND : { not: CALL_KIND },
            status: 'DELIVERED',
            textJobId: null,
            id: { lt: message.id },
          },
          data: { status: 'DONE' },
        })
        const now = new Date()
        if (!onCall && shape?.origin === 'DIRECT' && generatedTitle.title)
          await tx.chatThread.updateMany({
            where: { id: threadId, title: null, origin: 'DIRECT' },
            data: { title: generatedTitle.title },
          })
        for (const [index, part] of parts.entries()) {
          await tx.chatMessage.create({
            data: {
              threadId,
              sender: 'PARTNER',
              kind: onCall ? CALL_KIND : 'TEXT',
              content: part.content,
              expression: part.expression,
              speaker: part.speaker,
              choices:
                index === parts.length - 1 ? serializeChoices(choices) : null,
              status: 'DONE',
              replyToId: index === 0 ? message.id : null,
              createdAt: new Date(now.getTime() + index),
            },
          })
        }
        await tx.chatThread.update({
          where: { id: threadId },
          data: {
            lastMessageAt: now,
            ...(onCall ? {} : { unreadCount: { increment: parts.length } }),
          },
        })
      })
      continue
    }
    if (receipt === 'FAILED') {
      await prisma.chatMessage.updateMany({
        where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
        data: {
          status: 'FAILED',
          error: chatFailureLine(job?.error),
        },
      })
      continue
    }
    if (receipt !== message.status)
      await prisma.chatMessage.updateMany({
        where: { id: message.id, status: message.status },
        data: { status: receipt },
      })
  }
  return sorted
}

/** Queues one reply job for the newest unanswered USER text, unless a reply
 * is already on its way. Older unanswered texts ride along in its history. */
/**
 * The local model that answers a partner. An administrator's pick for the
 * thread comes first while that model can answer. Otherwise a mature partner (one Sabrina mode
 * shows) uses the verified mature model when the viewer may see mature
 * content; everyone else uses the standard model.
 */
export async function chatFriendModel(
  auth: { user: MaturityUser },
  ref: {
    botId: number | null
    characterId: number | null
    forumBotId?: number | null
    responder?: string | null
  },
): Promise<string | null> {
  const eligible = viewerShowsMature(auth.user)
  if (ref.responder) {
    const picked = pickedResponder(
      ref.responder,
      await chatResponders(eligible),
    )
    if (picked) return picked
  }
  const models = await serendipityChatModels(eligible)
  if (!eligible || !models.mature) return models.standard
  const row = ref.botId
    ? await prisma.bot.findUnique({
        where: { id: ref.botId },
        select: { isMature: true },
      })
    : ref.characterId
      ? await prisma.character.findUnique({
          where: { id: ref.characterId },
          select: { isMature: true },
        })
      : ref.forumBotId
        ? await prisma.forumBot.findUnique({
            where: { id: ref.forumBotId },
            select: { isMature: true },
          })
        : null
  return row?.isMature ? models.mature : models.standard
}

export async function ensureReplyJob(
  auth: ChatAuth,
  thread: {
    id: number
    userId: number
    partnerKey: string
    botId: number | null
    characterId: number | null
    forumBotId?: number | null
    origin?: string
    responder?: string | null
    replyTokens?: number | null
    title?: string | null
  },
  system: string,
) {
  const inFlight = await prisma.chatMessage.count({
    where: {
      threadId: thread.id,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
      textJobId: { not: null },
    },
  })
  if (inFlight) return { queued: false, issue: null }
  const target = await prisma.chatMessage.findFirst({
    where: {
      threadId: thread.id,
      sender: 'USER',
      kind: { not: CALL_KIND },
      status: 'DELIVERED',
      textJobId: null,
    },
    orderBy: { id: 'desc' },
    select: {
      id: true,
      content: true,
      kind: true,
      attachment: { select: { messageId: true } },
    },
  })
  if (!target) return { queued: false, issue: null }
  if (
    !target.attachment &&
    (await answerCompanionToolQuestion(auth, thread.id, target))
  )
    return { queued: false, issue: null }
  const eligible = viewerShowsMature(auth.user)
  const pictureId = await recentChatPicture(thread.id, eligible)
  const seeing = pictureId
    ? pictureResponder(thread.responder, await chatResponders(eligible))
    : null
  const model = seeing ?? (await chatFriendModel(auth, thread))
  if (!model) {
    await prisma.chatMessage.updateMany({
      where: { id: target.id, status: 'DELIVERED', textJobId: null },
      data: {
        status: 'FAILED',
        error: 'No verified local text model is set up yet.',
      },
    })
    return { queued: false, issue: 'no-model' as const }
  }
  const viewerName = auth.user.username?.trim() || 'a friend'
  const prompt = await encounterPrompt(auth, thread.id, system, viewerName)
  const recent = await prisma.chatMessage.findMany({
    where: { threadId: thread.id, sender: { in: ['USER', 'PARTNER'] } },
    orderBy: { id: 'desc' },
    take: 24,
    select: {
      id: true,
      sender: true,
      content: true,
      status: true,
      speaker: true,
      replyToId: true,
      reaction: true,
      choices: true,
    },
  })
  const shouldName =
    thread.title === null &&
    thread.origin === 'DIRECT' &&
    !recent.some((row) => row.sender === 'PARTNER' && row.replyToId !== null)
  const ordered = recent.reverse().map((row) => {
    const asked = parseChoices(row.choices)
    const content =
      asked?.from === 'model' ? choicesForModel(asked) : row.content
    return {
      ...row,
      content: prompt.speakerName
        ? prompt.speakerName(row.sender, row.speaker) + content
        : content,
    }
  })
  const unanswered = ordered.filter(
    (row) => row.sender === 'USER' && row.status === 'DELIVERED',
  )
  const answered = ordered.filter(
    (row) => !(row.sender === 'USER' && row.status === 'DELIVERED'),
  )
  const turns = historyMessages([...answered, ...unanswered])
  if (!turns.length || turns[turns.length - 1]!.role !== 'user')
    return { queued: false, issue: null }
  const memory = await recallForPrompt(
    auth,
    thread,
    unanswered.map((row) => row.content),
  )
  const honesty = await chatToolHonesty(
    thread,
    unanswered.map((row) => row.content),
  )
  const work = await recentWorkNote(auth, thread)
  const hasFile = await recentChatFile(thread.id)
  const mayAsk =
    thread.origin === 'DIRECT' && (await isCompanionBot(thread.botId))
  const now = new Date()
  const key = replyJobKey(thread.id, target.id) + ':' + now.getTime()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        {
          role: 'system',
          content: [
            prompt.lead,
            work,
            memory,
            seeing ? pictureInstruction(viewerName) : '',
            hasFile ? fileInstruction(viewerName) : '',
            reactionNote(viewerName, answered),
            prompt.tail,
            mayAsk ? choicesInstruction(viewerName) : '',
            honesty,
            shouldName ? FIRST_REPLY_TITLE_INSTRUCTION : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        },
        ...turns,
      ],
      format: 'text',
      maxTokens: replyTokenBudget(
        model,
        chatReplyTokens(thread.replyTokens, thread.origin) +
          (shouldName ? CHAT_TITLE_LINE_TOKENS : 0),
      ),
      maxAttempts: 2,
      priority: CHAT_FRIEND_REPLY_PRIORITY,
      deadlineAt: new Date(
        now.getTime() + CHAT_FRIEND_REPLY_DEADLINE_MS,
      ).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  const request = await chatJobRequest(
    thread,
    seeing && pictureId ? { ...parsed.request, pictureId } : parsed.request,
  )
  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.textJob.create({
        data: {
          userId: auth.user.id,
          provider: parsed.provider,
          model: parsed.model,
          priority: parsed.priority,
          deadlineAt: parsed.deadlineAt,
          notBefore: parsed.notBefore,
          maxAttempts: parsed.maxAttempts,
          idempotencyKey: key,
          request,
        },
      })
      const linked = await tx.chatMessage.updateMany({
        where: { id: target.id, status: 'DELIVERED', textJobId: null },
        data: { textJobId: job.id },
      })
      if (linked.count !== 1) throw new Error('reply already linked')
    })
    return { queued: true, issue: null }
  } catch (error) {
    if (
      (error as { code?: string } | null)?.code === 'P2002' ||
      (error as Error | null)?.message === 'reply already linked'
    )
      return { queued: false, issue: null }
    throw error
  }
}

/** What keeps the home computer from answering a delivered text, or null. */
async function deliveredProblem(
  jobId: number | null | undefined,
  name: string,
) {
  if (!jobId) return null
  const job = await prisma.textJob.findUnique({
    where: { id: jobId },
    select: { status: true, model: true, createdAt: true },
  })
  if (!job) return null
  const wait = await chatWaitReason(job.status, job.model)
  return wait && wait !== 'picture'
    ? chatWaitLine(wait, name, Date.now() - job.createdAt.getTime()) || null
    : null
}

export async function threadActivity(
  threadId: number,
  name: string,
  lines: readonly string[] = [],
  viewer?: { userId: number; origin: string; scene: string | null },
) {
  const waiting = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
    },
    orderBy: { id: 'desc' },
    select: { id: true, status: true, kind: true, textJobId: true },
    take: 20,
  })
  const reading = waiting.find((row) => row.status === 'READ')
  const status: ChatMessageStatus | null = reading
    ? 'READ'
    : waiting.length
      ? 'DELIVERED'
      : null
  const job =
    viewer && reading?.kind === 'TEXT' && reading.textJobId
      ? await prisma.textJob.findFirst({
          where: { id: reading.textJobId, userId: viewer.userId },
        })
      : null
  const preview =
    job && viewer && belongsToCompanionThread(job, threadId, viewer.userId)
      ? readCompanionProgress(job)
      : null
  const activity = partnerActivity(
    status,
    status === 'DELIVERED' ? await artIsBusy() : false,
  )
  const previewText =
    preview && viewer && viewer.origin !== 'CROSSOVER'
      ? withoutOpenChoices(
          replyParts(
            splitGeneratedThreadTitle(preview.replace(/\[[^\]\n]*$/, '')).reply,
            viewer,
          )[0]?.content ?? '',
        )
      : ''
  const queued = waiting.find((row) => row.textJobId !== null)
  return {
    activity,
    problem:
      viewer && status === 'DELIVERED'
        ? await deliveredProblem(queued?.textJobId, name)
        : null,
    previewText,
    awayLine:
      activity === 'busy' ? awayLine(name, waiting[0]?.id ?? 0, lines) : null,
  }
}

/** What publicChatMessage needs beside the text itself. */
export const CHAT_MESSAGE_EXTRAS = {
  picture: { select: { isMature: true } },
  attachment: {
    select: { kind: true, fileName: true, sizeBytes: true, isMature: true },
  },
} as const

function fileCard(
  file: {
    kind: ChatFileKind
    fileName: string
    sizeBytes: number
    isMature: boolean
  },
  showMature: boolean,
): ChatFileCard {
  const hidden = file.isMature && !showMature
  return {
    kind: file.kind,
    name: hidden ? '' : file.fileName,
    sizeBytes: hidden ? 0 : file.sizeBytes,
    hidden,
  }
}

export function publicChatMessage(
  row: {
    id: number
    createdAt: Date
    sender: string
    kind: string
    content: string
    expression: string | null
    status: string
    error: string | null
    speaker?: string | null
    linkThreadId?: number | null
    reaction?: string | null
    choices?: string | null
    picture?: { isMature: boolean } | null
    attachment?: Parameters<typeof fileCard>[0] | null
  },
  showMature = false,
) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    sender: row.sender,
    kind: row.kind,
    content: row.content,
    expression: row.expression,
    status: row.status,
    error: row.error,
    speaker: row.speaker ?? null,
    linkThreadId: row.linkThreadId ?? null,
    reaction: row.reaction ?? null,
    choices: parseChoices(row.choices),
    picture: row.picture ? { isMature: row.picture.isMature } : null,
    file: row.attachment ? fileCard(row.attachment, showMature) : null,
  }
}

type EncounterPrompt = {
  lead: string
  tail: string
  scene: ChatScene | null
  speakerName: ((sender: string, speaker: string | null) => string) | null
}

/**
 * The system prompt pieces for a thread: the persona, then the scene of a
 * chance encounter or a visit, then the texting rules.
 * A crossover writes for both Characters at once, so its persona holds both
 * and its history names who said each text.
 */
export async function encounterPrompt(
  auth: ChatAuth,
  threadId: number,
  system: string,
  viewerName: string,
): Promise<EncounterPrompt> {
  const row = await prisma.chatThread.findUnique({
    where: { id: threadId },
    select: { origin: true, scene: true },
  })
  const scene = parseScene(row?.scene)
  if (row?.origin === 'CROSSOVER' && scene?.host && scene.guest) {
    const host = scene.host
    const guest = scene.guest
    const guestPartner = await loadChatPartner(auth, 'CHARACTER', guest.id)
    return {
      lead: [
        `You are writing for two characters, ${host.name} and ${guest.name}.`,
        `Who ${host.name} is:\n` + trimPersona(system),
        `Who ${guest.name} is:\n` +
          trimPersona(guestPartner?.system ?? guest.name),
        sceneInstruction(scene, viewerName),
      ].join('\n\n'),
      tail: crossoverInstruction(
        host.name,
        guest.name,
        viewerName,
        CHAT_EXPRESSIONS,
      ),
      scene,
      speakerName: (sender, speaker) =>
        sender === 'PARTNER'
          ? (speaker === guest.key ? guest.name : host.name) + ': '
          : '',
    }
  }
  return {
    lead: [system, scene ? sceneInstruction(scene, viewerName) : '']
      .filter(Boolean)
      .join('\n\n'),
    tail:
      row?.origin === VOICE_NOTE_ORIGIN
        ? voiceNoteInstruction(viewerName)
        : textingInstruction(viewerName),
    scene,
    speakerName: null,
  }
}

/** Queues the TextJob that writes a new encounter's first text, so the
 * partner speaks first. It lands through landOpener. */
export async function queueOpener(
  auth: ChatAuth,
  thread: {
    id: number
    userId: number
    partnerKey: string
    botId: number | null
    characterId: number | null
  },
  system: string,
  names: { host: string; guest?: string | null },
) {
  const model = await chatFriendModel(auth, thread)
  if (!model) return false
  const viewerName = auth.user.username?.trim() || 'a friend'
  const prompt = await encounterPrompt(auth, thread.id, system, viewerName)
  if (!prompt.scene) return false
  const now = new Date()
  const key = CHAT_OPENER_JOB_PREFIX + thread.id + ':' + now.getTime()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        {
          role: 'system',
          content: [prompt.lead, prompt.tail].filter(Boolean).join('\n\n'),
        },
        {
          role: 'user',
          content: openerRequest(prompt.scene, viewerName, names),
        },
      ],
      format: 'text',
      maxTokens: replyTokenBudget(model, ENCOUNTER_OPENER_TOKENS),
      maxAttempts: 2,
      priority: ENCOUNTER_OPENER_PRIORITY,
      deadlineAt: new Date(
        now.getTime() + ENCOUNTER_OPENER_DEADLINE_MS,
      ).toISOString(),
      idempotencyKey: key,
    },
    textJobDefaultsFromEnv(process.env),
    now,
  )
  const job = await prisma.textJob.create({
    data: {
      userId: auth.user.id,
      provider: parsed.provider,
      model: parsed.model,
      priority: parsed.priority,
      deadlineAt: parsed.deadlineAt,
      notBefore: parsed.notBefore,
      maxAttempts: parsed.maxAttempts,
      idempotencyKey: key,
      request: JSON.stringify(parsed.request),
    },
  })
  await prisma.chatThread.update({
    where: { id: thread.id },
    data: { openerJobId: job.id },
  })
  return true
}

/** Lands a finished encounter opener once. It is dropped if the viewer
 * texted first, since their reply then answers them in the scene. */
export async function landOpener(thread: { id: number }) {
  const row = await prisma.chatThread.findUnique({
    where: { id: thread.id },
    select: { openerJobId: true, origin: true, scene: true },
  })
  if (!row?.openerJobId) return false
  const job = await prisma.textJob.findUnique({
    where: { id: row.openerJobId },
    select: { status: true, result: true, createdAt: true },
  })
  if (job && (job.status === 'PENDING' || job.status === 'CLAIMED')) return true
  const parts =
    job?.status === 'DONE' ? replyParts(jobText(job.result), row) : []
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.chatThread.updateMany({
      where: { id: thread.id, openerJobId: row.openerJobId },
      data: { openerJobId: null },
    })
    if (claimed.count !== 1 || !parts.length) return
    const texted = await tx.chatMessage.count({
      where: {
        threadId: thread.id,
        sender: 'USER',
        createdAt: { gt: job?.createdAt ?? new Date(0) },
      },
    })
    if (texted) return
    const now = new Date()
    for (const [index, part] of parts.entries()) {
      await tx.chatMessage.create({
        data: {
          threadId: thread.id,
          sender: 'PARTNER',
          content: part.content,
          expression: part.expression,
          speaker: part.speaker,
          status: 'DONE',
          createdAt: new Date(now.getTime() + index),
        },
      })
    }
    await tx.chatThread.update({
      where: { id: thread.id },
      data: { lastMessageAt: now, unreadCount: { increment: parts.length } },
    })
  })
  return false
}

/** A thread's partner card: a crossover is named for both Characters and
 * keyed by the thread. */
export function encounterCard(
  card: ChatPartnerCard,
  thread: { partnerKey: string; origin: string; scene: string | null },
): ChatPartnerCard {
  if (thread.origin !== 'CROSSOVER') return card
  return {
    ...card,
    key: thread.partnerKey,
    name: threadPartnerName(card.name, thread.origin, parseScene(thread.scene)),
  }
}
