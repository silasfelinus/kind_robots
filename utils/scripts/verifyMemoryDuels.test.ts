/**
 * Memory duels after Briar (Silas, 2026-12-07 PT: worlds three to twelve
 * "should get combat"): which encounters are fought, how hard, what a saved
 * duel restores to, and that every stage gates its encounter hand.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { WEAPONS, createCombat, scout, strike } from '../memoryDungeon/combat'
import {
  duelFaces,
  duelPairs,
  duelTier,
  restoreDuel,
  startDuel,
  type DuelRequest,
} from '../memoryDungeon/duels'
import {
  DUNGEON_WORLD,
  HOSHIMORI_DUEL_SITES,
  isDuelSite,
  roomDuel,
  siteDuel,
} from '../memoryDungeon/duelSites'
import { worldEvent, worldEvents } from '../memoryDungeon/overworldEventCatalog'
import { MEMORY_PROGRESS_KEYS } from '../memoryDungeon/resetProgress'
import { MEMORY_DUNGEON_QUESTS } from '../quests/books/memoryDungeon'
import { realmGallery } from '../memoryDungeon/realmGallery'

const WORLDS = [
  'e03',
  'e04',
  'e05',
  'e06',
  'e07',
  'e08',
  'e09',
  'e10',
  'e11',
  'e12',
]

// 1. Every world from three to twelve has overworld fights, all at real sites.
for (const world of WORLDS) {
  const fights = worldEvents(world).filter((event) =>
    siteDuel(world, event.key),
  )
  assert.ok(fights.length >= 4, `${world} has at least four duel sites`)
  for (const event of fights) {
    const request = siteDuel(world, event.key)!
    assert.equal(request.key, `${world}:${event.key}`)
    assert.equal(request.world, Number(world.slice(1)))
    assert.equal(request.stakes, 'threat')
    assert.equal(request.foe.name, event.title, 'foe names come from the site')
    assert.deepEqual(request.foe.art, [event.sceneArt.path])
  }
}
for (const [world, keys] of Object.entries(HOSHIMORI_DUEL_SITES))
  for (const key of keys)
    assert.ok(
      worldEvent(world, key),
      `${world} ${key} is a real Hoshimori site`,
    )
assert.ok(isDuelSite('e03', '4,5'), 'the Dish Pit beast is fought')
assert.equal(siteDuel('e03', '1,1'), null, 'the opening site is not a fight')
assert.equal(siteDuel('e02', '4,5'), null, 'Briar keeps its own combat rooms')
assert.equal(siteDuel('e03', null), null)

// 2. Dungeon hazard, guardian and climax rooms are fought; others are not.
const room = (kind: 'hazard' | 'guardian' | 'climax' | 'lore') => ({
  id: 'SB-07',
  title: 'Compactor Aisle',
  kind,
})
assert.equal(roomDuel('sublevel', 'Sublevel B', room('lore')), null)
assert.equal(
  roomDuel('sublevel', 'Sublevel B', room('hazard'))!.stakes,
  'threat',
)
assert.equal(
  roomDuel('sublevel', 'Sublevel B', room('guardian'))!.stakes,
  'guardian',
)
assert.equal(
  roomDuel('sublevel', 'Sublevel B', room('climax'))!.stakes,
  'climax',
)
assert.deepEqual(
  roomDuel('furnace', 'The Furnace of Names', room('hazard'), [
    null,
    '/a.webp',
  ])!.foe,
  { name: 'Compactor Aisle', place: 'The Furnace of Names', art: ['/a.webp'] },
)
assert.equal(
  roomDuel('brine-tunnel', 'x', room('hazard'))!.key,
  'brine-tunnel:SB-07',
)
assert.deepEqual(Object.values(DUNGEON_WORLD), [3, 4, 5, 6, 8, 9, 10, 11, 12])

// 3. Difficulty climbs with the world and the stakes.
for (const stakes of ['threat', 'guardian', 'climax'] as const) {
  let previous = 0
  for (let world = 3; world <= 12; world++) {
    const tier = duelTier(world, stakes)
    assert.ok(tier.hp >= previous, `${stakes} foes never weaken deeper in`)
    previous = tier.hp
    assert.ok(tier.rows * tier.cols <= 24, 'boards stay phone-sized')
    assert.ok(
      tier.loadout.includes('twinblade') && tier.loadout.includes('lantern'),
    )
  }
}
for (let world = 3; world <= 12; world++) {
  const threat = duelTier(world, 'threat')
  const guardian = duelTier(world, 'guardian')
  const climax = duelTier(world, 'climax')
  assert.ok(guardian.hp > threat.hp && climax.hp > guardian.hp)
  assert.ok(climax.playerHp > threat.playerHp, 'bigger fights give more health')
}
assert.ok(!duelTier(3, 'threat').loadout.includes('rapier'))
assert.ok(duelTier(12, 'threat').loadout.includes('rapier'))

// 4. Cards are the world's own paintings, seeded, never repeated in a duel.
for (let world = 3; world <= 12; world++) {
  const pairs = duelPairs(world, 'climax')
  const faces = duelFaces(world, 7, pairs)
  assert.equal(faces.length, pairs)
  assert.equal(new Set(faces).size, pairs, `world ${world} faces are distinct`)
  const gallery = new Set(realmGallery(world).map((card) => card.artPath))
  assert.ok(
    faces.every((face) => gallery.has(face)),
    `world ${world} uses its gallery`,
  )
  assert.deepEqual(duelFaces(world, 7, pairs), faces, 'faces are seeded')
}

// 5. A started duel saves and restores exactly; damaged saves are dropped.
const request: DuelRequest = siteDuel('e10', '1,1')!
const duel = startDuel(request, 99)
assert.equal(duel.combat.enemy.name, request.foe.name)
assert.equal(duel.images.length, duelPairs(10, 'threat'))
const pair = duel.combat.cards.findIndex((card) => card.pair === 0)
const mate = duel.combat.cards.findIndex(
  (card, i) => card.pair === 0 && i !== pair,
)
const cell = (i: number) => ({
  row: Math.floor(i / duel.combat.cols),
  col: i % duel.combat.cols,
})
const played = { ...duel, combat: scout(duel.combat, cell(pair), cell(mate)) }
assert.equal(played.combat.enemy.hp, duel.combat.enemy.hp - 2, 'a pair strikes')
const restored = restoreDuel(JSON.parse(JSON.stringify(played)))
assert.ok(restored)
assert.deepEqual(restored.combat.cards, played.combat.cards)
assert.equal(restored.combat.enemy.hp, played.combat.enemy.hp)
assert.deepEqual(restored.images, played.images)
assert.deepEqual(restored.loadout, duelTier(10, 'threat').loadout)
assert.equal(restoreDuel(null), null)
assert.equal(restoreDuel({ ...played, world: 2 }), null, 'Briar is not a duel')
assert.equal(restoreDuel({ ...played, stakes: 'boss' }), null)
assert.equal(restoreDuel({ ...played, images: played.images.slice(1) }), null)
assert.equal(
  restoreDuel({
    ...played,
    combat: createCombat({
      seed: 1,
      rows: 4,
      cols: 4,
      enemy: { name: 'x', hp: 3, attack: 1, every: 3 },
    }),
  }),
  null,
  'a board that does not match the tier is dropped',
)
const struck = strike(duel.combat, 'twinblade', { row: 0, col: 0 }, 0)
assert.notEqual(struck, duel.combat, 'the duel loadout strikes on the board')

// 6. Saves, resets and quests know about duels.
assert.ok(
  MEMORY_PROGRESS_KEYS.includes('memory-dungeon-duels-v1' as never),
  'reset and save export include the duel ledger',
)
const quests = [
  ...MEMORY_DUNGEON_QUESTS.daily,
  ...MEMORY_DUNGEON_QUESTS.weekly,
  ...MEMORY_DUNGEON_QUESTS.evergreen,
]
assert.equal(quests.filter((quest) => quest.metric === 'duel-won').length, 3)

// 7. Every stage after Briar gates its encounter hand behind the duel.
const read = (path: string) => readFileSync(path, 'utf8')
for (const [file, world] of [
  ['earth', 'earth.active'],
  ['sea', 'sea.active'],
  ['hoshimori', "'e07'"],
  ['hoshimori-night', "'e08'"],
  ['briar-collision', "'e09'"],
  ['earth-collision', "'e10'"],
  ['finale-collision', 'world'],
] as const) {
  const source = read(`components/pages/memory-dungeon-${file}.vue`)
  assert.match(
    source,
    new RegExp(
      `<memory-dungeon-duel-gate[^>]*:request="siteDuel\\(${world.replace(/[.()']/g, '\\$&')}, [^"]+\\)"\\s*>\\s*<memory-dungeon-choice-hand`,
    ),
    `${file} wraps its encounter hand in the duel gate`,
  )
}
const sublevel = read('components/pages/memory-dungeon-sublevel.vue')
assert.match(
  sublevel,
  /<memory-dungeon-duel-gate v-if="!sub\.chosen" :request="roomFight">\s*<memory-dungeon-choice-hand/,
)
assert.match(sublevel, /roomDuel\(props\.dungeon, sub\.ui\.title, sub\.room/)
const board = read('components/memory-dungeon/combat-board.vue')
assert.match(board, /source\?: 'briar' \| 'duel'/)
// Silas, 2026-12-08 PT: no web-app chrome. Weapons are painted cards and the
// foe's health and countdown sit on its portrait.
assert.match(board, /\/memory-dungeon\/weapons\/\$\{id\}\.webp/)
for (const id of ['scout', ...Object.keys(WEAPONS)])
  assert.ok(
    existsSync(`public/memory-dungeon/weapons/${id}.webp`),
    `${id} has its painted card`,
  )
const plateMarkup = board.slice(
  board.indexOf('data-testid="memory-combat-enemy-plate"'),
  board.indexOf('md-vitals'),
)
assert.match(plateMarkup, /role="meter"/, 'health sits on the foe portrait')
assert.match(plateMarkup, /md-foe-strike/, 'the countdown sits on the portrait')
assert.ok(
  !/class="btn\b|badge/.test(board),
  'no form-control chrome on the board',
)
const gate = read('components/memory-dungeon/duel-gate.vue')
assert.match(gate, /<memory-dungeon-combat-board source="duel" \/>/)
assert.match(gate, /onMounted\(\(\) => duel\.hydrate\(\)\)/)
assert.ok(!/localStorage/.test(gate), 'the gate leaves storage to the store')

console.log(
  `Memory duels: ${WORLDS.length} worlds of overworld fights, 9 dungeons, tiers, faces, restore and stage gates verified`,
)
