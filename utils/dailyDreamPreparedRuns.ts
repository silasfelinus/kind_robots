/** Minimal member-visible run receipts. Preparation is not job admission. */
export const MAX_EXPLICIT_SHEET_RETRIES = 3
export type DailyDreamCurrentView = {
  state:
    | 'PENDING'
    | 'RUNNING'
    | 'FAILED'
    | 'CANCELLED'
    | 'AWAITING_DELIVERY'
    | 'UNAVAILABLE'
  retryAllowed: boolean
  cancelAllowed: boolean
}
export type DailyDreamPreparedRunSummary = {
  id: number
  requestKey: string
  revision: number
  status: string
  isPublic: boolean
  isMature: boolean
  createdAt: string
  operations: string[]
  sourceCount: number
  maxArtifacts: number
  sheetExecutable: boolean
  sheetViews: number
  materializationUnits: number
  materializeExecutable: boolean
  materializedUnits: number
  deliveredViews: number
  /** A 3D run whose reference views are in and whose meshes are next. */
  meshExecutable: boolean
  meshUnits: number
  deliveredMeshes: number
  remainingRetries: number | null
  currentView?: DailyDreamCurrentView | null
}

function initialMaterializationUnits(recipe: Record<string, unknown>) {
  if (!Array.isArray(recipe.steps) || !Array.isArray(recipe.sources)) return 0
  const sources = new Map(
    recipe.sources.map((value) => {
      const source = record(value)
      return [source.key, source] as const
    }),
  )
  return recipe.steps.reduce<number>((total, value) => {
    const step = record(value)
    const subject = record(step.subject ?? {})
    const source = sources.get(subject.key)
    if (
      step.operation !== 'materialize' ||
      subject.from !== 'source' ||
      !source ||
      source.mode !== 'approved-pitches'
    )
      return total
    const ids = source.ids
    const variants = step.variants
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 100 ||
      !Number.isSafeInteger(variants) ||
      (variants as number) < 1 ||
      (variants as number) > 20
    )
      throw new Error('Invalid approved-pitch materialization receipt.')
    return total + ids.length * (variants as number)
  }, 0)
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid recipe run receipt.')
  return value as Record<string, unknown>
}
function count(value: unknown, min = 0): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > 2147483647
  )
    throw new Error('Invalid recipe run receipt.')
  return value
}

/** Convert an owner-authorized ledger row into a bounded display receipt.
 * Do not expose model paths, source prompt text or raw snapshots in lists. */
