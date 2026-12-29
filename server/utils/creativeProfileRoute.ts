// /server/utils/creativeProfileRoute.ts
//
// A character of Kind Robots and its life on Rainbow Butterflies, as its card,
// its page and Serendipity show it: what it makes, whether it is there, and
// bringing one or several over. Saving goes through saveForumBot, so every
// rule for a bot holds here too.
import type { H3Event } from 'h3'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { loadChatPartner, requireChatFriendUser } from './chatFriendService'
import { canViewWithMaturity } from './contentAccess'
import {
  creativeIdentityOf,
  creativeLink,
  isLinked,
  mayBringOver,
  rainbowSelf,
  type CreativeIdentity,
} from './creativeProfiles'
import { errorHandler } from './error'
import { startingCrafts, type StoredCraft } from './forumBotCrafts'
import { refuse } from './forumBotRoute'
import { personAsking } from './forumRooms'
import {
  forumBotDetails,
  forumBotsShownTo,
  ownForumBot,
  removeForumBot,
  saveForumBot,
  type ForumBotDetail,
} from './forumBotStore'
import prisma from './prisma'
import { parsePartnerRef } from '~/utils/chatFriend'
import { parseCreativeProfile } from '~/utils/creativeProfiles'
import {
  FORUM_BOTS_AT_ONCE,
  forumBotCraftFor,
  type ForumBotKind,
} from '~/utils/forumBots'
import type { ForumBotMind } from '~/utils/forumBotMind'

type Ref = { kind: 'BOT' | 'CHARACTER'; id: number }

export type CreativeCraftView = {
  kind: ForumBotKind
  inspirations: string
  style: string
  statement: string
  /** Filled in to start with; nobody changed it yet. */
  isSuggested: boolean
  jobs: number
}

export type CreativePanelView = {
  partnerKind: Ref['kind']
  partnerId: number
  name: string
  /** Whether this viewer may bring the character over. */
  canBring: boolean
  /** A private character is private there too. */
  canShare: boolean
  isMature: boolean
  /** Another member's character works once an admin has approved it. */
  needsApproval: boolean
  mind: ForumBotMind | null
  /** What it does, the craft it is known for first. */
  crafts: CreativeCraftView[]
  /** Who it is on Rainbow Butterflies, once it is there. */
  rainbow: {
    id: number
    mine: boolean
    madeBy: string
    isPublic: boolean
    approved: boolean
  } | null
}

export type BroughtOver = {
  joined: Array<{ id: number; characterId: number | null; name: string }>
  skipped: Array<{ name: string; reason: string }>
}

function refOf(value: unknown): Ref {
  const ref = parsePartnerRef(value)
  if (!ref || ref.kind === 'FORUM_BOT') refuse(400, 'Pick a character.')
  return { kind: ref.kind, id: ref.id }
}

/** Who asks about this one. Characters have a public page; the Bots who can be
 * texted are Serendipity's. */
export async function whoAsks(
  event: H3Event,
  value: unknown,
): Promise<AuthGuardResult | null> {
  return refOf(value).kind === 'BOT'
    ? requireChatFriendUser(event)
    : personAsking(event)
}

async function characterOf(
  auth: AuthGuardResult | null,
  ref: Ref,
): Promise<CreativeIdentity> {
  const character = await creativeIdentityOf(creativeLink(ref.kind, ref.id)!)
  const shown =
    ref.kind === 'BOT'
      ? auth && (await loadChatPartner(auth, 'BOT', ref.id))
      : await characterShownTo(auth, ref.id)
  if (!character?.isActive || !shown) {
    refuse(404, 'That character was not found.')
  }
  return character
}

async function characterShownTo(
  auth: AuthGuardResult | null,
  id: number,
): Promise<boolean> {
  const row = await prisma.character.findUnique({ where: { id } })
  return row !== null && (await canViewWithMaturity(row, null, auth?.user))
}

export async function creativePanel(
  auth: AuthGuardResult | null,
  value: unknown,
): Promise<CreativePanelView> {
  const ref = refOf(value)
  const character = await characterOf(auth, ref)
  const row = await rainbowSelf(
    character.link,
    await forumBotsShownTo(auth),
    auth?.user.id ?? null,
  )
  const bot = row && (await forumBotDetails([row], auth))[0]!
  const crafts: ReadonlyArray<
    Pick<StoredCraft, 'inspirations' | 'style' | 'statement'> & {
      kind: string
      isSuggested: boolean
    }
  > =
    bot?.crafts ??
    (await startingCrafts({
      name: character.name,
      characterId: character.link.characterId,
    }))
  return {
    partnerKind: ref.kind,
    partnerId: ref.id,
    name: character.shownName,
    canBring: auth !== null && mayBringOver(auth, character),
    canShare: character.isPublic,
    isMature: character.isMature,
    needsApproval: auth !== null && !userIsAdmin(auth.user),
    mind: character.mind ?? (bot && mindShown(bot)),
    crafts: crafts.map((craft) => ({
      kind: craft.kind as ForumBotKind,
      inspirations: craft.inspirations,
      style: craft.style,
      statement: craft.statement,
      isSuggested: craft.isSuggested,
      jobs:
        bot?.schedules.filter(
          (job) => forumBotCraftFor(job.action) === craft.kind,
        ).length ?? 0,
    })),
    rainbow: bot && {
      id: bot.id,
      mine: bot.mine,
      madeBy: bot.madeBy,
      isPublic: bot.isPublic,
      approved: bot.approved,
    },
  }
}

