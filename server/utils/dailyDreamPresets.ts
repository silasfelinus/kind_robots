import { createError } from 'h3'
import { createHash } from 'node:crypto'
import prisma from './prisma'
import { loadFacetCatalogEntries } from './facetCatalog'
import {
  dailyDreamDraftWhere,
  resolveDailyDreamDraft,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  assertDailyDreamImageModelDigests,
  resolveDailyDreamOutputModels,
} from './dailyDreamImageModels'
import {
  validateDailyDreamImageModelDigests,
  type DailyDreamImageModelDigests,
} from '~/utils/dailyDreamStoredInput'
import { canonicalJson } from './artJobProvenance'
import { submitDailyDreamRequest } from './dailyDreamRequestState'
import { dailyDreamScheduleFor } from './dailyDreamQueue'
import { normalizeFacetLookupKey } from '~/utils/facetAliases'
import {
  dailyDreamKey,
  normalizeDailyDreamInput,
} from '~/utils/dailyDreamRequest'
import {
  dailyDreamStarterPresets,
  normalizeDailyDreamPreset,
  normalizeDailyDreamPresetLine,
  dailyDreamPresetOrdinals,
  type DailyDreamPresetCard,
  type DailyDreamPresetLineInput,
} from '~/utils/dailyDreamPresets'

function bad(message: string): never {
  throw createError({ statusCode: 400, message })
}
function changed(): never {
  throw createError({
    statusCode: 409,
    message: 'Preset or batch changed; reload it.',
  })
}
function missing(): never {
  throw createError({ statusCode: 404, message: 'Preset or batch not found.' })
}
function parse<T>(fn: () => T): T {
  try {
    return fn()
  } catch (error) {
    bad(error instanceof Error ? error.message : 'Invalid preset.')
  }
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    bad('Invalid preset.')
  return value as Record<string, unknown>
}
function cursor(value: unknown): number {
  const n = Number(value ?? 0)
  if (!Number.isSafeInteger(n) || n < 0 || n > 2147483647)
    bad('Invalid page cursor.')
  return n
}
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b)
}
function presetScope(auth: DailyDreamMemberAuth) {
  return { ...dailyDreamDraftWhere(auth), isActive: true }
}

async function starters(auth: DailyDreamMemberAuth) {
  const entries = await loadFacetCatalogEntries({
    taxonomies: ['GENRE'],
    userId: auth.user.id,
    isAdmin: auth.isAdmin,
    includeMature: false,
    includeInactive: false,
    search: 'anthropomorphic',
  })
  const eligible = entries.filter(
    (entry) => entry.isPublic || entry.userId === auth.user.id,
  )
  const canonical = eligible.filter(
    (entry) =>
      normalizeFacetLookupKey(entry.canonicalValue) === 'anthropomorphic',
  )
  const exact = canonical.length
    ? canonical
    : eligible.filter((entry) =>
        [entry.title, ...entry.aliases].some(
          (label) => normalizeFacetLookupKey(label) === 'anthropomorphic',
        ),
      )
  const publicMatches = exact.filter((entry) => entry.isPublic)
  const matches = publicMatches.length ? publicMatches : exact
  return dailyDreamStarterPresets(
    matches.length === 1 ? matches[0]!.id : undefined,
  )
}

function card(row: {
  presetKey: string
  revision: number
  name: string
  description: string
  coverKey: string | null
  input: unknown
  isPublic: boolean
  isMature: boolean
}): DailyDreamPresetCard {
  return {
    sourceKind: 'custom',
    presetKey: row.presetKey,
    revision: row.revision,
    name: row.name,
    description: row.description,
    coverKey: row.coverKey,
    input: normalizeDailyDreamInput(row.input),
    isPublic: row.isPublic,
    isMature: row.isMature,
  }
}

export async function listDailyDreamPresets(
  auth: DailyDreamMemberAuth,
  before: unknown,
) {
  const id = cursor(before)
  const rows = await prisma.dailyDreamPreset.findMany({
    where: { ...presetScope(auth), ...(id ? { id: { lt: id } } : {}) },
    orderBy: { id: 'desc' },
    take: 51,
  })
  const page = rows.slice(0, 50)
  return {
    starters: id ? [] : await starters(auth),
    items: page.map(card),
    nextBefore: rows.length > 50 ? page.at(-1)!.id : null,
  }
}

export async function createDailyDreamPreset(
  auth: DailyDreamMemberAuth,
  value: unknown,
) {
  const { presetKey: rawKey, ...raw } = record(value)
  const presetKey = parse(() => dailyDreamKey(rawKey))
  const preset = parse(() => normalizeDailyDreamPreset(raw))
  const draft = await resolveDailyDreamDraft(
    {
      input: preset.input,
      isPublic: preset.isPublic,
      isMature: preset.isMature,
    },
    auth,
  )
  const data = {
    ...draft,
    name: preset.name,
    description: preset.description,
    coverKey: preset.coverKey,
  }
  const row = await prisma.dailyDreamPreset.upsert({
    where: { userId_presetKey: { userId: auth.user.id, presetKey } },
    create: { userId: auth.user.id, presetKey, ...data },
    update: {},
  })
  if (
    !row.isActive ||
    row.revision !== 1 ||
    !same(
      normalizeDailyDreamPreset({
        name: row.name,
        description: row.description,
        coverKey: row.coverKey,
        input: row.input,
        isPublic: row.isPublic,
        isMature: row.isMature,
      }),
      preset,
    )
  )
    changed()
  return card(row)
}

