// server/utils/chatForumBots.ts
//
// Rainbow Butterflies' writers, artists and directors as chat partners in
// Serendipity, and what a character with creative profiles knows about its
// own work. forumBotsShownTo() decides who may text a bot, so a private one
// answers its maker only, and a mature one only while mature content is on.
//
// A creative profile is not a partner of its own: texting it opens its
// character. What a bot made comes from its public posts alone, and the jobs
// that write for a private bot are sealed like a private forum's, because
// admins can list the text queue.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { viewerShowsMature } from './contentAccess'
import { creativeLink } from './creativeProfiles'
import { forumBotCrafts, type StoredCraft } from './forumBotCrafts'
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
import {
  FORUM_BOT_CRAFTS,
  FORUM_BOT_KINDS,
  isForumBotKind,
} from '@/utils/forumBots'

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

/** The character a creative profile stands for, when this viewer may meet the
 * profile. Null for a bot that is only itself. */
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

/** The creative profiles of a character this viewer may see, their own first,
 * one of each kind. */
export async function creativeProfilesOf(
  auth: AuthGuardResult,
  kind: 'BOT' | 'CHARACTER',
  id: number,
): Promise<BotRow[]> {
  const link = creativeLink(kind, id)
  if (!link) return []
  const linked = { ...link, isActive: true }
  if (!(await prisma.forumBot.count({ where: linked }))) return []
  const rows = await prisma.forumBot.findMany({
    where: { AND: [linked, await textableBots(auth)] },
    orderBy: { id: 'asc' },
  })
  const mine = (row: BotRow) => Number(row.userId === auth.user.id)
  return [
    ...new Map(
      rows
        .sort((a, b) => mine(a) - mine(b) || b.id - a.id)
        .map((row) => [row.kind, row] as const),
    ).values(),
  ].sort((a, b) => b.kind.localeCompare(a.kind))
}

export async function creativePersona(
  auth: AuthGuardResult,
  kind: 'BOT' | 'CHARACTER',
  id: number,
): Promise<string> {
  const crafts = await creativeCraftsOf(auth, kind, id)
  return creativeProfilesPrompt(
    crafts.map(({ craft }) => craft),
    crafts.find(({ bot }) => bot.philosophies)?.bot,
  )
}

/** Each craft of a character once it has a profile, and the bot behind it. */
export async function creativeCraftsOf(
  auth: AuthGuardResult,
  kind: 'BOT' | 'CHARACTER',
  id: number,
): Promise<Array<{ bot: BotRow; craft: StoredCraft }>> {
  const rows = await creativeProfilesOf(auth, kind, id)
  const crafts = await forumBotCrafts(rows)
  const main = rows.find((row) => row.userId === auth.user.id) ?? rows[0]
  return FORUM_BOT_CRAFTS.flatMap((name) => {
    const bot = rows.find((row) => row.kind === name) ?? main
    const craft = bot && crafts.get(bot.id)?.find((c) => c.kind === name)
    return bot && craft ? [{ bot, craft }] : []
  })
}

/** What the partner made lately, from public forums only. */
export async function recentWorkNote(
  auth: AuthGuardResult,
  thread: ThreadPartner,
): Promise<string> {
  const ids = thread.forumBotId
    ? [thread.forumBotId]
    : thread.botId
      ? (await creativeProfilesOf(auth, 'BOT', thread.botId)).map((b) => b.id)
      : thread.characterId
        ? (await creativeProfilesOf(auth, 'CHARACTER', thread.characterId)).map(
            (bot) => bot.id,
          )
        : []
  if (!ids.length) return ''
  const pages = await Promise.all(
    ids.map((botId) =>
      forumBotWorks({ botId, auth: null, type: 'all', before: null }),
    ),
  )
  return recentWorkPrompt(
    pages
      .flatMap((page) => page.works)
      .sort((a, b) => b.post.at.getTime() - a.post.at.getTime())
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
