import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TEAMS } from '../slimeCity/prototypes'
import { ALLIANCE_DECK_SIZE, allianceStarter } from '../slimeCity/alliance'
import {
  TOWER_FLOORS,
  TOWER_MODIFIERS,
  rollTowerModifiers,
  towerEchoes,
  towerEnemyLevelTwo,
  type TowerModifierEffects,
  TOWER_VICTORY_RELICS,
  awardTowerVictory,
  towerLevelTwoCards,
  removeTowerCards,
  chooseTowerRoute,
  towerEncounterChoices,
  resolveTowerEncounter,
  towerIsFight,
  towerMap,
  claimTowerSpoil,
  freshTower,
  leaveEmptyTower,
  resolveTowerBattle,
  startTower,
  towerBosses,
  towerOpeningHand,
  towerModifiers,
  towerDraftCards,
  resolveTowerDraft,
  validTowerDeck,
  TOWER_MIN_DECK,
  TOWER_MAX_DECK,
  towerRoutes,
  towerSpoils,
  validTowerSave,
} from '../slimeCity/allianceTower'
import { newSlimeCityStory, validSlimeCityStory } from '../slimeCity/storySave'
import { TOWER_BEATS } from '../slimeCity/towerBeats'
import {
  TOWER_STORIES,
  towerEncounterArtId,
} from '../slimeCity/towerEncounters'
import {
  createClash,
  clashLevel,
  applyClashCommand,
  chooseClashCpu,
  replayClash,
} from '../slimeCity/clash'
import {
  TOWER_BOUT_KEY,
  clearTowerBout,
  readTowerBout,
  towerBoutMatches,
  validTowerBout,
  writeTowerBout,
  type TowerBoutSave,
} from '../slimeCity/towerBoutSave'

// Narrative coverage is independent of the random faction opponent and the
// four reusable mechanical hazards: each of the 12 floors has two original beats.
assert.equal(TOWER_BEATS.length, TOWER_FLOORS)
assert.equal(
  new Set(TOWER_BEATS.map((beat) => beat.setting)).size,
  TOWER_FLOORS,
)
const authored: { title: string; scene: string }[] = []
for (const beat of TOWER_BEATS) authored.push(...beat.routes)
assert.equal(authored.length, TOWER_FLOORS * 2)
assert.equal(
  new Set(authored.map((route) => route.title)).size,
  authored.length,
)
assert.equal(
  new Set(authored.map((route) => route.scene)).size,
  authored.length,
)

