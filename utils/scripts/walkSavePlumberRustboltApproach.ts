import assert from 'node:assert/strict'
import {
  RUSTBOLT_APPROACH_RISES,
  TILE,
} from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'

export function walkRustboltApproach(
  run: PlumberRun,
  step: (frame: InputFrame) => void = (frame) => run.update(frame),
) {
  const deaths = run.deaths
  let hold = 0
  for (
    let ticks = 0;
    ticks < 18000 && !run.locked && run.mode === 'play';
    ticks++
  ) {
    const frame = emptyInput()
    const vent = run.vents.find(
      (v) => v.x - run.hero.x > 24 && v.x - run.hero.x < 56,
    )
    if (
      vent &&
      run.ground &&
      hold === 0 &&
      Array.from({ length: 61 }, (_, i) => i).some(
        (i) => run.ventActiveAt(vent, run.tick + i) === 2,
      )
    ) {
      step(frame)
      continue
    }
    frame.held.right = true
    const rise = RUSTBOLT_APPROACH_RISES.find(
      (col) => run.hero.x < col * TILE && col * TILE - run.hero.x < 38,
    )
    if (hold > 0) {
      frame.held.a = true
      hold--
    } else if (rise !== undefined && run.ground) {
      frame.held.a = true
      frame.pressed.a = true
      hold = 26
    }
    step(frame)
  }
  assert.equal(
    run.mode,
    'play',
    `forge approach at col ${Math.round(run.hero.x / TILE)}, tick ${run.tick}, hearts ${run.hearts}`,
  )
  assert.ok(run.locked, 'the entire forge approach reaches the boss arena')
  assert.equal(run.deaths, deaths, 'no deaths on the forge approach')
  assert.ok(run.checkpoints.every((checkpoint) => checkpoint.reached))
}
