import { createError, type H3Event } from 'h3'
import { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { requireApiUser, type AuthGuardResult } from './authGuard'
import { errorHandler } from './error'
import {
  OVERRIDE_PRESET_LIMIT,
  OverrideError,
  parseOverridePreset,
  planOverride,
  validRevision,
  type ActiveOverride,
  type OverrideCommand,
  type OverridePreset,
  type OverrideState,
} from '@/utils/globalOverride'

export const GLOBAL_OVERRIDE_OWNER_ID = 1
const STATE_ID = 1

export async function requireOverrideAdmin(
  event: H3Event,
): Promise<AuthGuardResult & { isOwner: boolean }> {
  const auth = await requireApiUser(event)
  if (auth.kind !== 'jwt' || !auth.isAdmin)
    throw createError({
      statusCode: 403,
      message: 'Administrator session required.',
    })
  return { ...auth, isOwner: auth.user.id === GLOBAL_OVERRIDE_OWNER_ID }
}

export async function requireOverrideOwner(event: H3Event) {
  const auth = await requireOverrideAdmin(event)
  if (!auth.isOwner)
    throw createError({
      statusCode: 403,
      message: 'Owner administrator required.',
    })
  return auth
}

type StateRow = {
  revision: number
  presetId: number | null
  name: string | null
  audience: string | null
  message: string | null
  settings: unknown
  durationMinutes: number | null
  appliedById: number | null
  appliedAt: Date | null
  expiresAt: Date | null
}

export function stateFromRow(row: StateRow | null): OverrideState {
  if (!row) return { revision: 0, active: null }
  if (!row.appliedAt || !row.expiresAt || !row.appliedById || !row.name)
    return { revision: row.revision, active: null }
  try {
    const preset = parseOverridePreset({
      name: row.name,
      audience: row.audience,
      durationMinutes: row.durationMinutes,
      message: row.message ?? '',
      settings: row.settings,
    })
    return {
      revision: row.revision,
      active: {
        ...preset,
        presetId: row.presetId,
        appliedBy: row.appliedById,
        appliedAt: row.appliedAt.getTime(),
        expiresAt: row.expiresAt.getTime(),
      },
    }
  } catch {
    return { revision: row.revision, active: null }
  }
}

function activeColumns(active: ActiveOverride | null) {
  return {
    presetId: active?.presetId ?? null,
    name: active?.name ?? null,
    audience: active?.audience ?? null,
    message: active?.message ?? null,
    settings: active ? { ...active.settings } : Prisma.DbNull,
    durationMinutes: active?.durationMinutes ?? null,
    appliedById: active?.appliedBy ?? null,
    appliedAt: active ? new Date(active.appliedAt) : null,
    expiresAt: active ? new Date(active.expiresAt) : null,
  }
}

export async function readOverrideState() {
  return stateFromRow(
    await prisma.globalOverrideState.findUnique({ where: { id: STATE_ID } }),
  )
}

export function presetView(row: {
  id: number
  name: string
  audience: string
  durationMinutes: number
  message: string
  settings: unknown
  revision: number
  updatedAt: Date
}) {
  try {
    return {
      id: row.id,
      revision: row.revision,
      updatedAt: row.updatedAt.toISOString(),
      ...parseOverridePreset({
        name: row.name,
        audience: row.audience,
        durationMinutes: row.durationMinutes,
        message: row.message,
        settings: row.settings,
      }),
    }
  } catch {
    return null
  }
}

export async function loadPresetForApply(
  presetId: number,
  presetRevision: number,
) {
  const row = await prisma.globalOverridePreset.findFirst({
    where: { id: presetId, retiredAt: null },
  })
  const view = row ? presetView(row) : null
  if (!view) throw new OverrideError('That preset is unavailable.', 409)
  if (view.revision !== presetRevision)
    throw new OverrideError('Preset changed. Refresh and review it.', 409)
  const {
    id: _id,
    revision: _revision,
    updatedAt: _updatedAt,
    ...preset
  } = view
  return preset
}

function plainBody(value: unknown, label: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new OverrideError(`Invalid ${label}.`)
  return value as Record<string, unknown>
}

export function readOverrideCommand(value: unknown) {
  const { confirmed, expectedRevision, ...rest } = plainBody(
    value,
    'override request',
  )
  if (!validRevision(expectedRevision))
    throw new OverrideError('Override revision required.')
  return { confirmed: confirmed === true, expectedRevision, rest }
}

export function readOverrideTarget(
  value: unknown,
):
  | { presetId: number; presetRevision: number; preset: null }
  | { presetId: null; presetRevision: null; preset: unknown } {
  const body = plainBody(value, 'override target')
  if (
    Object.keys(body).some(
      (key) => !['presetId', 'presetRevision', 'preset'].includes(key),
    )
  )
    throw new OverrideError('Unsupported override field.')
  const hasId = body.presetId !== undefined && body.presetId !== null
  const hasPreset = body.preset !== undefined && body.preset !== null
  if (hasId === hasPreset)
    throw new OverrideError('Choose one saved preset or one custom override.')
  if (!hasId)
    return { presetId: null, presetRevision: null, preset: body.preset }
  const presetId = body.presetId
  if (
    typeof presetId !== 'number' ||
    !Number.isSafeInteger(presetId) ||
    presetId < 1 ||
    !validRevision(body.presetRevision)
  )
    throw new OverrideError('Choose a saved preset.')
  return { presetId, presetRevision: body.presetRevision, preset: null }
}

export async function commitOverride(
  command: OverrideCommand,
  actor: { id: number; isOwner: boolean },
  now = Date.now(),
) {
  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.globalOverrideState.findUnique({
        where: { id: STATE_ID },
      })
      const state = stateFromRow(existing)
      const plan = planOverride(state, command, actor, now)
      const columns = activeColumns(plan.state.active)
      if (existing) {
        const updated = await tx.globalOverrideState.updateMany({
          where: { id: STATE_ID, revision: state.revision },
          data: { revision: plan.state.revision, ...columns },
        })
        if (updated.count !== 1)
          throw new OverrideError(
            'Override changed. Refresh and review it.',
            409,
          )
      } else {
        await tx.globalOverrideState.create({
          data: { id: STATE_ID, revision: plan.state.revision, ...columns },
        })
      }
      const audit = await tx.globalOverrideAudit.create({
        data: {
          operation: plan.audit.operation,
          actorId: plan.audit.actorId,
          presetId: plan.audit.presetId,
          previousRevision: plan.audit.previousRevision,
          revision: plan.audit.revision,
          expired: plan.audit.expired,
          snapshot: plan.audit.snapshot
            ? (plan.audit.snapshot as unknown as Prisma.InputJsonValue)
            : Prisma.DbNull,
          createdAt: new Date(now),
        },
        select: { id: true, createdAt: true },
      })
      return {
        state: plan.state,
        receipt: {
          auditId: audit.id,
          operation: plan.audit.operation,
          previousRevision: plan.audit.previousRevision,
          revision: plan.audit.revision,
          at: audit.createdAt.toISOString(),
          expired: plan.audit.expired,
        },
      }
    },
    { isolationLevel: 'Serializable' },
  )
}

