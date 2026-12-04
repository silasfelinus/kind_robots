import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  SOLID_WATER,
  TILE,
  wharfCol,
  WHARF_APPROACH_LENGTH,
  WHARF_CARGO_LENGTH,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'

// Floating Wharves 2-1's test: the last channel before the goal is crossed on
// sinking piers in a cross-current, with clockwork minnows leaping between
// them. Played with real input from the far bank of the market.
const def = CAMPAIGN.find((stage) => stage.code === '2-1')!
const piers = def.sinkingPiers!
assert.ok(piers, '2-1 has a run of sinking piers')
assert.deepEqual(piers.cols, [309, 313, 317, 321].map(wharfCol))
const { from, to, push } = piers.current
assert.ok(push < 0, 'the cross-current shoves her back west')
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
for (let col = from; col <= to; col++) {
  assert.equal(at(col, piers.row), SOLID_WATER, `open water at col ${col}`)
  for (let row = 0; row < piers.row; row++)
    assert.equal(at(col, row), 0, `nothing but piers to stand on (${col})`)
}
const minnows = stage.spawns.filter(
  (spawn) => spawn.kind === 'minnow' && spawn.col >= from && spawn.col <= to,
)
assert.ok(minnows.length >= 3, 'clockwork minnows leap in the channel')
assert.equal(
  CAMPAIGN.filter((stage) => stage.sinkingPiers).length,
  1,
  'only the wharves end on sinking piers',
)

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
/** Stand on the west bank of the channel, minnows optional. */
function onBank(keepMinnows: boolean) {
  const run = new PlumberRun(options, { customLevel: def })
  frame(run)
  if (!keepMinnows) run.foes.length = 0
  else run.foes = run.foes.filter((foe) => foe.x > (from - 4) * TILE)
  run.hero = {
    x: (from - 3) * TILE + TILE / 2,
    y: (piers.row - 1) * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 20; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.ground, true)
  assert.notEqual(run.gurgle?.state, 'mounted', 'she crosses without Gurgle')
  return run
}
const pierPlatforms = (run: PlumberRun) =>
  run.platforms.filter((p) => p.kind === 'pier')

// Standing still on a pier is fatal: it settles under her while the current
// drags her west, until she goes under.
{
  const run = onBank(false)
  const first = pierPlatforms(run)[0]!
  const deck = first.y
  for (let i = 0; i < 200 && run.riding !== first; i++) {
    const near = run.hero.x > (from - 1) * TILE
    frame(run, ['right'], near && run.ground ? ['a'] : [])
  }
  assert.equal(run.riding, first, 'she lands on the first pier')
  for (let i = 0; i < 20; i++) frame(run)
  const settled = first.y
  const x = run.hero.x
  assert.ok(settled > deck, 'the pier sinks under her weight')
  for (let i = 0; i < 10 && run.riding === first; i++) frame(run)
  assert.ok(run.hero.x < x, 'the cross-current pushes her west')
  // The canvas draws the settling pier's planks, its bubbles and the
  // current's foam streaks.
  const styles = new Set<string>()
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle') styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  run.render(g)
  assert.ok(styles.has('#a9774a'), 'pier planks are drawn')
  assert.ok(styles.has('#cfefff'), 'a settling pier bubbles')
  assert.ok(styles.has('rgba(214, 244, 255, 0.7)'), 'the current foams west')
  const deaths = run.deaths
  for (let i = 0; i < 200 && run.mode === 'play'; i++) frame(run)
  assert.equal(run.mode, 'dying', 'idling on a sinking pier drowns her')
  const respawned = () => (run.mode as string) === 'play'
  for (let i = 0; i < 300 && !respawned(); i++) frame(run)
  assert.ok(respawned(), 'she respawns')
  assert.equal(run.deaths, deaths + 1)
  assert.ok(
    pierPlatforms(run).every((p) => p.y === p.baseY),
    'a respawn finds every pier afloat',
  )
}

// Hop pier to pier with real input, minnows leaping, to the far bank. The
// minnows leap on staggered beats: she waits on the bank for a gap in their
// rhythm (a window about 24 ticks wide), then runs without stopping.
{
  const run = onBank(true)
  for (let i = 0; i < 55; i++) frame(run)
  const deaths = run.deaths
  const score = run.score
  const rode = new Set<number>()
  let deepest = 0
  for (let i = 0; i < 900 && run.hero.x < (to + 3) * TILE; i++) {
    const deck = run.riding?.kind === 'pier' ? run.riding : null
    if (deck) {
      rode.add(deck.baseX)
      deepest = Math.max(deepest, deck.y - deck.baseY)
    }
    const edge = deck
      ? deck.x + deck.w - 6
      : run.hero.x < from * TILE
        ? (from - 1) * TILE
        : Infinity
    const hop = run.ground && run.hero.x > edge
    frame(run, ['right', ...(hop ? (['a'] as const) : [])], hop ? ['a'] : [])
    assert.equal(run.mode, 'play', `still crossing at tick ${i}`)
  }
  assert.ok(run.hero.x >= (to + 3) * TILE, 'she reaches the far bank')
  assert.equal(rode.size, piers.cols.length, 'she rides every pier')
  assert.ok(deepest > 0, 'each landing still sinks')
  assert.equal(run.deaths, deaths, 'no deaths on the crossing')
  assert.equal(run.hearts, 3, 'no minnow hits')
  assert.ok(run.score > score, 'tokens over the gaps')
  // Every pier bobs back up once she has left it.
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(
    pierPlatforms(run).every((p) => p.y === p.baseY),
    'empty piers rise back to their decks',
  )
  // Hop the dock step and run on to the goal valve.
  for (let i = 0; i < 600 && !run.cleared.length; i++)
    frame(run, ['right', 'a'], i % 40 === 0 ? ['a'] : [])
  assert.deepEqual(run.cleared, ['2-1'], 'the goal is beyond the channel')
}

console.log('Save the Plumber Floating Wharves sinking-pier test run: OK')

const expanded = parseStage(def)
assert.equal(expanded.cols, 355 + WHARF_APPROACH_LENGTH + WHARF_CARGO_LENGTH)
assert.ok(def.gurgleBarrel!.col / expanded.cols > 0.45)
assert.ok(def.gurgleBarrel!.col / expanded.cols < 0.55)
const clear = measureClearTime(CAMPAIGN.indexOf(def))
assert.ok(clear.cleared, 'the expanded harbour and cargo return clear')
assert.equal(clear.deaths, 0, 'the expert route clears without deaths')
console.log(`Floating Wharves full route: ${clear.seconds}s`)