// Slot reels (Silas, 2026-12-02 PT): deterministic, two blessings and a curse,
// no two symbols on the same effect, rare and jackpot tiers really land.
const seenModifiers = new Set<string>()
const rarities = { common: 0, rare: 0, jackpot: 0 }
for (let seed = 0; seed < 600; seed++) {
  const deck = allianceStarter('catgirls', 'undertow')
  const run = startTower(deck, seed)
  const mods = towerModifiers(run)
  assert.equal(run.version, 4)
  assert.equal(mods.length, 3)
  assert.deepEqual(
    mods.map((m) => m.good),
    [true, true, false],
  )
  const keys = mods.flatMap((m) => Object.keys(m.effects))
  assert.equal(new Set(keys).size, keys.length, 'no reel cancels another')
  mods.forEach((m) => {
    seenModifiers.add(m.id)
    rarities[m.rarity]++
  })
  assert.deepEqual(startTower(deck, seed).modifiers, run.modifiers)
  assert.deepEqual(startTower(deck, seed).deck, run.deck)
  assert.ok(validTowerSave({ run, meta: freshTower().meta }))
  assert.ok(
    !validTowerSave({
      run: { ...run, modifiers: ['extra-meat'] },
      meta: freshTower().meta,
    }),
  )
  const sum = (key: keyof TowerModifierEffects) =>
    mods.reduce(
      (n, m) => n + ((m.effects as TowerModifierEffects)[key] ?? 0),
      0,
    )
  // Deck reels resolve once: cuts never go below the run minimum, upgrades
  // are real run-deck cards.
  assert.equal(run.cutCards?.length ?? 0, sum('cut'))
  assert.equal(run.deck.cards.length, deck.cards.length - sum('cut'))
  assert.ok(run.deck.cards.length >= TOWER_MIN_DECK)
  assert.equal(towerLevelTwoCards(run).length, sum('levelTwo'))
  assert.equal(
    towerBosses(run).player,
    Math.max(20, Math.min(60, 40 + sum('playerLife'))),
  )
  assert.equal(towerBosses(run).enemy, 32 + sum('enemyLife'))
  assert.deepEqual(towerOpeningHand(run), {
    player: sum('playerHand'),
    enemy: sum('enemyHand'),
  })
  assert.deepEqual(towerEchoes(run), {
    player: sum('playerEchoes'),
    enemy: sum('enemyEchoes'),
  })
  assert.equal(towerEnemyLevelTwo(run), sum('enemyLevelTwo'))
  const clash = createClash('catgirls', 'undertow', seed, {
    alliance: { player: run.deck, enemy: allianceStarter('undertow', 'riot') },
    bosses: towerBosses(run),
    openingHand: towerOpeningHand(run),
    towerLevelTwo: towerLevelTwoCards(run),
    openingEchoes: towerEchoes(run),
    enemyLevelTwo: towerEnemyLevelTwo(run),
  })
  assert.equal(clash.boss.player, towerBosses(run).player)
  assert.equal(clash.hands.player.length, 5 + sum('playerHand'))
  // "Start with 1/1 creature in each lane": an N/N Rat echo in every alley.
  for (const side of ['player', 'enemy'] as const) {
    const echoes = clash.units.filter((u) => u.side === side && u.token)
    const size = towerEchoes(run)[side]
    assert.equal(echoes.length, size ? 5 : 0)
    assert.ok(echoes.every((u) => u.hp === size && u.attack === size))
  }
  for (const id of towerLevelTwoCards(run))
    assert.equal(clash.levels.player[id], 2)
}
assert.equal(seenModifiers.size, TOWER_MODIFIERS.length, 'every symbol lands')
assert.ok(rarities.jackpot > 0 && rarities.jackpot < rarities.rare)
assert.ok(rarities.rare < rarities.common)
// Saved version 2 and 3 runs keep their original four-axis roll.
for (let seed = 0; seed < 50; seed++)
  assert.ok(
    rollTowerModifiers(seed, 3).every(
      (id) => TOWER_MODIFIERS.find((m) => m.id === id)!.rarity === 'common',
    ),
  )
// A rival's first draws arrive at level 2 under Hardened Rivals.
{
  const hardened = createClash('catgirls', 'undertow', 77, {
    enemyLevelTwo: 3,
  })
  const firstDraws = [...hardened.hands.enemy, ...hardened.decks.enemy].slice(
    0,
    3,
  )
  assert.ok(firstDraws.every((id) => hardened.levels.enemy[id] === 2))
}

