import prisma from './prisma'
import { importedMeshStorage, MESH_IMPORT_PREFIX } from './meshImportReceipt'
import {
  isPublicMesh,
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshShowcaseItem,
} from './meshShowcase'
import { privateStudioStage } from './studioPrivateStage'
import { inspectStudioImport, STUDIO_IMPORT_SELECT } from './studioMeshImport'
import { ownsCharacter } from './animatorCharacters'
import {
  builtCharacterId,
  isBundledAsset,
  ownedSceneAsset,
} from '~/utils/animatorScene'

export type SceneViewer = { userId: number; showMature: boolean }
export type SceneBlock = { ref: string; reason: 'mature' | 'unavailable' }
export type ShareBlock = {
  ref: string
  reason: 'private' | 'mature' | 'unavailable'
}

async function findMesh(id: number) {
  const row = await prisma.artJob.findFirst({
    where: { ...MESH_NOT_DELETED, id, projectSlug: 'holodeck' },
    select: { ...MESH_SHOWCASE_SELECT, userId: true },
  })
  return { row, item: row && meshShowcaseItem(row) }
}

async function meshBlock(ref: string, id: number, viewer: SceneViewer) {
  const { row, item } = await findMesh(id)
  if (!row || !item || (row.userId !== viewer.userId && !isPublicMesh(item)))
    return { ref, reason: 'unavailable' } as const
  return item.isMature && !viewer.showMature
    ? ({ ref, reason: 'mature' } as const)
    : null
}

async function importBlock(ref: string, id: number, viewer: SceneViewer) {
  const storage = importedMeshStorage()
  const readPrivate = privateStudioStage()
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
    row &&
    (storage || readPrivate) &&
    (await inspectStudioImport(row, viewer.userId, storage, { readPrivate }))
  return current ? null : ({ ref, reason: 'unavailable' } as const)
}

async function builtBlock(ref: string, id: string, viewer: SceneViewer) {
  return (await ownsCharacter(viewer.userId, id))
    ? null
    : ({ ref, reason: 'unavailable' } as const)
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
      if (isBundledAsset(ref)) return null
      const built = builtCharacterId(ref)
      if (built) return builtBlock(ref, built, viewer)
      const owned = ownedSceneAsset(ref)
      if (!owned) return { ref, reason: 'unavailable' } as const
      return owned.source === 'mesh'
        ? meshBlock(ref, owned.id, viewer)
        : importBlock(ref, owned.id, viewer)
    }),
  )
  return blocks.filter((block) => block !== null)
}

/**
 * The assets in `refs` that stop a scene from being shown to anyone else. A
 * generated model passes only while its owner keeps it public, and the picture
 * it was made from still exists and is not mature. An import is never shareable:
 * its licence covers private use, and a built character stays with its owner.
 * Nothing here changes an asset's own setting.
 */
export async function unshareableSceneRefs(
  refs: string[],
): Promise<ShareBlock[]> {
  const blocks = await Promise.all(
    refs.map(async (ref): Promise<ShareBlock | null> => {
      if (isBundledAsset(ref)) return null
      if (builtCharacterId(ref)) return { ref, reason: 'private' }
      const owned = ownedSceneAsset(ref)
      if (!owned) return { ref, reason: 'unavailable' }
      if (owned.source === 'import') return { ref, reason: 'private' }
      const { item } = await findMesh(owned.id)
      if (!item) return { ref, reason: 'unavailable' }
      if (item.isMature) return { ref, reason: 'mature' }
      if (!isPublicMesh(item)) return { ref, reason: 'private' }
      const picture = await prisma.artImage.findUnique({
        where: { id: item.referenceArtImageId },
        select: { isMature: true },
      })
      if (!picture) return { ref, reason: 'unavailable' }
      return picture.isMature ? { ref, reason: 'mature' } : null
    }),
  )
  return blocks.filter((block) => block !== null)
}
