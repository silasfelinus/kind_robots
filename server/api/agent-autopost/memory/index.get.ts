// GET /api/agent-autopost/memory?characterId= — what one cast member
// remembers (0 is AMI). One character per call, never the whole cast.
import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import {
  agentAutoPostMemories,
  requireAgentAutoPostConfig,
} from '../../../utils/agentAutoPostCast'
import { rainbowForumThreadUrl } from '~/utils/agentAutoPostRules'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const characterId = Number(getQuery(event).characterId)
    if (!Number.isSafeInteger(characterId) || characterId < 0) {
      throw createError({ statusCode: 400, message: 'Pick a character.' })
    }
    const config = await requireAgentAutoPostConfig(auth.user.id)
    const rows = await agentAutoPostMemories(config.id, characterId)
    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt,
        kind: row.kind,
        content: row.content,
        pinned: row.pinned,
        threadTitle: row.threadTitle,
        withName: row.withName,
        url: row.threadId ? rainbowForumThreadUrl(row.threadId) : null,
      })),
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to load memories.',
      statusCode,
    }
  }
})
