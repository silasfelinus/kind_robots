// Memory Dungeon run profile (Silas, 2026-12-08 PT): difficulty and character
// creation ("sure on both"), companions level up ("yes") and New Game+ ("yes,
// new game +"). Fights are tuned in one place, saved fights carry their tuning
// so a later settings change never breaks a reload, and the profile survives
// bad storage.
import assert from 'node:assert/strict'
import {
  COMPANION_LEVEL_XP,
  COMPANION_MAX_LEVEL,
  MEMORY_DIFFICULTIES,
  MEMORY_KEEPSAKES,
  NEUTRAL_TUNING,
  companionLevel,
  companionXpToNext,
  keepsakeSlots,
  newProfile,
  profileTuning,
  restoreProfile,
  restoreTuning,
  tuneFight,
  type CombatTuning,
} from '../memoryDungeon/profile'
import {
  COMBAT_ROOMS,
  restoreBriarCombat,
  startCombatRoom,
} from '../memoryDungeon/rooms'
import {
  restoreDuel,
  startDuel,
  type DuelRequest,
} from '../memoryDungeon/duels'
import { restoreCombat, scout, type Cell } from '../memoryDungeon/combat'
import {
  MEMORY_NEW_GAME_PLUS_CLEARS,
  MEMORY_NEW_GAME_PLUS_KEEPS,
  MEMORY_PROGRESS_KEYS,
  clearForNewGamePlus,
} from '../memoryDungeon/resetProgress'
import { MEMORY_HUD_ICONS, memoryHudIconPath } from '../memoryDungeon/hudIcons'
import {
  TRAVEL_DOORS,
  travelDoorArt,
  type TravelDoorId,
} from '../memoryDungeon/worldTravel'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..', '..')

// 1. The neutral tuning is the game as written.
const room = COMBAT_ROOMS['vault-2']
const neutral = tuneFight(room, NEUTRAL_TUNING)
assert.deepEqual(neutral.enemy, room.enemy)
assert.equal(neutral.playerHp, room.playerHp)
assert.equal(neutral.focus, room.focus)
assert.equal(neutral.guard, 0)

// 2. Each setting moves the numbers the way its card says.
const gentle = tuneFight(room, { ...NEUTRAL_TUNING, difficulty: 'gentle' })
assert.ok(gentle.enemy.hp < room.enemy.hp, 'Lantern Path lowers foe health')
const cruel = tuneFight(room, { ...NEUTRAL_TUNING, difficulty: 'cruel' })
assert.ok(cruel.enemy.hp > room.enemy.hp, 'Red Moon raises foe health')
const kit = tuneFight(room, {
  ...NEUTRAL_TUNING,
  keepsakes: ['notebook', 'cardigan', 'thermos'],
})
assert.equal(kit.focus, room.focus + 1, 'notebook: +1 focus')
assert.equal(kit.playerHp, room.playerHp + 1, 'thermos: +1 health')
assert.equal(kit.guard, 1, 'cardigan: 1 guard')
const ally5 = tuneFight(room, { ...NEUTRAL_TUNING, companionLevel: 5 })
assert.equal(ally5.playerHp, room.playerHp + 2)
assert.equal(ally5.focus, room.focus + 1)
assert.equal(ally5.guard, 1)
const both = tuneFight(room, {
  ...NEUTRAL_TUNING,
  keepsakes: ['cardigan'],
  companionLevel: 5,
})
assert.equal(both.guard, 1, 'guard never banks above one')

// 3. Companion levels: thresholds, the cap and the bar to the next level.
assert.equal(companionLevel(0), 1)
assert.equal(companionLevel(COMPANION_LEVEL_XP[1]), 2)
assert.equal(companionLevel(COMPANION_LEVEL_XP[1] - 1), 1)
assert.equal(companionLevel(999), COMPANION_MAX_LEVEL)
assert.deepEqual(companionXpToNext(0), { into: 0, span: COMPANION_LEVEL_XP[1] })
assert.equal(companionXpToNext(999), null)

// 4. Keepsake slots: one, plus one per New Game+ cycle, capped at all three.
assert.equal(keepsakeSlots(0), 1)
assert.equal(keepsakeSlots(1), 2)
assert.equal(keepsakeSlots(9), Object.keys(MEMORY_KEEPSAKES).length)

// 5. Profiles restore defensively and keep only what the cycle allows.
assert.deepEqual(restoreProfile(null), newProfile())
assert.deepEqual(restoreProfile({ version: 2 }), newProfile())
const restored = restoreProfile({
  version: 1,
  created: true,
  difficulty: 'nightmare',
  keepsakes: ['notebook', 'thermos', 'teleporter'],
  cycle: 0,
  companions: { pip: 7, knight: -3, ghost: 9, vesper: 2.5 },
})
assert.equal(restored.difficulty, 'fair', 'unknown difficulty falls back')
assert.deepEqual(restored.keepsakes, ['notebook'], 'one keepsake at cycle 0')
assert.deepEqual(restored.companions, { pip: 7 })
assert.equal(restored.created, true)
const tuned = profileTuning({ ...restored, difficulty: 'cruel' }, 'pip')
assert.deepEqual(tuned, {
  difficulty: 'cruel',
  keepsakes: ['notebook'],
  companionLevel: companionLevel(7),
})
assert.equal(profileTuning(restored, null).companionLevel, 1)

