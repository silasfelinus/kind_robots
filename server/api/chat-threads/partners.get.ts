// GET /api/chat-threads/partners?q=&source=&mode= — partners to text.
// q finds a name, and for Characters also where they are from ("Monstrique").
// With no source: preset bots and Characters. source=character, bot, companion,
// narrator or rainbow (Rainbow Butterflies' bots) lists that shelf. mode=standard (Serendipity) keeps to all-ages
// partners; mode=mature (Sabrina) also lists mature ones the viewer may see.
import { defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import {
  listChatPartners,
  requireChatFriendUser,
} from '@/server/utils/chatFriendService'
import {
  parseCompanionMode,
  parsePartnerSource,
} from '@/utils/chatFriendPartners'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const query = getQuery(event)
    const data = await listChatPartners(
      auth,
      typeof query.q === 'string' ? query.q : '',
      {
        source: parsePartnerSource(query.source),
        mode: query.mode ? parseCompanionMode(query.mode) : undefined,
        page:
          typeof query.page === 'string' && /^[1-9]\d{0,3}$/.test(query.page)
            ? Number(query.page)
            : 1,
      },
    )
    return { success: true, data, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load chat partners.',
      statusCode: event.node.res.statusCode,
    }
  }
})
