// server/utils/chatForumBots.ts
//
// Rainbow Butterflies' writers, artists and directors as chat partners in
// Serendipity, and what a character who is there too knows about its own
// work. forumBotsShownTo() decides who may text a bot, so a private one
// answers its maker only, and a mature one only while mature content is on.
//
// A character of Kind Robots is not a partner twice: texting it there opens
// the character itself. What a bot made comes from its public posts alone, and the jobs
// that write for a private bot are sealed like a private forum's, because
// admins can list the text queue.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { viewerShowsMature } from './contentAccess'
import { creativeLink, rainbowSelf } from './creativeProfiles'
import { forumBotCrafts } from './forumBotCrafts'
import { forumBotsShownTo } from './forumBotStore'
import { forumBotWorks } from './forumBotWorks'
import { resolveRainbowAvatar } from './rainbowDirectory'
import { sealTextJobRequest } from './sealedJob'
import {
  partnerKey,
  type ChatPartnerCard,
  type ChatPartnerColumns,
} from '@/utils/chatFriend'
import {
  creativeProfilesPrompt,
  forumBotPersonaPrompt,
  recentWorkPrompt,
} from '@/utils/creativeProfiles'
import { FORUM_BOT_KINDS, isForumBotKind } from '@/utils/forumBots'

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>
type ThreadPartner = Partial<ChatPartnerColumns>

const RECENT_WORKS = 4

async function textableBots(
  auth: AuthGuardResult,
  allAges = false,
): Promise<Prisma.ForumBotWhereInput> {
  return {
    AND: [
      await forumBotsShownTo(auth),
      allAges || !viewerShowsMature(auth.user) ? { isMature: false } : {},
    ],
  }
}

function kindLabel(kind: string): string {
  return isForumBotKind(kind) ? FORUM_BOT_KINDS[kind].label : 'Character'
}

function forumBotPartnerCard(bot: BotRow): ChatPartnerCard {
  return {
    kind: 'FORUM_BOT',
    id: bot.id,
    key: partnerKey('FORUM_BOT', bot.id),
    name: bot.name,
    label: kindLabel(bot.kind),
    imagePath: resolveRainbowAvatar(bot),
    isPreset: false,
    isMature: bot.isMature,
    forumKind: bot.kind,
  }
}

/** One page of Rainbow bots to text, one row more when there are others. */
export async function listForumBotPartners(
  auth: AuthGuardResult,
  options: { query: string; allAges: boolean; skip: number; take: number },
): Promise<ChatPartnerCard[]> {
  const query = options.query.toLowerCase()
  const kinds = Object.entries(FORUM_BOT_KINDS)
    .filter(([, kind]) => kind.label.toLowerCase().includes(query))
    .map(([kind]) => kind)
  const rows = await prisma.forumBot.findMany({
    where: {
      AND: [
        await textableBots(auth, options.allAges),
        { chatBotId: null, characterId: null },
        query
          ? { OR: [{ name: { contains: query } }, { kind: { in: kinds } }] }
          : {},
      ],
    },
    orderBy: [{ kind: 'desc' }, { name: 'asc' }, { id: 'asc' }],
    skip: options.skip,
    take: options.take,
  })
  return rows.map(forumBotPartnerCard)
}

export async function loadForumBotPartner(auth: AuthGuardResult, id: number) {
  const bot = await prisma.forumBot.findFirst({
    where: { AND: [{ id }, await textableBots(auth)] },
  })
  if (!bot) return null
  const crafts = (await forumBotCrafts([bot])).get(bot.id) ?? []
  return {
    card: forumBotPartnerCard(bot),
    system: forumBotPersonaPrompt({ ...bot, crafts }),
  }
}

/** The character of Kind Robots a bot is, when this viewer may meet it. Null
 * for a bot that is only itself. */
export async function characterBehindBot(auth: AuthGuardResult, id: number) {
  const bot = await prisma.forumBot.findFirst({
    where: { AND: [{ id }, await textableBots(auth)] },
    select: { chatBotId: true, characterId: true },
  })
  if (bot?.chatBotId) return { kind: 'BOT' as const, id: bot.chatBotId }
  return bot?.characterId
    ? { kind: 'CHARACTER' as const, id: bot.characterId }
    : null
}

export async function forumBotPartnerCards(
  auth: AuthGuardResult,
  ids: readonly number[],
): Promise<ChatPartnerCard[]> {
  if (!ids.length) return []
  const rows = await prisma.forumBot.findMany({
    where: { AND: [{ id: { in: [...ids] } }, await textableBots(auth)] },
  })
  return rows.map(forumBotPartnerCard)
}

async function selfOf(
  auth: AuthGuardResult,
  kind: 'BOT' | 'CHARACTER',
  id: number,
): Promise<BotRow | null> {
  return rainbowSelf(
    creativeLink(kind, id),
    await textableBots(auth),
    auth.user.id,
  )
}

/** What a partner knows about its own work on Rainbow Butterflies. What a
 * Character believes is part of its persona already. */
export async function creativePersona(
  auth: AuthGuardResult,
  kind: 'BOT' | 'CHARACTER',
  id: number,
): Promise<string> {
  const bot = await selfOf(auth, kind, id)
  if (!bot) return ''
  const crafts = (await forumBotCrafts([bot])).get(bot.id) ?? []
  return creativeProfilesPrompt(crafts, kind === 'BOT' ? bot : {})
}

/** What the partner made lately, from public forums only. */
export async function recentWorkNote(
  auth: AuthGuardResult,
  thread: ThreadPartner,
): Promise<string> {
  const botId =
    thread.forumBotId ??
    (thread.botId
      ? await selfOf(auth, 'BOT', thread.botId)
      : thread.characterId
        ? await selfOf(auth, 'CHARACTER', thread.characterId)
        : null
    )?.id
  if (!botId) return ''
  const { works } = await forumBotWorks({
    botId,
    auth: null,
    type: 'all',
    before: null,
  })
  return recentWorkPrompt(
    works
      .toSorted((a, b) => b.post.at.getTime() - a.post.at.getTime())
      .slice(0, RECENT_WORKS)
      .map((work) => ({
        type: work.type,
        title: work.film?.title || work.post.title || work.post.content,
      })),
  )
}

/** A chat job's stored request, sealed when it writes for a private bot. */
export async function chatJobRequest<
  T extends { maxTokens: number; temperature: number | null; format: string },
>(thread: ThreadPartner, request: T): Promise<string> {
  if (!thread.forumBotId) return JSON.stringify(request)
  const bot = await prisma.forumBot.findUnique({
    where: { id: thread.forumBotId },
    select: { isPublic: true },
  })
  return bot?.isPublic ? JSON.stringify(request) : sealTextJobRequest(request)
}
