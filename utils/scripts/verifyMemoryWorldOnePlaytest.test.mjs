import assert from 'node:assert/strict'
import {
  flushTimers as flushTab,
  importMemoryWorld,
  installBrowser,
  openPage as openTab,
  seeded,
  settle,
} from './memoryWorldPlaytestKit.mjs'

// Adversarial World One playtest: seeded personas drive the real Pinia Memory
// World store (Briar Marches overworld, its encounters and the 36-room House)
// through every UI-reachable action, interrupt timers, reload the page and
// swap manual checkpoints. Each step must leave a legal next action, finite
// resources, and a saved game that restores to the same expedition.
const M = await importMemoryWorld([
  "export { createPinia, setActivePinia } from 'pinia'",
  "export { useMemoryWorldStore } from '@/stores/memoryWorldStore'",
  "export { BRIAR_SITES, BRIAR_DUNGEON, BRIAR_GATE, briarConnected, restoreBriarSave } from '@/utils/memoryDungeonWorld'",
  "export { BRIAR_SCENES, canChooseBriarScene } from '@/utils/memoryDungeon/scenes'",
  "export { BRIAR_CROSS_MAP_PUZZLES, BRIAR_REVEAL_WAVES } from '@/utils/memoryDungeonWaves'",
  "export { HOUSE_ROOMS, restoreHouseProgress } from '@/utils/memoryDungeon/house'",
  "export { COMBAT_ROOMS } from '@/utils/memoryDungeon/rooms'",
  "export { WEAPONS } from '@/utils/memoryDungeon/combat'",
  "export { MINEFIELD_SITE } from '@/utils/memoryDungeon/minefieldRun'",
])

// Browser globals the store owns: timers are queued so a persona can reload
// mid-animation, and storage survives reloads like a real tab.
const tab = installBrowser()
const flushTimers = () => flushTab(tab)
const openPage = () => openTab(M, tab)

/** Durable progress a reload or checkpoint must not lose or invent. */
function durable(save) {
  const house = save.house
  return {
    room: save.room === 'memory' ? 'memory' : save.room,
    roomId: save.roomId,
    player: save.player,
    waveIndex: save.waveIndex,
    revealed: [...save.revealed].sort(),
    visited: [...save.visited].sort(),
    sceneChoices: { ...save.sceneChoices },
    lanterns: save.lanterns,
    wildflowers: save.wildflowers,
    relics: [...save.relics].sort(),
    chestClaims: [...save.chestClaims].sort(),
    completedEncounters: [...save.completedEncounters].sort(),
    puzzleSolved: save.puzzleSolved,
    gateOpened: save.gateOpened,
    house: house && {
      current: house.current,
      visited: [...house.visited].sort(),
      decisions: { ...house.decisions },
      ending: house.ending,
      endingLens: house.endingLens,
      wardenPassed: house.wardenPassed,
      chimeClaimed: house.chimeClaimed,
    },
  }
}

const SPECIAL = {
  dungeon: M.BRIAR_DUNGEON,
  sprite: '5,5',
  patrol: '7,3',
}

