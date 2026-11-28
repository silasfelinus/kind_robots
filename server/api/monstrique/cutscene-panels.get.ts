import { defineEventHandler, setHeader } from 'h3'
import { getOptionalApiUser } from '~/server/utils/authGuard'
import { viewerShowsMature } from '~/server/utils/contentAccess'
import { errorHandler } from '~/server/utils/error'
import { MONSTRIQUE_MATURE_CUTSCENE_PANELS } from '~/server/utils/monstriqueCutscenePanels'
import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    const auth = await getOptionalApiUser(event)
    const mature = auth?.kind === 'jwt' && viewerShowsMature(auth?.user)
    const panels: Record<string, string> = {}
    if (!mature) return { success: true, data: { panels } }
    const shots = Object.entries(MONSTRIQUE_MATURE_CUTSCENE_PANELS)
    const rows = await prisma.artImage.findMany({
      where: { id: { in: shots.map(([, id]) => id) }, isMature: true },
      select: { id: true, imagePath: true },
    })
    for (const [shot, id] of shots) {
      const path = rows.find((row) => row.id === id)?.imagePath
      if (path) panels[shot] = path
    }
    return { success: true, data: { panels } }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return { success: false, message: handled.message }
  }
})
