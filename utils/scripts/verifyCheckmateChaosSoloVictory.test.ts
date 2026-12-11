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
import { verifyRunJournal } from '../checkmateChaos/playVerification'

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

// Replay only legal player commands and the real deterministic opponent.
function tacticalContinuation(
  run: SoloRun,
  preferred: ReturnType<typeof chooseConstructedCpuTurn>,
) {
  const match = run.match!
  const view = constructedView(match, 1)
  const difficulty = runDifficulty(run)
  const viable = new Map<string, Match | null>()
  const probe = (candidate: NonNullable<typeof preferred>) => {
    const key = JSON.stringify(candidate)
    if (viable.has(key)) return viable.get(key) ?? null
    const after = applyConstructedTurn(match, candidate)
    const reply = after.result
      ? null
      : chooseConstructedCpuTurn(constructedView(after, -1), difficulty)
    const response = reply ? applyConstructedTurn(after, reply) : null
    // Reject lines that already terminate in a draw or opponent win.
    const safe =
      response &&
      (!response.result ||
        (response.result.kind === 'checkmate' && response.result.winner === 1))
        ? response
        : null
    viable.set(key, safe)
    return safe
  }
  let fallback: NonNullable<typeof preferred> | null = null
  if (preferred && probe(preferred)) fallback = preferred
  // A quiet move can force a mate on the next turn under alternating colors.
  // Search checks and quiet moves separately so neither exhausts the budget.
  for (const checking of [true, false]) {
    let probes = 0
    for (const candidate of legalVariantTurns(match.board, view.hand)) {
      const next = resolveVariantTurn(match.board, candidate).state
      if (variantCheck(next.position, -1, next) !== checking) continue
      if (++probes > 32) break
      const response = probe(candidate)
      if (!response) continue
      if (response.result || immediateMate(response)) return candidate
      fallback ??= candidate
    }
  }
  return fallback
}

function play(run: SoloRun): SoloRun {
  const match = run.match!
  const seat = match.board.position.t as Color
  const view = constructedView(match, seat)
  let turn
  if (seat === 1) {
    turn = immediateMate(match)
    if (!turn) {
      const history = run.commands
        .filter((command) => command.kind === 'turn')
        .map((command) => command.turn)
      const cardAware = chooseConstructedCpuTurn(view, 'hard')
      const advice = chooseChallengeAdviceTurn(
        match.board,
        history.slice(-match.board.ply),
      )
      const preferred = cardAware?.card ? cardAware : (advice ?? cardAware)
      if (runView(run).encounter.id === 'iron-oath')
        turn = tacticalContinuation(run, preferred)
      // Do not select a known terminal draw when a legal continuation exists.
      const alternatives = [preferred, advice, cardAware]
      turn ??= alternatives.find(
        (candidate) =>
          candidate && !applyConstructedTurn(match, candidate).result,
      )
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
assert.equal(
  run.stage,
  'victory',
  world.id + ' / ' + route + ' must reach and win the boss',
)
assert.equal(run.round, 2)
assert.deepEqual(replaySoloRun(config, run.commands), run)
assert.deepEqual(retrySoloRun(run), root)
assert.throws(() => applySoloRunCommand(run, { kind: 'abandon' }))
assert.ok(runView(run).ending)

// Server play credit replays the journal and accepts only real CPU replies.
const verifyStart = performance.now()
const verified = verifyRunJournal(encodeRunSave(run))
console.log(
  'SOLO_VERIFY ' +
    JSON.stringify({ ms: Math.round(performance.now() - verifyStart) }),
)
assert.deepEqual(verified.milestones, ['run:' + world.id, 'run-route:' + route])
assert.equal(verified.wins.length, 3)
assert.ok(verified.wins.every((win) => win.metric === 'run-battle-won'))
assert.equal(new Set(verified.wins.map((win) => win.id)).size, 3)
// The winning route can contain only immediate mates or forced replies.
// Find a legal CPU choice from any battle in this journal. If every battle
// lacks one, use the independently tested Ashen Checkmate bold route as a
// deterministic forgery witness; never skip the rejection assertion.
type Prefix = SoloRun['commands']
const cpuChoices = (state: SoloRun) => {
  if (
    state.stage !== 'battle' ||
    !state.match ||
    state.match.result ||
    state.match.board.position.t !== -1
  )
    return []
  return [
    ...legalVariantTurns(
      state.match.board,
      constructedView(state.match, -1).hand,
    ),
  ]
}
function findCpuWitness(state: SoloRun): SoloRun | null {
  if (cpuChoices(state).length > 1) return state
  if (
    state.stage !== 'battle' ||
    !state.match ||
    state.match.result ||
    state.match.board.position.t !== 1
  )
    return null
  for (const turn of legalVariantTurns(
    state.match.board,
    constructedView(state.match, 1).hand,
  )) {
    try {
      const next = applySoloRunCommand(state, { kind: 'turn', turn })
      if (cpuChoices(next).length > 1) return next
    } catch {
      // Illegal under card rules; not a usable opening.
    }
  }
  return null
}
const prefixes: Prefix[] = run.commands.map((_, index) =>
  run.commands.slice(0, index),
)
let before: SoloRun | null = null
for (const prefix of prefixes) {
  before = findCpuWitness(replaySoloRun(config, prefix))
  if (before) break
}
if (!before) {
  let witness = startSoloRun({ ...config, worldId: 'ashen-checkmate' })
  while (witness.stage === 'battle' || witness.stage === 'reward') {
    if (witness.stage === 'battle') {
      before = findCpuWitness(witness)
      if (before) break
      witness = play(witness)
      continue
    }
    let rewarded = false
    for (const cardId of runRewardOptions(witness)) {
      try {
        witness = applySoloRunCommand(witness, { kind: 'add', cardId })
        rewarded = true
        break
      } catch {
        /* A reward may only be legal as an upgrade. */
      }
    }
    if (!rewarded)
      witness = applySoloRunCommand(witness, { kind: 'skip-reward' })
    if (witness.round === 0)
      witness = applySoloRunCommand(witness, { kind: 'route', route: 'bold' })
  }
}
assert.ok(before, 'a legal position with a CPU choice exists')
const expected = chooseConstructedCpuTurn(
  constructedView(before.match!, -1),
  runDifficulty(before),
)
assert.ok(expected, 'the CPU has a reply')
const honest = JSON.parse(encodeRunSave(before))
honest.commands = [...before.commands, { kind: 'turn', turn: expected }]
assert.doesNotThrow(() => verifyRunJournal(JSON.stringify(honest)))
const forged = cpuChoices(before).find(
  (turn) => JSON.stringify(turn) !== JSON.stringify(expected),
)
assert.ok(forged, 'an alternative CPU turn exists')
const tampered = JSON.parse(encodeRunSave(before))
tampered.commands = [...before.commands, { kind: 'turn', turn: forged }]
assert.throws(
  () => verifyRunJournal(JSON.stringify(tampered)),
  /does not match the CPU/,
)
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
