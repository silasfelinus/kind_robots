import { createError } from 'h3'
import { canonicalJson, sha256 } from './artJobProvenance'
import {
  buildDailyDreamCharacterReferenceWorkflow,
  buildDailyDreamImageWorkflow,
  type DailyDreamResolvedImageModel,
} from './dailyDreamImageWorkflow'
import type { TextJobDefaults } from './textJobContract'
import type { RelayCheckpointEvidence } from './relayAgentRegistry'
import {
  planDailyDreamRecipeChain,
  type DailyDreamChainStep,
} from '~/utils/dailyDreamRecipeChain'
import { MESH3D_REVISION, isMesh3dProfile } from '~/utils/mesh3dArtJob'

type ProfileDependencies = {
  resolveImage: (choice: unknown) => Promise<DailyDreamResolvedImageModel>
  textDefaults: TextJobDefaults
  meshAdmissionEnabled: boolean
  checkpointEvidence?: (
    checkpoint: string,
    needsInputImages: boolean,
  ) => RelayCheckpointEvidence
}

export type DailyDreamChainProfileReceipt = {
  stepKey: string
  capability: string
  state: 'CONFIGURED_UNVERIFIED' | 'DEPENDENCY_PENDING' | 'PROVIDER_UNAVAILABLE'
  digest: string | null
  reason: string
  rendererEvidence?: RelayCheckpointEvidence
}

function incompatible(): never {
  throw createError({
    statusCode: 400,
    message: 'Selected recipe operation profile is unsupported.',
  })
}

function receipt(
  step: DailyDreamChainStep,
  capability: string,
  state: DailyDreamChainProfileReceipt['state'],
  reason: string,
  identity?: unknown,
): DailyDreamChainProfileReceipt {
  return {
    stepKey: step.key,
    capability,
    state,
    digest:
      identity === undefined
        ? null
        : sha256(
            canonicalJson({
              version: 1,
              operation: step.operation,
              capability,
              identity,
            }),
          ),
    reason,
  }
}

/** Resolve exact server-owned identities without claiming workers or jobs.
 * A configured profile is not evidence that its weights are on the GPU. */
export async function resolveDailyDreamChainProfiles(
  raw: unknown,
  taxonomies: readonly string[],
  dependencies: ProfileDependencies,
) {
  const plan = planDailyDreamRecipeChain(raw, taxonomies)
  const profiles: DailyDreamChainProfileReceipt[] = []
  for (const [index, step] of plan.recipe.steps.entries()) {
    const { capability, artifact } = plan.steps[index]!
    const profile = step.profile
    if (profile.lane === 'image') {
      const model = await dependencies.resolveImage(
        profile.engine === 'comfy'
          ? { engine: profile.engine, checkpointId: profile.checkpointId }
          : { engine: profile.engine },
      )
      if (
        model.engine !== profile.engine ||
        (profile.engine === 'comfy' &&
          (model.engine !== 'comfy' ||
            model.checkpointId !== profile.checkpointId))
      )
        incompatible()
      // A character's reference image is rendered from its pinned art, the
      // same way a sheet view is.
      const fromReference =
        step.operation === 'character-sheet' ||
        (step.operation === 'reference-image' &&
          artifact.kind === 'character' &&
          model.engine === 'comfy')
      const workflow = fromReference
        ? buildDailyDreamCharacterReferenceWorkflow(
            model,
            'Character reference',
            42,
            'reference.png',
          )
        : buildDailyDreamImageWorkflow(
            model,
            'Stone tower',
            42,
            artifact.kind === 'location' || artifact.kind === 'scenario',
          )
      const resolved = receipt(
        step,
        capability,
        'CONFIGURED_UNVERIFIED',
        'Catalog model resolved; actual rendering and weight identity are not verified.',
        { model, workflow },
      )
      if (model.engine === 'comfy' && dependencies.checkpointEvidence)
        resolved.rendererEvidence = dependencies.checkpointEvidence(
          model.checkpoint,
          fromReference,
        )
      profiles.push(resolved)
    } else if (profile.lane === 'text') {
      if (profile.profileKey !== undefined && profile.profileKey !== 'default')
        incompatible()
      if (profile.provider === 'agent') {
        profiles.push(
          receipt(
            step,
            capability,
            'CONFIGURED_UNVERIFIED',
            'Conductor agent route; no external model disclosure or fallback.',
            { provider: 'agent', profile: 'default' },
          ),
        )
      } else {
        const defaults = dependencies.textDefaults
        if (defaults.provider !== 'ollama' || !defaults.models.ollama) {
          profiles.push(
            receipt(
              step,
              capability,
              'PROVIDER_UNAVAILABLE',
              'The existing Dream Studio local Ollama model is not configured.',
            ),
          )
        } else {
          profiles.push(
            receipt(
              step,
              capability,
              'CONFIGURED_UNVERIFIED',
              'Configured local TextJob model; worker availability is not verified.',
              { provider: 'ollama', model: defaults.models.ollama },
            ),
          )
        }
      }
    } else if (profile.lane === 'mesh') {
      if (!isMesh3dProfile(profile.profileKey)) incompatible()
      profiles.push(
        receipt(
          step,
          capability,
          'DEPENDENCY_PENDING',
          dependencies.meshAdmissionEnabled
            ? 'Mesh admission enabled; validated delivery and Family asset integration are still required.'
            : 'Mesh admission is disabled; Holodeck delivery integration is pending.',
          { schemaVersion: MESH3D_REVISION, profile: profile.profileKey },
        ),
      )
    } else {
      if (profile.profileKey !== 'holodeck') incompatible()
      profiles.push(
        receipt(
          step,
          capability,
          'DEPENDENCY_PENDING',
          'Holodeck scene execution and validated asset delivery are pending.',
          { profile: 'holodeck', version: 1 },
        ),
      )
    }
  }
  return { plan, profiles }
}

/** Compare pinned identities before admitting a later execution. Availability
 * state may improve, but an identity may never be silently substituted. */
export function assertDailyDreamChainProfileReceipts(
  actual: readonly DailyDreamChainProfileReceipt[],
  expected: readonly DailyDreamChainProfileReceipt[],
) {
  const identity = (rows: readonly DailyDreamChainProfileReceipt[]) =>
    rows.map(({ stepKey, capability, digest }) => ({
      stepKey,
      capability,
      digest,
    }))
  if (
    actual.some((row) => !row.digest) ||
    canonicalJson(identity(actual)) !== canonicalJson(identity(expected))
  )
    throw createError({
      statusCode: 400,
      message: 'A selected recipe profile changed or is unavailable.',
    })
}