const crews = TEAMS.map((crew) => crew.id)
for (const general of crews) {
  for (const ally of crews.filter((team) => team !== general)) {
    const deck = allianceStarter(general, ally)
    const seed = 31200 + crews.indexOf(general) * 100 + crews.indexOf(ally)
    let run = startTower(deck, seed)
    assert.deepEqual(towerRoutes(run), towerRoutes(run), 'seeded routes')
    assert.equal(run.phase, 'route')
    for (let floor = 0; floor < TOWER_FLOORS; floor++) {
      const choices = towerRoutes(run)
      assert.ok(choices && choices.length === 2)
      assert.notEqual(choices[0]!.id, choices[1]!.id)
      assert.notEqual(choices[0]!.scene, choices[1]!.scene)
      for (const [index, option] of choices.entries()) {
        assert.equal(
          option.scene,
          TOWER_BEATS[floor]!.setting +
            ' ' +
            TOWER_BEATS[floor]!.routes[index]!.scene,
          'each tower branch uses its own authored scene',
        )
        assert.ok(
          option.reward.length > 8,
          'mechanical consequence remains visible',
        )
      }
      assert.equal(chooseTowerRoute(run, 'forged-branch'), run)
      const selected = chooseTowerRoute(run, choices[floor % 2]!.id)
      assert.equal(selected.phase, 'battle')
      assert.equal(selected.floor, floor)
      const bosses = towerBosses(selected)
      for (const hp of [bosses.player, bosses.enemy]) {
        assert.ok(hp >= 20 && hp <= 60, 'Clash boss cap')
      }
      assert.equal(chooseTowerRoute(selected, choices[0]!.id), selected)
      assert.equal(resolveTowerBattle(run, 'player'), run, 'no free wins')
      run = resolveTowerBattle(selected, 'player')
      assert.equal(run.floor, floor + 1)
      assert.equal(run.phase, floor === TOWER_FLOORS - 1 ? 'complete' : 'draft')
      if (run.phase === 'draft') {
        const offered = towerDraftCards(run)
        assert.equal(offered.length, 3)
        assert.deepEqual(
          towerDraftCards(JSON.parse(JSON.stringify(run))),
          offered,
        )
        assert.equal(new Set(offered.map((card) => card.id)).size, 3)
        assert.ok(offered.every((card) => !run.deck.cards.includes(card.id)))
        assert.equal(resolveTowerDraft(run, 'forged-id'), run)
        assert.equal(towerRoutes(run), null)
        const before = run.deck.cards.length
        const drafted = resolveTowerDraft(run, offered[0]!.id)
        assert.equal(drafted.deck.cards.length, before + 1)
        assert.equal(resolveTowerDraft(drafted, offered[1]!.id), drafted)
        assert.equal(resolveTowerDraft(run, null).deck.cards.length, before)
        assert.ok(validTowerSave({ run: drafted, meta: freshTower().meta }))
        assert.ok(validTowerSave({ run, meta: freshTower().meta }))
        run = drafted
      }
    }
    assert.equal(
      run.deck.cards.length,
      ALLIANCE_DECK_SIZE + 11 - (run.cutCards?.length ?? 0),
    )
    assert.equal(deck.cards.length, ALLIANCE_DECK_SIZE)
    assert.ok((run.currency ?? 0) >= 36)
    const options = towerSpoils(run, freshTower().meta)!
    assert.equal(options.length, 2)
    assert.notEqual(options[0]!.id, options[1]!.id)
    assert.deepEqual(towerSpoils(run, freshTower().meta), options)
    const finished = claimTowerSpoil(
      { run, meta: freshTower().meta },
      options[0]!.id,
    )
    assert.equal(finished.run, null)
    assert.equal(finished.meta.runs, 1)
    assert.equal(finished.meta.bestFloor, 12)
    assert.ok(finished.meta.cinders >= 12)
    assert.ok(finished.meta.cards.includes(options[0]!.id))
    assert.equal(
      claimTowerSpoil(finished, options[0]!.id),
      finished,
      'no double awards',
    )
    const nextRun = startTower(deck, seed + 1, finished.meta)
    assert.ok(nextRun.guard >= 1, 'earned cinders protect future runs')
    const earnedId = options[0]!.id
    if (!deck.cards.includes(earnedId)) {
      assert.ok(
        nextRun.deck.cards.includes(earnedId) ||
          !!nextRun.cutCards?.includes(earnedId),
        'legacy card joins next run',
      )
      assert.equal(
        nextRun.deck.cards.length,
        ALLIANCE_DECK_SIZE - (nextRun.cutCards?.length ?? 0),
      )
    }

    const story = newSlimeCityStory()
    story.tower = finished
    assert.ok(validSlimeCityStory(story), 'account story save validates legacy')
    story.tower = {
      ...finished,
      meta: { ...finished.meta, cards: [...finished.meta.cards, 'forged-id'] },
    }
    assert.ok(!validSlimeCityStory(story), 'unrecognized cards rejected')
  }
}
// Before the 24 authored beats, Tower battle saves embedded one of four
// generic descriptions. All four exact legacy variants must remain loadable,
// while a forged title or scene must still be rejected.
const previousCopy = {
  snare: [
    'THE NEEDLE GATE',
    'A wire net skims the ceiling. The pit announcer asks who packed the bolt cutters.',
  ],
  riot: [
    'THE SHATTERED STANDS',
    'Spectators throw fireworks onto a board nobody remembers building.',
  ],
  rest: [
    'THE PATCHWORK CLINIC',
    'The nurse can stabilize the crew, but the debt collectors are coming up the stairs.',
  ],
  vault: [
    'THE BRASS VAULT',
    'A tempting lockbox sits in the only safe-looking corridor. It is definitely not empty.',
  ],
} as const
const legacyHazards = new Set<string>()
for (let seed = 0; seed < 40; seed++) {
  const ready = startTower(allianceStarter('catgirls', 'undertow'), seed)
  for (const route of towerRoutes(ready)!) {
    const chosen = chooseTowerRoute(ready, route.id)
    const [title, scene] = previousCopy[route.hazard]
    legacyHazards.add(route.hazard)
    const saved = {
      run: {
        ...chosen,
        chosen: { ...route, title, scene },
      },
      meta: freshTower().meta,
    }
    assert.ok(
      validTowerSave(saved),
      'existing in-progress Tower saves survive prose revisions',
    )
    const tampered = structuredClone(saved)
    tampered.run.chosen.scene += ' injected'
    assert.ok(!validTowerSave(tampered), 'unknown saved scene is rejected')
  }
}
assert.equal(legacyHazards.size, 4, 'all four original hazard scenes exercised')

