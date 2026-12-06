import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { CATALOG_VERSION, STARTER_DECKS } from '../checkmateChaos/cards'
import {
  createGame,
  initialPosition,
  playMove,
  toFen,
  type Game,
} from '../checkmateChaos/chess'
import {
  chooseChessCpuMove,
  chooseConstructedCpuTurn,
  chooseSharedCpuTurn,
  type CpuDifficulty,
} from '../checkmateChaos/cpu'
import {
  applyConstructedTurn,
  constructedView,
  createConstructedMatch,
  replayConstructed,
  type ConstructedCommand,
  type ConstructedConfig,
} from '../checkmateChaos/constructedMatch'
import {
  applySharedTurn,
  createSharedMatch,
  replayShared,
  sharedView,
  SHARED_POOL_VERSION,
  SHARED_POOL,
  type SharedCommand,
  type SharedConfig,
} from '../checkmateChaos/sharedMatch'
import type { Color } from '../checkmateChaos/effectSlots'

const started = performance.now()
const summaries: {
  format: string
  plies: number
  result: string
  meanMs: number
  peakMs: number
}[] = []

function timer() {
  let total = 0
  let peak = 0
  let plies = 0
  return {
    choose<T>(select: () => T): T {
      const start = performance.now()
      const result = select()
      const elapsed = performance.now() - start
      total += elapsed
      peak = Math.max(peak, elapsed)
      plies++
      assert.ok(elapsed < 30000, 'CPU exceeded browser worker deadline')
      return result
    },
    report(format: string, result: unknown) {
      summaries.push({
        format,
        plies,
        result: JSON.stringify(result),
        meanMs: Math.round(total / Math.max(1, plies)),
        peakMs: Math.round(peak),
      })
    },
  }
}

function level(ply: number): CpuDifficulty {
  // Exercise all levels without turning this smoke test into a tournament.
  return ply === 0 ? 'hard' : ply === 1 ? 'normal' : 'easy'
}

for (const format of ['classic', '960'] as const) {
  const clock = timer()
  let game: Game = createGame(initialPosition(format, 77))
  for (let ply = 0; ply < 600 && !game.result; ply++) {
    const move = clock.choose(() => chooseChessCpuMove(game, level(ply)))
    assert.ok(move, format + ': live match must offer a move')
    const actor = game.position.t
    game = playMove(game, move)
    assert.equal(game.position.t, -actor)
  }
  assert.ok(game.result, format + ': simulation must reach a terminal result')
  assert.equal(chooseChessCpuMove(game), null)
  clock.report(format, game.result)
}

const fen = toFen(initialPosition('classic'))
const constructedConfig: ConstructedConfig = {
  version: 1,
  catalogVersion: CATALOG_VERSION,
  initialFen: fen,
  seed: 4721,
  scenario: null,
  decks: { 1: STARTER_DECKS[0].cards, [-1]: STARTER_DECKS[1].cards },
}
let constructed = createConstructedMatch(constructedConfig)
const constructedLog: ConstructedCommand[] = []
const constructedClock = timer()
for (let ply = 0; ply < 200 && !constructed.result; ply++) {
  const actor = constructed.board.position.t as Color
  const view = constructedView(constructed, actor)
  const command = constructedClock.choose(() =>
    chooseConstructedCpuTurn(view, level(ply)),
  )
  assert.ok(command, 'Constructed live match must offer a complete turn')
  constructed = applyConstructedTurn(constructed, command)
  constructedLog.push(command)
  assert.equal(constructed.board.ply, ply + 1)
  assert.equal(constructed.board.position.t, -actor)
  const instances = [
    ...constructed.zones[1].hand,
    ...constructed.zones[1].deck,
    ...constructed.zones[1].discard,
    ...constructed.zones[-1].hand,
    ...constructed.zones[-1].deck,
    ...constructed.zones[-1].discard,
    ...constructed.board.slots,
  ].map((card) => card.instanceId)
  assert.equal(instances.length, 30)
  assert.equal(new Set(instances).size, 30)
}
assert.ok(constructed.result, 'Constructed must finish by the ply cap')
assert.deepEqual(
  replayConstructed(constructedConfig, constructedLog),
  constructed,
)
assert.equal(
  chooseConstructedCpuTurn(
    constructedView(constructed, constructed.board.position.t as Color),
  ),
  null,
)
constructedClock.report('constructed', constructed.result)

const sharedConfig: SharedConfig = {
  version: 1,
  catalogVersion: CATALOG_VERSION,
  poolVersion: SHARED_POOL_VERSION,
  initialFen: fen,
  seed: 2179,
  scenario: null,
}
let shared = createSharedMatch(sharedConfig)
const sharedLog: SharedCommand[] = []
const sharedClock = timer()
for (let ply = 0; ply < 200 && !shared.result; ply++) {
  const view = sharedView(shared)
  const command = sharedClock.choose(() =>
    chooseSharedCpuTurn(view, level(ply)),
  )
  assert.ok(command, 'Shared live match must offer a complete turn')
  const previous = shared
  shared = applySharedTurn(shared, command)
  sharedLog.push(command)
  assert.equal(shared.board.ply, ply + 1)
  assert.equal(shared.board.position.t, -previous.board.position.t)
  for (let index = 0; index < 3; index++) {
    if (
      !command.card ||
      previous.row[index]?.instanceId !== command.card.instanceId
    ) {
      assert.deepEqual(shared.row[index], previous.row[index])
    }
  }
  const instances = [
    ...shared.row.filter((item) => item !== null),
    ...shared.pile.deck,
    ...shared.pile.discard,
    ...shared.board.slots,
  ].map((card) => card.instanceId)
  assert.equal(instances.length, SHARED_POOL.length)
  assert.equal(new Set(instances).size, SHARED_POOL.length)
}
assert.ok(shared.result, 'Shared must finish by the ply cap')
assert.deepEqual(replayShared(sharedConfig, sharedLog), shared)
assert.equal(chooseSharedCpuTurn(sharedView(shared)), null)
sharedClock.report('shared', shared.result)
console.table(summaries)
console.log(
  'Four full CPU matches and card conservation/replay passed in ' +
    Math.round(performance.now() - started) +
    'ms',
)