/** Every action a player could take from the current screen. */
function legalActions(world, persona) {
  const s = world.state
  const actions = []
  if (s.room === 'map') {
    if (s.wavePhase === 'matching') {
      if (world.turnLocked || world.loading) return actions
      if (!s.mapCards.length)
        return [{ name: 'retry-deck', run: () => world.prepareWave() }]
      const open = s.mapCards.filter((card) => !card.matched && !card.flipped)
      const first = s.mapCards.find((card) => card.flipped && !card.matched)
      if (persona.memory && first) {
        const partner = open.find((card) => card.pairId === first.pairId)
        if (partner)
          return [
            { name: 'map-pair', run: () => world.pickMapCard(partner.tile) },
          ]
      }
      for (const card of open)
        actions.push({
          name: 'map-card',
          run: () => world.pickMapCard(card.tile),
        })
      return actions
    }
    for (const key of s.revealed)
      if (key !== s.player && M.briarConnected(s.player, key, s.revealed))
        actions.push({ name: 'walk', key, run: () => world.walk(key) })
    const scene = M.BRIAR_SCENES[s.player]
    if (scene && s.visited.includes(s.player) && !s.sceneChoices[s.player])
      for (const choice of scene.choices)
        if (M.canChooseBriarScene(choice, s))
          actions.push({
            name: 'scene',
            run: () => world.chooseScene(choice.id),
          })
    const site = M.BRIAR_SITES[s.player]
    if (site?.kind === 'chest' && !s.chestClaims.includes(s.player))
      actions.push({ name: 'chest', run: () => world.claimChest() })
    if (s.player === '4,2' && s.wildflowers > 0)
      actions.push({ name: 'buy', run: () => world.buyLantern() })
    if (s.player === '2,7' && !s.puzzleSolved)
      for (const rune of ['leaf', 'sun'])
        actions.push({ name: 'rune', run: () => world.enterRune(rune) })
    for (const [kind, key] of Object.entries(SPECIAL))
      if (
        s.player === key &&
        (kind === 'dungeon' || !s.completedEncounters.includes(key))
      )
        actions.push({ name: kind, run: () => world.startEncounter(kind) })
    if (s.player === M.BRIAR_GATE && s.relics.includes('bramble-chime'))
      actions.push({ name: 'gate', run: () => world.openGate() })
    if (s.waveIndex < M.BRIAR_REVEAL_WAVES.length - 1)
      actions.push({ name: 'next-wave', run: () => world.nextWave() })
    if (s.waveIndex === 3)
      for (const key of Object.keys(M.BRIAR_CROSS_MAP_PUZZLES))
        actions.push({
          name: 'sigil',
          key,
          run: () => {
            world.examineCrossMapSigil(key)
            const sigilScene = M.BRIAR_SCENES[key]
            if (sigilScene && !world.state.sceneChoices[key])
              world.chooseScene(sigilScene.choices[0].id)
          },
        })
    return actions
  }
  if (s.room === 'house') {
    for (const door of world.houseAvailableDoors)
      actions.push({
        name: 'door',
        key: door,
        run: () => world.houseMove(door),
      })
    const room = M.HOUSE_ROOMS[s.house.current]
    if (!s.house.decisions[s.house.current])
      for (const choice of room.choices)
        if (world.canChooseHouse(choice.id))
          actions.push({
            name: 'house-choice',
            key: s.house.current + ':' + choice.id,
            run: () => world.chooseHouse(choice.id),
          })
    if (world.houseMayExit)
      actions.push({ name: 'exit-house', run: () => world.exitHouse() })
    return actions
  }
  if (s.room === 'memory') {
    if (world.turnLocked || world.loading) return actions
    if (world.roomComplete)
      return [{ name: 'finish', run: () => world.finishRoom() }]
    actions.push({ name: 'leave', run: () => world.leaveRoom() })
    const combat = s.combat
    if (combat) {
      const cards = combat.state.cards
      const cols = combat.state.cols
      const cell = (i) => ({ row: Math.floor(i / cols), col: i % cols })
      const live = cards
        .map((card, i) => ({ card, i }))
        .filter(({ card }) => card.pair !== null && !card.matched)
      if (persona.memory) {
        const pick = world.combatPick
        const first = pick === null ? live[0] : live.find(({ i }) => i === pick)
        const partner = live.find(
          ({ card, i }) => i !== first?.i && card.pair === first?.card.pair,
        )
        if (first && partner)
          return [
            {
              name: 'scout-pair',
              run: () => {
                if (world.combatPick === null) world.combatScout(cell(first.i))
                world.combatScout(cell(partner.i))
              },
            },
          ]
      }
      for (const { i } of live)
        actions.push({ name: 'scout', run: () => world.combatScout(cell(i)) })
      for (const weapon of M.COMBAT_ROOMS[s.roomId].loadout)
        actions.push({
          name: 'strike',
          run: () =>
            world.combatStrike(
              weapon,
              { row: 1, col: 1 },
              M.WEAPONS[weapon].rotations[0],
            ),
        })
      return actions
    }
    const open = s.cards.filter((card) => !card.matched && !card.flipped)
    const firstCard = s.cards.find((card) => card.flipped && !card.matched)
    if (persona.memory && firstCard) {
      const partner = open.find((card) => card.pairId === firstCard.pairId)
      if (partner)
        return [{ name: 'card-pair', run: () => world.pickCard(partner.id) }]
    }
    for (const card of open)
      actions.push({ name: 'card', run: () => world.pickCard(card.id) })
    if (s.lanterns > 0)
      actions.push({ name: 'peek', run: () => world.peekPair() })
    return actions
  }
  return actions
}

