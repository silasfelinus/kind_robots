import { createError } from 'h3'
import prisma from './prisma'
import { viewerShowsMature, visibilityWhere } from './contentAccess'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import {
  dailyDreamNamedCheckpoint,
  normalizeDailyDreamImageModel,
} from '~/utils/dailyDreamImageModel'

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message:
      'Selected Dream Studio image model is unavailable or incompatible.',
  })
}

type Scope = {
  isPublic: boolean
  isMature: boolean
}

async function checkpointScope(auth: DailyDreamMemberAuth, scope: Scope) {
  if (scope.isMature && !viewerShowsMature(auth.user))
    throw createError({
      statusCode: 403,
      message: 'Mature checkpoints unavailable.',
    })
  const visibility = await visibilityWhere(
    auth.user,
    { isPublic: true, isMature: true, grantSubject: 'RESOURCE' },
    auth.isAdmin,
    scope.isMature,
  )
  return {
    AND: [
      visibility,
      {
        isActive: true,
        resourceType: 'CHECKPOINT' as const,
        localPath: { not: null },
        ...(scope.isPublic ? { isPublic: true } : {}),
        ...(scope.isMature ? {} : { isMature: false }),
      },
    ],
  }
}

const select = {
  id: true,
  name: true,
  customLabel: true,
  localPath: true,
} as const

export async function listDailyDreamImageModels(
  auth: DailyDreamMemberAuth,
  scope: Scope,
  after: number,
) {
  const where = await checkpointScope(auth, scope)
  const rows = await prisma.resource.findMany({
    where: { ...where, id: { gt: after } },
    select,
    orderBy: { id: 'asc' },
    take: 51,
  })
  const items = rows.slice(0, 50).flatMap((row) => {
    const model = dailyDreamNamedCheckpoint(row)
    return model
      ? [
          {
            choice: { engine: 'comfy' as const, checkpointId: row.id },
            label: row.customLabel || row.name,
            family: model.family,
          },
        ]
      : []
  })
  return {
    builtIn: after
      ? []
      : [
          {
            choice: { engine: 'krea2' as const },
            label: 'Krea 2 Turbo',
          },
        ],
    items,
    nextAfter: rows.length > 50 ? rows[49]!.id : null,
  }
}

/** Resolve only an eligible catalog ID. The private path and renderer
 * profile are server-owned; neither may be supplied by a client. */
export async function resolveDailyDreamImageModel(
  auth: DailyDreamMemberAuth,
  scope: Scope,
  raw: unknown,
) {
  const where = await checkpointScope(auth, scope)
  let choice
  try {
    choice = normalizeDailyDreamImageModel(raw)
  } catch {
    unavailable()
  }
  if (choice.engine === 'krea2') return choice
  const row = await prisma.resource.findFirst({
    where: { ...where, id: choice.checkpointId },
    select,
  })
  const model = row && dailyDreamNamedCheckpoint(row)
  if (!model) unavailable()
  return { ...choice, ...model }
}
