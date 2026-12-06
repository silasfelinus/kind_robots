import assert from 'node:assert/strict'
import { formatOdds, packCardChances, packOdds } from '../slimeCity/packOdds'
import {
  buyPack,
  MYTHIC_PACK_ODDS,
  PACK_COST,
  PACK_POOL,
  type Progression,
  restoreProgression,
} from '../slimeCity/progression'

const chances = packCardChances()
const total = [...chances.values()].reduce((sum, value) => sum + value, 0)
assert.ok(Math.abs(total - 3) < 1e-9, 'three cards per pack, got ' + total)

const odds = packOdds()
assert.equal(odds.cost, PACK_COST)
assert.deepEqual(
  odds.tiers.map((tier) => tier.id),
  ['mythic', 'rare', 'normal'],
)
assert.equal(odds.tiers[0]!.packChance, MYTHIC_PACK_ODDS)
assert.equal(
  odds.tiers.reduce((sum, tier) => sum + tier.cards, 0),
  PACK_POOL.length,
)
assert.equal(odds.slots.length, 3)

const base = restoreProgression({ meat: 1_000_000, wins: 50 } as never)
const counts = new Map<string, number>()
const runs = 20000
let progress: Progression = {
  ...base,
  cards: [],
  opened: 0,
  legacyUnlocks: true,
}
for (let i = 0; i < runs; i++) {
  const next = buyPack(
    { ...progress, meat: 1_000_000, cards: [] },
    (i * 2654435761) >>> 0,
  )
  assert.equal(next.lastPack.length, 3)
  for (const id of next.lastPack) counts.set(id, (counts.get(id) ?? 0) + 1)
  progress = next
}
let worst = 0
for (const [id, expected] of chances) {
  const seen = (counts.get(id) ?? 0) / runs
  const sigma = Math.sqrt((expected * (1 - expected)) / runs)
  worst = Math.max(worst, Math.abs(seen - expected) / Math.max(sigma, 1e-6))
}
assert.ok(worst < 5.5, 'published odds drift from buyPack: ' + worst)
assert.equal(formatOdds(0.125), '12.5%')
assert.equal(formatOdds(0.875), '87.5%')
console.log(
  `Slime City pack odds match buyPack over ${runs} packs (max ${worst.toFixed(1)} sigma).`,
)
