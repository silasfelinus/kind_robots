import prisma from './prisma'
import {
  visibilityWhere,
  viewerShowsMature,
  type MaturityUser,
} from './contentAccess'
import {
  detectCheckpointFamily,
  type CheckpointFamily,
} from '~/utils/artGeneratorPresets'

/** Use the actual checkpoint name passed to the renderer. An optional ID
 * alone cannot attest to that name: only a matching accessible active catalog
 * record is authoritative. Ambiguous or unknown models get the conservative
 * budget rather than trusting a browser's claimed architecture. */
export async function resolveRandomCheckpointFamily(options: {
  engine: string
  checkpoint?: unknown
  user: MaturityUser
  isAdmin: boolean
}): Promise<CheckpointFamily> {
  if (!['comfy', 'sdxl-img2img', 'a1111'].includes(options.engine))
    return 'unknown'
  const checkpoint =
    typeof options.checkpoint === 'string' ? options.checkpoint.trim() : ''
  if (!checkpoint || checkpoint.length > 500) return 'unknown'
  const visibility = await visibilityWhere(
    options.user,
    { isPublic: true, isMature: true, grantSubject: 'RESOURCE' },
    options.isAdmin,
  )
  const rows = await prisma.resource.findMany({
    where: {
      AND: [
        visibility,
        { OR: [{ name: checkpoint }, { localPath: checkpoint }] },
      ],
      isActive: true,
      resourceType: 'CHECKPOINT',
      ...(viewerShowsMature(options.user) ? {} : { isMature: false }),
    },
    select: {
      name: true,
      localPath: true,
      customLabel: true,
      generation: true,
    },
    take: 50,
  })
  if (rows.length >= 50) return 'unknown'
  const families = new Set(rows.map(detectCheckpointFamily))
  return families.size === 1 ? [...families][0]! : 'unknown'
}
