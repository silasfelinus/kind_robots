// /server/api/reactions/access.ts
import { createError } from 'h3'
import { isMatureTargetHiddenFromViewer } from '../../utils/reactionPrivacy'

type OwnableRow = {
  userId: number | null
  isPublic: boolean | null
  isMature?: boolean | null
}

// A content reaction target (ArtImage, Dream, ...) must exist and be public or
// owned by the reacting user; admins bypass. Used by the per-target reaction
// sub-routes so they enforce the same visibility rule as POST /api/reactions
// (audit F-2 residual).
export async function assertReactionContentTargetAccessible(options: {
  find: () => Promise<OwnableRow | null>
  label: string
  targetId: number
  userId: number
  isAdmin: boolean
  maturityRestricted?: boolean
  showMature?: boolean
}): Promise<void> {
  const {
    find,
    label,
    targetId,
    userId,
    isAdmin,
    maturityRestricted,
    showMature,
  } = options

  const row = await find()

  if (
    !row ||
    isMatureTargetHiddenFromViewer(row, {
      userId,
      isAdmin,
      maturityRestricted: maturityRestricted === true,
      showMature,
    })
  ) {
    throw createError({
      statusCode: 404,
      message: `${label} #${targetId} not found.`,
    })
  }

  if (isAdmin) return

  if (row.userId !== userId && row.isPublic !== true) {
    throw createError({
      statusCode: 403,
      message: `You do not have permission to react to this ${label}.`,
    })
  }
}