// Run-only decks obey independent bounds and the actual Clash draw consumes them.
{
  const deck = allianceStarter('catgirls', 'undertow')
  const run = startTower(deck, 12)
  const won = resolveTowerBattle(
    chooseTowerRoute(run, towerRoutes(run)![0]!.id),
    'player',
  )
  const card = towerDraftCards(won)[0]!
  const drafted = resolveTowerDraft(won, card.id)
  const match = createClash('catgirls', 'undertow', 12, {
    alliance: {
      player: drafted.deck,
      enemy: allianceStarter('ironjaw', 'riot'),
    },
  })
  assert.ok([...match.decks.player, ...match.hands.player].includes(card.id))
  assert.ok(
    validTowerDeck({ ...deck, cards: deck.cards.slice(0, TOWER_MIN_DECK) }),
  )
  assert.ok(
    !validTowerDeck({
      ...deck,
      cards: deck.cards.slice(0, TOWER_MIN_DECK - 1),
    }),
  )
  assert.ok(
    !validTowerDeck({
      ...deck,
      cards: Array(TOWER_MAX_DECK + 1).fill(deck.cards[0]),
    }),
  )
  assert.ok(!validTowerDeck({ ...deck, cards: [...deck.cards, deck.cards[0]] }))
}

// Victory relics are permanent Tower-only unlocks.
{
  const deck = allianceStarter('catgirls', 'undertow')
  const original = [...deck.cards]
  const meta = {
    ...freshTower().meta,
    victoryRelics: TOWER_VICTORY_RELICS.map((relic) => relic.id),
  }
  // Seeds whose reels leave the deck alone isolate the relic rules; the
  // relic-plus-reel composition is checked right after.
  const deckReels = (seed: number) =>
    towerModifiers({ modifiers: rollTowerModifiers(seed) } as never).some(
      (m) => 'cut' in m.effects || 'levelTwo' in m.effects,
    )
  const plainSeeds = Array.from({ length: 160 }, (_, i) => i)
    .filter((seed) => !deckReels(seed))
    .slice(0, 100)
  const inkSeed = Array.from({ length: 400 }, (_, i) => i).find((seed) =>
    rollTowerModifiers(seed).includes('fresh-ink'),
  )!
  const inked = startTower(
    deck,
    inkSeed,
    meta,
    'double-exposure',
    original.slice(0, 2),
  )
  assert.equal(towerLevelTwoCards(inked).length, 4, 'relic and reel stack')
  assert.ok(
    original.slice(0, 2).every((id) => towerLevelTwoCards(inked).includes(id)),
  )
  assert.ok(validTowerSave({ run: inked, meta }))
  for (const seed of plainSeeds) {
    const removed = startTower(
      deck,
      seed,
      meta,
      'shredders-blessing',
      original.slice(0, 3),
    )
    assert.equal(removed.deck.cards.length, 17)
    assert.ok(
      original.slice(0, 3).every((id) => !removed.deck.cards.includes(id)),
    )
    assert.ok(validTowerSave({ run: removed, meta }))
    const upgraded = startTower(
      deck,
      seed,
      meta,
      'double-exposure',
      original.slice(0, 2),
    )
    const restored = JSON.parse(JSON.stringify({ run: upgraded, meta }))
    assert.ok(validTowerSave(restored))
    assert.ok(restored.run)
    const opts = {
      alliance: {
        player: upgraded.deck,
        enemy: allianceStarter('ironjaw', 'riot'),
      },
      towerLevelTwo: towerLevelTwoCards(restored.run),
      bosses: towerBosses(upgraded),
      openingHand: towerOpeningHand(upgraded),
    }
    const live = createClash('catgirls', 'ironjaw', seed, opts)
    for (const id of original.slice(0, 2))
      assert.equal(clashLevel(live, 'player', id), 2)
    assert.equal(clashLevel(live, 'player', original[2]!), 1)
    assert.deepEqual(
      replayClash('catgirls', 'ironjaw', seed, live.commands, opts).levels,
      live.levels,
    )
    const trimmed = removeTowerCards(upgraded, [original[0]!])
    assert.deepEqual(towerLevelTwoCards(trimmed), [original[1]!])
    assert.ok(validTowerSave({ run: trimmed, meta }))
    assert.deepEqual(deck.cards, original)
  }
  assert.throws(() =>
    startTower(
      deck,
      1,
      freshTower().meta,
      'double-exposure',
      original.slice(0, 2),
    ),
  )
  let save = freshTower()
  for (let victory = 0; victory < TOWER_VICTORY_RELICS.length; victory++) {
    let run = startTower(deck, victory, save.meta)
    for (let floor = 0; floor < TOWER_FLOORS; floor++) {
      run = resolveTowerBattle(
        chooseTowerRoute(run, towerRoutes(run)![0]!.id),
        'player',
      )
      if (run.phase === 'draft') run = resolveTowerDraft(run, null)
    }
    save = awardTowerVictory({ run, meta: save.meta })
    assert.equal(save.meta.victoryRelics?.length, victory + 1)
    assert.equal(awardTowerVictory(save), save)
    assert.ok(validTowerSave(JSON.parse(JSON.stringify(save))))
    save = claimTowerSpoil(save, towerSpoils(run, save.meta)![0]!.id)
    assert.equal(save.meta.victoryRelics?.length, victory + 1)
  }
  const lost = resolveTowerBattle(
    chooseTowerRoute(startTower(deck, 1), '0:0'),
    'enemy',
  )
  const failure = { run: lost, meta: freshTower().meta }
  assert.equal(awardTowerVictory(failure), failure)
}

