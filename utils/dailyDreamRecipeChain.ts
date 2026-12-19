import {
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamKey,
  type DailyDreamReferenceKind,
} from './dailyDreamIdentity'
import {
  normalizeDailyDreamRecipeSlots,
  type DailyDreamRecipeSlot,
} from './dailyDreamRecipe'

export const DAILY_DREAM_CHAIN_VERSION = 1
export const DAILY_DREAM_CHAIN_MAX_STEPS = 24
export const DAILY_DREAM_CHAIN_MAX_ITEMS = 10000
const MAX_VARIANTS = 20
const MAX_SELECTION = 100
const MAX_ID = 2147483647

type ResourceKind = DailyDreamReferenceKind
type Source =
  | { key: string; mode: 'fixed'; kind: ResourceKind; id: number }
  | { key: string; mode: 'random'; kind: ResourceKind; count: number }
  | {
      key: string
      mode: 'selected' | 'approved-pitches'
      kind: ResourceKind
      ids: number[]
    }

export type DailyDreamChainArtifact = {
  type:
    | 'resource'
    | 'pitch'
    | 'reference-image'
    | 'character-sheet'
    | 'mesh'
    | 'scene-plan'
    | 'scene'
  kind: ResourceKind
}

type Lane = 'text' | 'image' | 'mesh' | 'scene'
type Profile =
  | { lane: 'text'; provider: 'agent' | 'local'; profileKey?: string }
  | { lane: 'image'; engine: 'krea2' }
  | { lane: 'image'; engine: 'comfy'; checkpointId: number }
  | { lane: 'mesh' | 'scene'; profileKey: string }

type Port = { from: 'source' | 'step'; key: string }
type OperationDescriptor = {
  lane: Lane
  input: DailyDreamChainArtifact['type']
  output: DailyDreamChainArtifact['type']
  kinds: readonly ResourceKind[]
  capability: string
  needsApprovedInput?: boolean
  supportsAssets?: boolean
  needsReferenceCheckpoint?: boolean
  /** Kinds whose own catalog art already is a usable reference, so the step
   * may take the resource itself in place of its usual input. */
  resourceInputKinds?: readonly ResourceKind[]
}

export const DAILY_DREAM_CHAIN_OPERATIONS = {
  pitch: {
    lane: 'text',
    input: 'resource',
    output: 'pitch',
    kinds: DAILY_DREAM_REFERENCE_KINDS,
    capability: 'text-pitch',
  },
  materialize: {
    lane: 'text',
    input: 'pitch',
    output: 'resource',
    kinds: ['vibe', 'location', 'character', 'reward', 'scenario'],
    capability: 'catalog-creation',
    needsApprovedInput: true,
  },
  'character-sheet': {
    lane: 'image',
    input: 'resource',
    output: 'character-sheet',
    kinds: ['character'],
    capability: 'character-reference-image',
    needsReferenceCheckpoint: true,
  },
  'reference-image': {
    lane: 'image',
    input: 'resource',
    output: 'reference-image',
    kinds: ['character', 'reward', 'location'],
    capability: 'reference-image',
  },
  mesh: {
    lane: 'mesh',
    input: 'reference-image',
    output: 'mesh',
    kinds: ['character', 'reward', 'location'],
    capability: 'validated-static-glb',
    resourceInputKinds: ['reward'],
  },
  'scene-plan': {
    lane: 'text',
    input: 'resource',
    output: 'scene-plan',
    kinds: ['location'],
    capability: 'typed-scene-plan',
  },
  'walkable-scene': {
    lane: 'scene',
    input: 'scene-plan',
    output: 'scene',
    kinds: ['location'],
    capability: 'validated-walkable-scene',
    supportsAssets: true,
  },
} as const satisfies Record<string, OperationDescriptor>

export type DailyDreamChainOperation = keyof typeof DAILY_DREAM_CHAIN_OPERATIONS

export type DailyDreamChainStep = {
  key: string
  operation: DailyDreamChainOperation
  subject: Port
  assets: Port[]
  profile: Profile
  ingredients: DailyDreamRecipeSlot[]
  pitchesPerSource: number
  variants: number
  review?: { maxSelectedPerInput: number }
}

export type DailyDreamRecipeChain = {
  version: 1
  sources: Source[]
  steps: DailyDreamChainStep[]
}

type Available = {
  artifact: DailyDreamChainArtifact
  maxItems: number
  approvalPath: boolean
  reviewRequired: boolean
  sourceKeys: string[]
}

export type DailyDreamChainPlanStep = Available & {
  key: string
  operation: DailyDreamChainOperation
  capability: string
  inputMaxItems: number
  producedMaxItems: number
  dependencies: Port[]
}

function record(value: unknown): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null)
  )
    throw new Error('Invalid recipe chain object.')
  return value as Record<string, unknown>
}

function only(value: Record<string, unknown>, keys: readonly string[]) {
  if (Object.keys(value).some((key) => !keys.includes(key)))
    throw new Error('Unexpected recipe chain field.')
}

