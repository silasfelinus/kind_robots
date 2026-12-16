import { createError } from 'h3'
import prisma from './prisma'
import { viewerShowsMature } from './contentAccess'
import {
  resolveDailyDreamReferenceCard,
  type DailyDreamReferenceScope,
} from './dailyDreamReferences'
import {
  resolveDailyDreamChainSources,
  type ChainSourceReceipt,
} from './dailyDreamChainSources'
import { planDailyDreamRecipeChain } from '~/utils/dailyDreamRecipeChain'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'
import type { DailyDreamReferenceKind } from '~/utils/dailyDreamIdentity'

const PITCH_OUTPUT_KINDS: Partial<Record<DailyDreamReferenceKind, string>> = {
  vibe: 'Dream Vibe',
  location: 'Location',
  character: 'Character',
  reward: 'Reward',
  scenario: 'Scenario',
}

function unavailable(): never {
  throw createError({
    statusCode: 400,
    message: 'A recipe source is unavailable or has changed.',
  })
}

/** A pitch ID is not approval. Require the owner's current selected pitch
 * in its original output, current round and compatible kind/visibility.
 * Family workshop reactions are never approval for execution. */
export async function resolveDailyDreamChainCatalogSources(
  raw: unknown,
  scope: DailyDreamReferenceScope,
  pinned?: readonly ChainSourceReceipt[],
) {
  const userId = scope.user.id
  if (
    typeof userId !== 'number' ||
    userId < 1 ||
    (scope.isMature && !viewerShowsMature(scope.user))
  )
    unavailable()
  const { recipe } = planDailyDreamRecipeChain(
    raw,
    DAILY_DREAM_RECIPE_TAXONOMIES,
  )
  return resolveDailyDreamChainSources(
    recipe,
    { userId, isPublic: scope.isPublic, isMature: scope.isMature },
    {
      resource: async (kind, id, excludedIds) => ({
        type: 'resource',
        ...(await resolveDailyDreamReferenceCard(kind, scope, id, excludedIds)),
      }),
      approvedPitch: async (kind, id) => {
        const outputKind = PITCH_OUTPUT_KINDS[kind]
        if (!outputKind) unavailable()
        const pitch = await prisma.dailyDreamPitch.findFirst({
          where: {
            id,
            Request: {
              userId,
              status: { notIn: ['DRAFT', 'CANCELLED', 'FAILED'] },
              ...(scope.isPublic ? { isPublic: true } : {}),
              ...(scope.isMature ? {} : { isMature: false }),
            },
            Output: {
              kind: outputKind,
              selectedPitchId: id,
              status: {
                in: ['READY', 'MATERIALIZING', 'RENDERING', 'DELIVERED'],
              },
            },
          },
          select: {
            id: true,
            requestId: true,
            outputId: true,
            round: true,
            title: true,
            body: true,
            Request: { select: { isPublic: true, isMature: true } },
            Output: { select: { requestId: true, pitchRound: true } },
          },
        })
        if (
          !pitch ||
          pitch.requestId !== pitch.Output.requestId ||
          pitch.round !== pitch.Output.pitchRound
        )
          unavailable()
        return {
          type: 'pitch',
          kind,
          id: pitch.id,
          label: pitch.title,
          clause: pitch.body,
          isPublic: pitch.Request.isPublic,
          isMature: pitch.Request.isMature,
          approval: {
            requestId: pitch.requestId,
            outputId: pitch.outputId,
            round: pitch.round,
          },
        }
      },
    },
    pinned,
  )
}