function invariants(world, label) {
  const s = world.state
  for (const field of ['lanterns', 'wildflowers', 'attempts'])
    assert.ok(
      Number.isSafeInteger(s[field]) && s[field] >= 0,
      `${label}: ${field} must stay a non-negative integer (got ${s[field]})`,
    )
  assert.ok(
    Number.isSafeInteger(s.hearts) && s.hearts >= 1 && s.hearts <= 3,
    `${label}: hearts must stay within 1..3 (got ${s.hearts})`,
  )
  assert.ok(
    s.revealed.includes(s.player) ||
      s.revealed.length === 0 ||
      s.player === '2,4',
    `${label}: player stands on revealed ground`,
  )
  if (s.house) {
    assert.ok(
      s.house.visited.includes(s.house.current),
      `${label}: House room is in its visit log`,
    )
    const restored = M.restoreHouseProgress(JSON.parse(JSON.stringify(s.house)))
    assert.deepEqual(
      durable({ ...s, house: restored }).house,
      durable(s).house,
      `${label}: House progress must survive its own save restoration`,
    )
  }
  const briar = M.restoreBriarSave(JSON.parse(JSON.stringify(s)))
  const a = durable(briar)
  const b = durable(s)
  delete a.room
  delete b.room
  delete a.roomId
  delete b.roomId
  assert.deepEqual(
    a,
    b,
    `${label}: Briar progress must survive its own save restoration`,
  )
}

// Regression pinned by this battery: the four cross-world seals are never
// revealed or walked onto, yet after the fourth round their scenes are answered
// from the sigil inspector. Those answers used to vanish on the next reload.
{
  const sealSave = {
    ...JSON.parse(JSON.stringify(M.restoreBriarSave(null))),
    waveIndex: 3,
    wavePhase: 'exploring',
    revealed: ['2,4'],
    visited: ['2,4'],
    sceneChoices: { '1,1': 'trace', '8,8': 'invented', '3,3': 'trace' },
  }
  const sealKeys = Object.keys(M.BRIAR_CROSS_MAP_PUZZLES)
  const sealAnswers = Object.fromEntries(
    sealKeys.map((key) => [key, M.BRIAR_SCENES[key].choices[1].id]),
  )
  assert.deepEqual(
    M.restoreBriarSave({ ...sealSave, sceneChoices: sealAnswers }).sceneChoices,
    sealAnswers,
    'all four inspected seal answers survive a reload',
  )
  assert.deepEqual(
    M.restoreBriarSave(sealSave).sceneChoices,
    { '1,1': 'trace' },
    'invented seal answers and unvisited ordinary sites stay rejected',
  )
  for (const early of [
    { waveIndex: 2, wavePhase: 'exploring' },
    { waveIndex: 3, wavePhase: 'matching' },
  ])
    assert.deepEqual(
      M.restoreBriarSave({ ...sealSave, ...early }).sceneChoices,
      {},
      'seal answers cannot be forged before the sigils are inspectable',
    )
}

