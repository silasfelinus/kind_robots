import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  TOWER_MODIFIERS,
  TOWER_VICTORY_RELICS,
} from '../slimeCity/allianceTower'
import {
  TOWER_MAP_ART,
  TOWER_TOKEN_ART,
} from '../slimeCity/towerArt'

const ids = [
  ...TOWER_MODIFIERS.map((modifier) => TOWER_TOKEN_ART[modifier.id]),
  ...TOWER_VICTORY_RELICS.map((relic) => TOWER_TOKEN_ART[relic.id]),
  TOWER_MAP_ART,
]
assert.equal(new Set(ids).size, 14)
assert.deepEqual(
  ids.slice(0, 13).sort((a, b) => a - b),
  Array.from({ length: 13 }, (_, index) => 284084 + index),
)
assert.equal(TOWER_MAP_ART, 284119)
const stage = readFileSync('components/slime-city-tower.vue', 'utf8')
for (const binding of [
  'TOWER_TOKEN_ART[selectedRelic.id]',
  'TOWER_TOKEN_ART[activeRelic.id]',
  'TOWER_TOKEN_ART[modifier.id]',
  'TOWER_TOKEN_ART[earnedRelic.id]',
  ':image-id="TOWER_MAP_ART"',
])
  assert.ok(stage.includes(binding), binding)
console.log('Tower modifier, relic and map ArtImage binding contract PASS')
