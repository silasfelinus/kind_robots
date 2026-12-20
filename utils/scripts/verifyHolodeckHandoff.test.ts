// npx tsx utils/scripts/verifyHolodeckHandoff.test.ts
import assert from 'node:assert/strict'
import {
  holodeckReturnUrl,
  isSessionToken,
  isTrustedHolodeckOrigin,
  readHolodeckHello,
  trustedHostSuffixes,
} from '../holodeckHandoff'

const suffixes = trustedHostSuffixes('')
assert.deepEqual(suffixes, [
  'foxhound-chicken.ts.net',
  'holodeck.kindrobots.org',
])
assert.deepEqual(trustedHostSuffixes(' .a.ts.net, bad , b.example '), [
  'a.ts.net',
  'b.example',
])
const ok = (origin: string, loop = false) =>
  isTrustedHolodeckOrigin(origin, suffixes, loop)
assert.equal(ok('https://ferngrotto.foxhound-chicken.ts.net:5173'), true)
assert.equal(ok('https://ferngrotto.foxhound-chicken.ts.net'), true)
assert.equal(ok('http://ferngrotto.foxhound-chicken.ts.net:5173'), false)
assert.equal(ok('https://foxhound-chicken.ts.net.evil.example'), false)
assert.equal(ok('https://evilfoxhound-chicken.ts.net'), false)
assert.equal(ok('https://other.ts.net'), false)
assert.equal(ok('https://ferngrotto.foxhound-chicken.ts.net/path'), false)
assert.equal(ok('https://holodeck.kindrobots.org'), true)
assert.equal(ok('http://holodeck.kindrobots.org'), false)
assert.equal(ok('https://kindrobots.org'), false)
assert.equal(ok('https://art.kindrobots.org'), false)
assert.equal(ok('https://evilholodeck.kindrobots.org'), false)
assert.equal(ok('https://holodeck.kindrobots.org.evil.example'), false)
assert.equal(ok('null'), false)
assert.equal(ok('http://localhost:5173'), false)
assert.equal(ok('http://localhost:5173', true), true)
assert.equal(ok('http://evil.example', true), false)

assert.deepEqual(
  readHolodeckHello({ type: 'kr-holodeck:hello', nonce: 'a'.repeat(22) }),
  { type: 'kr-holodeck:hello', nonce: 'a'.repeat(22) },
)
assert.equal(readHolodeckHello({ type: 'kr-holodeck:hello', nonce: 'x' }), null)
assert.equal(readHolodeckHello({ type: 'other', nonce: 'a'.repeat(22) }), null)
assert.equal(readHolodeckHello(null), null)

assert.equal(isSessionToken('aaaaaaaa.bbbbbbbb.cccccccc'), true)
assert.equal(isSessionToken('not a token'), false)
const state = 'b'.repeat(22)
const back = holodeckReturnUrl(
  'https://holodeck.kindrobots.org',
  state,
  suffixes,
)
assert.equal(
  back?.withSession('aaaaaaaa.bbbbbbbb.cccccccc'),
  'https://holodeck.kindrobots.org/#kr-session=aaaaaaaa.bbbbbbbb.cccccccc&state=' +
    state,
)
assert.equal(holodeckReturnUrl('https://evil.example', state, suffixes), null)
assert.equal(
  holodeckReturnUrl('https://holodeck.kindrobots.org/path', state, suffixes),
  null,
)
assert.equal(
  holodeckReturnUrl('https://holodeck.kindrobots.org', 'short', suffixes),
  null,
)
assert.equal(
  holodeckReturnUrl('https://holodeck.kindrobots.org', undefined, suffixes),
  null,
)
console.log('holodeck handoff checks passed')
