import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
  type H3Event,
} from 'h3'
import { requireHumanApiUser } from './authGuard'
import { effectiveShowMature } from './contentAccess'
import { errorHandler } from './error'
import { isExpectedRevision, readAccountSave } from './gameSaves'
import prisma from './prisma'
import {
  blockedSceneRefs,
  type SceneBlock,
  type SceneViewer,
} from './animatorSceneAccess'
import { sceneSharing } from './animatorSceneSharing'
import {
  readAnimatorScene,
  removeSceneInstance,
  sceneAssetRefs,
  type AnimatorScene,
} from '~/utils/animatorScene'

/** Saved scenes are account saves: one row per scene under this slug prefix. */
export const SCENE_SLUG_PREFIX = 'animator-scene:'
export const MAX_SAVED_SCENES = 50
const SCENE_ID = /^[a-f0-9]{16}$/
const NAME_MAX = 80

type SceneVersion = { name: string; scene: AnimatorScene }
export type SavedScene = SceneVersion & { previous: SceneVersion | null }

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function sceneName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const name = value
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return name && name.length <= NAME_MAX ? name : null
}

function sceneVersion(value: unknown): SceneVersion | null {
  const row = record(value)
  const name = sceneName(row?.name)
  const scene = row && readAnimatorScene(JSON.stringify(row.scene ?? null))
  return name && scene ? { name, scene } : null
}

export function readSavedScene(payload: string): SavedScene | null {
  try {
    const row = record(JSON.parse(payload))
    const current = row?.version === 1 ? sceneVersion(row) : null
    return current && { ...current, previous: sceneVersion(row?.previous) }
  } catch {
    return null
  }
}

export function savedScenePayload(scene: SavedScene): string {
  return JSON.stringify({ version: 1, ...scene })
}

export const sceneSlug = (id: string) => SCENE_SLUG_PREFIX + id

async function requireSceneOwner(event: H3Event): Promise<SceneViewer> {
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.kind !== 'jwt')
    throw createError({ statusCode: 403, message: 'Admin access required.' })
  return {
    userId: auth.user.id,
    showMature: effectiveShowMature(auth.user),
  }
}

export function sceneRoute<T>(
  run: (event: H3Event, owner: SceneViewer) => Promise<T>,
) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    setHeader(event, 'Vary', 'Authorization')
    try {
      const data = await run(event, await requireSceneOwner(event))
      return { success: true, data, statusCode: 200 }
    } catch (error) {
      const failure = errorHandler(error)
      event.node.res.statusCode = failure.statusCode || 500
      return { ...failure, statusCode: event.node.res.statusCode }
    }
  })
}

export function routeSceneId(event: H3Event): string {
  const id = getRouterParam(event, 'id') ?? ''
  if (!SCENE_ID.test(id))
    throw createError({ statusCode: 404, message: 'Scene not found.' })
  return id
}

/** What the studio keeps beside an open scene. */
export async function sceneHead(
  owner: SceneViewer,
  id: string,
  revision: number,
  saved: SavedScene,
) {
  return {
    id,
    name: saved.name,
    revision,
    hasPrevious: saved.previous !== null,
    ...(await sceneSharing(owner.userId, id, revision, saved.scene)),
  }
}

export async function readSceneBody(event: H3Event) {
  const body = record(await readBody<unknown>(event).catch(() => null))
  const version = sceneVersion(body)
  if (!body || !version)
    throw createError({
      statusCode: 400,
      message: 'Give the scene a name of up to 80 characters and try again.',
    })
  return { body, version }
}

export function expectedRevision(value: unknown): number {
  if (value === null || !isExpectedRevision(value))
    throw createError({ statusCode: 400, message: 'Open the scene first.' })
  return value
}

export async function findSavedScene(owner: SceneViewer, id: string) {
  const row = await readAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    sceneSlug(id),
  )
  if (!row) throw createError({ statusCode: 404, message: 'Scene not found.' })
  const saved = readSavedScene(row.payload)
  if (!saved)
    throw createError({
      statusCode: 409,
      message: 'This scene was saved in a format this studio cannot read.',
    })
  return { row, saved }
}

export function conflict() {
  return createError({
    statusCode: 409,
    message: 'This scene changed somewhere else. Open it again before saving.',
  })
}

export async function assertSceneUsable(
  scene: AnimatorScene,
  owner: SceneViewer,
) {
  const blocked = await blockedSceneRefs(sceneAssetRefs(scene), owner)
  if (blocked.length)
    throw createError({
      statusCode: 403,
      message:
        'This scene uses a model you cannot open right now. Remove it, then save.',
    })
}

/**
 * The part of a scene its owner may open now. Objects whose asset was
 * withdrawn are left out and named in `withheld`; the saved row keeps them.
 */
export async function openableScene(scene: AnimatorScene, owner: SceneViewer) {
  const withheld: SceneBlock[] = await blockedSceneRefs(
    sceneAssetRefs(scene),
    owner,
  )
  const refs = new Set(withheld.map((block) => block.ref))
  const open = scene.instances
    .filter((item) => refs.has(item.assetId))
    .reduce((next, item) => removeSceneInstance(next, item.id), scene)
  if (sceneAssetRefs(open).some((ref) => refs.has(ref)))
    throw createError({
      statusCode: 403,
      message: 'This scene needs something you cannot open right now.',
    })
  return { scene: open, withheld }
}
