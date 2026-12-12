import { defineEventHandler, readBody } from 'h3'
import {
  requireStorageReady,
  saveSocialAccount,
  socialAccountFailure,
  socialFetch,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'
import {
  SocialNetworkError,
  checkMoltbookStatus,
  parseMoltbookInput,
  readMoltbookAgentName,
  registerMoltbookAgent,
} from '@/server/utils/agentSocialNetworks'

export default defineEventHandler(async (event) => {
  try {
    const { profile, userId } = await startSocialAccountRoute(event)
    requireStorageReady()
    const input = parseMoltbookInput(await readBody(event))

    if (input.mode === 'register') {
      const registered = await registerMoltbookAgent(input, socialFetch)
      const account = await saveSocialAccount({
        profileId: profile.id,
        userId,
        platform: 'moltbook',
        status: 'pending_claim',
        method: 'registered',
        secret: registered.apiKey,
        handle: registered.handle,
        claimUrl: registered.claimUrl,
        verificationCode: registered.verificationCode,
      })
      return { success: true, account }
    }

    const handle = await readMoltbookAgentName(input.apiKey, socialFetch)
    const status = await checkMoltbookStatus(input.apiKey, socialFetch)
    if (status === 'needs_attention') {
      throw new SocialNetworkError(
        'moltbook_key_rejected',
        'Moltbook did not accept that API key.',
        400,
      )
    }
    const account = await saveSocialAccount({
      profileId: profile.id,
      userId,
      platform: 'moltbook',
      status,
      method: 'api_key',
      secret: input.apiKey,
      handle,
    })
    return { success: true, account }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to connect the Moltbook agent.',
    )
  }
})