// Branching runs guarantee repeated real fights and noncombat nodes.
for (let seed = 0; seed < 100; seed++) {
  const deck = allianceStarter('catgirls', 'undertow')
  let run = startTower(deck, seed, freshTower().meta, undefined, [], true)
  const map = towerMap(run)
  assert.equal(map.length, TOWER_FLOORS)
  assert.ok(map[11]!.every(towerIsFight))
  let fights = 0
  let events = 0
  for (let floor = 0; floor < TOWER_FLOORS; floor++) {
    const route = towerRoutes(run)![seed % 2]!
    run = chooseTowerRoute(run, route.id)
    assert.ok(
      validTowerSave(
        JSON.parse(JSON.stringify({ run, meta: freshTower().meta })),
      ),
    )
    if (run.phase === 'battle') {
      fights++
      run = resolveTowerBattle(run, 'player')
      if (run.phase === 'draft') run = resolveTowerDraft(run, null)
    } else {
      events++
      assert.equal(run.phase, 'encounter')
      assert.equal(resolveTowerBattle(run, 'player'), run)
      const choices = towerEncounterChoices(run)
      assert.deepEqual(
        choices,
        towerEncounterChoices(JSON.parse(JSON.stringify(run))),
      )
      const choice = choices.find((entry) => !entry.disabled)!
      const before = run.currency ?? 0
      const next = resolveTowerEncounter(run, choice.id)
      assert.equal(next.currency, before - choice.cost + (choice.gain ?? 0))
      if (choice.action === 'upgrade')
        assert.ok(towerLevelTwoCards(next).includes(choice.cardId!))
      if (choice.action === 'story') {
        assert.equal(
          next.guard,
          Math.max(0, Math.min(8, run.guard + (choice.guard ?? 0))),
        )
        assert.equal(
          next.scars,
          Math.max(0, Math.min(1000, run.scars + (choice.scars ?? 0))),
        )
      }
      assert.equal(resolveTowerEncounter(next, choice.id), next)
      if (choice.action === 'buy')
        assert.equal(next.deck.cards.length, run.deck.cards.length + 1)
      if (choice.action === 'remove')
        assert.equal(next.deck.cards.length, run.deck.cards.length - 1)
      run = next
    }
    assert.equal(run.floor, floor + 1)
    assert.equal(run.path?.length, floor + 1)
    assert.ok(validTowerSave({ run, meta: freshTower().meta }))
  }
  assert.ok(fights >= 5 && events >= 6)
  assert.equal(run.phase, 'complete')
  assert.equal(deck.cards.length, ALLIANCE_DECK_SIZE)
}

