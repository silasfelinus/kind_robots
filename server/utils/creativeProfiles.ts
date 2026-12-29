// /server/utils/creativeProfiles.ts
//
// Characters of Kind Robots on Rainbow Butterflies. One that joined is a
// ForumBot with `characterId` set, or `chatBotId` for a Bot who can be texted
// in Serendipity, so its jobs, limits and approval are those of every other
// bot (forumBotStore.ts). What is special here is whose it is:
//
//   - only the character's owner or an admin can bring it over, and an admin
//     can't use somebody else's private character;
//   - its name, its portrait and what it believes are the Character's. The
//     bot carries copies, which asTheyAre() brings up to date;
//   - a private character stays private there and a mature one stays mature.
//     When a character turns private, mature or is removed later, it
//     disappears for others and stops working in public.
//
// Nothing here reads chats or PartnerMemory, so what someone tells a character
// in private never reaches its forum work.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import {
  characterFacts,
  creativeBio,
  creativeName,
} from '~/utils/creativeProfiles'
import type { ForumBotMind } from '~/utils/forumBotMind'
import { forumBotAvatar } from '~/utils/forumBots'
import { companionOfSlug } from '~/utils/voiceNote'

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>

export type CreativeLink = {
  chatBotId: number | null
  characterId: number | null
}

export type CreativeIdentity = {
  link: CreativeLink
  userId: number | null
  name: string
  /** Its name as it is on Kind Robots. */
  shownName: string
  avatarImage: string | null
  bio: string
  /** What the Character believes, or null when nobody was asked yet. A chat
   * bot has none of its own. */
  mind: ForumBotMind | null
  isActive: boolean
  isPublic: boolean
  isMature: boolean
}

export const isLinked = (bot: CreativeLink) =>
  bot.chatBotId !== null || bot.characterId !== null

export function creativeLink(kind: string, id: number): CreativeLink | null {
  if (kind === 'BOT') return { chatBotId: id, characterId: null }
  return kind === 'CHARACTER' ? { chatBotId: null, characterId: id } : null
}

const linkKey = (link: CreativeLink) =>
  link.chatBotId !== null ? `b${link.chatBotId}` : `c${link.characterId}`

function portrait(path: string | null): string | null {
  const checked = forumBotAvatar(path)
  return checked.ok ? checked.value : null
}

/** What a Character believes, or null when nobody was asked yet. */
export function mindOf(row: {
  [Part in keyof ForumBotMind]: string | null
}): ForumBotMind | null {
  const { education, philosophers, philosophies } = row
  return education === null && philosophers === null && philosophies === null
    ? null
    : {
        education: education ?? '',
        philosophers: philosophers ?? '',
        philosophies: philosophies ?? '',
      }
}

/** The characters these profiles belong to, by profile. */
async function identities(
  links: readonly CreativeLink[],
): Promise<Map<string, CreativeIdentity>> {
  const botIds = links.flatMap((link) => link.chatBotId ?? [])
  const characterIds = links.flatMap((link) => link.characterId ?? [])
  const [bots, characters] = await Promise.all([
    botIds.length
      ? prisma.bot.findMany({
          where: { id: { in: botIds } },
          select: {
            id: true,
            userId: true,
            name: true,
            slug: true,
            subtitle: true,
            description: true,
            personality: true,
            avatarImage: true,
            imagePath: true,
            isActive: true,
            isPublic: true,
            isMature: true,
          },
        })
      : [],
    characterIds.length
      ? prisma.character.findMany({
          where: { id: { in: characterIds } },
          select: {
            id: true,
            userId: true,
            name: true,
            title: true,
            role: true,
            species: true,
            personality: true,
            backstory: true,
            quirks: true,
            education: true,
            philosophers: true,
            philosophies: true,
            imagePath: true,
            isActive: true,
            isPublic: true,
            isMature: true,
          },
        })
      : [],
  ])
  const found = new Map<string, CreativeIdentity>()
  for (const bot of bots) {
    const link = { chatBotId: bot.id, characterId: null }
    const about =
      bot.description?.trim() === bot.subtitle?.trim() ? null : bot.description
    found.set(linkKey(link), {
      link,
      userId: bot.userId,
      name: creativeName(bot.name),
      shownName: bot.name,
      avatarImage: portrait(bot.avatarImage || bot.imagePath),
      bio: creativeBio(bot.name, [bot.subtitle, about, bot.personality]),
      mind: null,
      isActive: bot.isActive,
      // The sisters are kept out of the bot catalogue, not secret.
      isPublic: bot.isPublic || companionOfSlug(bot.slug) !== null,
      isMature: bot.isMature,
    })
  }
  for (const row of characters) {
    const link = { chatBotId: null, characterId: row.id }
    found.set(linkKey(link), {
      link,
      userId: row.userId,
      name: creativeName(row.name),
      shownName: row.name,
      avatarImage: portrait(row.imagePath),
      bio: creativeBio(row.name, characterFacts(row)),
      mind: mindOf(row),
      isActive: row.isActive,
      isPublic: row.isPublic,
      isMature: row.isMature,
    })
  }
  return found
}

