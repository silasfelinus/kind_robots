// Public: the public half of the Connect with Bluesky signing key. The
// library's publicJwks never includes the private part.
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
  return client.jwks
})
