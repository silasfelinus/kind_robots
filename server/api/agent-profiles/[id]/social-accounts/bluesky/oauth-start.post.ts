import { defineEventHandler } from 'h3'
import {
  socialAccountFailure,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'
import { SocialNetworkError } from '@/server/utils/agentSocialNetworks'

export default defineEventHandler(async (event) => {
  try {
    await startSocialAccountRoute(event)
    throw new SocialNetworkError(
      'oauth_not_configured',
      'Connect with Bluesky is not switched on yet. Use an app password for now.',
      501,
    )
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Connect with Bluesky is not available.',
    )
  }
})
