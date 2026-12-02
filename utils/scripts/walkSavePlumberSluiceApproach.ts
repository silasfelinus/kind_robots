// Shared actual-input approach for campaign progression and timing.
// No teleport through the new terraced dam approach.
import assert from 'node:assert/strict'
import {
  SLUICE_APPROACH_END,
  SLUICE_APPROACH_RISES,
  TILE,
} from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'

export function walkSluiceApproach(
  run: PlumberRun,
  step: (frame: InputFrame) => void = (frame) => run.update(frame),
) {
  const target = (SLUICE_APPROACH_END - 3) * TILE + TILE / 2
  const deaths = run.deaths
  let hold = 0
  let ticks = 0
  while (run.mode === 'play' && run.hero.x < target && ticks < 18000) {
    const frame = emptyInput()
    frame.held.right = true
    const rise = SLUICE_APPROACH_RISES.find(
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
    ticks++
  }
  assert.equal(run.mode, 'play', 'the whole dam approach is traversable')
  assert.ok(run.hero.x >= target, 'reaches the last terrace')
  assert.equal(run.deaths, deaths, 'no deaths on the approach')
  for (let i = 0; i < 20; i++) step(emptyInput())
  return ticks
}
