import { createHash } from 'node:crypto'
import {
  effectiveDailyDreamImageModel,
  normalizeDailyDreamInput,
  type DailyDreamOutputKind,
} from '../../utils/dailyDreamRequest'
import type { DailyDreamResolvedImageModel } from './dailyDreamImageWorkflow'
import { normalizeCompactArtPrompt } from '../../utils/compactArtPrompt'

type Context = {
  allowExternalModel: boolean
  sharedReferences: readonly {
    id: number
    kind: string
    isPublic: boolean
    isMature: boolean
  }[]
  outputs: readonly {
    key: string
    recipePhrases?: readonly string[]
    imageModel?: DailyDreamResolvedImageModel
    facets: readonly { id: number; clause: string }[]
    references: readonly {
      id: number
      kind: string
      label: string
      clause: string
    }[]
  }[]
}

type Output = {
  id: number
  outputKey: string
  kind: string
  status: string
  revision: number
  pitchRound: number
  selectedPitchId: number | null
  selectionComment: string | null
  entityType: string | null
  entityId: number | null
  Pitches: readonly { id: number; round: number; title: string; body: string }[]
}

function invalid(): never {
  throw new Error('Invalid creation bundle.')
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}

function text(value: unknown, max: number): string {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    [...value.trim()].length > max
  )
    invalid()
  return value.trim()
}

function positive(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= 2147483647
}

export function dailyDreamCreationArtKey(requestId: number, outputId: number) {
  if (!positive(requestId) || !positive(outputId)) invalid()
  return 'ddcreate:' + requestId + ':' + outputId
}

export function planDailyDreamCreation(args: {
  requestId: number
  input: unknown
  outputs: readonly Output[]
  context: Context
  isPublic: boolean
  isMature: boolean
}) {
  const input = normalizeDailyDreamInput(args.input)
  if (
    !positive(args.requestId) ||
    args.context.allowExternalModel !== false ||
    args.outputs.length !== input.outputs.length ||
    args.context.outputs.length !== input.outputs.length
  )
    invalid()
  const outputs = input.outputs.map((spec) => {
    const row = args.outputs.find((o) => o.outputKey === spec.key)
    const context = args.context.outputs.find((o) => o.key === spec.key)
    if (
      !row ||
      !context ||
      row.kind !== spec.kind ||
      row.status !== 'READY' ||
      !positive(row.id) ||
      row.entityId !== null ||
      row.entityType !== null
    )
      invalid()
    const choice = effectiveDailyDreamImageModel(input, spec)
    const model = context.imageModel
    if (
      (choice && !model) ||
      (!choice && model) ||
      (choice && model && choice.engine !== model.engine) ||
      (choice?.engine === 'comfy' &&
        model?.engine === 'comfy' &&
        choice.checkpointId !== model.checkpointId)
    )
      invalid()
    const selected = row.Pitches.find(
      (p) => p.id === row.selectedPitchId && p.round === row.pitchRound,
    )
    if (input.pitchCount > 0 ? !selected : row.selectedPitchId !== null)
      invalid()
    return {
      id: row.id,
      key: spec.key,
      kind: spec.kind,
      revision: row.revision,
      facetIds: [...new Set(context.facets.map((f) => f.id))],
      selected: selected
        ? { id: selected.id, title: selected.title, body: selected.body }
        : null,
      comment: row.selectionComment,
      direction: spec.direction,
      ...(context.recipePhrases?.length
        ? { recipePhrases: context.recipePhrases }
        : {}),
      ...(context.imageModel ? { imageModel: context.imageModel } : {}),
      facets: context.facets,
      references: context.references,
      artKey: dailyDreamCreationArtKey(args.requestId, row.id),
    }
  })
  const existingVibeIds = [
    ...new Set(
      args.context.sharedReferences
        .filter((r) => r.kind === 'vibe')
        .map((r) => r.id),
    ),
  ]
  const payload = {
    version: 1,
    requestId: args.requestId,
    isPublic: args.isPublic,
    isMature: args.isMature,
    sharedDirection: input.sharedDirection,
    outputs,
    existingVibeIds,
    allowExternalModel: false as const,
  }
  const planKey = createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
  return { ...payload, planKey }
}

export type DailyDreamCreationPlan = ReturnType<typeof planDailyDreamCreation>
export type DailyDreamCreatedText = {
  key: string
  kind: DailyDreamOutputKind
  title: string
  description: string
  artPrompt: string
  compactArtPrompt: string
}

export function normalizeDailyDreamCreationResult(
  value: unknown,
  plan: DailyDreamCreationPlan,
): DailyDreamCreatedText[] {
  const body = record(value)
  if (
    Object.keys(body).some((k) => k !== 'outputs') ||
    !Array.isArray(body.outputs) ||
    body.outputs.length !== plan.outputs.length
  )
    invalid()
  const found = new Map<string, DailyDreamCreatedText>()
  for (const raw of body.outputs) {
    const row = record(raw)
    if (
      Object.keys(row).some(
        (k) =>
          ![
            'key',
            'title',
            'description',
            'artPrompt',
            'compactArtPrompt',
          ].includes(k),
      )
    )
      invalid()
    const spec = plan.outputs.find((o) => o.key === row.key)
    if (!spec || found.has(spec.key)) invalid()
    const compact = normalizeCompactArtPrompt(row.compactArtPrompt)
    if (!compact) invalid()
    found.set(spec.key, {
      key: spec.key,
      kind: spec.kind,
      title: text(row.title, 160),
      description: text(row.description, 4000),
      artPrompt: text(row.artPrompt, 2000),
      compactArtPrompt: compact,
    })
  }
  return plan.outputs.map((o) => found.get(o.key) ?? invalid())
}

export function dailyDreamOwnedVibeLink(
  scope: { userId: number; isPublic: boolean; isMature: boolean },
  row: {
    userId: number | null
    isPublic: boolean
    isMature: boolean
    isActive: boolean
    dreamType: string
  },
): boolean {
  return (
    row.isActive &&
    row.dreamType === 'PITCH' &&
    row.userId === scope.userId &&
    row.isPublic === scope.isPublic &&
    row.isMature === scope.isMature
  )
}
