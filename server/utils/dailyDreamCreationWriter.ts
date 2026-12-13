import { createError } from 'h3'
import prisma from './prisma'
import { assertDailyDreamLease } from './dailyDreamQueue'
import { resolveDailyDreamWorkerContext } from './dailyDreamWorkerContext'
import { artRequestKeyFingerprint } from './artRequestKey'
import { enqueueDailyDreamCreationArt } from './dailyDreamCreationArt'
import {
  dailyDreamOwnedVibeLink,
  normalizeDailyDreamCreationResult,
  planDailyDreamCreation,
  type DailyDreamCreatedText,
  type DailyDreamCreationPlan,
} from './dailyDreamCreationPlan'

type CreationTransaction = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0]

type EntityType = 'dream' | 'character' | 'reward' | 'scenario'
type Receipt = {
  outputId: number
  entityType: EntityType
  entityId: number
  artJobId: number
}

function conflict(): never {
  throw createError({
    statusCode: 409,
    message: 'Creation lease or context changed.',
  })
}

export async function readDailyDreamCreationPlan(
  id: number,
  leaseToken: string,
  expectedProvider?: 'agent' | 'local',
) {
  const lease = await assertDailyDreamLease(prisma, id, leaseToken, 'create')
  if (expectedProvider && lease.provider !== expectedProvider) conflict()
  const request = await prisma.dailyDreamRequest.findFirst({
    where: {
      id,
      leaseToken,
      status: 'MATERIALIZING',
      leaseExpiresAt: { gte: new Date() },
    },
    include: { Outputs: { include: { Pitches: true } } },
  })
  if (!request || request.provider !== lease.provider) conflict()
  const resolved = await resolveDailyDreamWorkerContext(request)
  const plan = planDailyDreamCreation({
    requestId: id,
    input: resolved.input,
    outputs: request.Outputs,
    context: resolved.context,
    isPublic: request.isPublic,
    isMature: request.isMature,
  })
  return { plan, request }
}

type OutputSpec = DailyDreamCreationPlan['outputs'][number]
type Scope = { userId: number; isPublic: boolean; isMature: boolean }
type Created = { entityType: EntityType; entityId: number }

/** One canonical catalog writer for variable Studio bundles. The fixed-bundle
 * legacy daily route remains unchanged. Every entity uses the member scope,
 * not the elevated worker's account. Slugs also bind request/output identity. */
async function createCatalogOutput(
  tx: CreationTransaction,
  scope: Scope,
  requestId: number,
  spec: OutputSpec,
  text: DailyDreamCreatedText,
): Promise<Created> {
  const common = {
    ...scope,
    isActive: true,
    slug: 'dream-studio-' + requestId + '-' + spec.id,
    artPrompt: text.artPrompt,
    compactArtPrompt: text.compactArtPrompt,
  }
  if (spec.kind === 'Dream Vibe' || spec.kind === 'Location') {
    const row = await tx.dream.create({
      data: {
        ...common,
        title: text.title,
        description: text.description,
        pitch: text.description,
        creationSource: 'AI',
        dreamType: spec.kind === 'Location' ? 'LOCATION' : 'PITCH',
        designer: 'Dream Studio',
      },
      select: { id: true },
    })
    if (spec.facetIds.length)
      await tx.dreamFacet.createMany({
        data: spec.facetIds.map((facetId) => ({ dreamId: row.id, facetId })),
        skipDuplicates: true,
      })
    return { entityType: 'dream', entityId: row.id }
  }
  if (spec.kind === 'Character') {
    const row = await tx.character.create({
      data: {
        ...common,
        name: text.title,
        backstory: text.description,
        designer: 'Dream Studio',
      },
      select: { id: true },
    })
    if (spec.facetIds.length)
      await tx.characterFacet.createMany({
        data: spec.facetIds.map((facetId, sortOrder) => ({
          characterId: row.id,
          facetId,
          fieldKey: 'theme',
          sortOrder,
          source: 'DAILY_DREAM',
        })),
        skipDuplicates: true,
      })
    return { entityType: 'character', entityId: row.id }
  }
  if (spec.kind === 'Reward') {
    const row = await tx.reward.create({
      data: {
        ...common,
        name: text.title,
        description: text.description,
        effect: text.description,
        rewardType: 'ITEM',
        collection: 'Dream Studio',
      },
      select: { id: true },
    })
    if (spec.facetIds.length)
      await tx.rewardFacet.createMany({
        data: spec.facetIds.map((facetId, sortOrder) => ({
          rewardId: row.id,
          facetId,
          fieldKey: 'theme',
          sortOrder,
          source: 'DAILY_DREAM',
        })),
        skipDuplicates: true,
      })
    return { entityType: 'reward', entityId: row.id }
  }
  const row = await tx.scenario.create({
    data: {
      ...common,
      title: text.title,
      description: text.description,
      intros: text.description,
    },
    select: { id: true },
  })
  if (spec.facetIds.length)
    await tx.scenarioFacet.createMany({
      data: spec.facetIds.map((facetId) => ({ scenarioId: row.id, facetId })),
      skipDuplicates: true,
    })
  return { entityType: 'scenario', entityId: row.id }
}

type EnqueueArt = (
  tx: CreationTransaction,
  input: {
    scope: Scope
    requestId: number
    spec: OutputSpec
    text: DailyDreamCreatedText
    entity: Created
  },
) => Promise<number>

/** The caller must supply the canonical art-workflow builder/enqueue adapter.
 * The default adapter uses the existing local Krea 2 workflow and ArtJob.
 * It runs in the SAME transaction. A missing or invalid receipt rolls back
 * the entire bundle. Creation endpoints stay disabled until delivery is wired. */
