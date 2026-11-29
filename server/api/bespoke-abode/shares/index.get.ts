import { defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { SHARE_SELECT, shareCards } from '~/server/utils/bespokeAbodeShares'
import { ABODE_THEME_MAP } from '~/utils/bespokeAbode/catalog'

const PAGE = 24

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const { user } = await requireHumanApiUser(event)
    const query = getQuery(event)
    const sort = query.sort === 'top' ? 'top' : 'new'
    const mine = query.mine === '1'
    const theme =
      typeof query.theme === 'string' && query.theme in ABODE_THEME_MAP
        ? query.theme
        : null
    const page = Math.max(0, Math.min(50, Number(query.page) || 0))
    const rows = await prisma.abodeShare.findMany({
      where: {
        hiddenAt: null,
        ...(mine ? { userId: user.id } : {}),
        ...(theme ? { theme } : {}),
      },
      orderBy:
        sort === 'top'
          ? [{ likes: 'desc' }, { visits: 'desc' }, { id: 'desc' }]
          : [{ id: 'desc' }],
      skip: page * PAGE,
      take: PAGE + 1,
      select: SHARE_SELECT,
    })
    const cards = await shareCards(rows.slice(0, PAGE), user.id)
    return {
      success: true,
      data: { shares: cards, page, hasMore: rows.length > PAGE },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