// Every fresh path has three distinct illustrated stories and at least
// two deck encounters. Older branching saves retain their original map.
assert.equal(TOWER_STORIES.length, 12)
assert.equal(new Set(TOWER_STORIES.map((scene) => scene.art)).size, 12)
assert.ok(
  TOWER_STORIES.every(
    (scene) => scene.actions.length >= 2 && scene.actions.length <= 3,
  ),
)
const seenScenes = new Set<string>()
const seenDeckScenes = new Set<string>()
for (let seed = 0; seed < 100; seed++) {
  const deck = allianceStarter('catgirls', 'undertow')
  const fresh = startTower(deck, seed, freshTower().meta, undefined, [], true)
  const map = towerMap(fresh)
  const stories = map.flat().filter((route) => route.kind === 'narrative')
  assert.equal(stories.length, 6)
  assert.equal(new Set(stories.map((route) => route.encounterKey)).size, 6)
  for (const route of map.flat()) {
    if (!route.encounterKey) continue
    assert.ok(towerEncounterArtId(route.encounterKey))
    const at = { ...fresh, floor: Number(route.id.split(':')[0]) }
    const chosen = chooseTowerRoute(at, route.id)
    const actions = towerEncounterChoices(chosen)
    assert.deepEqual(
      actions,
      towerEncounterChoices(JSON.parse(JSON.stringify(chosen))),
    )
    if (route.kind === 'narrative') {
      seenScenes.add(route.encounterKey)
      assert.ok(actions.length >= 2 && actions.length <= 3)
      for (const choice of actions) {
        const funded = { ...chosen, currency: 10, scars: 6 }
        const next = resolveTowerEncounter(funded, choice.id)
        assert.equal(next.floor, at.floor + 1)
        assert.equal(resolveTowerEncounter(next, choice.id), next)
        assert.equal(next.deck, funded.deck)
      }
    } else {
      seenDeckScenes.add(route.encounterKey)
      if (route.kind === 'gift') {
        assert.ok(
          actions.filter((choice) => choice.action === 'buy').length >= 2,
        )
        assert.ok(actions.every((choice) => choice.cost === 0))
      }
      if (route.kind === 'upgrade') {
        const funded = { ...chosen, currency: 10 }
        const option = towerEncounterChoices(funded).find(
          (choice) => choice.action === 'upgrade',
        )!
        const upgraded = resolveTowerEncounter(funded, option.id)
        assert.ok(towerLevelTwoCards(upgraded).includes(option.cardId!))
        assert.equal(upgraded.deck, funded.deck)
        const match = createClash('catgirls', 'ironjaw', seed, {
          alliance: {
            player: upgraded.deck,
            enemy: allianceStarter('ironjaw', 'riot'),
          },
          towerLevelTwo: towerLevelTwoCards(upgraded),
        })
        assert.equal(clashLevel(match, 'player', option.cardId!), 2)
      }
    }
  }
  const old = { ...fresh }
  delete old.authoredEncounters
  assert.ok(validTowerSave({ run: old, meta: freshTower().meta }))
  assert.ok(
    towerMap(old)
      .flat()
      .every((route) => !route.encounterKey),
  )
  const savedOld = chooseTowerRoute(
    {
      ...old,
      floor: 1,
      path: [{ route: '0:0', action: 'victory', result: 'Battle won' }],
    },
    '1:0',
  )
  assert.ok(validTowerSave({ run: savedOld, meta: freshTower().meta }))
}
assert.equal(seenScenes.size, 12)
assert.equal(seenDeckScenes.size, 10)

