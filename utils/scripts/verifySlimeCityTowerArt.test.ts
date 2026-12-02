import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TOWER_MODIFIERS,
  TOWER_VICTORY_RELICS,
} from '../slimeCity/allianceTower'
import {
  TOWER_MAP_ART,
  TOWER_SYMBOL_FALLBACK_ART,
  TOWER_TOKEN_ART,
  towerTokenArt,
} from '../slimeCity/towerArt'

// The eight common reel symbols and five relics have curated round-1 art.
const ids = [
  ...TOWER_MODIFIERS.filter((modifier) => modifier.rarity === 'common').map(
    (modifier) => TOWER_TOKEN_ART[modifier.id]!,
  ),
  ...TOWER_VICTORY_RELICS.map((relic) => TOWER_TOKEN_ART[relic.id]!),
  TOWER_MAP_ART,
]
// Rare and jackpot symbols (round 2) show the vault until curated.
for (const modifier of TOWER_MODIFIERS)
  assert.ok(towerTokenArt(modifier.id) > 0, modifier.id + ' has a painting')
assert.equal(
  towerTokenArt('rat-king'),
  TOWER_TOKEN_ART['rat-king'] ?? TOWER_SYMBOL_FALLBACK_ART,
)
assert.equal(new Set(ids).size, 14)
assert.deepEqual(
  ids.slice(0, 13).sort((a, b) => a - b),
  Array.from({ length: 13 }, (_, index) => 284084 + index),
)
assert.equal(TOWER_MAP_ART, 284119)
const stage = readFileSync('components/slime-city-tower.vue', 'utf8')
for (const binding of [
  'towerTokenArt(selectedRelic.id)',
  'towerTokenArt(activeRelic.id)',
  'towerTokenArt(modifier.id)',
  'towerTokenArt(earnedRelic.id)',
  ':image-id="TOWER_MAP_ART"',
])
  assert.ok(stage.includes(binding), binding)
console.log('Tower modifier, relic and map ArtImage binding contract PASS')
