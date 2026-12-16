// server/utils/chatFriendService.ts
//
// Chat Friend texting (chat-friend phase 1). Texts are answered by local
// TextJobs that wait for the next art boundary, so art never pauses. Every
// read of a thread syncs its USER texts with their reply jobs: the job's
// status becomes the receipt (Delivered, Read, typing) and a DONE job lands
// once as the PARTNER reply. The feature switch is QueueControl row 3, and a
// missing row means chat is resting.
import type { H3Event } from 'h3'
import prisma from './prisma'
import { requireVoiceSettingUser } from './characterVoiceSettings'
import { visibilityWhere, viewerShowsMature } from './contentAccess'
import { serendipityChatModels } from './serendipityChatModels'
import { recallForPrompt } from './chatFriendMemoryService'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import {
  buildBotPersonaPrompt,
  buildCharacterPersonaPrompt,
} from '@/utils/personaPrompt'
import {
  CHAT_FRIEND_REPLY_DEADLINE_MS,
  CHAT_FRIEND_REPLY_PRIORITY,
  CHAT_FRIEND_REPLY_TOKENS,
  awayLine,
  parseAwayLines,
  serializeAwayLines,
  cleanReply,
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
import { CHAT_CALL_TURN_KIND } from '@/utils/chatFriendCall'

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
  presentation: true,
  voice: true,
  sampleResponse: true,
  imagePath: true,
  awayLines: true,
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
}): ChatPartnerCard {
  return {
    kind: 'BOT',
    id: row.id,
    key: partnerKey('BOT', row.id),
    name: row.name,
    label: trimmed(row.tagline) || trimmed(row.subtitle),
    imagePath: row.avatarImage || row.imagePath || null,
    isPreset: row.BotType === 'CHATBOT',
  }
}

function characterWhere(auth: ChatAuth) {
  return visibilityWhere(
    auth.user,
    { isPublic: true, isMature: true, packGated: true },
    auth.isAdmin,
  )
}