// 6. Tuning validation.
assert.deepEqual(restoreTuning(undefined), NEUTRAL_TUNING)
assert.equal(
  restoreTuning({ difficulty: 'cruel', keepsakes: ['x'], companionLevel: 1 }),
  null,
)
assert.equal(
  restoreTuning({ difficulty: 'cruel', keepsakes: [], companionLevel: 6 }),
  null,
)
assert.equal(
  restoreTuning({
    difficulty: 'fair',
    keepsakes: ['notebook', 'notebook'],
    companionLevel: 1,
  }),
  null,
)

// 7. A tuned Briar fight survives JSON, keeps its tuning, and is rejected when
// its numbers or its tuning are forged.
const images = Array.from({ length: 12 }, (_, i) => `/a/${i}.webp`)
const heavy: CombatTuning = {
  difficulty: 'cruel',
  keepsakes: ['cardigan', 'notebook'],
  companionLevel: 4,
}
const fight = startCombatRoom('vault-2', 41, images, heavy)
assert.equal(fight.state.guard, 1)
assert.equal(fight.state.history?.initialGuard, 1)
const pair = fight.state.cards.findIndex((c) => c.pair !== null)
const cellOf = (i: number): Cell => ({
  row: Math.floor(i / fight.state.cols),
  col: i % fight.state.cols,
})
const mate = fight.state.cards.findIndex(
  (c, i) => i !== pair && c.pair === fight.state.cards[pair]!.pair,
)
const played = {
  ...fight,
  state: scout(fight.state, cellOf(pair), cellOf(mate)),
}
const json = JSON.parse(JSON.stringify(played))
const back = restoreBriarCombat(json, 'vault-2')
assert.ok(back, 'a tuned fight reloads')
assert.deepEqual(back!.tuning, heavy)
assert.equal(back!.state.guard, played.state.guard)
assert.equal(
  restoreBriarCombat({ ...json, tuning: undefined }, 'vault-2'),
  null,
  'a tuned fight cannot pass as untuned',
)
assert.equal(
  restoreBriarCombat(
    { ...json, tuning: { ...heavy, difficulty: 'gentle' } },
    'vault-2',
  ),
  null,
  'a forged difficulty is refused',
)
const plain = startCombatRoom('vault-2', 41, images)
assert.equal(plain.tuning, undefined, 'neutral fights save as before')
assert.ok(restoreBriarCombat(JSON.parse(JSON.stringify(plain)), 'vault-2'))
// Initial guard is replayed, and forging it is refused.
const forgedGuard = JSON.parse(JSON.stringify(plain))
forgedGuard.state.history.initialGuard = 1
forgedGuard.state.guard = 1
assert.equal(restoreCombat(forgedGuard.state)?.guard, 1)
assert.equal(restoreBriarCombat(forgedGuard, 'vault-2'), null)

// 8. Duels carry their tuning through a reload.
const request: DuelRequest = {
  key: 'test-duel',
  world: 7,
  stakes: 'guardian',
  foe: { name: 'Test Foe', place: 'Nowhere', art: [] },
}
const duel = startDuel(request, 99, heavy)
const duelBack = restoreDuel(JSON.parse(JSON.stringify(duel)))
assert.ok(duelBack)
assert.deepEqual(duelBack!.tuning, heavy)
assert.equal(duelBack!.combat.guard, 1)
assert.equal(restoreDuel({ ...duel, tuning: { difficulty: 'odd' } }), null)

// 9. The profile key is wiped by a full reset; New Game+ keeps it (see the
// store), and every setting and keepsake has its painting on disk.
assert.ok(MEMORY_PROGRESS_KEYS.includes('memory-dungeon-profile-v1'))
for (const entry of [
  ...Object.values(MEMORY_DIFFICULTIES),
  ...Object.values(MEMORY_KEEPSAKES),
])
  assert.ok(
    existsSync(join(root, 'public', entry.art)),
    `${entry.title} needs its painting at public${entry.art}`,
  )
const store = readFileSync(join(root, 'stores/memoryProfileStore.ts'), 'utf8')
assert.match(store, /beginNewGamePlus/)
for (const id of ['pip', 'knight', 'vesper', 'scylla', 'char', 'oren'])
  assert.ok(
    existsSync(join(root, 'public/memory-dungeon/companions', `${id}.webp`)),
    `companion ${id} needs a painted portrait`,
  )