export async function updateDailyDreamPreset(
  auth: DailyDreamMemberAuth,
  key: unknown,
  value: unknown,
) {
  const presetKey = parse(() => dailyDreamKey(key))
  const { revision, action, ...raw } = record(value)
  if (
    typeof revision !== 'number' ||
    !Number.isInteger(revision) ||
    revision < 1 ||
    revision > 2147483647
  )
    bad('Invalid preset revision.')
  const where = { ...presetScope(auth), presetKey, revision }
  if (action === 'archive') {
    if (Object.keys(raw).length) bad('Unexpected archive fields.')
    const result = await prisma.dailyDreamPreset.updateMany({
      where,
      data: { isActive: false, revision: { increment: 1 } },
    })
    if (!result.count) changed()
    return { archived: true }
  }
  if (action !== 'edit') bad('Unknown preset action.')
  const preset = parse(() => normalizeDailyDreamPreset(raw))
  const draft = await resolveDailyDreamDraft(
    {
      input: preset.input,
      isPublic: preset.isPublic,
      isMature: preset.isMature,
    },
    auth,
  )
  const updated = await prisma.dailyDreamPreset.updateMany({
    where,
    data: {
      ...draft,
      name: preset.name,
      description: preset.description,
      coverKey: preset.coverKey,
      revision: { increment: 1 },
    },
  })
  const row = await prisma.dailyDreamPreset.findFirst({
    where: { ...presetScope(auth), presetKey, revision: revision + 1 },
  })
  if (
    !row ||
    (!updated.count &&
      !same(
        normalizeDailyDreamPreset({
          name: row.name,
          description: row.description,
          coverKey: row.coverKey,
          input: row.input,
          isPublic: row.isPublic,
          isMature: row.isMature,
        }),
        preset,
      ))
  )
    changed()
  return card(row)
}

async function sourceCard(
  auth: DailyDreamMemberAuth,
  line: DailyDreamPresetLineInput,
) {
  let preset: DailyDreamPresetCard | undefined
  if (line.sourceKind === 'starter') {
    preset = (await starters(auth)).find(
      (entry) => entry.presetKey === line.sourceKey,
    )
  } else {
    const row = await prisma.dailyDreamPreset.findFirst({
      where: { ...presetScope(auth), presetKey: line.sourceKey },
    })
    if (row) preset = card(row)
  }
  if (!preset) missing()
  if (preset.revision !== line.sourceRevision) changed()
  if (!preset.input) bad(preset.unavailableReason || 'Preset unavailable.')
  return { ...preset, input: preset.input }
}

type Line = Awaited<
  ReturnType<typeof prisma.dailyDreamPresetBatchLine.findUniqueOrThrow>
>
function lineInput(line: Line): DailyDreamPresetLineInput {
  return normalizeDailyDreamPresetLine({
    batchKey: line.batchKey,
    lineKey: line.lineKey,
    sourceKind: line.sourceKind,
    sourceKey: line.sourceKey,
    sourceRevision: line.sourceRevision,
    quantity: line.quantity,
    pitchCount: line.pitchCount,
  })
}
async function lineProgress(line: Line) {
  const submitted = await prisma.dailyDreamRequest.count({
    where: {
      userId: line.userId,
      presetBatchLineId: line.id,
      submittedAt: { not: null },
    },
  })
  return {
    ...lineInput(line),
    id: line.id,
    name: line.name,
    isPublic: line.isPublic,
    isMature: line.isMature,
    submitted,
    nextOrdinal: dailyDreamPresetOrdinals(line.quantity, submitted)[0] ?? null,
  }
}

/** One immutable line per selected recipe; callers can prepare any number
 * of lines. Replaying the same line does not look up an edited preset. */
export async function prepareDailyDreamPresetLine(
  auth: DailyDreamMemberAuth,
  value: unknown,
) {
  const input = parse(() => normalizeDailyDreamPresetLine(value))
  const key = {
    userId: auth.user.id,
    batchKey: input.batchKey,
    lineKey: input.lineKey,
  }
  const where = { userId_batchKey_lineKey: key }
  const existing = await prisma.dailyDreamPresetBatchLine.findUnique({ where })
  if (existing) {
    if (!same(lineInput(existing), input)) changed()
    if (
      !(await prisma.dailyDreamPresetBatchLine.count({
        where: { id: existing.id, ...dailyDreamDraftWhere(auth) },
      }))
    )
      missing()
    return lineProgress(existing)
  }
  const preset = await sourceCard(auth, input)
  const snapshot = await resolveDailyDreamDraft(
    {
      input: { ...preset.input, pitchCount: input.pitchCount },
      isPublic: preset.isPublic,
      isMature: preset.isMature,
    },
    auth,
  )
  const { digests } = await resolveDailyDreamOutputModels(
    auth,
    snapshot,
    snapshot.input,
  )
  const frozenSnapshot = {
    ...snapshot,
    ...(Object.keys(digests).length ? { _imageModelDigests: digests } : {}),
  }
  const line = await prisma.dailyDreamPresetBatchLine.upsert({
    where,
    create: {
      userId: auth.user.id,
      ...input,
      name: preset.name,
      snapshot: frozenSnapshot,
      isPublic: snapshot.isPublic,
      isMature: snapshot.isMature,
    },
    update: {},
  })
  if (
    !same(lineInput(line), input) ||
    canonicalJson(line.snapshot) !== canonicalJson(frozenSnapshot)
  )
    changed()
  return lineProgress(line)
}

