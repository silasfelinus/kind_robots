import { defineEventHandler } from 'h3'
import {
  removeSocialAccount,
  socialAccountFailure,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'
import {
  currentBlueskyOAuthDid,
  revokeBlueskyOAuthIfUnused,
} from '@/server/utils/blueskyOAuth'

export default defineEventHandler(async (event) => {
  try {
    const { profile } = await startSocialAccountRoute(event)
    const oauthDid = await currentBlueskyOAuthDid(profile.id)
    const account = await removeSocialAccount(profile.id, 'bluesky')
    await revokeBlueskyOAuthIfUnused(oauthDid)
    return { success: true, account }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to disconnect the account.',
    )
  }
})
