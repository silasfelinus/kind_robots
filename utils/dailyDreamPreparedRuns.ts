/** Minimal member-visible run receipts. Preparation is not job admission. */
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
    maxArtifacts: count(snapshot.maxArtifacts, 1),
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
