import { defineEventHandler } from 'h3'
import {
  readStoredSecret,
  requireStorageReady,
  socialAccountFailure,
  socialFetch,
  startSocialAccountRoute,
  updateSocialStatus,
} from '@/server/utils/agentSocialAccounts'
import { checkMoltbookStatus } from '@/server/utils/agentSocialNetworks'

export default defineEventHandler(async (event) => {
  try {
    const { profile } = await startSocialAccountRoute(event)
    requireStorageReady()
    const { row, secret } = await readStoredSecret(profile.id, 'moltbook')
    const status = await checkMoltbookStatus(secret, socialFetch)
    const account = await updateSocialStatus(
      row.id,
      status,
      row.status === 'connected',
    )
    return { success: true, account }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to check the Moltbook claim.',
    )
  }
})
