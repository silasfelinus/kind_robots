import assert from 'node:assert/strict'
import {
  ENEMIES,
  ENEMY_KINDS,
  createEnemies,
  findHit,
  stepEnemies,
} from '../bhopRing/enemies'
import {
  MOVE,
  TICK,
  newBody,
  speedOf,
  stepMovement,
  type MoveInput,
} from '../bhopRing/movement'
import { seededRandom } from '../bhopRing/random'
import { BhopRun, draftFor, readRunSave, scoreRound } from '../bhopRing/run'
import { buildBhopReview } from '../bhopRing/review'

const input = (patch: Partial<MoveInput> = {}): MoveInput => ({
  forward: 1,
  side: 0,
  yaw: 0,
  turn: 0,
  jump: false,
  assist: false,
  ...patch,
})

function travel(seconds: number, make: (tick: number) => MoveInput) {
  const body = newBody(0, 0)
  for (let tick = 0; tick < seconds / TICK; tick++)
    stepMovement(body, make(tick))
  return body
}

const running = travel(3, () => input())
assert.ok(speedOf(running) <= MOVE.groundSpeed + 0.01)
assert.ok(speedOf(running) > MOVE.groundSpeed * 0.8)
assert.ok(running.z < 0, 'yaw 0 runs along -z')

const hopping = travel(5, () => input({ jump: true }))
assert.ok(
  speedOf(hopping) < MOVE.groundSpeed + 1.5,
  'hopping in a straight line is not free speed',
)

const weave = (tick: number, assist: boolean): MoveInput => {
  const time = tick * TICK
  const yaw = Math.sin(time * 5) * 0.6
  const turn = yaw - Math.sin((time - TICK) * 5) * 0.6
  const side = assist ? 0 : turn > 0 ? -1 : 1
  return input({ jump: true, yaw, turn, side, assist })
}
const strafing = travel(6, (tick) => weave(tick, false))
assert.ok(speedOf(strafing) > 15, `strafing gains speed: ${speedOf(strafing)}`)
assert.ok(speedOf(strafing) <= MOVE.maxSpeed)
const assisted = travel(6, (tick) => weave(tick, true))
assert.ok(Math.abs(speedOf(assisted) - speedOf(strafing)) < 1)
const landed = travel(8, (tick) =>
  tick < 6 / TICK ? weave(tick, false) : input(),
)
assert.ok(speedOf(landed) < 9, 'staying on the ground loses the speed')

for (let seed = 0; seed < 200; seed++)
  for (let round = 1; round < 12; round++) {
    const hand = draftFor(seed, round)
    assert.equal(new Set(hand).size, 3)
    assert.deepEqual(hand, draftFor(seed, round))
    if (round < 3) assert.ok(hand.every((kind) => ENEMIES[kind].threat < 3))
  }

const bot = (run: BhopRun, tick: number) => {
  const home = Math.atan2(run.body.x, run.body.z)
  return input({
    ...weave(tick, true),
    yaw: home + Math.sin(tick * TICK * 5) * 0.5,
  })
}
const first = new BhopRun(7)
assert.equal(first.step(input()).length, 0, 'nothing moves before begin()')
first.begin()
for (let tick = 0; tick < 30 / TICK && first.phase === 'running'; tick++)
  first.step(bot(first, tick))
assert.equal(first.phase, 'draft')
assert.ok(first.result!.seconds < 20)
const outsider = ENEMY_KINDS.find((kind) => !first.offers.includes(kind))!
assert.equal(first.pick(outsider), false, 'only offered enemies can be drafted')
const drafted = first.save()!
assert.ok(drafted.drafting)
const resumed = new BhopRun(drafted.seed, readRunSave(drafted)!)
assert.deepEqual(resumed.offers, first.offers)
assert.ok(resumed.pick(resumed.offers[0]!))
assert.equal(resumed.round, 2)
assert.deepEqual(resumed.roster, [first.offers[0]])
assert.equal(resumed.world.enemies.length, ENEMIES[first.offers[0]!].pack)

for (const kind of ENEMY_KINDS) {
  const outcome = [false, false]
  for (let seed = 0; seed < 25; seed++) {
    const run = new BhopRun(seed, {
      version: 1,
      seed,
      round: 2,
      hearts: 3,
      score: 0,
      roster: [kind],
      drafting: false,
    })
    run.begin()
    for (let tick = 0; tick < 40 / TICK && run.phase === 'running'; tick++)
      run.step(bot(run, tick))
    if (run.phase === 'draft') outcome[0] = true
    if (run.hits > 0) outcome[1] = true
  }
  assert.ok(outcome[0], `${kind} can be beaten by simple hopping`)

  const world = createEnemies([kind], 2, 90, seededRandom(3))
  const home = world.enemies[0]!
  const target =
    kind === 'spinner' ? newBody(0, 20) : newBody(home.x, home.z + 20)
  let touched = false
  for (let tick = 0; tick < 60 / TICK && !touched; tick++) {
    stepEnemies(world, target, Math.PI, seededRandom(tick))
    if (kind === 'magnet' || kind === 'sweeper' || kind === 'minelayer') {
      const danger =
        world.hazards.find((entry) => entry.life < 20) ?? world.enemies[0]!
      target.x = danger.x
      target.z = danger.z
    }
    touched = findHit(world, target) !== null
  }
  assert.ok(touched, `${kind} can hurt a player who stands still`)
}

const doomed = new BhopRun(1, {
  version: 1,
  seed: 1,
  round: 5,
  hearts: 1,
  score: 900,
  roster: ['hound', 'hound', 'hound', 'hound'],
  drafting: false,
})
doomed.begin()
for (let tick = 0; tick < 60 / TICK && doomed.phase === 'running'; tick++)
  doomed.step(input({ forward: 0 }))
assert.equal(doomed.phase, 'over')
assert.equal(doomed.hearts, 0)
assert.equal(doomed.save(), null, 'a finished run cannot be continued')

const full = scoreRound(4, ['shy'], 5, 0, false)
const easy = scoreRound(4, ['shy'], 5, 0, true)
assert.ok(easy.total < full.total)
assert.ok(scoreRound(4, ['shy'], 5, 1, false).total < full.total)
assert.ok(scoreRound(4, ['lobber'], 5, 0, false).total < full.total)

for (const bad of [
  null,
  {},
  { ...drafted, version: 2 },
  { ...drafted, hearts: 9 },
  { ...drafted, roster: ['dragon'] },
  { ...drafted, round: 4 },
])
  assert.equal(readRunSave(bad), null)

assert.equal(buildBhopReview({ target: 'general', note: '  ' }), null)
assert.equal(buildBhopReview({ target: 'dragon', note: 'hi' }), null)
assert.match(
  buildBhopReview({ target: 'hound', note: 'slower' })!.title,
  /Dust Hound/,
)

console.log('Bhop Ring rules verified.')
