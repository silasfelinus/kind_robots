import {
  createError,
  defineEventHandler,
  getHeader,
  readRawBody,
  setResponseHeader,
} from 'h3'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { errorHandler } from '@/server/utils/error'
import { readCachedNewsResearchSources } from '@/server/utils/newsfeed'
import {
  NEWS_RESEARCH_BODY_LIMIT,
  parseNewsResearchQuery,
  searchCachedNews,
} from '@/utils/serendipityNewsResearch'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    await requireVoiceSettingUser(event)
    const type = getHeader(event, 'content-type') ?? ''
    const length = getHeader(event, 'content-length') ?? ''
    if (
      !/^application\/json(?:;|$)/i.test(type) ||
      !/^[1-9]\d{0,3}$/.test(length) ||
      Number(length) > NEWS_RESEARCH_BODY_LIMIT ||
      getHeader(event, 'content-encoding')
    )
      throw createError({
        statusCode: 400,
        message: 'Send one short search phrase.',
      })
    const raw = await readRawBody(event, false)
    if (!raw || raw.byteLength > NEWS_RESEARCH_BODY_LIMIT)
      throw createError({
        statusCode: 400,
        message: 'Send one short search phrase.',
      })
    let request: unknown
    try {
      request = JSON.parse(raw.toString('utf8'))
    } catch {
      request = null
    }
    const query =
      request &&
      typeof request === 'object' &&
      !Array.isArray(request) &&
      Object.keys(request).length === 1 &&
      'query' in request
        ? request.query
        : null
    const terms = parseNewsResearchQuery(query)
    if (!terms)
      throw createError({
        statusCode: 400,
        message: 'Use 1–10 words in a search phrase.',
      })
    return {
      success: true,
      data: searchCachedNews(
        readCachedNewsResearchSources(),
        terms,
        Date.now(),
      ),
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        handled.statusCode === 400
          ? handled.message
          : 'News search is unavailable.',
      statusCode: event.node.res.statusCode,
    }
  }
})