export function summarizeDailyDreamPreparedRun(
  value: unknown,
): DailyDreamPreparedRunSummary {
  const row = record(value)
  const snapshot = record(row.snapshot)
  const recipe = record(snapshot.recipe)
  if (
    snapshot.version !== 1 ||
    typeof row.requestKey !== 'string' ||
    !/^[A-Za-z0-9_-]{1,80}$/.test(row.requestKey) ||
    snapshot.requestKey !== row.requestKey ||
    typeof row.status !== 'string' ||
    !/^[A-Z_]{1,32}$/.test(row.status) ||
    typeof row.isPublic !== 'boolean' ||
    typeof row.isMature !== 'boolean' ||
    !Array.isArray(recipe.steps) ||
    recipe.steps.length > 24 ||
    !Array.isArray(snapshot.sources) ||
    snapshot.sources.length > 24
  )
    throw new Error('Invalid recipe run receipt.')
  const operations = recipe.steps.map((step) => {
    const operation = record(step).operation
    if (typeof operation !== 'string' || !/^[a-z-]{1,40}$/.test(operation))
      throw new Error('Invalid recipe run operation.')
    return operation
  })
  const sourceCount = snapshot.sources.reduce(
    (total: number, source: unknown) => {
      const artifacts = record(source).artifacts
      if (!Array.isArray(artifacts) || artifacts.length > 100)
        throw new Error('Invalid recipe source receipt.')
      return total + artifacts.length
    },
    0,
  )
  const maxArtifacts = count(snapshot.maxArtifacts, 1)
  const materializationUnits = initialMaterializationUnits(recipe)
  const step = record(recipe.steps[0] ?? {})
  const source = Array.isArray(recipe.sources)
    ? record(recipe.sources[0] ?? {})
    : {}
  const subject = record(step.subject ?? {})
  const profile = record(step.profile ?? {})
  // Conservative presentation gate; the server still revalidates the frozen
  // source, profile, scope and every admission receipt before any job exists.
  const directSheet =
    recipe.steps.length === 1 &&
    Array.isArray(recipe.sources) &&
    recipe.sources.length === 1 &&
    step.operation === 'character-sheet' &&
    subject.from === 'source' &&
    subject.key === source.key &&
    source.kind === 'character' &&
    source.mode !== 'approved-pitches' &&
    profile.lane === 'image' &&
    profile.engine === 'comfy' &&
    Array.isArray(step.ingredients) &&
    (step.ingredients.length === 0 ||
      (snapshot.sheetIngredients != null &&
        record(snapshot.sheetIngredients).stepKey === step.key)) &&
    Array.isArray(step.assets) &&
    step.assets.length === 0 &&
    !step.review &&
    sourceCount > 0 &&
    sourceCount <= 5 &&
    maxArtifacts <= 20
  // Same conservative gate for a run that only adopts approved pitches'
  // delivered resources; the server revalidates every pitch on each advance.
  const adoptsFirst =
    Array.isArray(recipe.sources) &&
    recipe.sources.length === 1 &&
    step.operation === 'materialize' &&
    subject.from === 'source' &&
    subject.key === source.key &&
    source.mode === 'approved-pitches' &&
    profile.lane === 'text' &&
    step.variants === 1 &&
    Array.isArray(step.ingredients) &&
    step.ingredients.length === 0 &&
    Array.isArray(step.assets) &&
    step.assets.length === 0 &&
    !step.review &&
    materializationUnits > 0
  const directMaterialize =
    adoptsFirst &&
    recipe.steps.length === 1 &&
    materializationUnits === maxArtifacts
  // Approved character pitches whose created characters then get sheet views.
  const sheet = record(recipe.steps[1] ?? {})
  const sheetSubject = record(sheet.subject ?? {})
  const sheetProfile = record(sheet.profile ?? {})
  const chained =
    adoptsFirst &&
    recipe.steps.length === 2 &&
    source.kind === 'character' &&
    sheet.operation === 'character-sheet' &&
    sheetSubject.from === 'step' &&
    sheetSubject.key === step.key &&
    sheetProfile.lane === 'image' &&
    sheetProfile.engine === 'comfy' &&
    Array.isArray(sheet.ingredients) &&
    sheet.ingredients.length === 0 &&
    Array.isArray(sheet.assets) &&
    sheet.assets.length === 0 &&
    !sheet.review &&
    snapshot.sheetIngredients == null &&
    materializationUnits <= 5 &&
    maxArtifacts - materializationUnits <= 20 &&
    maxArtifacts - materializationUnits ===
      materializationUnits * count(sheet.variants, 1)
  // Existing characters, one reference view each, then one static mesh each.
  const meshStep = record(recipe.steps[1] ?? {})
  const meshSubject = record(meshStep.subject ?? {})
  const meshProfile = record(meshStep.profile ?? {})
  const plainStep = (value: Record<string, unknown>) =>
    Array.isArray(value.ingredients) &&
    value.ingredients.length === 0 &&
    Array.isArray(value.assets) &&
    value.assets.length === 0 &&
    !value.review
  const directMesh =
    recipe.steps.length === 2 &&
    Array.isArray(recipe.sources) &&
    recipe.sources.length === 1 &&
    step.operation === 'reference-image' &&
    subject.from === 'source' &&
    subject.key === source.key &&
    source.kind === 'character' &&
    source.mode !== 'approved-pitches' &&
    profile.lane === 'image' &&
    profile.engine === 'comfy' &&
    plainStep(step) &&
    meshStep.operation === 'mesh' &&
    meshSubject.from === 'step' &&
    meshSubject.key === step.key &&
    meshProfile.lane === 'mesh' &&
    meshStep.variants === 1 &&
    !meshStep.review &&
    snapshot.sheetIngredients == null &&
    sourceCount > 0 &&
    sourceCount <= 5 &&
    maxArtifacts % 2 === 0 &&
    maxArtifacts <= 40
  // Approved character pitches, adopted, one reference view each, one mesh.
  const chainedMeshStep = record(recipe.steps[2] ?? {})
  const chainedMeshSubject = record(chainedMeshStep.subject ?? {})
  const chainedMesh =
    adoptsFirst &&
    recipe.steps.length === 3 &&
    source.kind === 'character' &&
    sheet.operation === 'reference-image' &&
    sheetSubject.from === 'step' &&
    sheetSubject.key === step.key &&
    sheetProfile.lane === 'image' &&
    sheetProfile.engine === 'comfy' &&
    sheet.variants === 1 &&
    plainStep(sheet) &&
    chainedMeshStep.operation === 'mesh' &&
    chainedMeshSubject.from === 'step' &&
    chainedMeshSubject.key === sheet.key &&
    record(chainedMeshStep.profile ?? {}).lane === 'mesh' &&
    chainedMeshStep.variants === 1 &&
    !chainedMeshStep.review &&
    snapshot.sheetIngredients == null &&
    materializationUnits <= 5 &&
    maxArtifacts === materializationUnits * 3
  // Rewards are objects whose own art is the reference: meshed directly.
  const objectMesh =
    recipe.steps.length === 1 &&
    Array.isArray(recipe.sources) &&
    recipe.sources.length === 1 &&
    step.operation === 'mesh' &&
    subject.from === 'source' &&
    subject.key === source.key &&
    source.kind === 'reward' &&
    source.mode !== 'approved-pitches' &&
    profile.lane === 'mesh' &&
    step.variants === 1 &&
    !step.review &&
    sourceCount > 0 &&
    sourceCount <= 5 &&
    maxArtifacts === sourceCount
  const meshRecipe = directMesh || chainedMesh || objectMesh
  let materializedUnits = 0
  const adoptsThenRenders = chained || chainedMesh
  if (
    (directMaterialize || adoptsThenRenders) &&
    snapshot.materialization != null
  ) {
    const execution = record(snapshot.materialization)
    if (
      execution.version !== 1 ||
      !Array.isArray(execution.units) ||
      execution.units.length > materializationUnits
    )
      throw new Error('Invalid materialization receipt.')
    materializedUnits = execution.units.length
  }
  const adopted = materializedUnits === materializationUnits
  const materializeExecutable =
    directMaterialize || (adoptsThenRenders && !adopted)
  const sheetShape =
    directSheet ||
    (chained && adopted) ||
    directMesh ||
    (chainedMesh && adopted)
  const sheetViews = objectMesh
    ? 0
    : directMesh
      ? maxArtifacts / 2
      : chainedMesh
        ? materializationUnits
        : chained
          ? maxArtifacts - materializationUnits
          : maxArtifacts
  const meshUnits = objectMesh ? sourceCount : meshRecipe ? sheetViews : 0
  let deliveredViews = 0
  let remainingRetries: number | null = null
  if (sheetShape && snapshot.sheetExecution != null) {
    const execution = record(snapshot.sheetExecution)
    if (
      execution.version !== 1 ||
      !Array.isArray(execution.units) ||
      execution.units.length > sheetViews
    )
      throw new Error('Invalid sheet execution receipt.')
    deliveredViews = execution.units.filter((unit) => {
      const imageId = record(unit).deliveredArtImageId
      return imageId !== null && count(imageId, 1) > 0
    }).length
    if (row.status === 'ACTIVE' && execution.units.length) {
      const last = record(execution.units.at(-1))
      if (last.deliveredArtImageId === null) {
        const history =
          last.supersededJobIds === undefined ? [] : last.supersededJobIds
        if (
          !Array.isArray(history) ||
          history.length > MAX_EXPLICIT_SHEET_RETRIES
        )
          throw new Error('Invalid sheet retry history.')
        remainingRetries = MAX_EXPLICIT_SHEET_RETRIES - history.length
      }
    }
  }
  const referencesIn =
    objectMesh ||
    (meshRecipe && (!chainedMesh || adopted) && deliveredViews === sheetViews)
  const sheetExecutable = sheetShape && !referencesIn
  const meshExecutable = referencesIn
  let deliveredMeshes = 0
  if (meshRecipe && snapshot.meshExecution != null) {
    const execution = record(snapshot.meshExecution)
    if (
      !referencesIn ||
      execution.version !== 1 ||
      !Array.isArray(execution.units) ||
      execution.units.length > meshUnits
    )
      throw new Error('Invalid mesh execution receipt.')
    deliveredMeshes = execution.units.filter(
      (unit) => record(unit).delivered != null,
    ).length
    if (row.status === 'ACTIVE' && execution.units.length) {
      const last = record(execution.units.at(-1))
      if (last.delivered === null) {
        const history =
          last.supersededJobIds === undefined ? [] : last.supersededJobIds
        if (
          !Array.isArray(history) ||
          history.length > MAX_EXPLICIT_SHEET_RETRIES
        )
          throw new Error('Invalid mesh retry history.')
        remainingRetries = MAX_EXPLICIT_SHEET_RETRIES - history.length
      }
    }
  }
  const createdAt =
    row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt)))
    throw new Error('Invalid recipe run timestamp.')
  return {
    id: count(row.id, 1),
    revision: count(row.revision, 1),
    requestKey: row.requestKey,
    status: row.status,
    isPublic: row.isPublic,
    isMature: row.isMature,
    createdAt,
    operations,
    sourceCount,
    maxArtifacts,
    sheetExecutable,
    sheetViews,
    materializationUnits,
    materializeExecutable,
    materializedUnits,
    deliveredViews,
    meshExecutable,
    meshUnits,
    deliveredMeshes,
    remainingRetries,
  }
}
export type DailyDreamPreparedRunPage = {
  items: DailyDreamPreparedRunSummary[]
  nextBefore: number | null
}

