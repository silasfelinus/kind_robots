// GET /api/text-jobs/models — model choices for the admin text lane
// (text-generation/t-018). Only active, private LANGUAGE_MODEL Resources
// registered by the verified ingest path; `served` marks the provider the
// live shared scheduler runs (Ollama). Admin only.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { verifiedTextModels } from '../../utils/textJobConsole'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const rows = await prisma.resource.findMany({
      where: {
        resourceType: 'LANGUAGE_MODEL',
        isActive: true,
        isPublic: false,
        name: { startsWith: 'language-model:' },
      },
      select: {
        id: true,
        name: true,
        resourceType: true,
        description: true,
        isActive: true,
        isPublic: true,
        isMature: true,
      },
      take: 200,
    })
    return {
      success: true,
      data: {
        models: verifiedTextModels(rows).map((model) => ({
          ...model,
          isMature:
            rows.find((row) => row.id === model.resourceId)?.isMature === true,
        })),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to list text models.',
      statusCode,
    }
  }
})
