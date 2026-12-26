// /server/utils/forumBotRoute.ts
//
// The shared shell of the forum-room and forum-bot routes: one answer shape,
// and nothing about a private forum kept in a cache.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
  type H3Event,
} from 'h3'
import { errorHandler } from './error'

export function forumBotRoute<T>(
  handler: (event: H3Event) => Promise<T>,
  created = false,
) {
  return defineEventHandler(async (event) => {
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    try {
      const data = await handler(event)
      const statusCode = created ? 201 : 200
      event.node.res.statusCode = statusCode
      return { success: true, data, statusCode }
    } catch (error) {
      const handled = errorHandler(error)
      const statusCode = handled.statusCode || 500
      event.node.res.statusCode = statusCode
      return {
        success: false,
        data: null,
        message: handled.message,
        statusCode,
      }
    }
  })
}

export function refuse(statusCode: number, message: string): never {
  throw createError({ statusCode, message })
}

export function routeId(event: H3Event, name = 'id'): number {
  const id = Number(getRouterParam(event, name))
  if (!Number.isInteger(id) || id <= 0) refuse(404, 'That was not found.')
  return id
}

export function routeSlug(event: H3Event): string {
  return getRouterParam(event, 'slug') ?? ''
}