// Exhaustive pacing witness, independent of the randomized personas below.
// Solve all four matching waves, physically visit the sixty terrain squares,
// inspect the four reserved seals, then traverse every authored House room.
// Use only the real store's public gameplay actions.
{
  tab.storage.clear()
  Math.random = seeded(51051)
  let world = await openPage()
  const auto = new Map()
  for (let wave = 0; wave < M.BRIAR_REVEAL_WAVES.length; wave++) {
    if (wave > 0) await world.nextWave()
    await world.prepareWave()
    await settle()
    for (let guard = 0; world.state.wavePhase === 'matching'; guard++) {
      assert.ok(guard < 10, 'every wave needs at most nine matched pairs')
      const first = world.state.mapCards.find((card) => !card.matched)
      assert.ok(first)
      const second = world.state.mapCards.find(
        (card) =>
          !card.matched && card.id !== first.id && card.pairId === first.pairId,
      )
      assert.ok(second)
      world.pickMapCard(first.tile)
      await settle()
      world.pickMapCard(second.tile)
      await flushTimers()
    }
    for (const key of world.state.revealed) {
      if (!M.briarConnected(world.state.player, key, world.state.revealed))
        continue
      const previously = world.state.sceneChoices[key]
      world.walk(key)
      assert.equal(world.state.player, key)
      const scene = M.BRIAR_SCENES[key]
      if (scene?.autoChoiceId && !previously) {
        assert.equal(world.state.sceneChoices[key], scene.autoChoiceId)
        auto.set(key, scene.autoChoiceId)
      }
      if (
        M.BRIAR_SITES[key]?.kind === 'chest' &&
        !world.state.chestClaims.includes(key)
      ) {
        const before = world.state.lanterns + world.state.wildflowers
        world.claimChest()
        const earned = world.state.lanterns + world.state.wildflowers
        assert.ok(earned > before)
        world.claimChest()
        assert.equal(world.state.lanterns + world.state.wildflowers, earned)
      }
      if (key === '2,7' && !world.state.puzzleSolved) {
        world.enterRune('sun')
        assert.equal(world.state.puzzleSolved, false)
        world.enterRune('leaf')
        world.enterRune('leaf')
        world.enterRune('sun')
        assert.equal(world.state.puzzleSolved, true)
        const earned = world.state.wildflowers
        world.enterRune('leaf')
        world.enterRune('leaf')
        world.enterRune('sun')
        assert.equal(world.state.wildflowers, earned)
      }
    }
  }
  assert.equal(new Set(world.state.visited).size, 60)
  assert.equal(Object.keys(M.BRIAR_SITES).length, 64)
  for (const key of Object.keys(M.BRIAR_CROSS_MAP_PUZZLES)) {
    world.examineCrossMapSigil(key)
    world.chooseScene(M.BRIAR_SCENES[key].choices[0].id)
    assert.equal(
      world.state.sceneChoices[key],
      M.BRIAR_SCENES[key].choices[0].id,
    )
  }
  for (const [key, id] of [
    ['2,7', 'rehearse'],
    ['4,1', 'study'],
    ['6,1', 'mark'],
    ['3,6', 'read'],
    ['7,6', 'inspect'],
  ])
    assert.equal(auto.get(key), id, key + ': instant discovery')
  assert.equal(world.state.chestClaims.length, 2)
  assert.equal(world.state.puzzleSolved, true)
  invariants(world, 'full Briar route')
  const beforeHouse = durable(world.state)
  world = await openPage()
  assert.deepEqual(durable(world.state), beforeHouse)
  world.walk(M.BRIAR_DUNGEON)
  await world.startEncounter('dungeon')
  assert.equal(world.state.room, 'house')

  function move(id) {
    assert.ok(
      world.houseAvailableDoors.includes(id),
      world.state.house.current + ' -> ' + id,
    )
    world.houseMove(id)
    assert.equal(world.state.house.current, id)
  }
  async function decide(id) {
    assert.ok(world.canChooseHouse(id), world.state.house.current + ':' + id)
    await world.chooseHouse(id)
    assert.equal(world.state.house.decisions[world.state.house.current], id)
  }
  move('HD-02')
  assert.equal(world.state.house.decisions['HD-02'], 'weather')
  move('HD-03')
  await decide('route')
  move('HD-04')
  const lanterns = world.state.lanterns
  await decide('share')
  assert.equal(world.state.lanterns, lanterns + 1)
  await world.chooseHouse('share')
  assert.equal(world.state.lanterns, lanterns + 1)
  move('HD-05')
  move('HD-06')
  await decide('route')
  assert.ok(!world.houseAvailableDoors.includes('HD-18'))
  move('HD-01')
  move('HD-07')
  assert.equal(world.state.house.decisions['HD-07'], 'count')
  move('HD-08')
  move('HD-09')
  await decide('parley')
  move('HD-10')
  await decide('manifest')
  assert.ok(world.houseAvailableDoors.includes('HD-25'))
  move('HD-11')
  move('HD-12')
  await decide('map')
  assert.ok(!world.houseAvailableDoors.includes('HD-24'))
  move('HD-13')
  move('HD-14')
  const flowers = world.state.wildflowers
  await decide('witness')
  assert.equal(world.state.wildflowers, flowers + 1)
  move('HD-15')
  move('HD-16')
  await decide('return-name')
  move('HD-17')
  move('HD-18')
  await decide('rest')
  move('HD-06')
  move('HD-18')
  move('HD-19')
  await decide('geometry')
  move('HD-20')
  move('HD-21')
  assert.equal(world.state.house.decisions['HD-21'], 'archive')
  move('HD-22')
  move('HD-23')
  await decide('boots')
  move('HD-24')
  move('HD-12')
  move('HD-24')
  invariants(world, 'earned shortcut round trip')
  const shortcutSave = durable(world.state)
  world = await openPage()
  assert.deepEqual(durable(world.state), shortcutSave)
  assert.ok(world.houseAvailableDoors.includes('HD-12'))
  move('HD-12')
  move('HD-11')
  move('HD-10')
  move('HD-25')
  move('HD-26')
  // Do not take the testimony shortcut until the Warden's passage is earned.
  move('HD-27')
  await decide('keep')
  move('HD-28')
  await decide('cooperate')
  move('HD-29')
  move('HD-30')
  await decide('rest')
  move('HD-31')
  await decide('mark')
  move('HD-32')
  assert.ok(!world.houseAvailableDoors.includes('HD-33'))
  await decide('petition')
  move('HD-33')
  move('HD-34')
  move('HD-35')
  assert.ok(!world.houseAvailableDoors.includes('HD-36'))
  await decide('renew')
  move('HD-36')
  assert.equal(new Set(world.state.house.visited).size, 36)
  await decide('carry')
  assert.equal(world.state.room, 'map')
  assert.ok(world.state.relics.includes('bramble-chime'))
  world.walk(M.BRIAR_GATE)
  world.openGate()
  assert.equal(world.state.gateOpened, true)
  invariants(world, 'full 36-room House route')
  console.log(
    'Briar pacing: 60 visited tiles, 4 seals, 36 House rooms, ' +
      auto.size +
      ' automatic discoveries, both caches, rune, earned shortcuts, gate',
  )
}

