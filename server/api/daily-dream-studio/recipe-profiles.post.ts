import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { requireDailyDreamMember } from '~/server/utils/dailyDreamRequests'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { resolveDailyDreamImageModel } from '~/server/utils/dailyDreamImageModels'
import { resolveDailyDreamChainProfiles } from '~/server/utils/dailyDreamChainProfiles'
import { textJobDefaultsFromEnv } from '~/server/utils/textJobContract'
import { errorHandler } from '~/server/utils/error'
import {
  listRelayAgents,
  relayCheckpointEvidence,
} from '~/server/utils/relayAgentRegistry'
import { DAILY_DREAM_RECIPE_TAXONOMIES } from '~/utils/dailyDreamRequest'

/** Read-only preflight. No source ownership assertion, provider invocation,
 * job admission or storage writes. */
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireDailyDreamMember(event)
    const raw = await readBody(event)
    if (
      !raw ||
      typeof raw !== 'object' ||
      Array.isArray(raw) ||
      Object.keys(raw).some(
        (key) => !['recipe', 'isPublic', 'isMature'].includes(key),
      ) ||
      typeof raw.isPublic !== 'boolean' ||
      typeof raw.isMature !== 'boolean'
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid recipe profile preflight.',
      })
    const scope = { isPublic: raw.isPublic, isMature: raw.isMature }
    if (scope.isMature && !viewerShowsMature(auth.user))
      throw createError({
        statusCode: 403,
        message: 'Mature recipes unavailable.',
      })
    let result
    try {
      result = await resolveDailyDreamChainProfiles(
        raw.recipe,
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
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error)
        throw error
      throw createError({
        statusCode: 400,
        message: 'Invalid recipe or profile.',
      })
    }
    return { success: true, data: result.profiles, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { ...handled, data: null }
  }
})
