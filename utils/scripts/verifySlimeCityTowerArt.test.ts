import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TOWER_MODIFIERS,
  TOWER_VICTORY_RELICS,
} from '../slimeCity/allianceTower'
import {
  TOWER_MAP_ART,
  TOWER_SLOT_ART,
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
// Round 2 keepers (2026-12-02 PT): nine reel symbols, plus Cold Open and the
// slot machine from the redo round (a literal shoe; a lettered sign).
assert.deepEqual(
  TOWER_MODIFIERS.filter((m) => m.rarity !== 'common')
    .map((m) => TOWER_TOKEN_ART[m.id])
    .filter(Boolean)
    .sort(),
  [
    284526, 284527, 284528, 284529, 284530, 284531, 284532, 284534, 284535,
    284698,
  ],
)
assert.equal(towerTokenArt('cold-open'), 284698)
assert.equal(TOWER_SLOT_ART, 284699)
for (const modifier of TOWER_MODIFIERS)
  assert.notEqual(
    towerTokenArt(modifier.id),
    TOWER_SYMBOL_FALLBACK_ART,
    modifier.id + ' has its own painting',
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
