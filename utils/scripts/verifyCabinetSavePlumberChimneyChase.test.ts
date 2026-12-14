// t-075: the inherited 7-2 spine and Rose rails survive. The new roof
// climb has a real rising hazard, one bell respite and a faster final leg.
// Localized starting positions only; the climb uses real input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CHIMNEY_CHASE,
  TILE,
  chimneyRoofRow,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import type { emptyInput } from '../arcade/types'
import { frame } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-2')
const def = CAMPAIGN[index]!
const chase = CHIMNEY_CHASE
const stage = parseStage(def)
assert.equal(stage.cols, chase.to + 1)
assert.ok(chimneyRoofRow(chase.to) < chimneyRoofRow(chase.from))
assert.ok(chase.finalRise > chase.rise)
assert.ok(
  stage.spawns.some((s) => s.kind === 'checkpoint' && s.col === chase.bell),
)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'goal').map((s) => [s.col, s.row]),
  [[chase.to - 4, chimneyRoofRow(chase.to - 4) - 1]],
)
assert.equal(def.switchBlocks?.length, 3, 'Rose shortcuts remain')

function fromMap(heroine: number) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-2', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  const mode = () => run.mode as string
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && mode() !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && mode() !== 'play'; j++) frame(run)
  }
  assert.equal(mode(), 'play')
  assert.equal(run.stage.code, '7-2')
  assert.equal(run.sootTideY, null)
  return run
}
function place(run: PlumberRun, col: number) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = chimneyRoofRow(col) * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
}

// Standing still in the chase is not a viable route. No movement or
// damage immunity is injected; the tide itself ends the attempt.
{
  const run = fromMap(3)
  place(run, chase.from + 2)
  const y = run.sootTideY!
  assert.ok(y > run.hero.y + HERO_TALL)
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(run.sootTideY! < y)
  for (let i = 0; i < 1000 && run.mode === 'play'; i++) frame(run)
  assert.equal(run.mode, 'dying')
}

// The saved checkpoint pauses the soot once. The same controller then
// plays the climb through to the goal, with two shared-moveset heroines.
for (const heroine of [0, 3]) {
  const run = fromMap(heroine)
  place(run, chase.from + 2)
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  let ticks = 0
  let pause = false
  while (run.mode === 'play' && ticks < 5000) {
    run.update(pilot.pilotInput())
    if (run.sootTidePause > 0) pause = true
    ticks++
  }
  assert.equal(run.mode, 'clear', `heroine ${heroine}: roof ascent`)
  assert.equal(run.deaths, 0)
  assert.ok(pause && run.sootBellReached)
  assert.ok(
    run.checkpoints.some(
      (flag) =>
        flag.reached && Math.abs(flag.x - (chase.bell + 0.5) * TILE) < 1,
    ),
  )
  console.log(
    `Chimney Lantern Chase extension, heroine ${heroine}: ${(ticks / 60).toFixed(2)} s, bell reached, zero deaths`,
  )
}
