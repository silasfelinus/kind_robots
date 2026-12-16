import { createError } from 'h3'
import prisma from './prisma'
import {
  viewerShowsMature,
  visibilityWhere,
  type MaturityUser,
} from './contentAccess'
import { canonicalJson, sha256 } from './artJobProvenance'
import { buildDailyDreamImageWorkflow } from './dailyDreamImageWorkflow'
import {
  effectiveDailyDreamImageModel,
  type DailyDreamRequestInput,
} from '~/utils/dailyDreamRequest'
import type { DailyDreamImageModelDigests } from '~/utils/dailyDreamStoredInput'
import {
  dailyDreamNamedCheckpoint,
  normalizeDailyDreamImageModel,
} from '~/utils/dailyDreamImageModel'

type ModelAuth = { user: MaturityUser; isAdmin: boolean }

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

async function checkpointScope(auth: ModelAuth, scope: Scope) {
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
  auth: ModelAuth,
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
  auth: ModelAuth,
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

/** Only explicit choices have snapshots. The legacy default graph remains
 * unchanged for requests created before model selection existed. */
export async function resolveDailyDreamOutputModels(
  auth: ModelAuth,
  scope: Scope,
  input: DailyDreamRequestInput,
) {
  const models = new Map<
    string,
    Awaited<ReturnType<typeof resolveDailyDreamImageModel>>
  >()
  const entries: [string, string][] = []
  for (const output of input.outputs) {
    const choice = effectiveDailyDreamImageModel(input, output)
    if (!choice) continue
    const model = await resolveDailyDreamImageModel(auth, scope, choice)
    const wide = output.kind === 'Location' || output.kind === 'Scenario'
    // Capture the actual builder/profile and dimensions using a constant
    // prompt and seed. The ArtJob later freezes the real graph and seed.
    const workflow = buildDailyDreamImageWorkflow(
      model,
      'Stone tower',
      42,
      wide,
    )
    models.set(output.key, model)
    entries.push([output.key, sha256(canonicalJson({ model, workflow }))])
  }
  return { models, digests: Object.fromEntries(entries) }
}

export function assertDailyDreamImageModelDigests(
  actual: DailyDreamImageModelDigests,
  expected: DailyDreamImageModelDigests | undefined,
) {
  if (canonicalJson(actual) !== canonicalJson(expected ?? {}))
    throw createError({
      statusCode: 400,
      message:
        'Selected image model changed or is unavailable. Rebuild the request.',
    })
}
