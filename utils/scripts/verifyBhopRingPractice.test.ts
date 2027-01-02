import assert from 'node:assert/strict'
import test from 'node:test'
import { MOVE, TICK, speedOf } from '../bhopRing/movement'
import {
  advancePractice,
  PracticeRun,
  type PracticeStep,
} from '../bhopRing/practice'
import { arenaRadius, BhopRun } from '../bhopRing/run'

test('practice uses a short empty ring from rest without changing normal starts', () => {
  const practice = new PracticeRun()
  const ranked = new BhopRun(1)

  assert.ok(practice.arena < ranked.arena)
  assert.equal(speedOf(practice.body), 0)
  assert.ok(Math.abs(speedOf(ranked.body) - MOVE.groundSpeed) < 1e-9)
  assert.equal(ranked.arena, arenaRadius(1))
  assert.deepEqual(practice.roster, [])
  assert.deepEqual(practice.assists, [])
})

test('skipping the hop or reaching running speed alone does not clear the lesson', () => {
  assert.equal(advancePractice('hop', { speed: 20, chain: 1 }), 'hop')
  assert.equal(advancePractice('strafe', { speed: 12, chain: 5 }), 'strafe')
  assert.equal(advancePractice('strafe', { speed: 20, chain: 0 }), 'strafe')
})

for (const assist of [false, true]) {
  test(`real movement completes all four practice steps (assist: ${assist})`, () => {
    const run = new PracticeRun()
    const visited: PracticeStep[] = ['run']
    let step: PracticeStep = 'run'
    let yaw = run.startYaw
    let reachedMiddle = false
    run.begin()

    for (let tick = 0; tick < 2400 && !reachedMiddle; tick++) {
      let turn = 0
      if (step === 'strafe') turn = 1.7 * TICK
      if (step === 'finish') {
        const off = Math.atan2(run.body.x, run.body.z) - yaw
        turn = Math.atan2(Math.sin(off), Math.cos(off))
      }
      yaw += turn

      const events = run.step({
        forward: 1,
        side: step === 'strafe' && !assist ? -1 : 0,
        yaw,
        turn,
        jump: assist || step === 'hop' || step === 'strafe',
        assist,
      })

      if (tick % 12 === 0) {
        const next = advancePractice(step, {
          speed: speedOf(run.body),
          chain: run.chain,
        })
        if (next !== step) visited.push(next)
        step = next
      }
      reachedMiddle = events.includes('clear')
    }

    assert.deepEqual(visited, ['run', 'hop', 'strafe', 'finish'])
    assert.equal(reachedMiddle, true)
  })
}