assert.ok(existsSync(join(root, 'public/memory-dungeon/newgame-plus.webp')))

// 10. New Game+ keeps the earned and the collected, clears the run.
for (const kept of [
  'memoryDungeonEarnedEndingsV1',
  'memoryDungeonFinishedRunsV1',
  'memory-dungeon-profile-v1',
  'memoryDungeonRealmGalleryUnlocksV1',
] as const)
  assert.ok(MEMORY_NEW_GAME_PLUS_KEEPS.includes(kept), `NG+ keeps ${kept}`)
for (const cleared of [
  'memoryDungeonBriarCampV1',
  'memoryDungeonRealityV1',
  'memory-dungeon-duels-v1',
] as const)
  assert.ok(
    MEMORY_NEW_GAME_PLUS_CLEARS.includes(cleared),
    `NG+ clears ${cleared}`,
  )
const fake = new Map<string, string>(
  MEMORY_PROGRESS_KEYS.map((key) => [key, '{}']),
)
const fakeStorage = {
  getItem: (k: string) => fake.get(k) ?? null,
  setItem: (k: string, v: string) => void fake.set(k, v),
  removeItem: (k: string) => void fake.delete(k),
}
assert.equal(clearForNewGamePlus(fakeStorage), 'reset')
assert.deepEqual(
  [...fake.keys()].sort(),
  [...MEMORY_NEW_GAME_PLUS_KEEPS].sort(),
)
const launcher = readFileSync(
  join(root, 'components/pages/memory-dungeon-launcher.vue'),
  'utf8',
)
assert.match(
  launcher,
  /<memory-dungeon-new-game-plus v-if="world\.endingGallery\.length"/,
)
assert.match(launcher, /if \(!profile\.profile\.created\)/)
const finale = readFileSync(
  join(root, 'components/pages/memory-dungeon-finale-collision.vue'),
  'utf8',
)
assert.match(
  finale,
  /<memory-dungeon-new-game-plus/,
  'the ending offers New Game+',
)

// 11. Painted HUD icons: every icon has its painting, and play surfaces use
// them instead of the old emoji (Silas, 2026-12-08 PT: "absolutely").
for (const name of MEMORY_HUD_ICONS)
  assert.ok(
    existsSync(join(root, 'public', memoryHudIconPath(name))),
    `HUD icon ${name} needs its painting`,
  )
const surfaces: Record<string, RegExp> = {
  'components/memory-dungeon/combat-board.vue': /[❤⛨⏳]|⚔ \{\{|>✦\{\{/u,
  'components/pages/memory-dungeon-overworld.vue': /[🌼🏮🔔🧭🍃]|❤️|☀️/u,
  'components/pages/memory-dungeon-sublevel.vue': /🔦/u,
  'components/memory-dungeon/minefield-stage.vue': />♥ |>⚒ /u,
}
for (const [file, emoji] of Object.entries(surfaces))
  assert.doesNotMatch(
    readFileSync(join(root, file), 'utf8'),
    emoji,
    `${file} draws painted icons, not emoji`,
  )

// 12. World travel: one Travel button opens a sheet of painted doors, each
// door's painting is a real gallery card, and the header keeps no row of
// world buttons for phones to scroll sideways through.
for (const id of Object.keys(TRAVEL_DOORS) as TravelDoorId[])
  assert.ok(travelDoorArt(id), `${id} door has a gallery painting`)
const overworld = readFileSync(
  join(root, 'components/pages/memory-dungeon-overworld.vue'),
  'utf8',
)
const header = overworld.slice(
  overworld.indexOf('<header-page-bar'),
  overworld.indexOf('</header-page-bar>'),
)
assert.match(header, /data-testid="memory-world-travel-open"/)
assert.doesNotMatch(header, /memory-enter-/, 'no world buttons in the header')
assert.equal(
  (overworld.match(/<memory-dungeon-travel-door/g) ?? []).length,
  Object.keys(TRAVEL_DOORS).length,
)

// 13. Companion levels show on painted portraits in the party screen and
// beside Rowan's vitals in a fight.
assert.match(overworld, /<memory-dungeon-companion-roster/)
const board = readFileSync(
  join(root, 'components/memory-dungeon/combat-board.vue'),
  'utf8',
)
assert.match(board, /data-testid="memory-combat-ally"/)
for (const file of [
  'components/memory-dungeon/companion-roster.vue',
  'components/memory-dungeon/character-creation.vue',
  'components/memory-dungeon/painted-pick.vue',
  'components/memory-dungeon/travel-door.vue',
  'components/memory-dungeon/new-game-plus.vue',
])
  assert.doesNotMatch(
    readFileSync(join(root, file), 'utf8'),
    /class="[^"]*\b(btn|badge)\b/,
    `${file} is game art, not web-app chrome`,
  )

console.log(
  'Memory playtest answers: tuning, keepsakes, companion levels, New Game+, painted HUD and world travel verified',
)