// Losing before clearing one floor is never a free card faucet.
{
  const deck = allianceStarter('catgirls', 'undertow')
  const ready = startTower(deck, 71)
  const route = chooseTowerRoute(ready, towerRoutes(ready)![0]!.id)
  const lost = resolveTowerBattle(route, 'enemy')
  assert.equal(lost.phase, 'failed')
  assert.ok(validTowerSave({ run: lost, meta: freshTower().meta }))
  assert.equal(towerSpoils(lost, freshTower().meta), null)
  const before = { run: lost, meta: freshTower().meta }
  assert.equal(claimTowerSpoil(before, 'fake'), before)
  const recovered = leaveEmptyTower(before)
  assert.equal(recovered.run, null)
  assert.equal(recovered.meta.runs, 1)
  assert.equal(recovered.meta.cards.length, 0)
}

// The actual Clash engine, with both faction powers and identical replay,
// is used for tower floors; no surrogate simulator or account payout.
for (const general of crews.slice(0, 3)) {
  const ally = crews.find((team) => team !== general)!
  const deck = allianceStarter(general, ally)
  const ready = startTower(deck, 23001 + crews.indexOf(general))
  const route = chooseTowerRoute(ready, towerRoutes(ready)![0]!.id)
  let match = createClash(general, route.chosen!.foe, route.seed + 13, {
    alliance: {
      player: route.deck,
      enemy: allianceStarter(
        route.chosen!.foe,
        crews.find((team) => team !== route.chosen!.foe)!,
      ),
    },
    bosses: towerBosses(route),
    openingHand: towerOpeningHand(route),
  })
  const opts = {
    alliance: {
      player: route.deck,
      enemy: allianceStarter(
        route.chosen!.foe,
        crews.find((team) => team !== route.chosen!.foe)!,
      ),
    },
    bosses: towerBosses(route),
    openingHand: towerOpeningHand(route),
  }
  for (let turn = 0; !match.victor && turn < 1800; turn++)
    match = applyClashCommand(match, chooseClashCpu(match, match.active))
  assert.ok(match.victor, 'tower clash resolved')
  const replay = replayClash(
    general,
    route.chosen!.foe,
    route.seed + 13,
    match.commands,
    opts,
  )
  assert.deepEqual(replay.boss, match.boss)
  assert.deepEqual(replay.levels, match.levels)
  assert.deepEqual(replay.powersUsed, match.powersUsed)
  assert.equal(replay.victor, match.victor)
}