function mindShown(bot: ForumBotDetail): ForumBotMind {
  const { education, philosophers, philosophies } = bot
  return { education, philosophers, philosophies }
}

/** Change one craft of a character that is there, or whether it is shared. */
export async function saveCreativeProfile(
  auth: AuthGuardResult,
  value: unknown,
): Promise<CreativePanelView> {
  const ref = refOf(value)
  const character = await characterOf(auth, ref)
  const own = await prisma.forumBot.findFirst({
    where: { ...character.link, userId: auth.user.id, isActive: true },
    orderBy: { id: 'asc' },
  })
  if (!own) refuse(404, 'Bring them to Rainbow Butterflies first.')
  const before = (await forumBotDetails([own], auth))[0]!
  const { kind, isPublic } = value as { kind?: unknown; isPublic?: unknown }
  if (kind === undefined && typeof isPublic === 'boolean') {
    await saveForumBot(auth, { ...before, crafts: [], isPublic }, own)
    return creativePanel(auth, value)
  }
  const parsed = parseCreativeProfile(value)
  if (!parsed.ok) refuse(400, parsed.reason)
  const input = parsed.value
  await saveForumBot(
    auth,
    before.kind === input.kind
      ? { ...before, crafts: [], ...input }
      : {
          ...before,
          crafts: [
            {
              ...before.crafts.find((craft) => craft.kind === input.kind),
              ...input,
            },
          ],
        },
    own,
  )
  return creativePanel(auth, value)
}

/** Bring characters to Rainbow Butterflies, each as one Character who writes,
 * makes art and makes films. They get no jobs: those are their owner's to
 * give. One that can't come never stops the others. */
export async function bringOver(
  auth: AuthGuardResult,
  value: unknown,
): Promise<BroughtOver> {
  const sent = (value as { partners?: unknown } | null)?.partners
  const refs = new Map(
    (Array.isArray(sent) ? sent : []).map((entry) => {
      const ref = refOf(entry)
      return [`${ref.kind}:${ref.id}`, ref] as const
    }),
  )
  if (!refs.size) refuse(400, 'Choose at least one character.')
  if (refs.size > FORUM_BOTS_AT_ONCE) {
    refuse(400, `Choose at most ${FORUM_BOTS_AT_ONCE} at once.`)
  }
  const done: BroughtOver = { joined: [], skipped: [] }
  for (const ref of refs.values()) {
    const character = await creativeIdentityOf(creativeLink(ref.kind, ref.id)!)
    if (!character || !mayBringOver(auth, character)) {
      done.skipped.push({
        name: character?.isPublic ? character.shownName : 'One of them',
        reason: 'Only their owner can bring them.',
      })
      continue
    }
    const { link, shownName: name, bio, isPublic, isMature } = character
    const [best] = await startingCrafts({
      name: character.name,
      characterId: link.characterId,
    })
    try {
      const bot = await saveForumBot(
        auth,
        { ...best, bio, isPublic, isMature, enabled: true },
        null,
        link,
      )
      done.joined.push({ id: bot.id, characterId: link.characterId, name })
    } catch (error) {
      const { message, statusCode } = errorHandler(error)
      if ((statusCode ?? 500) >= 500) throw error
      done.skipped.push({ name, reason: message })
    }
  }
  return done
}

/** The characters that are on Rainbow Butterflies already, by Character id. */
export async function charactersThere(
  auth: AuthGuardResult | null,
): Promise<Array<{ characterId: number; botId: number }>> {
  const rows = await prisma.forumBot.findMany({
    where: {
      AND: [{ characterId: { not: null } }, await forumBotsShownTo(auth)],
    },
    orderBy: { id: 'asc' },
    select: { id: true, userId: true, characterId: true },
  })
  const there = new Map<number, number>()
  for (const row of rows) {
    if (row.userId === auth?.user.id || !there.has(row.characterId!)) {
      there.set(row.characterId!, row.id)
    }
  }
  return [...there].map(([characterId, botId]) => ({ characterId, botId }))
}

export async function removeCreativeProfile(
  auth: AuthGuardResult,
  id: number,
): Promise<void> {
  const bot = await ownForumBot(auth, id)
  if (!isLinked(bot)) refuse(404, 'That character was not found.')
  await removeForumBot(bot)
}
