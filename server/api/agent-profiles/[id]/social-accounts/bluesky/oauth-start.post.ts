import { defineEventHandler, readBody } from 'h3'
import {
  requireStorageReady,
  socialAccountFailure,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'
import {
  SocialNetworkError,
  normalizeBlueskyHandle,
} from '@/server/utils/agentSocialNetworks'
import { getBlueskyOAuthClient } from '@/server/utils/blueskyOAuth'
import {
  BLUESKY_OAUTH_SCOPE,
  encodeAppState,
  parseOAuthStartInput,
} from '@/server/utils/blueskyOAuthConfig'

export default defineEventHandler(async (event) => {
  try {
    const { userId, profile } = await startSocialAccountRoute(event)
    requireStorageReady()
    const input = parseOAuthStartInput(await readBody(event).catch(() => null))
    const client = await getBlueskyOAuthClient()
    // With no handle the person picks their account on bsky.social.
    const target =
      input.handle === undefined || input.handle === ''
        ? 'https://bsky.social'
        : normalizeBlueskyHandle(input.handle)
    let authorizeUrl: URL
    try {
      authorizeUrl = await client.authorize(target, {
        scope: BLUESKY_OAUTH_SCOPE,
        state: encodeAppState({
          profileId: profile.id,
          userId,
          returnTo: input.returnTo,
        }),
      })
    } catch {
      throw new SocialNetworkError(
        'bluesky_oauth_unavailable',
        'Bluesky could not start the sign-in for that account. Check the handle, or use an app password.',
        502,
      )
    }
    return { success: true, authorizeUrl: authorizeUrl.href }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Connect with Bluesky is not available.',
    )
  }
})
