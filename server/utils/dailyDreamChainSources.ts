import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import type { DailyDreamRecipeChain } from '~/utils/dailyDreamRecipeChain'
import type { DailyDreamReferenceKind } from '~/utils/dailyDreamIdentity'

type Source = DailyDreamRecipeChain['sources'][number]
type Scope = { userId: number; isPublic: boolean; isMature: boolean }
export type ChainSourceArtifact = {
  type: 'resource' | 'pitch'
  kind: DailyDreamReferenceKind
  id: number
  label: string
  clause: string
  isPublic: boolean
  isMature: boolean
  approval?: {
    requestId: number
    outputId: number
    round: number
  }
}
export type ChainSourceReceipt = {
  key: string
  artifacts: { id: number; digest: string }[]
}
type Resolver = {
  resource: (
    kind: DailyDreamReferenceKind,
    pinnedId: number | undefined,
    excludedIds: readonly number[],
  ) => Promise<ChainSourceArtifact>
  approvedPitch: (
    kind: DailyDreamReferenceKind,
    id: number,
  ) => Promise<ChainSourceArtifact>
}

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'A recipe source is unavailable or has changed.',
  })
}

function positiveId(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 2147483647
  )
}

function artifactDigest(
  scope: Scope,
  source: Source,
  artifact: ChainSourceArtifact,
) {
  return sha256(
    canonicalJson({ version: 1, scope, sourceKey: source.key, artifact }),
  )
}

function sourceIds(source: Source): readonly number[] | undefined {
  if (source.mode === 'fixed') return [source.id]
  if (source.mode === 'random') return undefined
  return source.ids
}

/** Resolve ordered, distinct source identities as the request owner. On replay
 * use only frozen IDs, even for random sources. No generation or writes.
 * The normalized recipe and stored receipts must come from the trusted
 * planner/persistence layer, never directly from a worker or browser. */
export async function resolveDailyDreamChainSources(
  recipe: DailyDreamRecipeChain,
  scope: Scope,
  resolver: Resolver,
  pinned?: readonly ChainSourceReceipt[],
) {
  if (
    !positiveId(scope.userId) ||
    (pinned !== undefined &&
      (pinned.length !== recipe.sources.length ||
        pinned.some((row, index) => row.key !== recipe.sources[index]?.key)))
  )
    unavailable()
  const receipts: ChainSourceReceipt[] = []
  const sources = new Map<string, ChainSourceArtifact[]>()
  for (const [index, source] of recipe.sources.entries()) {
    const fixed = sourceIds(source)
    const count = fixed?.length ?? (source.mode === 'random' ? source.count : 0)
    const previous = pinned?.[index]
    if (
      previous &&
      (previous.artifacts.length !== count ||
        previous.artifacts.some(
          (item, ordinal) =>
            !positiveId(item.id) ||
            !/^[a-f0-9]{64}$/.test(item.digest) ||
            (fixed !== undefined && fixed[ordinal] !== item.id),
        ))
    )
      unavailable()
    const artifacts: ChainSourceArtifact[] = []
    const entries: ChainSourceReceipt['artifacts'] = []
    const seen = new Set<number>()
    for (let ordinal = 0; ordinal < count; ordinal++) {
      const id = previous?.artifacts[ordinal]?.id ?? fixed?.[ordinal]
      const approved = source.mode === 'approved-pitches'
      const artifact = approved
        ? await resolver.approvedPitch(source.kind, id!)
        : await resolver.resource(source.kind, id, [...seen])
      if (
        !positiveId(artifact.id) ||
        (id !== undefined && id !== artifact.id) ||
        seen.has(artifact.id) ||
        artifact.kind !== source.kind ||
        artifact.type !== (approved ? 'pitch' : 'resource') ||
        (scope.isPublic && !artifact.isPublic) ||
        (!scope.isMature && artifact.isMature) ||
        (approved
          ? !artifact.approval ||
            !positiveId(artifact.approval.requestId) ||
            !positiveId(artifact.approval.outputId) ||
            !positiveId(artifact.approval.round)
          : artifact.approval !== undefined)
      )
        unavailable()
      const digest = artifactDigest(scope, source, artifact)
      if (previous && previous.artifacts[ordinal]?.digest !== digest)
        unavailable()
      seen.add(artifact.id)
      artifacts.push(artifact)
      entries.push({ id: artifact.id, digest })
    }
    sources.set(source.key, artifacts)
    receipts.push({ key: source.key, artifacts: entries })
  }
  return { sources, receipts }
}
