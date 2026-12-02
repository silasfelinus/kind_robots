// Real-input traversal of the long Drip Parlour wings, shared by the
// overworld, ordinary/ceiling regressions and route timing report.
import assert from 'node:assert/strict'
import {
  DRIP_GALLERIES,
  hushDoorOffset,
  hushDrip,
  TILE,
} from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'

export function walkDripGalleries(
  run: PlumberRun,
  step: (frame: InputFrame) => void = (frame) => run.update(frame),
  first = 0,
) {
  for (const [index, room] of DRIP_GALLERIES.entries()) {
    if (index < first) continue
    const start = (room.col + room.entry!) * TILE + TILE / 2
    assert.equal(run.hero.x, start, room.name + ' arrival')
    const side = hushDrip(room, room.flips?.length ?? 0)
    const target = (room.col + hushDoorOffset(room, side)) * TILE + TILE / 2
    const direction = side === 'right' ? 1 : -1
    const obstacles = (room.hops ?? []).map(
      (col) => (room.col + col) * TILE + TILE / 2,
    )
    let hold = 0
    let jumps = 0
    for (let tick = 0; tick < 12000; tick++) {
      if (Math.abs(run.hero.x - target) < 3 && run.ground) break
      const frame = emptyInput()
      const error = target - run.hero.x - run.hero.vx * 4
      if (error > 3) frame.held.right = true
      if (error < -3) frame.held.left = true
      const approach = obstacles.some((x) => {
        const distance = (x - run.hero.x) * direction
        return distance >= 0 && distance < 42
      })
      if (hold > 0) {
        frame.held.a = true
        hold--
      } else if (run.ground && approach) {
        frame.held.a = true
        frame.pressed.a = true
        hold = 24
        jumps++
      }
      step(frame)
      assert.equal(run.mode, 'play', room.name + ' stays playable')
    }
    assert.ok(Math.abs(run.hero.x - target) < 10, room.name + ' far door')
    assert.ok(run.ground)
    assert.ok(jumps >= obstacles.length, room.name + ' furniture crossed')
    assert.equal(run.hushDripNow(index + 3), side)
    const door = emptyInput()
    door.pressed.down = true
    step(door)
    assert.equal(run.mode, 'play')
  }
  assert.equal(run.hero.x, 108 * TILE + TILE / 2, 'arrives in Final Hallway')
}
