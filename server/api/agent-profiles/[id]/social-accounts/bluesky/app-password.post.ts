import { defineEventHandler, readBody } from 'h3'
import {
  requireStorageReady,
  saveSocialAccount,
  socialAccountFailure,
  socialFetch,
  startSocialAccountRoute,
} from '@/server/utils/agentSocialAccounts'
import {
  parseBlueskyAppPasswordInput,
  verifyBlueskyAppPassword,
} from '@/server/utils/agentSocialNetworks'
import {
  currentBlueskyOAuthDid,
  revokeBlueskyOAuthIfUnused,
} from '@/server/utils/blueskyOAuth'

export default defineEventHandler(async (event) => {
  try {
    const { profile, userId } = await startSocialAccountRoute(event)
    requireStorageReady()
    const input = parseBlueskyAppPasswordInput(await readBody(event))
    const verified = await verifyBlueskyAppPassword(input, socialFetch)
    const replacedDid = await currentBlueskyOAuthDid(profile.id)
    const account = await saveSocialAccount({
      profileId: profile.id,
      userId,
      platform: 'bluesky',
      status: 'connected',
      method: 'app_password',
      secret: input.appPassword,
      handle: verified.handle,
      did: verified.did,
      serviceUrl: verified.serviceUrl,
    })
    await revokeBlueskyOAuthIfUnused(replacedDid)
    return { success: true, account }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to connect the Bluesky account.',
    )
  }
})
