import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  addGuestMatchClaim,
  GUEST_MATCH_CLAIM_LIMIT,
  GUEST_MATCH_CLAIM_TTL_MS,
  readGuestMatchClaims,
  removeGuestMatchClaims,
} from '../slimeCity/guestMatchClaims'

// Silas, 2026-12-03 PT: "an unsigned in user that plays and then signs in
// should get to keep any meat and rewards".
const memory = new Map<string, string>()
const store = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
}
const id = (n: number) =>
  '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const now = 1_800_000_000_000

assert.deepEqual(readGuestMatchClaims(store, now), [])
assert.ok(
  addGuestMatchClaim(
    { id: id(1), commands: [1], at: now, meat: 40 },
    store,
    now,
  ),
)
assert.ok(
  addGuestMatchClaim(
    { id: id(2), commands: [], at: now, meat: 25 },
    store,
    now,
  ),
)
// Re-adding the same match replaces it rather than doubling the claim.
addGuestMatchClaim(
  { id: id(1), commands: [1, 2], at: now, meat: 40 },
  store,
  now,
)
assert.deepEqual(
  readGuestMatchClaims(store, now).map((claim) => claim.id),
  [id(2), id(1)],
)
// The server settles a match only within a day; older claims are dropped.
assert.equal(
  readGuestMatchClaims(store, now + GUEST_MATCH_CLAIM_TTL_MS).length,
  0,
)
removeGuestMatchClaims([id(2)], store, now)
assert.deepEqual(
  readGuestMatchClaims(store, now).map((claim) => claim.id),
  [id(1)],
)
// Bounded, newest kept; junk storage never throws.
for (let n = 10; n < 10 + GUEST_MATCH_CLAIM_LIMIT + 5; n++)
  addGuestMatchClaim({ id: id(n), commands: [], at: now, meat: 1 }, store, now)
const kept = readGuestMatchClaims(store, now)
assert.equal(kept.length, GUEST_MATCH_CLAIM_LIMIT)
assert.equal(kept.at(-1)!.id, id(10 + GUEST_MATCH_CLAIM_LIMIT + 4))
memory.set('kr-slime-city-guest-matches-v1', '{not json')
assert.deepEqual(readGuestMatchClaims(store, now), [])
assert.deepEqual(readGuestMatchClaims(null, now), [])
const throwing = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
}
assert.deepEqual(readGuestMatchClaims(throwing, now), [])
assert.equal(
  addGuestMatchClaim(
    { id: id(1), commands: [], at: now, meat: 0 },
    throwing,
    now,
  ),
  false,
)

// The store issues guest matches signed out, keeps finished ones on this
// device and claims them as soon as an account loads.
const lab = readFileSync('stores/slimeCity.ts', 'utf8')
assert.match(
  lab,
  /cpuRewardsAvailable = computed\(\(\) => !!authId\(\) && !isGuest\(\)\)/,
)
assert.match(lab, /'\/api\/slime-city\/guest-match'/)
assert.match(lab, /'\/api\/slime-city\/guest-claim'/)
assert.match(
  lab,
  /if \(guestMatchIds\.has\(id\)\) \{[\s\S]*?addGuestMatchClaim\(/,
)
assert.match(lab, /enforceCollection\(\)\s*void claimGuestMatches\(\)/)
const report = readFileSync('components/slime-city-match-report.vue', 'utf8')
assert.match(report, /Sign in within a day to bank this Meat\./)
console.log(
  'Slime City guest match claims: kept on device, bounded, claimed at sign-in PASS',
)
