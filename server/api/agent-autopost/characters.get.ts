// GET /api/agent-autopost/characters?q= — public, all-ages characters an
// admin can add to the cast behind AMI's automatic forum posts.
import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { AGENT_AUTOPOST_CHARACTER_WHERE } from '../../utils/agentAutoPostCast'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const query = String(getQuery(event).q ?? '')
      .trim()
      .slice(0, 80)
    const rows = await prisma.character.findMany({
      where: {
        ...AGENT_AUTOPOST_CHARACTER_WHERE,
        ...(query
          ? { name: { contains: query } }
          : { personality: { not: null }, imagePath: { not: null } }),
      },
      orderBy: { name: 'asc' },
      take: 60,
      select: {
        id: true,
        name: true,
        title: true,
        role: true,
        species: true,
        imagePath: true,
      },
    })
    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        name: row.name,
        label: row.title || row.role || row.species || '',
        imagePath: row.imagePath,
      })),
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to load characters.',
      statusCode,
    }
  }
})