function botWhere(auth: ChatAuth) {
  return visibilityWhere(
    auth.user,
    { isPublic: true, isMature: true },
    auth.isAdmin,
  )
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

export async function listChatPartners(auth: ChatAuth, search: string) {
  const query = search.trim().slice(0, 80)
  if (!query) await ensureChatPresets()
  const characterVisible = await characterWhere(auth)
  const botVisible = await botWhere(auth)
  const presetWhere = {
    AND: [botVisible, { isActive: true, BotType: 'CHATBOT' }],
  }
  const characterFilter = {
    AND: [
      characterVisible,
      { isActive: true },
      ...(query ? [{ name: { contains: query } }] : []),
    ],
  }
  const [bots, characters] = await Promise.all([
    query
      ? Promise.resolve([])
      : prisma.bot.findMany({
          where: presetWhere,
          select: botSelect,
          orderBy: { name: 'asc' },
          take: 60,
        }),
    prisma.character.findMany({
      where: characterFilter,
      select: characterSelect,
      orderBy: [{ imagePath: 'desc' }, { name: 'asc' }],
      take: 120,
    }),
  ])
  return {
    presets: [
      ...bots.filter((bot) => CHAT_FRIEND_PRESET_SLUGS.has(bot.slug ?? '')),
      ...bots.filter((bot) => !CHAT_FRIEND_PRESET_SLUGS.has(bot.slug ?? '')),
    ].map(botCard),
    characters: characters.map(characterCard),
  }
}

export async function loadChatPartner(
  auth: ChatAuth,
  kind: ChatPartnerKind,
  id: number,
) {
  if (kind === 'BOT') {
    const visible = await botWhere(auth)
    const bot = await prisma.bot.findFirst({
      where: { AND: [visible, { id, isActive: true }] },
      select: botSelect,
    })
    if (!bot) return null
    return {
      card: botCard(bot),
      system: buildBotPersonaPrompt(bot),
      awayLines: parseAwayLines(bot.awayLines),
      openers: presetBySlug(bot.slug)?.openers ?? [],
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
    system: buildCharacterPersonaPrompt(character),
    awayLines: parseAwayLines(character.awayLines),
    openers: [] as string[],
  }
}

export async function partnerCards(
  auth: ChatAuth,
  threads: readonly { botId: number | null; characterId: number | null }[],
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
  for (const bot of bots) cards.set(partnerKey('BOT', bot.id), botCard(bot))
  for (const character of characters)
    cards.set(partnerKey('CHARACTER', character.id), characterCard(character))
  return cards
}

export async function expressionArt(kind: ChatPartnerKind, id: number) {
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
}): { kind: ChatPartnerKind; id: number } | null {
  if (thread.partnerKind === 'BOT' && thread.botId)
    return { kind: 'BOT', id: thread.botId }
  if (thread.partnerKind === 'CHARACTER' && thread.characterId)
    return { kind: 'CHARACTER', id: thread.characterId }
  return null
}

function jobText(result: string | null): string {
  if (!result) return ''
  try {
    const parsed = JSON.parse(result) as { text?: unknown }
    return typeof parsed.text === 'string' ? parsed.text : ''
  } catch {
    return ''
  }
}

/** Reads each waiting USER text's reply job and applies what it shows. */
export async function syncThreadReplies(threadId: number) {
  const waiting = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
      textJobId: { not: null },
    },
    select: { id: true, kind: true, status: true, textJobId: true },
  })
  if (!waiting.length) return
  const jobs = await prisma.textJob.findMany({
    where: { id: { in: waiting.map((row) => row.textJobId!) } },
    select: { id: true, status: true, result: true, error: true },
  })
  for (const message of waiting) {
    const job = jobs.find((row) => row.id === message.textJobId)
    const receipt: ChatMessageStatus = job
      ? receiptFromJob(job.status)
      : 'FAILED'
    if (receipt === 'DONE') {
      const reply = cleanReply(jobText(job?.result ?? null))
      if (!reply.content) {
        await prisma.chatMessage.updateMany({
          where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
          data: { status: 'FAILED', error: 'The reply came back empty.' },
        })
        continue
      }
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.chatMessage.updateMany({
          where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
          data: { status: 'DONE' },
        })
        if (claimed.count !== 1) return
        const onCall = message.kind === CALL_KIND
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
        await tx.chatMessage.create({
          data: {
            threadId,
            sender: 'PARTNER',
            kind: onCall ? CALL_KIND : 'TEXT',
            content: reply.content,
            expression: reply.expression,
            status: 'DONE',
            replyToId: message.id,
            createdAt: now,
          },
        })
        await tx.chatThread.update({
          where: { id: threadId },
          data: onCall
            ? { lastMessageAt: now }
            : { lastMessageAt: now, unreadCount: { increment: 1 } },
        })
      })
      continue
    }
    if (receipt === 'FAILED') {
      await prisma.chatMessage.updateMany({
        where: { id: message.id, status: { in: ['DELIVERED', 'READ'] } },
        data: {
          status: 'FAILED',
          error: (job?.error || 'The reply did not finish.').slice(0, 300),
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
}

/** Queues one reply job for the newest unanswered USER text, unless a reply
 * is already on its way. Older unanswered texts ride along in its history. */
export async function ensureReplyJob(
  auth: ChatAuth,
  thread: {
    id: number
    userId: number
    partnerKey: string
    botId: number | null
    characterId: number | null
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
    select: { id: true },
  })
  if (!target) return { queued: false, issue: null }
  const models = await serendipityChatModels(viewerShowsMature(auth.user))
  const model = models.standard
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
  const recent = await prisma.chatMessage.findMany({
    where: { threadId: thread.id, sender: { in: ['USER', 'PARTNER'] } },
    orderBy: { id: 'desc' },
    take: 24,
    select: { id: true, sender: true, content: true, status: true },
  })
  const ordered = recent.reverse()
  const unanswered = ordered.filter(
    (row) => row.sender === 'USER' && row.status === 'DELIVERED',
  )
  const answered = ordered.filter(
    (row) => !(row.sender === 'USER' && row.status === 'DELIVERED'),
  )
  const turns = historyMessages([...answered, ...unanswered])
  if (!turns.length || turns[turns.length - 1]!.role !== 'user')
    return { queued: false, issue: null }
  const viewerName = auth.user.username?.trim() || 'a friend'
  const memory = await recallForPrompt(
    auth,
    thread,
    unanswered.map((row) => row.content),
  )
  const now = new Date()
  const key = replyJobKey(thread.id, target.id) + ':' + now.getTime()
  const parsed = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      messages: [
        {
          role: 'system',
          content: [system, memory, textingInstruction(viewerName)]
            .filter(Boolean)
            .join('\n\n'),
        },
        ...turns,
      ],
      format: 'text',
      maxTokens: CHAT_FRIEND_REPLY_TOKENS,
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
          request: JSON.stringify(parsed.request),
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

export async function threadActivity(
  threadId: number,
  name: string,
  lines: readonly string[] = [],
) {
  const waiting = await prisma.chatMessage.findMany({
    where: {
      threadId,
      sender: 'USER',
      status: { in: ['DELIVERED', 'READ'] },
    },
    orderBy: { id: 'desc' },
    select: { id: true, status: true },
    take: 20,
  })
  const reading = waiting.find((row) => row.status === 'READ')
  const status: ChatMessageStatus | null = reading
    ? 'READ'
    : waiting.length
      ? 'DELIVERED'
      : null
  const activity = partnerActivity(
    status,
    status === 'DELIVERED' ? await artIsBusy() : false,
  )
  return {
    activity,
    awayLine:
      activity === 'busy' ? awayLine(name, waiting[0]?.id ?? 0, lines) : null,
  }
}

export function publicChatMessage(row: {
  id: number
  createdAt: Date
  sender: string
  kind: string
  content: string
  expression: string | null
  status: string
  error: string | null
}) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    sender: row.sender,
    kind: row.kind,
    content: row.content,
    expression: row.expression,
    status: row.status,
    error: row.error,
  }
}

/** Admin edit of a partner's away lines; empty clears back to the defaults. */
export async function setPartnerAwayLines(
  kind: ChatPartnerKind,
  id: number,
  lines: readonly string[],
) {
  const awayLines = serializeAwayLines(lines)
  if (kind === 'BOT')
    await prisma.bot.update({ where: { id }, data: { awayLines } })
  else await prisma.character.update({ where: { id }, data: { awayLines } })
}
