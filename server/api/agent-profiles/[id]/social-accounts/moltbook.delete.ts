import { defineEventHandler } from 'h3'
import {
  removeSocialAccount,
  socialAccountFailure,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'

export default defineEventHandler(async (event) => {
  try {
    const { profile } = await startSocialAccountRoute(event)
    return {
      success: true,
      account: await removeSocialAccount(profile.id, 'moltbook'),
    }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to disconnect the account.',
    )
  }
})
