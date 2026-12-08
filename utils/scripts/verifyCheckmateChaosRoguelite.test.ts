import assert from 'node:assert/strict'
import { CAMPAIGNS } from '../checkmateChaos/campaigns'
import { CATALOG_VERSION, STARTER_DECKS } from '../checkmateChaos/cards'
import {
  constructedTurns,
  applyConstructedTurn,
  createConstructedMatch,
  isLegalRunDeck,
  constructedView,
} from '../checkmateChaos/constructedMatch'
import {
  type SoloRunConfig,
  RUN_VERSION,
  RUN_STARTER,
  startSoloRun,
  applySoloRunCommand,
  replaySoloRun,
  retrySoloRun,
  runView,
  runRewardOptions,
} from '../checkmateChaos/roguelite'
import { chooseConstructedCpuTurn } from '../checkmateChaos/cpu'
import {
  decodeRunSave,
  encodeRunSave,
  runDeviceKey,
  SOLO_RUN_SAVE_KEY,
} from '../checkmateChaos/rogueliteSave'
import { gameSaveBySlug, gameSaveOwnsKey } from '../gameSaves/registry'

for (const world of CAMPAIGNS) {
  const config: SoloRunConfig = {
    version: RUN_VERSION,
    catalogVersion: CATALOG_VERSION,
    worldId: world.id,
    seed: 843,
  }
  const root = startSoloRun(config)
  assert.deepEqual(root, startSoloRun(config))
  assert.deepEqual(decodeRunSave(encodeRunSave(root)), root)
  const legacy = startSoloRun({ ...config, version: 1 })
  assert.deepEqual(decodeRunSave(encodeRunSave(legacy)), legacy)
  assert.notEqual(runDeviceKey(21), runDeviceKey(22))
  assert.throws(() => runDeviceKey(10))
  assert.throws(() =>
    decodeRunSave(
      JSON.stringify({ config: { ...config, version: 99 }, commands: [] }),
    ),
  )
  assert.throws(() =>
    decodeRunSave(
      JSON.stringify({
        config,
        commands: [{ kind: 'add', cardId: 'pawn-parade' }],
      }),
    ),
  )
  assert.deepEqual(
    decodeRunSave(
      JSON.stringify({
        config,
        commands: [],
        deck: ['forged'],
        stage: 'victory',
      }),
    ),
    root,
  )
  assert.ok(
    gameSaveOwnsKey(gameSaveBySlug('checkmate-chaos')!, SOLO_RUN_SAVE_KEY),
  )
  assert.equal(root.deck.length, 8)
  assert.ok(isLegalRunDeck(root.deck))
  assert.throws(() =>
    createConstructedMatch({
      version: 1,
      catalogVersion: CATALOG_VERSION,
      seed: 843,
      scenario: null,
      initialFen: world.chapters[0].fen,
      decks: { 1: root.deck, [-1]: STARTER_DECKS[0].cards },
    }),
  )
  assert.throws(() =>
    applySoloRunCommand(root, { kind: 'add', cardId: 'pawn-parade' }),
  )
  assert.throws(() =>
    applySoloRunCommand(root, { kind: 'route', route: 'bold' }),
  )
  assert.ok(!('zones' in runView(root).battle!))
  const mate = [...constructedTurns(root.match!)].find((turn) => {
    if (turn.card || turn.discardIds?.length) return false
    const result = applyConstructedTurn(root.match!, turn).result
    return result?.kind === 'checkmate' && result.winner === 1
  })
  assert.ok(mate, world.id + ' training mate witness')
  const won = applySoloRunCommand(root, { kind: 'turn', turn: mate })
  assert.equal(won.stage, 'reward')
  assert.deepEqual(runRewardOptions(won), runRewardOptions(won))
  const offers = runRewardOptions(won)
  assert.equal(offers.length, 3)
  assert.throws(() =>
    applySoloRunCommand(won, { kind: 'add', cardId: 'forged' }),
  )
  const added = applySoloRunCommand(won, { kind: 'add', cardId: offers[0]! })
  assert.equal(added.deck.length, 9)
  const removed = applySoloRunCommand(won, { kind: 'remove', index: 0 })
  assert.equal(removed.deck.length, 7)
  assert.throws(() => applySoloRunCommand(won, { kind: 'remove', index: -1 }))
  const skipped = applySoloRunCommand(won, { kind: 'skip-reward' })
  assert.deepEqual(skipped.deck, RUN_STARTER)
  for (const route of ['safe', 'bold'] as const) {
    let run = applySoloRunCommand(added, { kind: 'route', route })
    assert.equal(run.round, 1)
    assert.equal(run.stage, 'battle')
    assert.equal(
      runView(run).encounter.id,
      world.chapters[route === 'safe' ? 2 : 3].id,
    )
    assert.equal(runView(run).difficulty, route === 'safe' ? 'normal' : 'hard')
    assert.deepEqual(run.deck, added.deck)
    assert.notEqual(
      runView(run).encounter.fen,
      world.chapters[route === 'safe' ? 2 : 3].fen,
    )
    assert.ok(
      isLegalRunDeck(
        run
          .match!.zones[-1].hand.concat(run.match!.zones[-1].deck)
          .map((card) => card.cardId),
      ),
    )
    const legacyMate = applySoloRunCommand(legacy, { kind: 'turn', turn: mate })
    const legacyRoute = applySoloRunCommand(
      applySoloRunCommand(legacyMate, { kind: 'skip-reward' }),
      { kind: 'route', route },
    )
    assert.equal(
      runView(legacyRoute).encounter.fen,
      world.chapters[route === 'safe' ? 2 : 3].fen,
    )
    assert.deepEqual(decodeRunSave(encodeRunSave(legacyRoute)), legacyRoute)
    const turn = [...constructedTurns(run.match!)].find(
      (turn) => !turn.card && !turn.discardIds?.length,
    )
    assert.ok(turn)
    run = applySoloRunCommand(run, { kind: 'turn', turn })
    if (run.stage === 'battle') {
      const cpu = chooseConstructedCpuTurn(
        constructedView(run.match!, -1),
        'easy',
      )
      assert.ok(cpu)
      run = applySoloRunCommand(run, { kind: 'turn', turn: cpu })
    }
    assert.deepEqual(
      replaySoloRun(config, JSON.parse(JSON.stringify(run.commands))),
      run,
    )
    assert.deepEqual(decodeRunSave(encodeRunSave(run)), run)
    if (run.stage === 'battle')
      run = applySoloRunCommand(run, { kind: 'abandon' })
    assert.equal(run.stage, 'defeat')
    assert.deepEqual(retrySoloRun(run), root)
    assert.throws(() => applySoloRunCommand(run, { kind: 'skip-reward' }))
  }
  assert.deepEqual(root.deck, RUN_STARTER)
}
assert.equal(isLegalRunDeck(Array(6).fill('pawn-parade')), false)
console.log(
  'Solo roguelite: seeded runs, three opening victories, six branches, reward choices, CPU turns, replay and retry passed.',
)