export function parsePresetSave(value: unknown): {
  id: number | null
  expectedRevision: number | null
  retire: boolean
  preset: OverridePreset | null
} {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new OverrideError('Invalid preset request.')
  const body = value as Record<string, unknown>
  const allowed = ['id', 'expectedRevision', 'retire', 'preset']
  if (Object.keys(body).some((key) => !allowed.includes(key)))
    throw new OverrideError('Unsupported preset field.')
  const id = body.id ?? null
  if (
    id !== null &&
    (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1)
  )
    throw new OverrideError('Invalid preset.')
  const expected = body.expectedRevision ?? null
  if (id !== null && !validRevision(expected))
    throw new OverrideError('Preset revision required.')
  const retire = body.retire === true
  if (retire && id === null)
    throw new OverrideError('Choose a preset to retire.')
  return {
    id: id as number | null,
    expectedRevision: id === null ? null : (expected as number),
    retire,
    preset: retire ? null : parseOverridePreset(body.preset),
  }
}

export async function savePreset(
  input: ReturnType<typeof parsePresetSave>,
  actorId: number,
) {
  return prisma.$transaction(
    async (tx) => {
      if (input.preset) {
        const clash = await tx.globalOverridePreset.findFirst({
          where: {
            name: input.preset.name,
            retiredAt: null,
            ...(input.id === null ? {} : { NOT: { id: input.id } }),
          },
          select: { id: true },
        })
        if (clash)
          throw new OverrideError(
            'A preset with that name already exists.',
            409,
          )
      }
      if (input.id === null) {
        const count = await tx.globalOverridePreset.count({
          where: { retiredAt: null },
        })
        if (count >= OVERRIDE_PRESET_LIMIT)
          throw new OverrideError('Preset list is full.', 409)
        const preset = input.preset!
        return tx.globalOverridePreset.create({
          data: {
            ...preset,
            settings: { ...preset.settings },
            createdById: actorId,
            updatedById: actorId,
          },
        })
      }
      const updated = await tx.globalOverridePreset.updateMany({
        where: {
          id: input.id,
          revision: input.expectedRevision!,
          retiredAt: null,
        },
        data: input.retire
          ? {
              retiredAt: new Date(),
              revision: input.expectedRevision! + 1,
              updatedById: actorId,
            }
          : {
              ...input.preset!,
              settings: { ...input.preset!.settings },
              revision: input.expectedRevision! + 1,
              updatedById: actorId,
            },
      })
      if (updated.count !== 1)
        throw new OverrideError('Preset changed. Refresh and review it.', 409)
      return tx.globalOverridePreset.findUniqueOrThrow({
        where: { id: input.id },
      })
    },
    { isolationLevel: 'Serializable' },
  )
}

export function overrideFailure(
  event: H3Event,
  error: unknown,
  fallback: string,
) {
  if (error instanceof OverrideError) {
    event.node.res.statusCode = error.statusCode
    return {
      success: false,
      message: error.message,
      statusCode: error.statusCode,
    }
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2002' || error.code === 'P2034')
  ) {
    event.node.res.statusCode = 409
    return {
      success: false,
      message: 'Override changed. Refresh and review it.',
      statusCode: 409,
    }
  }
  const handled = errorHandler(error)
  event.node.res.statusCode = handled.statusCode || 500
  return {
    success: false,
    message:
      handled.statusCode === 401 || handled.statusCode === 403
        ? handled.message
        : fallback,
    statusCode: event.node.res.statusCode,
  }
}
