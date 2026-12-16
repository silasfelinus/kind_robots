import { createError } from 'h3'
import { buildDailyDreamImageWorkflow } from './dailyDreamImageWorkflow'
import { artRequestKeyFingerprint } from './artRequestKey'
import { canonicalJson, enrichArtJobPayload, sha256 } from './artJobProvenance'
import { assertQueuedArtPromptContract } from './artJobQueueSettings'
import {
  dailyDreamCreationArtKey,
  type DailyDreamCreatedText,
  type DailyDreamCreationPlan,
} from './dailyDreamCreationPlan'
import {
  compactArtReferenceAllowance,
  compactArtReferenceClause,
  compactArtReferenceBudget,
} from '../../utils/compactArtPrompt'

export const DREAM_CREATION_PROJECT = 'daily-dream-studio'
export const DREAM_CREATION_ART_PREFIX = 'ddcreate:'

export function isDreamCreationArtKey(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    value.trim().toLowerCase().startsWith(DREAM_CREATION_ART_PREFIX)
  )
}

export type CreationArtScope = {
  userId: number
  isPublic: boolean
  isMature: boolean
}
type OutputSpec = DailyDreamCreationPlan['outputs'][number]
type CreationArtContext = Pick<
  OutputSpec,
  'facets' | 'references' | 'recipePhrases' | 'imageModel'
>
type CreationEntity = {
  entityType: 'dream' | 'character' | 'reward' | 'scenario'
  entityId: number
}

export function creationArtContextDigest(
  scope: CreationArtScope,
  context: CreationArtContext,
): string {
  return sha256(
    canonicalJson({
      scope,
      facets: context.facets,
      references: context.references,
      ...(context.imageModel ? { imageModel: context.imageModel } : {}),
      ...(context.recipePhrases?.length
        ? { recipePhrases: context.recipePhrases }
        : {}),
    }),
  )
}

/** Verify the actual queued graph, not just the context of an explicit
 * selection. Older implicit Krea jobs do not have a frozen workflow tag. */
export function creationArtWorkflowMatches(
  payload: Record<string, unknown>,
  model: CreationArtContext['imageModel'],
): boolean {
  if (!model) return true
  const tag = asRecord(payload.dreamStudioCreation)
  const resources = asRecord(payload.resources)
  const provenance = asRecord(payload.provenance)
  const workflow = asRecord(payload.workflow)
  const digest = tag.workflowDigest
  if (
    payload.engine !== model.engine ||
    typeof digest !== 'string' ||
    !/^[a-f0-9]{64}$/.test(digest) ||
    !Object.keys(workflow).length ||
    sha256(canonicalJson(workflow)) !== digest ||
    provenance.workflowHash !== digest ||
    typeof payload.promptString !== 'string' ||
    provenance.promptHash !== sha256(payload.promptString)
  )
    return false
  return model.engine === 'krea2'
    ? resources.checkpointResourceId == null && resources.checkpointName == null
    : resources.checkpointResourceId === model.checkpointId &&
        resources.checkpointName === model.checkpoint
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

/** Use the existing local image workflow builders. No synchronous provider
 * call, cloud fallback, paid operation, or caller-supplied graph. */
export function buildDailyDreamCreationArt(input: {
  scope: CreationArtScope
  requestId: number
  spec: OutputSpec
  text: DailyDreamCreatedText
  entity: CreationEntity
}) {
  const { scope, requestId, spec, text, entity } = input
  const requestKey = dailyDreamCreationArtKey(requestId, spec.id)
  if (
    requestKey !== spec.artKey ||
    spec.key !== text.key ||
    spec.kind !== text.kind
  )
    throw createError({
      statusCode: 400,
      message: 'Creation art identity mismatch.',
    })
  const contextClauses = [
    ...new Set(
      [
        ...spec.references.map((ref) => ref.clause),
        ...spec.facets.map((facet) => facet.clause),
        ...(spec.recipePhrases ?? []),
      ]
        .map((clause) => clause.replace(/\s+/g, ' ').trim())
        .filter(Boolean),
    ),
  ]
  const model = spec.imageModel ?? { engine: 'krea2' as const }
  const allowance = compactArtReferenceAllowance(
    compactArtReferenceBudget(
      model.engine,
      model.engine === 'comfy' ? model.family : null,
    ),
    contextClauses.length,
  )
  const base = text.artPrompt.replace(/\s+/g, ' ').trim()
  const clauses = contextClauses
    .map((clause) => compactArtReferenceClause('', clause, null, allowance))
    .filter(
      (clause) => clause && !base.toLowerCase().includes(clause.toLowerCase()),
    )
  const promptString = [base, ...new Set(clauses)].join(', ')
  const seed = Number.parseInt(sha256(requestKey).slice(0, 7), 16)
  const wide = spec.kind === 'Location' || spec.kind === 'Scenario'
  const workflow = buildDailyDreamImageWorkflow(model, promptString, seed, wide)
  const raw = {
    engine: model.engine,
    workflow,
    ...(model.engine === 'comfy'
      ? {
          resources: {
            checkpointResourceId: model.checkpointId,
            checkpointName: model.checkpoint,
          },
        }
      : {}),
    promptString,
    requestKey,
    save: {
      isPublic: scope.isPublic,
      isMature: scope.isMature,
      designer: 'Dream Studio',
      artCollectionIds: [],
    },
    dreamStudioCreation: {
      version: 1,
      requestId,
      outputId: spec.id,
      outputKey: spec.key,
      ...entity,
      contextDigest: creationArtContextDigest(scope, spec),
      ...(spec.imageModel
        ? { workflowDigest: sha256(canonicalJson(workflow)) }
        : {}),
    },
  }
  assertQueuedArtPromptContract('COMFY', raw)
  const { payload } = enrichArtJobPayload('COMFY', raw, {
    projectSlug: DREAM_CREATION_PROJECT,
    idempotencyKey: requestKey,
  })
  return {
    engine: 'COMFY' as const,
    userId: scope.userId,
    projectSlug: DREAM_CREATION_PROJECT,
    priority: 100,
    attemptFingerprint: artRequestKeyFingerprint(requestKey),
    payload: JSON.stringify(payload),
  }
}
