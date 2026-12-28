// /server/utils/creativeProfileRoute.ts
//
// What Serendipity's creative profile panel reads and saves. Saving goes
// through saveForumBot, so every rule for a bot holds for a profile too.
import type { AuthGuardResult } from './authGuard'
import { creativeProfilesOf } from './chatForumBots'
import {
  creativeIdentityOf,
  creativeLink,
  isLinked,
  mayGiveProfile,
  refreshProfileIdentity,
  type CreativeIdentity,
} from './creativeProfiles'
import { refuse } from './forumBotRoute'
import {
  forumBotDetails,
  ownForumBot,
  removeForumBot,
  saveForumBot,
  wakeForumBot,
} from './forumBotStore'
import { loadChatPartner } from './chatFriendService'
import prisma from './prisma'
import { parsePartnerRef } from '~/utils/chatFriend'
import {
  creativeLabel,
  parseCreativeProfile,
  sameInfluences,
} from '~/utils/creativeProfiles'
import { userIsAdmin } from './authUser'

type Ref = { kind: 'BOT' | 'CHARACTER'; id: number }

export type CreativeProfileView = {
  id: number
  kind: string
  inspirations: string
  style: string
  statement: string
  isPublic: boolean
  isMature: boolean
  mine: boolean
  madeBy: string
  approved: boolean
  jobs: number
}

export type CreativePanelView = {
  name: string
  /** Whether this viewer may add profiles to the character. */
  canEdit: boolean
  /** A private character's profiles are private too. */
  canShare: boolean
  isMature: boolean
  /** Another member's profile works once an admin has approved it. */
  needsApproval: boolean
  profiles: CreativeProfileView[]
}

async function characterOf(
  auth: AuthGuardResult,
  value: unknown,
): Promise<{ ref: Ref; character: CreativeIdentity }> {
  const ref = parsePartnerRef(value)
  if (!ref || ref.kind === 'FORUM_BOT') refuse(400, 'Pick a character.')
  const link = creativeLink(ref.kind, ref.id)
  const [partner, character] = await Promise.all([
    loadChatPartner(auth, ref.kind, ref.id),
    link && creativeIdentityOf(link),
  ])
  if (!partner || !character) refuse(404, 'That character was not found.')
  return { ref: { kind: ref.kind, id: ref.id }, character }
}

export async function creativePanel(
  auth: AuthGuardResult,
  value: unknown,
): Promise<CreativePanelView> {
  const { ref, character } = await characterOf(auth, value)
  await refreshProfileIdentity(character)
  const profiles = await forumBotDetails(
    await creativeProfilesOf(auth, ref.kind, ref.id),
    auth,
  )
  return {
    name: character.shownName,
    canEdit: mayGiveProfile(auth, character),
    canShare: character.isPublic,
    isMature: character.isMature,
    needsApproval: !userIsAdmin(auth.user),
    profiles: profiles.map((bot) => ({
      id: bot.id,
      kind: bot.kind,
      inspirations: bot.inspirations,
      style: bot.style,
      statement: bot.statement,
      isPublic: bot.isPublic,
      isMature: bot.isMature,
      mine: bot.mine,
      madeBy: bot.madeBy,
      approved: bot.approved,
      jobs: bot.schedules.length,
    })),
  }
}

/** Give a character a profile, or change the one it has. */
export async function saveCreativeProfile(
  auth: AuthGuardResult,
  value: unknown,
): Promise<CreativePanelView> {
  const { character } = await characterOf(auth, value)
  if (!mayGiveProfile(auth, character)) {
    refuse(403, 'Only the owner of this character can give it a profile.')
  }
  const parsed = parseCreativeProfile(value)
  if (!parsed.ok) refuse(400, parsed.reason)
  const input = parsed.value
  const own = await prisma.forumBot.findMany({
    where: { ...character.link, userId: auth.user.id, isActive: true },
  })
  const twin = own.find(
    (bot) =>
      bot.kind !== input.kind &&
      sameInfluences(bot.inspirations, input.inspirations),
  )
  if (twin) {
    refuse(
      400,
      `These are the ${creativeLabel(twin.kind).toLowerCase()}’s influences. Give the ${creativeLabel(input.kind).toLowerCase()} different ones.`,
    )
  }
  const existing = own.find((bot) => bot.kind === input.kind) ?? null
  const before = existing && (await forumBotDetails([existing], auth))[0]!
  const bot = await saveForumBot(
    auth,
    {
      ...(before
        ? {
            bio: before.bio,
            role: before.role,
            loras: before.loras,
            checkpoints: before.checkpoints,
            film: before.film,
            schedules: before.schedules,
            isMature: before.isMature,
          }
        : { bio: character.bio, enabled: true }),
      ...input,
    },
    existing,
    character.link,
  )
  if (bot.enabled) await wakeForumBot(bot.id)
  return creativePanel(auth, value)
}

export async function removeCreativeProfile(
  auth: AuthGuardResult,
  id: number,
): Promise<void> {
  const bot = await ownForumBot(auth, id)
  if (!isLinked(bot)) refuse(404, 'That profile was not found.')
  await removeForumBot(bot)
}