export async function materializeDailyDreamBundle(
  id: number,
  leaseToken: string,
  planKey: string,
  raw: unknown,
  enqueueArt: EnqueueArt = enqueueDailyDreamCreationArt,
  expectedProvider?: 'agent' | 'local',
) {
  const previous = await prisma.dailyDreamClaim.findUnique({
    where: { leaseToken },
    select: { requestId: true, stage: true, outcome: true, provider: true },
  })
  if (
    previous?.requestId === id &&
    previous.stage === 'create' &&
    (!expectedProvider || previous.provider === expectedProvider) &&
    previous.outcome === 'completed'
  )
    return { requestId: id, replayed: true }
  const { plan, request } = await readDailyDreamCreationPlan(
    id,
    leaseToken,
    expectedProvider,
  )
  if (plan.planKey !== planKey) conflict()
  let texts
  try {
    texts = normalizeDailyDreamCreationResult(raw, plan)
  } catch {
    throw createError({ statusCode: 400, message: 'Invalid creation bundle.' })
  }
  const scope = {
    userId: request.userId,
    isPublic: request.isPublic,
    isMature: request.isMature,
  }
  return prisma.$transaction(
    async (tx) => {
      const locked = await tx.dailyDreamRequest.updateMany({
        where: {
          id,
          revision: request.revision,
          leaseToken,
          provider: request.provider,
          status: 'MATERIALIZING',
          leaseExpiresAt: { gte: new Date() },
        },
        data: { revision: { increment: 1 } },
      })
      if (!locked.count) {
        const receipt = await tx.dailyDreamClaim.findUnique({
          where: { leaseToken },
          select: {
            requestId: true,
            stage: true,
            outcome: true,
            provider: true,
          },
        })
        if (
          receipt?.requestId === id &&
          receipt.stage === 'create' &&
          (!expectedProvider || receipt.provider === expectedProvider) &&
          receipt.outcome === 'completed'
        )
          return { requestId: id, replayed: true }
        conflict()
      }
      await assertDailyDreamLease(tx, id, leaseToken, 'create')
      const receipts: Receipt[] = []
      const newVibes: number[] = []
      const locations: number[] = []
      const linked = {
        character: [] as number[],
        reward: [] as number[],
        scenario: [] as number[],
      }
      for (const [index, spec] of plan.outputs.entries()) {
        const text = texts[index]!
        const output = await tx.dailyDreamOutput.updateMany({
          where: {
            id: spec.id,
            requestId: id,
            revision: spec.revision,
            status: 'READY',
            entityId: null,
          },
          data: { status: 'MATERIALIZING', revision: { increment: 1 } },
        })
        if (output.count !== 1) conflict()
        const entity = await createCatalogOutput(tx, scope, id, spec, text)
        if (entity.entityType === 'dream') {
          ;(spec.kind === 'Location' ? locations : newVibes).push(
            entity.entityId,
          )
        } else linked[entity.entityType].push(entity.entityId)
        const artJobId = await enqueueArt(tx, {
          scope,
          requestId: id,
          spec,
          text,
          entity,
        })
        const receipt = await tx.artJob.findFirst({
          where: {
            id: artJobId,
            userId: scope.userId,
            projectSlug: 'daily-dream-studio',
            attemptFingerprint: artRequestKeyFingerprint(spec.artKey),
          },
          select: { id: true },
        })
        if (!receipt) conflict()
        await tx.dailyDreamOutput.update({
          where: { id: spec.id },
          data: { ...entity, status: 'RENDERING', revision: { increment: 1 } },
        })
        receipts.push({ outputId: spec.id, ...entity, artJobId })
      }

      // Existing references owned by another member or with different scope
      // remain inspiration only: never mutate their reverse gallery/relations.
      const existing = await tx.dream.findMany({
        where: {
          id: { in: plan.existingVibeIds },
          ...scope,
          isActive: true,
          dreamType: 'PITCH',
        },
        select: {
          id: true,
          userId: true,
          isPublic: true,
          isMature: true,
          isActive: true,
          dreamType: true,
        },
      })
      const vibes = [
        ...new Set([
          ...newVibes,
          ...existing
            .filter((row) => dailyDreamOwnedVibeLink(scope, row))
            .map((row) => row.id),
        ]),
      ]
      for (const vibeId of vibes) {
        await tx.dream.update({
          where: { id: vibeId, ...scope, isActive: true, dreamType: 'PITCH' },
          data: {
            Characters: { connect: linked.character.map((id) => ({ id })) },
            Rewards: { connect: linked.reward.map((id) => ({ id })) },
            Scenarios: { connect: linked.scenario.map((id) => ({ id })) },
          },
        })
        if (locations.length)
          await tx.dreamRelation.createMany({
            data: locations.map((toDreamId) => ({
              fromDreamId: vibeId,
              toDreamId,
              relationType: 'CONTAINS' as const,
            })),
            skipDuplicates: true,
          })
      }
      const finished = await tx.dailyDreamClaim.updateMany({
        where: { leaseToken, requestId: id, stage: 'create', outcome: null },
        data: { outcome: 'completed', finishedAt: new Date() },
      })
      if (finished.count !== 1) conflict()
      await tx.dailyDreamRequest.update({
        where: { id },
        data: {
          status: 'RENDERING',
          leaseToken: null,
          leaseOwner: null,
          leaseExpiresAt: null,
          attempts: 0,
          nextAttemptAt: null,
          lastError: null,
          providerState: null,
        },
      })
      return { requestId: id, receipts, replayed: false }
    },
    { isolationLevel: 'Serializable', timeout: 15000 },
  )
}
