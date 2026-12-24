import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  authenticWizReward,
  creditWizReceipt,
  parseRoundReceipt,
} from '../server/utils/wizSlimeRewards'
const now = Date.UTC(2026, 11, 24, 8)
const first = {
  userId: 12,
  matchId: '123e4567-e89b-42d3-a456-426614174000',
  round: 1,
  final: false,
  completedAt: now,
}
test('round receipt and dedicated token fail closed', () => {
  const secret = 'x'.repeat(32)
  assert.equal(authenticWizReward('Bearer ' + secret, secret), true)
  assert.equal(authenticWizReward('Bearer ' + secret, undefined), false)
  assert.equal(authenticWizReward('Bearer ' + secret, 'y'.repeat(32)), false)
  assert.deepEqual(parseRoundReceipt(first, now), first)
  assert.equal(parseRoundReceipt({ ...first, userId: 10 }, now), null)
  assert.equal(
    parseRoundReceipt({ ...first, completedAt: now - 172_800_001 }, now),
    null,
  )
  assert.equal(parseRoundReceipt({ ...first, awarded: 50 }, now), null)
})
test('round and final award packs once, cap receipts across retries and keep independent UTC days', () => {
  let progress = creditWizReceipt(null, first, now)
  assert.equal(progress.awarded, 1)
  assert.equal(
    creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, final: true },
      now,
    ).awarded,
    0,
  )
  progress = creditWizReceipt(
    { wizRewardLedger: progress.ledger },
    { ...first, final: true, round: 2 },
    now,
  )
  assert.equal(progress.awarded, 2)
  for (let round = 3; round < 10; round++) {
    progress = creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, round },
      now,
    )
    assert.equal(progress.awarded, 1)
  }
  assert.equal(
    creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, round: 10, final: true },
      now,
    ).awarded,
    0,
  )
  assert.equal(
    creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, round: 10, completedAt: now - 86_400_000 },
      now,
    ).awarded,
    1,
  )
})
