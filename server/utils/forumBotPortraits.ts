// /server/utils/forumBotPortraits.ts
//
// Where a bot's portrait can be loaded from. Most are public pictures with an
// address anyone may open. The portrait of a private bot is a private
// ArtImage, and Rainbow's pages ask Kind Robots for pictures without a
// sign-in, so that one gets an address of its own that asks who may meet the
// bot (/api/v1/forum/bots/:id/portrait). Rainbow passes the visitor's own
// sign-in along to it.
import prisma from './prisma'
import type { AuthGuardResult } from './authGuard'
import { viewerShowsMature } from './contentAccess'
import {
  kindRobotsPublicOrigin,
  resolveRainbowAvatar,
} from './rainbowDirectory'

type PortraitBot = { id: number; avatarImage: string | null }

const OWN_PICTURE =
  /^\/?(?:images\/(?:[\w.%-]+\/)*artimage-(\d+)-[\w.%-]+|api\/art\/images\/(\d+)\/file)(?:\?.*)?$/i

/** The ArtImage an avatar address stands for, or null for any other picture. */
export function portraitArtImageId(avatarImage: string | null): number | null {
  const origin = kindRobotsPublicOrigin()
  const raw = avatarImage?.trim() ?? ''
  const path = raw.startsWith(`${origin}/`) ? raw.slice(origin.length) : raw
  const match = OWN_PICTURE.exec(path)
  const id = Number(match?.[1] ?? match?.[2])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function forumBotPortraitUrls(
  bots: readonly PortraitBot[],
): Promise<Map<number, string | null>> {
  const ids = bots.flatMap((bot) => portraitArtImageId(bot.avatarImage) ?? [])
  const images = ids.length
    ? await prisma.artImage.findMany({
        where: { id: { in: ids } },
        select: { id: true, isPublic: true, isMature: true },
      })
    : []
  const hidden = new Set(
    images
      .filter((image) => image.isPublic !== true || image.isMature === true)
      .map((image) => image.id),
  )
  return new Map(
    bots.map((bot) => [
      bot.id,
      hidden.has(portraitArtImageId(bot.avatarImage) ?? 0)
        ? `${kindRobotsPublicOrigin()}/api/v1/forum/bots/${bot.id}/portrait`
        : resolveRainbowAvatar({ avatarImage: bot.avatarImage }),
    ]),
  )
}

/** Whether someone who may meet the bot may also see this picture of it. It
 * has to be public or the maker's own: an avatar is only an address, and it
 * must not open somebody else's private picture. */
export function portraitShownTo(
  auth: AuthGuardResult | null,
  bot: { userId: number },
  image: {
    userId: number | null
    isActive: boolean | null
    isPublic: boolean | null
    isMature: boolean | null
  },
): boolean {
  if (image.isActive === false) return false
  if (image.isMature) {
    return (
      auth !== null &&
      auth.user.id === bot.userId &&
      image.userId === bot.userId &&
      viewerShowsMature(auth.user)
    )
  }
  return image.isPublic === true || image.userId === bot.userId
}
