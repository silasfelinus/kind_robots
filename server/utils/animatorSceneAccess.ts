import prisma from './prisma'
import { importedMeshStorage, MESH_IMPORT_PREFIX } from './meshImportReceipt'
import {
  isPublicMesh,
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from './meshShowcase'
import { inspectStudioImport, STUDIO_IMPORT_SELECT } from './studioMeshImport'
import { SCENE_ASSETS } from '~/utils/animatorScene'

export type SceneViewer = { userId: number; showMature: boolean }
export type SceneBlock = { ref: string; reason: 'mature' | 'unavailable' }

const OWNED_REF = /^(mesh|import):([1-9]\d{0,9})$/
const MAX_ID = 2_147_483_647

async function meshBlock(ref: string, id: number, viewer: SceneViewer) {
  const row = await prisma.artJob.findFirst({
    where: { ...MESH_NOT_DELETED, id, projectSlug: 'holodeck' },
    select: { ...MESH_SHOWCASE_SELECT, userId: true },
  })
  const item = row && meshShowcaseItem(row)
  if (!item || (row.userId !== viewer.userId && !isPublicMesh(item)))
    return { ref, reason: 'unavailable' } as const
  return item.isMature && !viewer.showMature
    ? ({ ref, reason: 'mature' } as const)
    : null
}

async function importBlock(ref: string, id: number, viewer: SceneViewer) {
  const storage = importedMeshStorage()
  const row = await prisma.artJob.findFirst({
    where: {
      ...MESH_NOT_DELETED,
      id,
      userId: viewer.userId,
      projectSlug: 'holodeck',
      engine: 'CUSTOM',
      status: 'DONE',
      artImageId: null,
      attemptFingerprint: { startsWith: MESH_IMPORT_PREFIX },
    },
    select: STUDIO_IMPORT_SELECT,
  })
  const current =
    storage && row && (await inspectStudioImport(row, viewer.userId, storage))
  return current ? null : ({ ref, reason: 'unavailable' } as const)
}

/**
 * The assets in `refs` this viewer may not use right now. Ownership, deletion,
 * maturity and import entitlement are read fresh on every call, and a
 * reference nobody recognises counts as unavailable.
 */
export async function blockedSceneRefs(
  refs: string[],
  viewer: SceneViewer,
): Promise<SceneBlock[]> {
  const blocks = await Promise.all(
    refs.map((ref) => {
      if (Object.hasOwn(SCENE_ASSETS, ref)) return null
      const match = OWNED_REF.exec(ref)
      const id = Number(match?.[2])
      if (!match || id > MAX_ID) return { ref, reason: 'unavailable' } as const
      return match[1] === 'mesh'
        ? meshBlock(ref, id, viewer)
        : importBlock(ref, id, viewer)
    }),
  )
  return blocks.filter((block) => block !== null)
}
