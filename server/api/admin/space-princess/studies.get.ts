import { defineEventHandler, getQuery, setHeader } from 'h3'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { spacePrincessStudySet } from '~/server/utils/spacePrincessStudySet'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireAdminApiUser(event)
  const query = getQuery(event)
  const round = query.round === '1' ? 1 : 2
  const subject = typeof query.subject === 'string' ? query.subject : ''
  return {
    success: true,
    viewerId: auth.user.id,
    data: spacePrincessStudySet(round, subject),
  }
})