function integer(value: unknown, min: number, max: number): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new Error('Invalid recipe chain count or ID.')
  return value
}

function list(value: unknown, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max)
    throw new Error('Invalid recipe chain list size.')
  return value
}

function kind(value: unknown): ResourceKind {
  const found = DAILY_DREAM_REFERENCE_KINDS.find((item) => item === value)
  if (!found) throw new Error('Unknown recipe source kind.')
  return found
}

function normalizeSource(value: unknown): Source {
  const raw = record(value)
  const key = dailyDreamKey(raw.key)
  const sourceKind = kind(raw.kind)
  if (raw.mode === 'fixed') {
    only(raw, ['key', 'mode', 'kind', 'id'])
    return {
      key,
      mode: raw.mode,
      kind: sourceKind,
      id: integer(raw.id, 1, MAX_ID),
    }
  }
  if (raw.mode === 'random') {
    only(raw, ['key', 'mode', 'kind', 'count'])
    return {
      key,
      mode: raw.mode,
      kind: sourceKind,
      count: integer(raw.count, 1, MAX_SELECTION),
    }
  }
  if (raw.mode === 'selected' || raw.mode === 'approved-pitches') {
    only(raw, ['key', 'mode', 'kind', 'ids'])
    const ids = list(raw.ids, 1, MAX_SELECTION).map((id) =>
      integer(id, 1, MAX_ID),
    )
    if (new Set(ids).size !== ids.length)
      throw new Error('Duplicate recipe source selection.')
    return { key, mode: raw.mode, kind: sourceKind, ids }
  }
  throw new Error('Unknown recipe source mode.')
}

function normalizePort(value: unknown): Port {
  const raw = record(value)
  only(raw, ['from', 'key'])
  if (raw.from !== 'source' && raw.from !== 'step')
    throw new Error('Invalid recipe dependency.')
  return { from: raw.from, key: dailyDreamKey(raw.key) }
}

function normalizeProfile(
  value: unknown,
  descriptor: OperationDescriptor,
): Profile {
  const raw = record(value)
  if (raw.lane !== descriptor.lane)
    throw new Error('Recipe operation and profile are incompatible.')
  if (raw.lane === 'text') {
    only(raw, ['lane', 'provider', 'profileKey'])
    if (raw.provider !== 'agent' && raw.provider !== 'local')
      throw new Error('Choose an explicit recipe text provider.')
    return {
      lane: raw.lane,
      provider: raw.provider,
      ...(raw.profileKey === undefined
        ? {}
        : { profileKey: dailyDreamKey(raw.profileKey) }),
    }
  }
  if (raw.lane === 'image') {
    if (raw.engine === 'krea2' && !descriptor.needsReferenceCheckpoint) {
      only(raw, ['lane', 'engine'])
      return { lane: raw.lane, engine: raw.engine }
    }
    if (raw.engine !== 'comfy')
      throw new Error('Choose a compatible recipe image checkpoint.')
    only(raw, ['lane', 'engine', 'checkpointId'])
    return {
      lane: raw.lane,
      engine: raw.engine,
      checkpointId: integer(raw.checkpointId, 1, MAX_ID),
    }
  }
  if (raw.lane === 'mesh' || raw.lane === 'scene') {
    only(raw, ['lane', 'profileKey'])
    return { lane: raw.lane, profileKey: dailyDreamKey(raw.profileKey) }
  }
  throw new Error('Unknown recipe profile lane.')
}

function normalizeStep(
  value: unknown,
  taxonomies: readonly string[],
): DailyDreamChainStep {
  const raw = record(value)
  only(raw, [
    'key',
    'operation',
    'subject',
    'assets',
    'profile',
    'ingredients',
    'pitchesPerSource',
    'variants',
    'review',
  ])
  if (
    typeof raw.operation !== 'string' ||
    !Object.hasOwn(DAILY_DREAM_CHAIN_OPERATIONS, raw.operation)
  )
    throw new Error('Unknown recipe operation.')
  const operation = raw.operation as DailyDreamChainOperation
  const descriptor: OperationDescriptor =
    DAILY_DREAM_CHAIN_OPERATIONS[operation]
  const pitchesPerSource = integer(
    raw.pitchesPerSource === undefined
      ? operation === 'pitch'
        ? 1
        : 0
      : raw.pitchesPerSource,
    operation === 'pitch' ? 1 : 0,
    operation === 'pitch' ? 5 : 0,
  )
  const variants = integer(
    raw.variants === undefined ? 1 : raw.variants,
    1,
    operation === 'pitch' ? 1 : MAX_VARIANTS,
  )
  const assets = list(
    raw.assets === undefined ? [] : raw.assets,
    0,
    descriptor.supportsAssets ? 12 : 0,
  ).map(normalizePort)
  if (
    new Set(assets.map((port) => port.from + ':' + port.key)).size !==
    assets.length
  )
    throw new Error('Duplicate recipe dependency.')
  let review: DailyDreamChainStep['review']
  if (raw.review !== undefined) {
    const choice = record(raw.review)
    only(choice, ['maxSelectedPerInput'])
    review = {
      maxSelectedPerInput: integer(
        choice.maxSelectedPerInput,
        1,
        operation === 'pitch' ? pitchesPerSource : variants,
      ),
    }
  }
  return {
    key: dailyDreamKey(raw.key),
    operation,
    subject: normalizePort(raw.subject),
    assets,
    profile: normalizeProfile(raw.profile, descriptor),
    ingredients: normalizeDailyDreamRecipeSlots(raw.ingredients, taxonomies),
    pitchesPerSource,
    variants,
    ...(review ? { review } : {}),
  }
}

