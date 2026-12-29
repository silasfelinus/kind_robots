import {
  createError,
  defineEventHandler,
  readBody,
  setHeader,
  type H3Event,
} from 'h3'
import { requireHumanApiUser } from './authGuard'
import { errorHandler } from './error'

/** The answer every report route gives, and the one way it fails. */
export function reportRoute<T>(work: (event: H3Event) => Promise<T>) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    try {
      return { success: true, statusCode: 200, data: await work(event) }
    } catch (error) {
      const handled = errorHandler(error)
      event.node.res.statusCode = handled.statusCode || 500
      return { ...handled, data: null, statusCode: event.node.res.statusCode }
    }
  })
}

/** Signed-in people only: no guest account and no delegated credentials. */
export async function requireReporter(event: H3Event): Promise<number> {
  const { user } = await requireHumanApiUser(event)
  if (user.isGuest || user.id === 10)
    throw createError({
      statusCode: 403,
      message: 'Sign in to your own account to send a report.',
    })
  return user.id
}

export const readReportBody = (event: H3Event) =>
  readBody<unknown>(event).catch(() => null)
