import assert from 'node:assert/strict'
import { CAMPAIGN, TILE, parseStage } from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { frame } from './savePlumberCanopiesRoute'

const def = CAMPAIGN.find((stage) => stage.code === '7-4')!
assert.equal(def.name, 'Market Clock Spire')
assert.ok(def.trapezeGear)
assert.equal(parseStage(def).spawns.filter((s) => s.kind === 'gear').length, 1)
assert.ok(
  parseStage(def).spawns.some(
    (s) => s.kind === 'checkpoint' && s.col === 266,
  ),
)

// Start in the existing sealed clock chamber to isolate the moving reward.
// The full map-to-map replay remains a separate acceptance requirement.
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        return row === 7
          ? clean.slice(0, 185) + '@' + clean.slice(186)
          : clean
      }),
    },
  },
)
const deck = run.platforms.find((platform) => platform.trapeze)!
assert.ok(deck)
const gear = run.gear!
const initialX = gear.x
for (let i = 0; i < 60; i++) {
  frame(run)
  assert.equal(gear.x, deck.x + deck.w / 2)
  assert.equal(gear.y, deck.y - 10)
}
assert.ok(Math.abs(gear.x - initialX) > TILE)
assert.equal(gear.taken, false)

for (let i = 0; i < 300 && !gear.taken; i++) {
  const error = gear.x - run.hero.x
  frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
}
assert.ok(gear.taken, 'ordinary movement catches the moving Gear')
assert.ok(run.gears.has(def.code))
assert.equal(run.deaths, 0)
console.log('Market Clock Spire: moving pendulum Gear and clock checkpoint')
