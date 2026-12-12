import { defineEventHandler } from 'h3'
import {
  listSocialAccounts,
  socialAccountFailure,
  socialCapabilities,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'

export default defineEventHandler(async (event) => {
  try {
    const { profile } = await startSocialAccountRoute(event)
    return {
      success: true,
      capabilities: socialCapabilities(),
      accounts: await listSocialAccounts(profile.id),
    }
  } catch (error) {
    return socialAccountFailure(event, error, 'Failed to load social accounts.')
  }
})
