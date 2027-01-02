import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test, type TestContext } from 'node:test'
import { createApp, createError, getHeader, toNodeListener } from 'h3'
import {
  canSendStylistReceipt,
  createStylistReceiptEmailHandler,
  parseStylistReceiptCopyRecipients,
  resolveStylistReceiptRecipients,
  type StylistReceiptAuthContext,
  type StylistReceiptHandlerDeps,
} from '../server/utils/stylistReceiptEmail'
import type { SendEmailInput } from '../server/utils/email'

const PATH = '/api/stylist/receipt-email'

type ReceiptResponse = {
  success: boolean
  data: {
    totalCents: number
    sentCount: number
  }
}

const USERS: Record<string, StylistReceiptAuthContext> = {
  admin: {
    kind: 'jwt',
    isAdmin: true,
    user: {
      id: 1,
      isActive: true,
      isGuest: false,
      Role: 'ADMIN',
      roles: ['ADMIN'],
    },
  },
  family: {
    kind: 'jwt',
    isAdmin: false,
    user: {
      id: 1279,
      isActive: true,
      isGuest: false,
      Role: 'USER',
      roles: ['USER', 'FAMILY'],
    },
  },
  member: {
    kind: 'jwt',
    isAdmin: false,
    user: {
      id: 42,
      isActive: true,
      isGuest: false,
      Role: 'USER',
      roles: ['USER'],
    },
  },
  guest: {
    kind: 'jwt',
    isAdmin: false,
    user: {
      id: 10,
      isActive: true,
      isGuest: true,
      Role: 'GUEST',
      roles: ['GUEST'],
    },
  },
  restrictedFamily: {
    kind: 'jwt',
    isAdmin: false,
    user: {
      id: 55,
      isActive: true,
      isGuest: false,
      isRestricted: true,
      Role: 'FAMILY',
      roles: ['FAMILY'],
    },
  },
  agent: {
    kind: 'agent-credential',
    isAdmin: false,
    user: {
      id: 1,
      isActive: true,
      isGuest: false,
      Role: 'ADMIN',
      roles: ['ADMIN'],
    },
  },
  delegated: {
    kind: 'first-party-delegation',
    isAdmin: false,
    user: {
      id: 1279,
      isActive: true,
      isGuest: false,
      Role: 'FAMILY',
      roles: ['FAMILY'],
    },
  },
}

const VALID_BODY = {
  date: '2027-01-02',
  clientName: 'Alex Rivera',
  servicesProvided: 'Cut & gloss',
  hours: 1.5,
  rate: 80,
  productCost: 12,
  clientEmail: 'client@example.test',
}

async function setup(
  t: TestContext,
  options: {
    copyRecipients?: unknown
    sendEmail?: StylistReceiptHandlerDeps['sendEmail']
    now?: () => number
  } = {},
) {
  const sent: SendEmailInput[] = []
  const app = createApp()
  app.use(
    PATH,
    createStylistReceiptEmailHandler({
      async authorize(event) {
        const actor = getHeader(event, 'authorization')
        if (!actor || !(actor in USERS)) {
          throw createError({
            statusCode: 401,
            message: 'Invalid or expired token.',
          })
        }
        return USERS[actor]!
      },
      getCopyRecipients: () => options.copyRecipients ?? '',
      sendEmail:
        options.sendEmail ??
        (async (input) => {
          sent.push(input)
          return { sent: true }
        }),
      handleError(error) {
        const err = error as { statusCode?: number; message?: string }
        return {
          success: false,
          statusCode: err.statusCode ?? 500,
          message: err.message,
        }
      },
      now: options.now,
    }),
  )

  const server = createServer(toNodeListener(app))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      }),
  )

  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('fixture did not bind')
  }
  const url = `http://127.0.0.1:${address.port}${PATH}`
  const post = (body: Record<string, unknown>, actor?: string) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(actor ? { Authorization: actor } : {}),
      },
      body: JSON.stringify(body),
    })

  return { post, sent }
}

