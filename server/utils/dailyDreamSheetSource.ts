import { createError } from 'h3'
import prisma from './prisma'
import { readArtImageBytes } from './artImageBytes'
import { hashArtImageData } from './artJobProvenance'
import { userHasRole, userIsAdmin } from './authUser'
import { viewerShowsMature } from './contentAccess'
import { dreamArtSetAttachmentAllowed } from '~/utils/dreamArtSetAttachment'

type Scope = { userId: number; isPublic: boolean; isMature: boolean }

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'The owned character reference is unavailable or changed.',
  })
}

/** Match the delivery adapter's exact owner and visibility policy. Public
 * catalog visibility alone does not authorize derivative gallery writes.
 * Never use relay privileges to resolve a member's private portrait. */
export async function resolveDailyDreamOwnedSheetSource(
  scope: Scope,
  characterId: number,
  pinned?: { sourceImageId: number; sourceImageHash: string },
) {
  const owner = await prisma.user.findUnique({
    where: { id: scope.userId },
    select: {
      id: true,
      Role: true,
      isActive: true,
      showMature: true,
      UserRoles: { select: { role: true } },
    },
  })
  if (
    !owner?.isActive ||
    (!userIsAdmin(owner) && !userHasRole(owner, 'FAMILY')) ||
    (scope.isMature && !viewerShowsMature(owner))
  )
    unavailable()
  const character = await prisma.character.findFirst({
    where: {
      id: characterId,
      userId: scope.userId,
      isActive: true,
      isPublic: scope.isPublic,
      isMature: scope.isMature,
    },
    select: {
      id: true,
      artImageId: true,
      compactArtPrompt: true,
      ArtImage: {
        select: {
          id: true,
          userId: true,
          isActive: true,
          isPublic: true,
          isMature: true,
          fileType: true,
        },
      },
    },
  })
  if (
    !character?.artImageId ||
    !dreamArtSetAttachmentAllowed(scope.userId, scope, character.ArtImage) ||
    (pinned && pinned.sourceImageId !== character.artImageId) ||
    !character.compactArtPrompt?.trim() ||
    character.compactArtPrompt.length > 1000
  )
    unavailable()
  const bytes = await readArtImageBytes(character.artImageId)
  if (
    !bytes ||
    !['png', 'jpeg', 'jpg', 'webp'].includes(bytes.fileType.toLowerCase()) ||
    bytes.base64.length > Math.ceil((8 * 1024 * 1024) / 3) * 4
  )
    unavailable()
  const sourceImageHash = hashArtImageData(bytes.base64)
  if (
    !sourceImageHash ||
    (pinned && sourceImageHash !== pinned.sourceImageHash)
  )
    unavailable()
  return {
    owner,
    source: {
      characterId: character.id,
      artImageId: character.artImageId,
      compactPrompt: character.compactArtPrompt,
      ...bytes,
      sourceImageHash,
    },
  }
}
