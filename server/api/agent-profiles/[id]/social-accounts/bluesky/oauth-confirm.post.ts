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
  readBlueskyHandle,
  resolveBlueskyPds,
} from '@/server/utils/agentSocialNetworks'
import {
  currentBlueskyOAuthDid,
  revokeBlueskyOAuthIfUnused,
  takePendingConnection,
} from '@/server/utils/blueskyOAuth'
import { parseConfirmInput } from '@/server/utils/blueskyOAuthConfig'

// The last step of Connect with Bluesky. The callback only parks the result;
// the signed-in owner of the profile has to claim it here, so a sign-in link
// someone else started can never attach your Bluesky account to their agent.
export default defineEventHandler(async (event) => {
  try {
    const { userId, profile } = await startSocialAccountRoute(event)
    requireStorageReady()
    const token = parseConfirmInput(await readBody(event).catch(() => null))
    const pending = await takePendingConnection(token)
    if (!pending) {
      throw new SocialNetworkError(
        'oauth_confirm_expired',
        'That Bluesky sign-in has expired. Please start again.',
        410,
      )
    }
    if (pending.userId !== userId || pending.profileId !== profile.id) {
      await revokeBlueskyOAuthIfUnused(pending.did)
      throw new SocialNetworkError(
        'oauth_confirm_mismatch',
        'This Bluesky sign-in was started for a different agent. Please start again from your own agent page.',
        403,
      )
    }
    const [handle, serviceUrl] = await Promise.all([
      readBlueskyHandle(pending.did, socialFetch),
      resolveBlueskyPds(pending.did, socialFetch).catch(() => null),
    ])
    const replacedDid = await currentBlueskyOAuthDid(profile.id)
    const account = await saveSocialAccount({
      profileId: profile.id,
      userId,
      platform: 'bluesky',
      status: 'connected',
      method: 'oauth',
      secret: JSON.stringify({ kind: 'atproto-oauth', did: pending.did }),
      handle,
      did: pending.did,
      serviceUrl,
    })
    await revokeBlueskyOAuthIfUnused(replacedDid)
    return { success: true, account }
  } catch (error) {
    return socialAccountFailure(
      event,
      error,
      'Failed to finish Connect with Bluesky.',
    )
  }
})
