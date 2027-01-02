import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sendTransactionalEmail } from '../server/utils/email'

type RuntimeConfigStub = {
  brevoApiKey?: string
  brevoSenderEmail?: string
  brevoSenderName?: string
  public?: { appBaseUrl?: string }
}

async function withEmailEnv(
  config: RuntimeConfigStub,
  fetchImpl: () => Promise<Response>,
  run: (logs: { warns: string[]; errors: string[] }) => Promise<void>,
) {
  const globals = globalThis as typeof globalThis & {
    useRuntimeConfig?: () => RuntimeConfigStub
  }
  const originalRuntimeConfig = globals.useRuntimeConfig
  const originalFetch = globalThis.fetch
  const originalWarn = console.warn
  const originalError = console.error

  const warns: string[] = []
  const errors: string[] = []

  globals.useRuntimeConfig = () => config
  globalThis.fetch = fetchImpl as unknown as typeof fetch
  console.warn = (...args: unknown[]) => {
    warns.push(args.map((arg) => String(arg)).join(' '))
  }
  console.error = (...args: unknown[]) => {
    errors.push(args.map((arg) => String(arg)).join(' '))
  }

  try {
    await run({ warns, errors })
  } finally {
    globals.useRuntimeConfig = originalRuntimeConfig
    globalThis.fetch = originalFetch
    console.warn = originalWarn
    console.error = originalError
  }
}

test('skipped send without BREVO_API_KEY never logs recipient email', async () => {
  const recipient = 'alice.private@example.com'
  let fetchCalled = false

  await withEmailEnv(
    { brevoApiKey: '' },
    async () => {
      fetchCalled = true
      return new Response('', { status: 200 })
    },
    async ({ warns, errors }) => {
      const result = await sendTransactionalEmail({
        to: recipient,
        toName: 'Alice Private',
        subject: 'Verify your email',
        html: '<p>Hello</p>',
      })

      assert.deepEqual(result, { sent: false, skipped: true })
      assert.equal(fetchCalled, false)
      assert.equal(errors.length, 0)
      assert.equal(warns.length, 1)
      assert.match(warns[0] || '', /BREVO_API_KEY not set/)
      assert.equal(warns.join('\n').includes(recipient), false)
      assert.equal(warns.join('\n').includes('example.com'), false)
    },
  )
})

test('Brevo HTTP error logs status and safe code without raw body', async () => {
  const recipient = 'bob.bounce@example.org'

  await withEmailEnv(
    { brevoApiKey: 'xkeysib-test-key' },
    async () =>
      new Response(
        JSON.stringify({
          code: 'invalid_parameter',
          message: `email is not valid in to: ${recipient}`,
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      ),
    async ({ warns, errors }) => {
      const result = await sendTransactionalEmail({
        to: recipient,
        subject: 'Reset password',
        html: '<p>Reset</p>',
      })

      assert.deepEqual(result, { sent: false, error: 'brevo 400' })
      assert.equal(warns.length, 0)
      assert.equal(errors.length, 1)
      assert.equal(
        errors[0],
        '[email] Brevo send failed (400): invalid_parameter',
      )
      assert.equal(errors.join('\n').includes(recipient), false)
    },
  )
})

test('Brevo non-JSON and unsafe-code errors omit body and email', async () => {
  const recipient = 'carol.gateway@example.net'

  await withEmailEnv(
    { brevoApiKey: 'xkeysib-test-key' },
    async () =>
      new Response(`<html>Bounce for ${recipient}</html>`, { status: 502 }),
    async ({ errors }) => {
      const result = await sendTransactionalEmail({
        to: recipient,
        subject: 'Welcome',
        html: '<p>Hi</p>',
      })

      assert.deepEqual(result, { sent: false, error: 'brevo 502' })
      assert.equal(errors[0], '[email] Brevo send failed (502)')
      assert.equal(errors.join('\n').includes(recipient), false)
    },
  )

  await withEmailEnv(
    { brevoApiKey: 'xkeysib-test-key' },
    async () =>
      new Response(JSON.stringify({ code: recipient }), { status: 400 }),
    async ({ errors }) => {
      const result = await sendTransactionalEmail({
        to: recipient,
        subject: 'Welcome',
        html: '<p>Hi</p>',
      })

      assert.deepEqual(result, { sent: false, error: 'brevo 400' })
      assert.equal(errors[0], '[email] Brevo send failed (400)')
      assert.equal(errors.join('\n').includes(recipient), false)
    },
  )
})

test('thrown fetch error redacts emails and API key', async () => {
  const recipient = 'dana+alerts@example.com'
  const encodedRecipient = encodeURIComponent(recipient)
  const apiKey = 'xkeysib-super-secret-value'

  await withEmailEnv(
    { brevoApiKey: apiKey },
    async () => {
      throw new Error(
        `request failed for ${recipient} (${encodedRecipient}) key=${apiKey}`,
      )
    },
    async ({ errors }) => {
      const result = await sendTransactionalEmail({
        to: recipient,
        subject: 'Notice',
        html: '<p>Notice</p>',
      })

      assert.equal(result.sent, false)
      assert.equal(errors.length, 1)
      const combined = `${errors.join('\n')}\n${result.error || ''}`
      assert.equal(combined.includes(recipient), false)
      assert.equal(combined.includes(encodedRecipient), false)
      assert.equal(combined.includes('dana'), false)
      assert.equal(combined.includes(apiKey), false)
      assert.equal(
        errors[0],
        '[email] Brevo send threw (Error): request failed for [REDACTED_EMAIL] ([REDACTED_EMAIL]) key=[REDACTED]',
      )
    },
  )
})
