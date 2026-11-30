import {
  createError,
  defineEventHandler,
  getHeader,
  getRequestIP,
  readBody,
  setHeader,
} from 'h3'
import { errorHandler } from '~/server/utils/error'
import { sendTransactionalEmail } from '~/server/utils/email'
import prisma from '~/server/utils/prisma'
import {
  parseSlimeCityFeedback,
  slimeCityFeedbackEmail,
} from '~/utils/slimeCity/feedback'

const WINDOW_MS = 15 * 60 * 1000
const sendsByIp = new Map<string, number>()
let windowEnd = 0
let totalSends = 0

export default defineEventHandler(async (event) => {
  try {
    if (
      !getHeader(event, 'content-type')?.startsWith('application/json') ||
      getHeader(event, 'sec-fetch-site') === 'cross-site'
    )
      throw createError({
        statusCode: 400,
        message: 'Invalid feedback request.',
      })
    const feedback = parseSlimeCityFeedback(await readBody(event))
    if (!feedback)
      throw createError({
        statusCode: 400,
        message:
          'Enter a message of up to 4,000 characters and a valid optional reply email.',
      })

    const now = Date.now()
    if (now >= windowEnd) {
      sendsByIp.clear()
      totalSends = 0
      windowEnd = now + WINDOW_MS
    }
    const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
    const count = sendsByIp.get(ip) || 0
    if (count >= 3 || totalSends >= 20) {
      setHeader(event, 'Retry-After', Math.ceil((windowEnd - now) / 1000))
      throw createError({
        statusCode: 429,
        message: 'Too many dispatches. Please try again later.',
      })
    }
    sendsByIp.set(ip, count + 1)
    totalSends += 1

    const owner = await prisma.user.findUnique({
      where: { id: 1 },
      select: { email: true, isActive: true, isGuest: true },
    })
    if (!owner?.email || !owner.isActive || owner.isGuest)
      throw createError({
        statusCode: 503,
        message: 'The developer mailbox is temporarily unavailable.',
      })

    const result = await sendTransactionalEmail({
      to: owner.email,
      subject: 'Slime City Alpha feedback',
      ...slimeCityFeedbackEmail(feedback.message, feedback.replyEmail),
    })
    if (!result.sent)
      throw createError({
        statusCode: 502,
        message: 'Could not deliver your dispatch. Please try again later.',
      })
    return { success: true, message: 'Dispatch delivered.' }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
