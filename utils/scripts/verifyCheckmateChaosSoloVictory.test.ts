import assert from 'node:assert/strict'
import { CAMPAIGNS } from '../checkmateChaos/campaigns'
import { CATALOG_VERSION } from '../checkmateChaos/cards'
import type { Color } from '../checkmateChaos/effectSlots'
import {
  constructedView,
  applyConstructedTurn,
} from '../checkmateChaos/constructedMatch'
import {
  chooseConstructedCpuTurn,
  chooseChallengeAdviceTurn,
} from '../checkmateChaos/cpu'
import { legalVariantTurns } from '../checkmateChaos/legalTurns'
import { resolveVariantTurn } from '../checkmateChaos/variantTurns'
import { variantCheck } from '../checkmateChaos/variantMoves'
import {
  RUN_VERSION,
  startSoloRun,
  applySoloRunCommand,
  runDifficulty,
  runRewardOptions,
  runView,
  replaySoloRun,
  retrySoloRun,
  type SoloRun,
  type SoloRunConfig,
} from '../checkmateChaos/roguelite'
import { decodeRunSave, encodeRunSave } from '../checkmateChaos/rogueliteSave'

const worldId = process.argv[2]
const route = process.argv[3]
assert.ok(route === 'safe' || route === 'bold')
const world = CAMPAIGNS.find((entry) => entry.id === worldId)
assert.ok(world)
const config: SoloRunConfig = {
  version: RUN_VERSION,
  catalogVersion: CATALOG_VERSION,
  worldId: world.id,
  seed: 843,
}
const root = startSoloRun(config)
let run = root

// White uses its actual hand for immediate tactical mates and useful cards,
// then ordinary endgame advice. Black uses its actual configured CPU policy.
// Nothing bypasses constructed turn resolution.
function play(run: SoloRun): SoloRun {
  const match = run.match!
  const seat = match.board.position.t as Color
  const view = constructedView(match, seat)
  let turn
  if (seat === 1) {
    // Verify any immediate ordinary mate against the full authoritative
    // opponent hand; this is an offline acceptance witness, not CPU input.
    for (const candidate of legalVariantTurns(match.board, view.hand)) {
      const next = resolveVariantTurn(match.board, candidate).state
      if (!variantCheck(next.position, -1, next)) continue
      const result = applyConstructedTurn(match, candidate).result
      if (result?.kind === 'checkmate' && result.winner === 1) {
        turn = candidate
        break
      }
    }
    if (!turn) {
      const history = run.commands
        .filter((command) => command.kind === 'turn')
        .map((command) => command.turn)
      const cardAware = chooseConstructedCpuTurn(view, 'hard')
      turn = cardAware?.card
        ? cardAware
        : (chooseChallengeAdviceTurn(
            match.board,
            history.slice(-match.board.ply),
          ) ?? cardAware)
    }
  } else turn = chooseConstructedCpuTurn(view, runDifficulty(run))
  assert.ok(turn, 'live match has a legal turn')
  return applySoloRunCommand(run, { kind: 'turn', turn })
}

for (let round = 0; round < 3; round++) {
  assert.equal(run.round, round)
  assert.ok(run.stage === 'battle')
  const encounter = runView(run).encounter
  const started = performance.now()
  while (run.stage === 'battle') {
    run = play(run)
    assert.ok(run.match!.board.ply <= encounter.maxPlies)
  }
  assert.deepEqual(decodeRunSave(encodeRunSave(run)), run)
  console.log(
    'SOLO_BATTLE ' +
      JSON.stringify({
        world: world.id,
        route,
        round,
        encounter: encounter.id,
        plies: run.match!.board.ply,
        stage: run.stage,
        result: run.match!.result,
        ms: Math.round(performance.now() - started),
      }),
  )
  if (run.stage === 'defeat' || run.stage === 'victory') break
  assert.equal(run.stage, 'reward')
  const offers = runRewardOptions(run)
  const before = run.deck.length
  let rewarded = false
  for (const cardId of offers) {
    try {
      run = applySoloRunCommand(run, { kind: 'add', cardId })
      rewarded = true
      break
    } catch {
      /* A reward may only be legal as an upgrade. */
    }
  }
  if (rewarded) assert.equal(run.deck.length, before + 1)
  else run = applySoloRunCommand(run, { kind: 'skip-reward' })
  if (round === 0) run = applySoloRunCommand(run, { kind: 'route', route })
  assert.deepEqual(decodeRunSave(encodeRunSave(run)), run)
}
assert.ok(run.stage === 'victory' || run.stage === 'defeat')
assert.deepEqual(replaySoloRun(config, run.commands), run)
assert.deepEqual(retrySoloRun(run), root)
assert.throws(() => applySoloRunCommand(run, { kind: 'abandon' }))
assert.ok(runView(run).ending)
console.log(
  'SOLO_ROUTE ' +
    JSON.stringify({
      world: world.id,
      route,
      stage: run.stage,
      round: run.round,
      commands: run.commands.length,
    }),
)
