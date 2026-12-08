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

// Acceptance searches legal player choices, not the CPU's private data.
// The offline witness may replay a deterministic CPU reply to prove a line
// exists, but the production CPU receives only its normal projected view.
type Match = NonNullable<SoloRun['match']>

function immediateMate(match: Match) {
  const view = constructedView(match, 1)
  for (const candidate of legalVariantTurns(match.board, view.hand)) {
    const next = resolveVariantTurn(match.board, candidate).state
    if (!variantCheck(next.position, -1, next)) continue
    const result = applyConstructedTurn(match, candidate).result
    if (result?.kind === 'checkmate' && result.winner === 1) return candidate
  }
  return null
}

function tacticalContinuation(run: SoloRun) {
  const match = run.match!
  const view = constructedView(match, 1)
  // Iron Oath's alternating destination rule makes an ordinary greedy
  // checking line prone to stalemate. Probe a bounded set of legal checks
  // against the exact opponent policy, then verify the next White mate.
  let probes = 0
  for (const candidate of legalVariantTurns(match.board, view.hand)) {
    const next = resolveVariantTurn(match.board, candidate).state
    if (!variantCheck(next.position, -1, next)) continue
    const after = applyConstructedTurn(match, candidate)
    if (after.result) continue
    if (++probes > 24) break
    const reply = chooseConstructedCpuTurn(constructedView(after, -1), runDifficulty(run))
    if (!reply) continue
    const response = applyConstructedTurn(after, reply)
    if (!response.result && immediateMate(response)) return candidate
  }
  return null
}

function play(run: SoloRun): SoloRun {
  const match = run.match!
  const seat = match.board.position.t as Color
  const view = constructedView(match, seat)
  let turn
  if (seat === 1) {
    turn = immediateMate(match)
    if (!turn && runView(run).encounter.id === 'iron-oath')
      turn = tacticalContinuation(run)
    if (!turn) {
      const history = run.commands
        .filter((command) => command.kind === 'turn')
        .map((command) => command.turn)
      const cardAware = chooseConstructedCpuTurn(view, 'hard')
      const advice = chooseChallengeAdviceTurn(match.board, history.slice(-match.board.ply))
      const preferred = cardAware?.card ? cardAware : advice ?? cardAware
      // Do not select a known terminal draw when a legal continuation exists.
      const alternatives = [preferred, advice, cardAware]
      turn = alternatives.find(candidate => candidate && !applyConstructedTurn(match, candidate).result)
      if (!turn) {
        for (const candidate of legalVariantTurns(match.board, view.hand)) {
          if (!applyConstructedTurn(match, candidate).result) {
            turn = candidate
            break
          }
        }
      }
      turn ??= preferred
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
assert.equal(run.stage, 'victory', world.id + ' / ' + route + ' must reach and win the boss')
assert.equal(run.round, 2)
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