/** Structural validation and upper bounds only. Runtime must resolve each
 * source, approved pitch, model capability and artifact receipt using the
 * actual owner's ACL and maturity. A valid plan never implies availability. */
export function planDailyDreamRecipeChain(
  value: unknown,
  taxonomies: readonly string[],
): {
  recipe: DailyDreamRecipeChain
  steps: DailyDreamChainPlanStep[]
  maxArtifacts: number
} {
  const raw = record(value)
  only(raw, ['version', 'sources', 'steps'])
  if (raw.version !== DAILY_DREAM_CHAIN_VERSION)
    throw new Error('Unsupported recipe chain version.')
  const sources = list(raw.sources, 1, DAILY_DREAM_CHAIN_MAX_STEPS).map(
    normalizeSource,
  )
  const steps = list(raw.steps, 1, DAILY_DREAM_CHAIN_MAX_STEPS).map((step) =>
    normalizeStep(step, taxonomies),
  )
  const keys = new Set<string>()
  const available = new Map<string, Available>()
  function reserve(key: string) {
    if (keys.has(key)) throw new Error('Duplicate recipe chain key.')
    keys.add(key)
  }
  for (const source of sources) {
    reserve(source.key)
    available.set('source:' + source.key, {
      artifact: {
        type: source.mode === 'approved-pitches' ? 'pitch' : 'resource',
        kind: source.kind,
      },
      maxItems:
        source.mode === 'fixed'
          ? 1
          : source.mode === 'random'
            ? source.count
            : source.ids.length,
      approvalPath: source.mode === 'approved-pitches',
      reviewRequired: false,
      sourceKeys: [source.key],
    })
  }
  function resolve(port: Port): Available {
    const resolved = available.get(port.from + ':' + port.key)
    if (!resolved)
      throw new Error(
        'Recipe dependency must reference a prior source or step.',
      )
    return resolved
  }
  let maxArtifacts = 0
  const planned: DailyDreamChainPlanStep[] = []
  for (const step of steps) {
    reserve(step.key)
    const descriptor: OperationDescriptor =
      DAILY_DREAM_CHAIN_OPERATIONS[step.operation]
    const subject = resolve(step.subject)
    const fromOwnArt =
      subject.artifact.type === 'resource' &&
      descriptor.resourceInputKinds?.includes(subject.artifact.kind) === true
    if (
      (subject.artifact.type !== descriptor.input && !fromOwnArt) ||
      !descriptor.kinds.includes(subject.artifact.kind) ||
      (descriptor.needsApprovedInput && !subject.approvalPath)
    )
      throw new Error('Incompatible or unapproved recipe input.')
    const assets = step.assets.map(resolve)
    if (assets.some((asset) => asset.artifact.type !== 'mesh'))
      throw new Error('Scene assets must reference mesh outputs.')
    const unitsPerInput =
      step.operation === 'pitch' ? step.pitchesPerSource : step.variants
    const producedMaxItems = integer(
      subject.maxItems * unitsPerInput,
      1,
      DAILY_DREAM_CHAIN_MAX_ITEMS,
    )
    maxArtifacts = integer(
      maxArtifacts + producedMaxItems,
      1,
      DAILY_DREAM_CHAIN_MAX_ITEMS,
    )
    const result: Available = {
      artifact: { type: descriptor.output, kind: subject.artifact.kind },
      maxItems:
        subject.maxItems * (step.review?.maxSelectedPerInput ?? unitsPerInput),
      approvalPath: descriptor.output === 'pitch' && Boolean(step.review),
      reviewRequired: Boolean(step.review),
      sourceKeys: [
        ...new Set([subject, ...assets].flatMap((item) => item.sourceKeys)),
      ],
    }
    available.set('step:' + step.key, result)
    planned.push({
      key: step.key,
      operation: step.operation,
      capability: descriptor.capability,
      inputMaxItems: subject.maxItems,
      producedMaxItems,
      dependencies: [step.subject, ...step.assets],
      ...result,
    })
  }
  return {
    recipe: { version: 1, sources, steps },
    steps: planned,
    maxArtifacts,
  }
}