// Mid-fight reload: the device-local record (launch + moves) rebuilds the
// exact board, and only for the same account, run and floor.
{
  const general = crews[0]!
  const ally = crews[1]!
  const ready = startTower(allianceStarter(general, ally), 4242)
  const route = chooseTowerRoute(ready, towerRoutes(ready)![1]!.id)
  const foeAlly = crews.find((team) => team !== route.chosen!.foe)!
  const opts = {
    alliance: {
      player: route.deck,
      enemy: allianceStarter(route.chosen!.foe, foeAlly),
    },
    bosses: towerBosses(route),
    openingHand: towerOpeningHand(route),
  }
  const seed = (route.seed + route.floor * 997 + 13) >>> 0
  let live = createClash(general, route.chosen!.foe, seed, opts)
  for (let turn = 0; !live.victor && turn < 40; turn++)
    live = applyClashCommand(live, chooseClashCpu(live, live.active))
  assert.ok(live.commands.length > 0, 'fight is under way')
  const bout: TowerBoutSave = {
    version: 1,
    account: 'guest',
    runSeed: route.seed,
    floor: route.floor,
    launch: {
      kind: 'tower',
      format: 'alliance',
      player: general,
      enemy: route.chosen!.foe,
      seed,
      alliance: route.deck,
      bosses: towerBosses(route),
      openingHand: towerOpeningHand(route),
    },
    commands: [...live.commands],
  }
  assert.ok(validTowerBout(bout))
  const memory = new Map<string, string>()
  const storage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  }
  assert.ok(writeTowerBout(bout, storage))
  const restored = readTowerBout(storage)!
  assert.ok(restored, 'record round-trips')
  const resumed = replayClash(
    restored.launch.player,
    restored.launch.enemy,
    restored.launch.seed,
    restored.commands,
    opts,
  )
  assert.deepEqual(resumed.boss, live.boss, 'resumed board matches live')
  assert.deepEqual(resumed.hands, live.hands)
  assert.deepEqual(resumed.units, live.units)
  assert.equal(resumed.round, live.round)
  assert.ok(towerBoutMatches(restored, route, 'guest'))
  assert.ok(!towerBoutMatches(restored, route, '17'), 'other account')
  assert.ok(
    !towerBoutMatches(restored, { ...route, floor: route.floor + 1 }, 'guest'),
    'other floor',
  )
  assert.ok(!towerBoutMatches(restored, { ...route, seed: 1 }, 'guest'))
  assert.ok(!towerBoutMatches(restored, ready, 'guest'), 'route phase')
  assert.ok(!towerBoutMatches(null, route, 'guest'))
  // Tampered or broken records are ignored, never replayed.
  for (const bad of [
    { ...bout, version: 2 },
    { ...bout, launch: { ...bout.launch, kind: 'reward' } },
    { ...bout, launch: { ...bout.launch, enemy: 'nobody' } },
    { ...bout, commands: [{ t: 'win', side: 'player' }] },
    { ...bout, commands: [{ t: 'play', side: 'player', card: 'x', lane: -1 }] },
    { ...bout, commands: Array(5000).fill({ t: 'pass', side: 'player' }) },
  ])
    assert.ok(!validTowerBout(bad))
  memory.set(TOWER_BOUT_KEY, '{not json')
  assert.equal(readTowerBout(storage), null)
  assert.ok(clearTowerBout(storage))
  assert.equal(readTowerBout(storage), null)
  const throwing = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
    removeItem: () => {
      throw new Error('blocked')
    },
  }
  assert.equal(readTowerBout(throwing), null)
  assert.equal(writeTowerBout(bout, throwing), false)
  assert.equal(clearTowerBout(throwing), false)
  assert.equal(readTowerBout(null), null)
}

// UI route and navigation guard: a tower win should never become a paid
// account reward or accidentally send a player to the City story chapter.
const stage = readFileSync('components/slime-city-tower.vue', 'utf8')
const page = readFileSync('pages/admin/slime-city.vue', 'utf8')
const clash = readFileSync('components/slime-city-clash.vue', 'utf8')
const store = readFileSync('stores/slimeCity.ts', 'utf8')
for (const token of [
  'slime-alliance-tower',
  'slime-tower-route',
  'slime-tower-spoils',
  'slime-tower-begin',
  'KrChoiceHand',
])
  assert.ok(stage.includes(token), token)
assert.ok(page.includes('slime-tower-tab'))
assert.ok(page.includes('<SlimeCityTower'))
assert.ok(clash.includes('BACK TO TOWER'))
assert.ok(store.includes("launch.kind === 'tower'"))
assert.ok(store.includes('tower: towerSave.value'))
// Reload resumes from the device record; RETURN TO BATTLE rebuilds the fight.
assert.ok(
  store.includes("towerRun.value?.phase === 'battle' && !towerBoutSaved()"),
)
assert.ok(store.includes('function resumeTowerBout'))
assert.ok(stage.includes('lab.resumeTowerBout()'))
assert.ok(clash.includes('lab.recordClashCommands(dealtLaunch'))
assert.ok(store.includes('recordTowerCommands(launchId, commands)'))
assert.ok(clash.includes('lab.clashLaunch.resume'))
console.log(
  'Slime City Alliance Tower: 24 authored route beats, 30 faction pairs, 360 ascending branches, spoils/zero-win protection, Clash replay, mid-fight resume record, saved legacy and UI contracts PASS',
)
