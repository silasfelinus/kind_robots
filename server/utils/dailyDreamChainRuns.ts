import { createError } from 'h3'
import prisma from './prisma'
import { viewerShowsMature } from './contentAccess'
import {
  dailyDreamDraftWhere,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import { resolveDailyDreamImageModel } from './dailyDreamImageModels'
import { resolveDailyDreamChainProfiles } from './dailyDreamChainProfiles'
import { resolveDailyDreamChainCatalogSources } from './dailyDreamChainSourceCatalog'
import { directSheetIngredientStep } from './dailyDreamSheetIngredients'
import { resolveDailyDreamSheetIngredients } from './dailyDreamSheetIngredientCatalog'
import { textJobDefaultsFromEnv } from './textJobContract'
import { listRelayAgents, relayCheckpointEvidence } from './relayAgentRegistry'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'
import {
  assertDailyDreamRunReplay,
  dailyDreamRunRequestDigest,
  freezeDailyDreamRun,
  normalizeDailyDreamRunPreparation,
} from './dailyDreamChainRunContract'

function changed(): never {
  throw createError({ statusCode: 409, message: 'Recipe run has changed.' })
}

export async function prepareDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  raw: unknown,
) {
  const preparation = normalizeDailyDreamRunPreparation(
    raw,
    DAILY_DREAM_RECIPE_TAXONOMIES,
  )
  const { requestKey, plan, isPublic, isMature } = preparation
  if (isMature && !viewerShowsMature(auth.user))
    throw createError({
      statusCode: 403,
      message: 'Mature recipes unavailable.',
    })
  const scope = { userId: auth.user.id, isPublic, isMature }
  const key = { userId: scope.userId, requestKey }
  const requestDigest = dailyDreamRunRequestDigest(
    scope,
    requestKey,
    plan.recipe,
  )
  const existing = await prisma.dailyDreamRecipeRun.findUnique({
    where: { userId_requestKey: key },
  })
  if (existing) {
    assertDailyDreamRunReplay(existing, requestKey, requestDigest)
    return existing
  }

  const profileResult = await resolveDailyDreamChainProfiles(
    plan.recipe,
    DAILY_DREAM_RECIPE_TAXONOMIES,
    {
      resolveImage: (choice) =>
        resolveDailyDreamImageModel(auth, scope, choice),
      textDefaults: textJobDefaultsFromEnv(process.env),
      meshAdmissionEnabled: process.env.KR_MESH3D_QUEUE_ENABLED === 'true',
      checkpointEvidence: (checkpoint, needsInputImages) =>
        relayCheckpointEvidence(
          listRelayAgents(),
          checkpoint,
          needsInputImages,
        ),
    },
  )
  const sourceResult = await resolveDailyDreamChainCatalogSources(plan.recipe, {
    user: auth.user,
    isAdmin: auth.isAdmin,
    isPublic,
    isMature,
  })
  const ingredientStep = directSheetIngredientStep(plan.recipe)
  const ingredients = ingredientStep?.ingredients.length
    ? await resolveDailyDreamSheetIngredients(ingredientStep, {
        user: auth.user,
        isAdmin: auth.isAdmin,
        isPublic,
        isMature,
      })
    : undefined
  const frozen = freezeDailyDreamRun(
    preparation,
    scope.userId,
    sourceResult.receipts,
    profileResult.profiles,
    ingredients?.receipt,
  )
  // Insert-or-read: a concurrent identical preparation uses the winning
  // snapshot, never overwrites it with the losing random draw. P2002 also
  // covers Prisma's emulated upsert on MariaDB.
  const row = await prisma.dailyDreamRecipeRun
    .upsert({
      where: { userId_requestKey: key },
      update: {},
      create: { ...key, isPublic, isMature, ...frozen },
    })
    .catch(async (cause: unknown) => {
      if (
        !cause ||
        typeof cause !== 'object' ||
        !('code' in cause) ||
        cause.code !== 'P2002'
      )
        throw cause
      const winner = await prisma.dailyDreamRecipeRun.findUnique({
        where: { userId_requestKey: key },
      })
      if (!winner) throw cause
      return winner
    })
  assertDailyDreamRunReplay(row, requestKey, requestDigest)
  return row
}

export async function readDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  id: number,
) {
  const row = await prisma.dailyDreamRecipeRun.findFirst({
    where: { id, ...dailyDreamDraftWhere(auth) },
  })
  if (!row)
    throw createError({ statusCode: 404, message: 'Recipe run not found.' })
  assertDailyDreamRunReplay(row, row.requestKey, row.requestDigest)
  return row
}

export async function cancelPreparedDailyDreamRecipeRun(
  auth: DailyDreamMemberAuth,
  id: number,
  revision: number,
) {
  const row = await readDailyDreamRecipeRun(auth, id)
  if (row.status === 'CANCELLED' && row.revision === revision + 1) return row
  if (row.status !== 'PREPARED' || row.revision !== revision) changed()
  const result = await prisma.dailyDreamRecipeRun.updateMany({
    where: { id, ...dailyDreamDraftWhere(auth), status: 'PREPARED', revision },
    data: { status: 'CANCELLED', revision: { increment: 1 } },
  })
  if (result.count !== 1) changed()
  return readDailyDreamRecipeRun(auth, id)
}
