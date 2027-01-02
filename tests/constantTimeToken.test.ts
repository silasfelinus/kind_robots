import assert from 'node:assert/strict'
import { test } from 'node:test'
import { constantTimeTokenEqual } from '../server/utils/constantTimeToken'

test('constantTimeTokenEqual matches identical non-empty tokens', () => {
  const secret = 'kr-admin-token-0123456789abcdef0123456789abcdef'
  assert.equal(constantTimeTokenEqual(secret, secret), true)
  assert.equal(constantTimeTokenEqual('tök€n-🔐', 'tök€n-🔐'), true)
})

test('constantTimeTokenEqual rejects same-length mismatching tokens', () => {
  const secret = 'kr-admin-token-0123456789abcdef0123456789abcdef'
  const nearMatch = 'kr-admin-token-0123456789abcdef0123456789abcdee'
  const upperCase = secret.toUpperCase()

  assert.equal(constantTimeTokenEqual(nearMatch, secret), false)
  assert.equal(constantTimeTokenEqual(upperCase, secret), false)
})

test('constantTimeTokenEqual rejects different-length tokens', () => {
  const secret = 'kr-admin-token-0123456789abcdef0123456789abcdef'

  assert.equal(constantTimeTokenEqual(secret.slice(0, -1), secret), false)
  assert.equal(constantTimeTokenEqual(`${secret}x`, secret), false)
  assert.equal(constantTimeTokenEqual('short', secret), false)
  assert.equal(constantTimeTokenEqual(secret, 'short'), false)
  assert.equal(constantTimeTokenEqual(` ${secret}`, secret), false)
  assert.equal(constantTimeTokenEqual(`${secret} `, secret), false)
})

test('constantTimeTokenEqual rejects empty and nullish tokens', () => {
  const secret = 'kr-admin-token-0123456789abcdef0123456789abcdef'

  assert.equal(constantTimeTokenEqual('', ''), false)
  assert.equal(constantTimeTokenEqual('', secret), false)
  assert.equal(constantTimeTokenEqual(secret, ''), false)
  assert.equal(constantTimeTokenEqual(null, secret), false)
  assert.equal(constantTimeTokenEqual(secret, null), false)
  assert.equal(constantTimeTokenEqual(undefined, secret), false)
  assert.equal(constantTimeTokenEqual(secret, undefined), false)
  assert.equal(constantTimeTokenEqual(null, null), false)
  assert.equal(constantTimeTokenEqual(undefined, undefined), false)
})
