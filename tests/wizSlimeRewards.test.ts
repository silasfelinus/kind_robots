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
  wonRound: false,
  champion: false,
  opponents: 1,
  roundWins: 0,
}
test('enhanced receipt and dedicated token fail closed', () => {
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
  assert.equal(parseRoundReceipt({ ...first, champion: true }, now), null)
  assert.equal(parseRoundReceipt({ ...first, opponents: 8 }, now), null)
})
const champ = {
  ...first,
  final: true,
  wonRound: true,
  champion: true,
  round: 5,
  roundWins: 5,
}
test('rounds pay Meat; 5v1 and long wins can earn a rare pack', () => {
  const grant = (receipt: typeof first) => {
    const { meat, packs } = creditWizReceipt(null, receipt, now)
    return [meat, packs]
  }
  assert.deepEqual(grant(first), [3, 0])
  assert.deepEqual(grant({ ...first, wonRound: true, roundWins: 1 }), [6, 0])
  assert.deepEqual(grant({ ...champ, champion: false }), [6, 0])
  assert.deepEqual(grant(champ), [18, 0])
  assert.deepEqual(grant({ ...champ, opponents: 5 }), [26, 1])
  assert.deepEqual(
    grant({ ...champ, opponents: 3, round: 11, roundWins: 10 }),
    [27, 1],
  )
  assert.deepEqual(
    grant({ ...champ, opponents: 7, round: 20, roundWins: 20 }),
    [31, 1],
  )
})
test('receipt keys dedupe and both UTC limits apply independently', () => {
  let progress = creditWizReceipt(null, first, now)
  assert.equal(
    creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, final: true },
      now,
    ).meat,
    0,
  )
  for (let round = 2; round <= 34; round++) {
    progress = creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, round },
      now,
    )
  }
  assert.equal(progress.meat, 1)
  progress = creditWizReceipt(
    { wizRewardLedger: progress.ledger },
    { ...champ, round: 35, opponents: 5 },
    now,
  )
  assert.equal(progress.meat, 0)
  assert.equal(progress.packs, 1)
  const again = creditWizReceipt(
    { wizRewardLedger: progress.ledger },
    { ...champ, round: 36, opponents: 5 },
    now,
  )
  assert.equal(again.packs, 0)
  assert.equal(
    creditWizReceipt(
      { wizRewardLedger: progress.ledger },
      { ...first, round: 36, completedAt: now - 86_400_000 },
      now,
    ).meat,
    3,
  )
})