test('parseStylistReceiptCopyRecipients normalizes and deduplicates', () => {
  assert.deepEqual(parseStylistReceiptCopyRecipients(''), [])
  assert.deepEqual(parseStylistReceiptCopyRecipients(undefined), [])
  assert.deepEqual(
    parseStylistReceiptCopyRecipients(
      ' Studio@Example.Test, bad ; owner@example.test\nstudio@example.test ',
    ),
    ['studio@example.test', 'owner@example.test'],
  )
  assert.deepEqual(
    resolveStylistReceiptRecipients(
      'Client@Example.Test',
      'client@example.test, copy@example.test',
    ),
    ['client@example.test', 'copy@example.test'],
  )
})

test('canSendStylistReceipt admits only active human ADMIN or FAMILY', () => {
  assert.equal(canSendStylistReceipt(USERS.admin!), true)
  assert.equal(canSendStylistReceipt(USERS.family!), true)
  assert.equal(canSendStylistReceipt(USERS.member!), false)
  assert.equal(canSendStylistReceipt(USERS.guest!), false)
  assert.equal(canSendStylistReceipt(USERS.restrictedFamily!), false)
  assert.equal(canSendStylistReceipt(USERS.agent!), false)
  assert.equal(canSendStylistReceipt(USERS.delegated!), false)
})

test('unauthenticated and unrelated users cannot send receipts', async (t) => {
  const { post, sent } = await setup(t, {
    copyRecipients: 'studio@example.test',
  })

  const unauth = await post(VALID_BODY)
  assert.equal(unauth.status, 401)

  for (const actor of [
    'member',
    'guest',
    'restrictedFamily',
    'agent',
    'delegated',
  ]) {
    const res = await post(VALID_BODY, actor)
    assert.equal(res.status, 403, `expected 403 for ${actor}`)
    assert.equal(res.headers.get('cache-control'), 'private, no-store')
  }

  assert.equal(sent.length, 0)
})

test('authorized admin sends only to client when copies unset', async (t) => {
  const { post, sent } = await setup(t, { copyRecipients: '' })

  const res = await post(VALID_BODY, 'admin')
  assert.equal(res.status, 200)
  const payload = (await res.json()) as ReceiptResponse
  assert.equal(payload.success, true)
  assert.equal(payload.data.totalCents, 13200)
  assert.equal(payload.data.sentCount, 1)
  assert.deepEqual(
    sent.map((entry) => ({ to: entry.to, toName: entry.toName })),
    [{ to: 'client@example.test', toName: 'Alex Rivera' }],
  )
})

test('authorized family copies configured recipients once each', async (t) => {
  const { post, sent } = await setup(t, {
    copyRecipients:
      'studio@example.test, CLIENT@example.test; owner@example.test',
  })

  const res = await post(VALID_BODY, 'family')
  assert.equal(res.status, 200)
  const payload = (await res.json()) as ReceiptResponse
  assert.equal(payload.success, true)
  assert.equal(payload.data.sentCount, 3)
  assert.deepEqual(
    sent.map((entry) => ({ to: entry.to, toName: entry.toName })),
    [
      { to: 'client@example.test', toName: 'Alex Rivera' },
      { to: 'studio@example.test', toName: 'Hair by Superkate' },
      { to: 'owner@example.test', toName: 'Hair by Superkate' },
    ],
  )
})

test('validates body, rate limits, and returns 502 on failure', async (t) => {
  let deliver = true
  let currentTime = 1_000_000
  const { post } = await setup(t, {
    copyRecipients: 'studio@example.test',
    now: () => currentTime,
    sendEmail: async () => ({ sent: deliver }),
  })

  const badDate = await post({ ...VALID_BODY, date: '01/02/2027' }, 'admin')
  assert.equal(badDate.status, 400)

  deliver = false
  const failedDelivery = await post(VALID_BODY, 'admin')
  assert.equal(failedDelivery.status, 502)

  deliver = true
  for (let i = 0; i < 8; i++) {
    const ok = await post(VALID_BODY, 'admin')
    assert.equal(ok.status, 200)
  }

  const limited = await post(VALID_BODY, 'admin')
  assert.equal(limited.status, 429)

  currentTime += 10 * 60 * 1000 + 1
  const recovered = await post(VALID_BODY, 'admin')
  assert.equal(recovered.status, 200)
})
