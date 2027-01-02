import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  canSendSiteCloudApiKey,
  canSendSiteProxyToken,
} from '../server/utils/siteProviderKeyPolicy'
import { resolveGatedProviderKey } from '../server/utils/textProviderService'
import { callSuggestProvider } from '../server/utils/suggest/suggestProviders'

test('site proxy and cloud keys are never eligible for user-created non-official servers', () => {
  const userServer = { isOfficial: false }
  const officialServer = { isOfficial: true }

  assert.equal(canSendSiteProxyToken(userServer), false)
  assert.equal(canSendSiteProxyToken(null), false)
  assert.equal(canSendSiteProxyToken(officialServer), true)

  assert.equal(canSendSiteCloudApiKey(userServer), false)
  assert.equal(canSendSiteCloudApiKey(null), true)
  assert.equal(canSendSiteCloudApiKey(officialServer), true)
})

test('resolveGatedProviderKey refuses site key on non-official server even for paid/admin callers', () => {
  assert.throws(
    () =>
      resolveGatedProviderKey({
        siteKeyAllowed: true,
        targetAllowsSiteKey: canSendSiteCloudApiKey({ isOfficial: false }),
        runtimeApiKey: 'sk-site-secret',
        providerLabel: 'OpenAI',
      }),
    (error: unknown) =>
      (error as { statusCode?: number }).statusCode === 403 &&
      /non-official custom server/i.test(String((error as Error).message)),
  )

  assert.equal(
    resolveGatedProviderKey({
      siteKeyAllowed: true,
      targetAllowsSiteKey: canSendSiteCloudApiKey({ isOfficial: false }),
      serverApiKey: 'sk-own-server-key',
      runtimeApiKey: 'sk-site-secret',
      providerLabel: 'OpenAI',
    }),
    'sk-own-server-key',
  )

  assert.equal(
    resolveGatedProviderKey({
      siteKeyAllowed: true,
      targetAllowsSiteKey: canSendSiteCloudApiKey({ isOfficial: false }),
      runtimeApiKey: null,
      providerLabel: 'OpenAI',
    }),
    '',
  )
})

test('callSuggestProvider blocks loopback and cloud-metadata SSRF targets', async () => {
  await assert.rejects(
    () =>
      callSuggestProvider('sys', 'user', {
        provider: 'openai_compatible',
        model: 'gpt-4o-mini',
        baseUrl: 'http://127.0.0.1:1234',
        endpointPath: '/v1/chat/completions',
      }),
    (error: unknown) =>
      (error as { statusCode?: number }).statusCode === 400 &&
      /blocked outbound request/i.test(String((error as Error).message)),
  )

  await assert.rejects(
    () =>
      callSuggestProvider('sys', 'user', {
        provider: 'openai_compatible',
        model: 'gpt-4o-mini',
        baseUrl: 'http://169.254.169.254',
        endpointPath: '/latest/meta-data/',
      }),
    (error: unknown) =>
      (error as { statusCode?: number }).statusCode === 400 &&
      /blocked outbound request/i.test(String((error as Error).message)),
  )

  await assert.rejects(
    () =>
      callSuggestProvider('sys', 'user', {
        provider: 'ollama',
        model: 'llama3.2',
        baseUrl: 'http://127.0.0.1:11434',
        allowLoopback: false,
      }),
    (error: unknown) =>
      (error as { statusCode?: number }).statusCode === 400 &&
      /blocked outbound request/i.test(String((error as Error).message)),
  )

  await assert.rejects(
    () =>
      callSuggestProvider('sys', 'user', {
        provider: 'openai_compatible',
        model: 'gpt-4o-mini',
      }),
    (error: unknown) => (error as { statusCode?: number }).statusCode === 400,
  )
})