const PERSONAS = [
  {
    name: 'completionist',
    memory: true,
    steps: 2500,
    prefer: [
      'scene',
      'house-choice',
      'chest',
      'rune',
      'sprite',
      'patrol',
      'dungeon',
      'finish',
      'door',
      'walk',
      'next-wave',
      'exit-house',
      'gate',
    ],
    reload: 0.03,
  },
  {
    name: 'speedrunner',
    memory: true,
    steps: 6000,
    mustFinish: true,
    prefer: [
      'gate',
      'finish',
      'house-choice',
      'door',
      'dungeon',
      'next-wave',
      'walk',
    ],
    reload: 0.01,
  },
  {
    name: 'chaotic masher',
    memory: false,
    steps: 1500,
    prefer: [],
    reload: 0.08,
  },
  {
    name: 'interrupted saver',
    memory: true,
    steps: 1500,
    prefer: [],
    reload: 0.2,
    checkpoints: true,
  },
  {
    name: 'forgetful fighter',
    memory: false,
    steps: 2500,
    prefer: ['sprite', 'patrol', 'dungeon', 'house-choice', 'finish'],
    reload: 0.05,
  },
]
const SEEDS = Number(process.env.MEMORY_PLAYTEST_SEEDS || 4)

const findings = []
const summaries = []
for (const persona of PERSONAS)
  for (let seed = 1; seed <= SEEDS; seed++) {
    tab.storage.clear()
    const random = seeded(seed * 7919 + persona.name.length)
    Math.random = random
    let world = await openPage()
    const label = () => `${persona.name}#${seed}`
    let steps = 0
    let reloads = 0
    try {
      for (; steps < persona.steps && !world.state.gateOpened; steps++) {
        await settle()
        let actions = legalActions(world, persona)
        if (!actions.length) {
          await flushTimers()
          actions = legalActions(world, persona)
        }
        assert.ok(
          actions.length,
          `${label()} step ${steps}: no legal action in ${world.state.room} (${world.state.status})`,
        )
        const preferred = persona.prefer
          .map((name) => actions.filter((action) => action.name === name))
          .find((list) => list.length)
        const pool = preferred && random() < 0.75 ? preferred : actions
        const action = pool[Math.floor(random() * pool.length)]
        await action.run()
        await settle()
        if (random() < 0.85) await flushTimers()
        invariants(world, `${label()} step ${steps} after ${action.name}`)
        if (random() < persona.reload) {
          const settled = tab.pendingTimers.length === 0
          const before = durable(world.state)
          world = await openPage()
          reloads++
          const after = durable(world.state)
          if (settled)
            assert.deepEqual(
              after,
              before,
              `${label()} step ${steps}: reload changed durable progress after ${action.name}`,
            )
          else {
            // Interrupted animation: a paid pair may settle on reload, but
            // nothing earned may vanish and no resource may be refunded.
            for (const key of before.revealed)
              assert.ok(
                after.revealed.includes(key),
                `${label()} step ${steps}: interrupted reload lost revealed ${key}`,
              )
            for (const field of [
              'player',
              'sceneChoices',
              'lanterns',
              'wildflowers',
              'relics',
              'chestClaims',
              'gateOpened',
            ])
              assert.deepEqual(
                after[field],
                before[field],
                `${label()} step ${steps}: interrupted reload changed ${field} after ${action.name}`,
              )
            if (before.house)
              assert.deepEqual(
                after.house,
                before.house,
                `${label()} step ${steps}: interrupted reload changed House after ${action.name}`,
              )
          }
        }
        if (persona.checkpoints && random() < 0.05) {
          await flushTimers()
          assert.equal(world.saveCheckpoint(0, true), true)
          const saved = durable(world.state)
          await action.run()
          await flushTimers()
          assert.equal(world.loadCheckpoint(0), true)
          await settle()
          assert.deepEqual(
            durable(world.state),
            saved,
            `${label()} step ${steps}: checkpoint restore changed durable progress`,
          )
        }
      }
      if (persona.mustFinish)
        assert.ok(
          world.state.gateOpened,
          `${label()}: a goal-directed player must open the World One gate`,
        )
      summaries.push({
        persona: persona.name,
        seed,
        steps,
        reloads,
        gate: world.state.gateOpened,
        ending: world.state.house?.ending ?? null,
      })
    } catch (error) {
      findings.push(error.message.split('\n')[0])
    }
  }

assert.deepEqual(findings, [], 'adversarial World One playtest findings')
const endings = new Set(summaries.map((run) => run.ending).filter(Boolean))
assert.deepEqual(
  [...endings].sort(),
  ['break', 'release', 'renew'],
  'seeded players reach all three Hearth endings',
)
console.log(
  `Memory Dungeon World One adversarial playtest: ${summaries.length} seeded runs, ` +
    `${summaries.reduce((total, run) => total + run.steps, 0)} actions, ` +
    `${summaries.reduce((total, run) => total + run.reloads, 0)} reloads, ` +
    `${summaries.filter((run) => run.gate).length} gate openings, endings ${[...endings].sort().join('/')}; 0 softlocks or save drifts`,
)
