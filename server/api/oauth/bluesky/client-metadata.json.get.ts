// Public: Bluesky's authorization servers fetch this to learn who Kind Robots
// is as an OAuth client. It holds no secrets.
import { createError, defineEventHandler, setHeader } from 'h3'
import {
  blueskyOAuthConfigured,
  getBlueskyOAuthClient,
} from '@/server/utils/blueskyOAuth'

export default defineEventHandler(async (event) => {
  if (!blueskyOAuthConfigured()) {
    throw createError({ statusCode: 404, message: 'Not found.' })
  }
  const client = await getBlueskyOAuthClient()
  setHeader(event, 'Cache-Control', 'public, max-age=300')
  return client.clientMetadata
})