export async function listDailyDreamPresetLines(
  auth: DailyDreamMemberAuth,
  before: unknown,
  batch: unknown,
) {
  const id = cursor(before)
  const batchKey =
    batch === undefined ? undefined : parse(() => dailyDreamKey(batch))
  const rows = await prisma.dailyDreamPresetBatchLine.findMany({
    where: {
      ...dailyDreamDraftWhere(auth),
      ...(id ? { id: { lt: id } } : {}),
      ...(batchKey ? { batchKey } : {}),
    },
    orderBy: { id: 'desc' },
    take: 51,
  })
  const page = rows.slice(0, 50)
  return {
    items: await Promise.all(page.map(lineProgress)),
    nextBefore: rows.length > 50 ? page.at(-1)!.id : null,
  }
}

/** A batch line is a frozen plan, not a worker queue. Submit at most ten
 * ordinary requests per invocation using stable request keys. A crash,
 * lost response or concurrent replay reuses the existing receipt. */
export async function enqueueDailyDreamPresetLine(
  auth: DailyDreamMemberAuth,
  id: number,
) {
  const line = await prisma.dailyDreamPresetBatchLine.findFirst({
    where: { id, ...dailyDreamDraftWhere(auth) },
  })
  if (!line) missing()
  const progress = await lineProgress(line)
  const ordinals = dailyDreamPresetOrdinals(line.quantity, progress.submitted)
  if (!ordinals.length) return { line: progress, requests: [] }
  const { _imageModelDigests: rawDigests, ...rawSnapshot } = record(
    line.snapshot,
  )
  const snapshot = await resolveDailyDreamDraft(rawSnapshot, auth)
  const expectedModels: DailyDreamImageModelDigests =
    rawDigests === undefined
      ? {}
      : parse(() =>
          validateDailyDreamImageModelDigests(snapshot.input, rawDigests),
        )
  const { digests } = await resolveDailyDreamOutputModels(
    auth,
    snapshot,
    snapshot.input,
  )
  assertDailyDreamImageModelDigests(digests, expectedModels)
  if (
    snapshot.isPublic !== line.isPublic ||
    snapshot.isMature !== line.isMature ||
    snapshot.input.pitchCount !== line.pitchCount
  )
    changed()
  const receipts: { id: number; ordinal: number; status: string }[] = []
  for (const ordinal of ordinals) {
    const requestKey =
      'ddp-' +
      createHash('sha256')
        .update([line.userId, line.batchKey, line.lineKey, ordinal].join(':'))
        .digest('hex')
    const where = { userId_requestKey: { userId: line.userId, requestKey } }
    let row = await prisma.dailyDreamRequest.upsert({
      where,
      create: {
        userId: line.userId,
        requestKey,
        presetBatchLineId: line.id,
        presetOrdinal: ordinal,
        ...snapshot,
      },
      update: {},
    })
    if (row.presetBatchLineId !== line.id || row.presetOrdinal !== ordinal)
      changed()
    if (!row.submittedAt) {
      if (
        row.status !== 'DRAFT' ||
        row.revision !== 1 ||
        row.isPublic !== snapshot.isPublic ||
        row.isMature !== snapshot.isMature ||
        !same(normalizeDailyDreamInput(row.input), snapshot.input)
      )
        changed()
      try {
        await submitDailyDreamRequest(
          row.id,
          row.revision,
          auth,
          expectedModels,
        )
      } catch (error) {
        const concurrent = await prisma.dailyDreamRequest.findUnique({ where })
        if (
          !concurrent?.submittedAt ||
          concurrent.presetBatchLineId !== line.id ||
          concurrent.presetOrdinal !== ordinal
        )
          throw error
      }
      row = await prisma.dailyDreamRequest.findUniqueOrThrow({ where })
      if (!row.submittedAt) changed()
    }
    receipts.push({ id: row.id, ordinal, status: row.status })
  }
  const schedule = await dailyDreamScheduleFor(
    receipts.map((receipt) => receipt.id),
  )
  return {
    line: await lineProgress(line),
    requests: receipts.map((receipt) => ({
      ...receipt,
      schedule: schedule.get(receipt.id) ?? null,
    })),
  }
}
