// /server/utils/creativeProfileRoute.ts
//
// What Serendipity's creative profile panel reads and saves. Saving goes
// through saveForumBot, so every rule for a bot holds for a profile too.
import type { AuthGuardResult } from './authGuard'
import { creativeCraftsOf } from './chatForumBots'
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
import { parseCreativeProfile } from '~/utils/creativeProfiles'
import { userIsAdmin } from './authUser'
import { forumBotCraftFor } from '~/utils/forumBots'

type Ref = { kind: 'BOT' | 'CHARACTER'; id: number }

export type CreativeProfileView = {
  /** The bot behind it, which may stand behind the others too. */
  id: number
  kind: string
  inspirations: string
  style: string
  statement: string
  /** Filled in to start with; nobody wrote it yet. */
  isSuggested: boolean
  /** What the bot was made for. Removing that removes the bot. */
  isMain: boolean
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
  const crafts = await creativeCraftsOf(auth, ref.kind, ref.id)
  const details = await forumBotDetails(
    [...new Map(crafts.map(({ bot }) => [bot.id, bot])).values()],
    auth,
  )
  return {
    name: character.shownName,
    canEdit: mayGiveProfile(auth, character),
    canShare: character.isPublic,
    isMature: character.isMature,
    needsApproval: !userIsAdmin(auth.user),
    profiles: crafts.map(({ bot: { id }, craft }) => {
      const bot = details.find((entry) => entry.id === id)!
      return {
        id,
        kind: craft.kind,
        inspirations: craft.inspirations,
        style: craft.style,
        statement: craft.statement,
        isSuggested: craft.isSuggested,
        isMain: craft.kind === bot.kind,
        isPublic: bot.isPublic,
        isMature: bot.isMature,
        mine: bot.mine,
        madeBy: bot.madeBy,
        approved: bot.approved,
        jobs: bot.schedules.filter(
          (job) => forumBotCraftFor(job.action) === craft.kind,
        ).length,
      }
    }),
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
    orderBy: { id: 'asc' },
  })
  // The bot that is known for this craft, else the one that has it as well.
  const existing = own.find((bot) => bot.kind === input.kind) ?? own[0] ?? null
  const before = existing && (await forumBotDetails([existing], auth))[0]!
  const bot = await saveForumBot(
    auth,
    before
      ? before.kind === input.kind
        ? { ...before, crafts: [], ...input }
        : {
            ...before,
            isPublic: input.isPublic,
            crafts: [
              {
                ...before.crafts.find(({ kind }) => kind === input.kind),
                ...input,
              },
            ],
          }
      : { bio: character.bio, enabled: true, ...input },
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