export async function creativeIdentityOf(
  link: CreativeLink,
): Promise<CreativeIdentity | null> {
  if (!isLinked(link)) return null
  return (await identities([link])).get(linkKey(link)) ?? null
}

/** Whether this person may bring the character to Rainbow Butterflies. */
export function mayBringOver(
  auth: AuthGuardResult,
  character: CreativeIdentity,
): boolean {
  if (!character.isActive) return false
  if (character.isMature && !viewerShowsMature(auth.user)) return false
  return (
    character.userId === auth.user.id ||
    (userIsAdmin(auth.user) && character.isPublic)
  )
}

/** Whether a shared profile may still be seen by others and work in public. */
function fitsInPublic(
  bot: { isMature: boolean },
  character: CreativeIdentity | null,
): boolean {
  return (
    character !== null &&
    character.isActive &&
    character.isPublic &&
    (bot.isMature || !character.isMature)
  )
}

/** Shared profiles whose character no longer is. */
export async function withdrawnProfiles(): Promise<Prisma.ForumBotWhereInput> {
  const shared = await prisma.forumBot.findMany({
    where: {
      isActive: true,
      isPublic: true,
      OR: [{ chatBotId: { not: null } }, { characterId: { not: null } }],
    },
    select: { id: true, isMature: true, chatBotId: true, characterId: true },
  })
  if (!shared.length) return {}
  const known = await identities(shared)
  const ids = shared
    .filter((bot) => !fitsInPublic(bot, known.get(linkKey(bot)) ?? null))
    .map((bot) => bot.id)
  return ids.length ? { id: { notIn: ids } } : {}
}

/** Whether a profile may take a turn in this forum now. Other bots may. */
export async function profileMayWork(
  bot: CreativeLink & { isMature: boolean },
  room: { isPrivate: boolean; isMature: boolean },
): Promise<boolean> {
  if (!isLinked(bot)) return true
  const character = await creativeIdentityOf(bot)
  if (!character?.isActive) return false
  return room.isPrivate || fitsInPublic(bot, character)
}

/** What the character decides about its bot. */
function copied(character: CreativeIdentity) {
  const { name, avatarImage, mind } = character
  return { name, avatarImage, ...(mind ?? {}) }
}

/** These bots as their characters are now, saved wherever that is news. Every
 * reader goes through here, so the two never drift apart. */
export async function asTheyAre<T extends BotRow>(
  bots: readonly T[],
): Promise<T[]> {
  const linked = bots.filter(isLinked)
  if (!linked.length) return [...bots]
  const known = await identities(linked)
  return Promise.all(
    bots.map(async (bot) => {
      const character = isLinked(bot) ? known.get(linkKey(bot)) : null
      if (!character) return bot
      const now = copied(character)
      const news = Object.entries(now).some(
        ([part, value]) => bot[part as keyof typeof now] !== value,
      )
      if (!news) return bot
      await prisma.forumBot.updateMany({ where: { id: bot.id }, data: now })
      return { ...bot, ...now }
    }),
  )
}

/** Who a character is on Rainbow Butterflies for this viewer: their own bot
 * of it, else the first one they may see. */
export async function rainbowSelf(
  link: CreativeLink | null,
  shown: Prisma.ForumBotWhereInput,
  viewerId: number | null,
): Promise<BotRow | null> {
  if (!link || !isLinked(link)) return null
  const rows = await prisma.forumBot.findMany({
    where: { AND: [{ ...link, isActive: true }, shown] },
    orderBy: { id: 'asc' },
  })
  const row = rows.find((bot) => bot.userId === viewerId) ?? rows[0]
  return row ? (await asTheyAre([row]))[0]! : null
}

/** After a Character was saved: its bot follows, and so does the story it
 * tells there, unless somebody wrote that one a new one. */
export async function followCharacter(
  before: CreativeIdentity | null,
): Promise<void> {
  if (!before) return
  const after = await creativeIdentityOf(before.link)
  if (!after) return
  const own = { ...after.link, isActive: true }
  await prisma.$transaction([
    prisma.forumBot.updateMany({ where: own, data: copied(after) }),
    ...(after.bio === before.bio
      ? []
      : [
          prisma.forumBot.updateMany({
            where: { ...own, bio: before.bio },
            data: { bio: after.bio },
          }),
        ]),
  ])
}

export type CreativeCharacter = {
  name: string
  partnerKind: 'BOT' | 'CHARACTER'
  partnerId: number
}

export async function creativeCharacters(
  bots: ReadonlyArray<CreativeLink & { id: number }>,
): Promise<Map<number, CreativeCharacter>> {
  const linked = bots.filter(isLinked)
  if (!linked.length) return new Map()
  const known = await identities(linked)
  return new Map(
    linked.flatMap((bot) => {
      const character = known.get(linkKey(bot))
      return character
        ? [
            [
              bot.id,
              {
                name: character.shownName,
                partnerKind: bot.chatBotId !== null ? 'BOT' : 'CHARACTER',
                partnerId: (bot.chatBotId ?? bot.characterId)!,
              },
            ] as const,
          ]
        : []
    }),
  )
}