/** Merge descending keyset pages without duplicating or resurrecting a row
 * whose newer revision is already visible. */
export function mergeDailyDreamPreparedRuns(
  previous: readonly DailyDreamPreparedRunSummary[],
  incoming: readonly DailyDreamPreparedRunSummary[],
): DailyDreamPreparedRunSummary[] {
  const rows = new Map(previous.map((row) => [row.id, row]))
  for (const row of incoming) {
    const current = rows.get(row.id)
    if (!current || row.revision >= current.revision) rows.set(row.id, row)
  }
  return [...rows.values()].sort((a, b) => b.id - a.id)
}

export type DailyDreamAdvanceState =
  | 'PENDING'
  | 'RUNNING'
  | 'FAILED'
  | 'CANCELLED'
  | 'VIEW_DELIVERED'
  | 'DELIVERED'
  | 'WAITING'
  | 'MATERIALIZED'
  | 'MESH_DELIVERED'
export function readDailyDreamAdvanceReceipt(
  value: unknown,
  requested: DailyDreamPreparedRunSummary,
) {
  const result = record(value)
  const run = summarizeDailyDreamPreparedRun(result.run)
  if (
    run.id !== requested.id ||
    run.requestKey !== requested.requestKey ||
    run.revision < requested.revision ||
    !(run.sheetExecutable || run.materializeExecutable || run.meshExecutable) ||
    ![
      'PENDING',
      'RUNNING',
      'FAILED',
      'CANCELLED',
      'VIEW_DELIVERED',
      'DELIVERED',
      'WAITING',
      'MATERIALIZED',
      'MESH_DELIVERED',
    ].includes(String(result.state))
  )
    throw new Error('Invalid recipe advance receipt.')
  return { run, state: result.state as DailyDreamAdvanceState }
}

/** Prefer a fresh server projection on a list refresh; an action response
 * is allowed to supply only its own revision-bound observation. */
export function dailyDreamRunViewState(
  row: DailyDreamPreparedRunSummary,
  observed?: { revision: number; state: DailyDreamAdvanceState },
) {
  if (row.currentView !== undefined) return row.currentView?.state ?? null
  return observed?.revision === row.revision ? observed.state : null
}
export function dailyDreamRunCanRetry(
  row: DailyDreamPreparedRunSummary,
  observed?: { revision: number; state: DailyDreamAdvanceState },
) {
  if (
    !(row.sheetExecutable || row.meshExecutable) ||
    row.status !== 'ACTIVE' ||
    !(row.remainingRetries != null && row.remainingRetries > 0)
  )
    return false
  return row.currentView !== undefined
    ? row.currentView?.retryAllowed === true
    : dailyDreamRunViewState(row, observed) === 'FAILED'
}
