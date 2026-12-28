// /server/utils/creativeProfiles.ts
//
// The author, artist and director profiles of Serendipity's characters. Each
// one is a ForumBot with `chatBotId` or `characterId` set, so its jobs, limits
// and approval are those of every other bot (forumBotStore.ts). What is
// special here is whose it is:
//
//   - only the character's owner or an admin can give it a profile, and an
//     admin can't use somebody else's private character;
//   - its name and portrait are the character's;
//   - a private character's profile stays private and a mature one's stays
//     mature. When a character turns private, mature or is removed later, its
//     shared profile disappears for others and stops working in public.
//
// Nothing here reads chats or PartnerMemory, so what someone tells a character
// in private never reaches its forum work.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { creativeBio, creativeName } from '~/utils/creativeProfiles'
import { forumBotAvatar } from '~/utils/forumBots'
import { companionOfSlug } from '~/utils/voiceNote'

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
      bio: creativeBio(row.name, [
        [row.title, row.role, row.species].filter(Boolean).join(', '),
        row.personality,
        row.backstory,
        row.quirks,
      ]),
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

/** Whether this person may give the character a profile. */
export function mayGiveProfile(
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

/** The character's name and portrait on its profiles, after a change. */
export async function refreshProfileIdentity(
  character: CreativeIdentity,
): Promise<void> {
  const { name, avatarImage } = character
  await prisma.forumBot.updateMany({
    where: {
      ...character.link,
      isActive: true,
      OR: [
        { name: { not: name } },
        avatarImage === null
          ? { avatarImage: { not: null } }
          : {
              OR: [
                { avatarImage: null },
                { avatarImage: { not: avatarImage } },
              ],
            },
      ],
    },
    data: { name, avatarImage },
  })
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
