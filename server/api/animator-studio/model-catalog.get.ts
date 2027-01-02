import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import {
  combineStudioModelCatalogs,
  exactEidoverseOverlap,
} from '~/server/utils/combinedStudioModelCatalog'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import eidoverseInventory from '~/server/utils/eidoverseCostumeSources.json'
import { readEidoverseStudioModels } from '~/server/utils/eidoverseStudioCatalog'
import { errorHandler } from '~/server/utils/error'
import toolkitInventory from '~/server/utils/eidoverseToolkitManifest.json'
import { readEidoverseToolkitModels } from '~/server/utils/eidoverseToolkitStudioCatalog'
import { createEidoverseGeometryPreviews } from '~/server/utils/eidoverseGeometryPreviews'
import generated from '~/server/utils/eidoverseGeometryPreviews.json'
import { getPolyHavenModels } from '~/server/utils/polyHavenStudioCatalog'

const geometry = createEidoverseGeometryPreviews(generated.items)

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    if (auth.kind !== 'jwt' || auth.user.isGuest || auth.user.isRestricted)
      throw createError({
        statusCode: 403,
        message: 'Administrator session required.',
      })
    const source = getQuery(event).source ?? 'poly-haven'
    if (source === 'all') {
      const worlds = readEidoverseStudioModels(eidoverseInventory, geometry)
      const toolkit = readEidoverseToolkitModels(toolkitInventory, geometry)
      const polyHaven = await getPolyHavenModels().catch(() => null)
      const duplicates = exactEidoverseOverlap(
        eidoverseInventory.entries.filter(
          ({ kind, status }) =>
            kind === 'glb' && status === 'curation-candidate',
        ),
        toolkitInventory.models,
      )
      return {
        success: true,
        data: combineStudioModelCatalogs(
          {
            'poly-haven': polyHaven ?? [],
            eidoverse: worlds,
            'eidoverse-toolkit': toolkit,
          },
          duplicates,
          polyHaven ? [] : ['poly-haven'],
        ),
        statusCode: 200,
      }
    }
    if (source === 'eidoverse')
      return {
        success: true,
        data: {
          models: readEidoverseStudioModels(eidoverseInventory, geometry),
        },
        statusCode: 200,
      }
    if (source === 'eidoverse-toolkit')
      return {
        success: true,
        data: {
          models: readEidoverseToolkitModels(toolkitInventory, geometry),
        },
        statusCode: 200,
      }
    if (source !== 'poly-haven')
      throw createError({
        statusCode: 400,
        message: 'Unknown model catalog source.',
      })
    let models
    try {
      models = await getPolyHavenModels()
    } catch {
      throw createError({
        statusCode: 503,
        message: 'Poly Haven is temporarily unavailable.',
      })
    }
    return { success: true, data: { models }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
