// Bluesky sends the person's browser here after they approve or cancel.
// The OAuth session is stored, but the account is not attached to the agent
// until the signed-in owner confirms it on Rainbow (oauth-confirm). Nothing
// from the query string is echoed back.
import { defineEventHandler, getRequestURL, sendRedirect, setHeader } from 'h3'
import { OAuthCallbackError } from '@atproto/oauth-client-node'
import {
  getBlueskyOAuthClient,
  savePendingConnection,
} from '@/server/utils/blueskyOAuth'
import {
  callbackErrorKind,
  decodeAppState,
  rainbowReturnUrl,
  readRainbowBaseUrl,
} from '@/server/utils/blueskyOAuthConfig'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  setHeader(event, 'Referrer-Policy', 'no-referrer')
  const rainbow = readRainbowBaseUrl(process.env.RAINBOW_BASE_URL)
  const params = new URLSearchParams(getRequestURL(event).search)
  try {
    const client = await getBlueskyOAuthClient()
    const { session, state } = await client.callback(params)
    const appState = decodeAppState(state)
    if (!appState) {
      await client.revoke(session.did).catch(() => undefined)
      return sendRedirect(
        event,
        rainbowReturnUrl(rainbow, '', { error: 'failed' }),
        302,
      )
    }
    const confirm = await savePendingConnection({
      profileId: appState.profileId,
      userId: appState.userId,
      did: session.did,
    })
    return sendRedirect(
      event,
      rainbowReturnUrl(rainbow, appState.returnTo, { confirm }),
      302,
    )
  } catch (error) {
    const appState =
      error instanceof OAuthCallbackError ? decodeAppState(error.state) : null
    return sendRedirect(
      event,
      rainbowReturnUrl(rainbow, appState?.returnTo ?? '', {
        error: callbackErrorKind(params),
      }),
      302,
    )
  }
})
