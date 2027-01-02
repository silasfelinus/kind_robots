import { createError } from 'h3'
import type {
  AnimatorSceneShare,
  AnimatorSceneVisibility,
} from '~/prisma/generated/prisma/client'
import { existsActiveGrant, grantedSubjectIds } from './contentAccess'
import prisma from './prisma'
import { unshareableSceneRefs, type ShareBlock } from './animatorSceneAccess'
import {
  readAnimatorScene,
  sceneAssetRefs,
  type AnimatorScene,
} from '~/utils/animatorScene'

export type SceneSharing = {
  /** What stops the scene as it is saved now from being shared. */
  blockers: ShareBlock[]
  share: {
    id: number
    visibility: AnimatorSceneVisibility
    /** The saved scene has moved on from the copy other people see. */
    outdated: boolean
    /** Others can open the copy right now. */
    live: boolean
  } | null
}

export async function sceneSharing(
  ownerUserId: number,
  sceneId: string,
  revision: number,
  scene: AnimatorScene,
): Promise<SceneSharing> {
  const [blockers, share] = await Promise.all([
    unshareableSceneRefs(sceneAssetRefs(scene)),
    prisma.animatorSceneShare.findUnique({
      where: { ownerUserId_sceneId: { ownerUserId, sceneId } },
    }),
  ])
  return {
    blockers,
    share: share && {
      id: share.id,
      visibility: share.visibility,
      outdated: share.sceneRevision !== revision,
      live: (await shareableCopy(share.payload)) !== null,
    },
  }
}

async function shareableCopy(payload: string): Promise<AnimatorScene | null> {
  const scene = readAnimatorScene(payload)
  if (!scene) return null
  const blocked = await unshareableSceneRefs(sceneAssetRefs(scene))
  return blocked.length ? null : scene
}

/** Replaces the copy others see with this one, or changes who can see it. */
export async function shareScene(
  ownerUserId: number,
  sceneId: string,
  visibility: AnimatorSceneVisibility,
  saved: { name: string; scene: AnimatorScene; revision: number },
) {
  const blockers = await unshareableSceneRefs(sceneAssetRefs(saved.scene))
  if (blockers.length)
    throw createError({
      statusCode: 409,
      message:
        'This scene stays private: it uses a model that other people may not see.',
    })
  const copy = {
    visibility,
    name: saved.name,
    sceneRevision: saved.revision,
    payload: JSON.stringify(saved.scene),
  }
  await prisma.animatorSceneShare.upsert({
    where: { ownerUserId_sceneId: { ownerUserId, sceneId } },
    create: { ownerUserId, sceneId, ...copy },
    update: copy,
  })
}

/** Back to private: the copy goes, and so does every person it was shared with. */
export async function withdrawScene(ownerUserId: number, sceneId: string) {
  await prisma.$transaction(async (tx) => {
    const share = await tx.animatorSceneShare.findUnique({
      where: { ownerUserId_sceneId: { ownerUserId, sceneId } },
      select: { id: true },
    })
    if (!share) return
    await tx.grant.updateMany({
      where: {
        subjectType: 'ANIMATOR_SCENE',
        subjectId: share.id,
        status: 'ACTIVE',
      },
      data: { status: 'REVOKED' },
    })
    await tx.animatorSceneShare.delete({ where: { id: share.id } })
  })
}

async function mayOpen(share: AnimatorSceneShare, userId: number | null) {
  if (share.visibility === 'PUBLIC') return true
  if (userId === null) return false
  return (
    share.ownerUserId === userId ||
    (await existsActiveGrant(userId, 'ANIMATOR_SCENE', share.id))
  )
}

/**
 * The shared copy, if this person may open it and everything in it may still be
 * shown. Every refusal looks the same, so nobody learns that a scene exists.
 */
export async function openSharedScene(id: number, userId: number | null) {
  const share = await prisma.animatorSceneShare.findUnique({ where: { id } })
  const scene =
    share && (await mayOpen(share, userId))
      ? await shareableCopy(share.payload)
      : null
  if (!share || !scene)
    throw createError({ statusCode: 404, message: 'Scene not found.' })
  return { id: share.id, name: share.name, scene }
}

/** Scenes other people picked this person for, minus any that cannot open now. */
export async function scenesSharedWith(userId: number) {
  const rows = await prisma.animatorSceneShare.findMany({
    where: {
      id: { in: await grantedSubjectIds(userId, 'ANIMATOR_SCENE') },
      ownerUserId: { not: userId },
    },
    orderBy: { updatedAt: 'desc' },
    take: 50,
  })
  const live = await Promise.all(
    rows.map(async ({ id, name, payload }) =>
      (await shareableCopy(payload)) ? [{ id, name }] : [],
    ),
  )
  return live.flat()
}
