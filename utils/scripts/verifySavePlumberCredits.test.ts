import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { emptyInput, type InputFrame } from '../arcade/types'
import {
  CREDITS_SKIP_GRACE,
  createSavePlumberPreview,
  plumberCredits,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_ART } from '../arcade/games/savePlumberArt'
import { PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { CAMPAIGN } from '../arcade/games/savePlumberLevels'

// Save the Plumber rescue/ending credits (conductor save-the-plumber t-012):
// after the final finale the run rolls credits over the delivered credits-vista
// painting, skippable with A/Start, held still under calm motion, longer under
// slow reading, and only then ends.
type Run = {
  mode: string
  modeTimer: number
  over: boolean
  stageIndex: number
  stillCamera: boolean
  creditsTicks: number
  displayName: string
  setMode(mode: string, timer?: number): void
  update(input: InputFrame): void
  creditsLayout(t: number): { line: { words: string }; y: number }[]
}

const make = (options: { stillCamera?: boolean; slowReading?: boolean } = {}) =>
  createSavePlumberPreview({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    ...options,
  }) as unknown as Run

const idle = () => emptyInput()
const press = (button: 'a' | 'start') => {
  const input = emptyInput()
  input.pressed[button] = true
  return input
}

// The roll names the heroine, Teo and every campaign boss with her world.
const credits = plumberCredits('Rosa').map((line) => line.words)
assert.ok(credits.includes('Rosa'), 'credits star the heroine by name')
assert.ok(
  credits.some((w) => w.includes('Teo')),
  'credits name Teo, rescued',
)
for (const world of PLUMBER_WORLDS.slice(0, 8))
  assert.ok(
    credits.includes(`${world.boss.name} · ${world.name}`),
    `credits name ${world.boss.name}`,
  )
assert.ok(
  credits.every((w) => !w.includes('{name}')),
  'no unreplaced placeholder',
)

// The finale's last victory hands off to the credits instead of ending.
const finish = (run: Run) => {
  run.stageIndex = CAMPAIGN.length - 1
  run.setMode('victory', 1)
  run.update(idle())
  return run
}
const run = finish(make())
assert.equal(run.mode, 'credits', 'the final victory rolls credits')
assert.equal(run.over, false, 'the run is not over while credits roll')
assert.equal(run.modeTimer, run.creditsTicks)

// The press that left the finale cannot skip the roll in the same breath.
run.update(press('a'))
assert.equal(run.over, false, 'a press inside the grace window is ignored')
for (let i = 0; i < CREDITS_SKIP_GRACE; i++) run.update(idle())
run.update(press('start'))
assert.equal(run.over, true, 'Start skips the credits after the grace window')

// Left alone, the roll ends by itself.
const patient = finish(make())
let frames = 0
while (!patient.over && frames < 5000) {
  patient.update(idle())
  frames++
}
assert.equal(patient.over, true, 'credits end on their own')
assert.equal(frames, patient.creditsTicks, 'after exactly the roll length')

// Slow reading holds the roll longer.
assert.ok(make({ slowReading: true }).creditsTicks > make().creditsTicks)

// The roll scrolls: every line rises from below the screen to above it.
const moving = make()
const start = moving.creditsLayout(0)
const end = moving.creditsLayout(1)
assert.ok(
  start.every(({ y }) => y >= 270),
  'credits start below the screen',
)
assert.ok(
  end.every(({ y }) => y <= 0),
  'and finish above it',
)

// Calm motion never scrolls: every line shown sits on screen, pages hold
// still within a page, and every line is shown on some page.
const calm = make({ stillCamera: true })
const shown = new Set<string>()
for (let t = 0; t < 1; t += 0.01) {
  const layout = calm.creditsLayout(t)
  for (const { line, y } of layout) {
    assert.ok(y > 0 && y < 270, `calm line "${line.words}" is on screen`)
    shown.add(line.words)
  }
}
// Within a page nothing moves: two moments on the same page lay out identically.
assert.deepEqual(calm.creditsLayout(0.01), calm.creditsLayout(0.02))
for (const words of plumberCredits(calm.displayName).map((l) => l.words))
  assert.ok(shown.has(words), `calm motion still shows "${words || '(gap)'}"`)

// The roll paints the delivered credits-vista cutscene: its motion loop, else
// the still plate.
const source = readFileSync(
  new URL('../arcade/games/savePlumberPreview.ts', import.meta.url),
  'utf8',
)
assert.match(source, /this\.cutsceneArt\('credits-vista'\)/)
assert.match(source, /stagePlate\(PLUMBER_ART\.cutscene\(key\)\)/)
assert.equal(
  PLUMBER_ART.cutscene('credits-vista'),
  '/images/arcade/save-the-plumber/cutscenes/credits-vista.webp',
)

console.log(
  '✅ Save the Plumber rescue credits roll, skip, timing and calm motion',
)
