// Save the Plumber 1-1 Rainy Courtyard secret (conductor save-the-plumber
// t-021, GEN2-WORLDS.md 1-1): the Golden Gear sits on the gutter high road,
// whose ledges lie folded until a kicked rivet roller slams the rusted valve
// against the plateau wall. The wrench and Bottled Storm can't turn it. Played
// with real inputs: stun, kick, climb the raised gutter and take the Gear.
import assert from 'node:assert/strict'
import { SOLID_LEDGE, TILE, WORLD_ONE } from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import { readPlumberSave } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Game = ReturnType<typeof createSavePlumberPreview>

const options = () => ({
  rng: () => 0.37,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})

function frame(
  game: Game,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

const def = WORLD_ONE.find((stage) => stage.code === '1-1')!
const rust = def.rustValve!
assert.ok(rust, '1-1 authors a rusted gutter valve')
const solidAt = (game: Game, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * game.stage.cols + col]
const ledgesUp = (game: Game) =>
  rust.ledges.every((ledge) => {
    for (let col = ledge.from; col <= ledge.to; col++)
      if (solidAt(game, col, ledge.row) !== SOLID_LEDGE) return false
    return true
  })

function fresh(): Game {
  const game = createSavePlumberPreview(options())
  game.loadStage(0)
  game.mode = 'play'
  assert.equal(game.stage.code, '1-1')
  return game
}

/** Stand her on the ground at `col` (feet on row `feetRow`), facing right. */
function standAt(game: Game, col: number, feetRow: number) {
  game.hero.x = col * TILE + TILE / 2
  game.hero.y = feetRow * TILE - HERO_TALL
  game.hero.vx = game.hero.vy = 0
  game.ground = true
  frame(game, ['right'])
  for (let i = 0; i < 6; i++) frame(game)
}

/** One real jump toward `col`, steering while airborne; returns feet row. */
function hop(game: Game, col: number): number {
  const target = col * TILE + TILE / 2
  frame(game, ['a'], ['a'])
  for (let f = 0; f < 90; f++) {
    const dx = target - game.hero.x
    const held: ArcadeButton[] = f <= 16 ? ['a'] : []
    if (Math.abs(dx) > 3) held.push(dx > 0 ? 'right' : 'left')
    frame(game, held)
    if (f > 3 && game.ground) break
  }
  for (let i = 0; i < 8; i++) frame(game)
  return Math.round((game.hero.y + HERO_TALL) / TILE)
}

// Folded at the start: no gutter ledges, valve shut, a roller on the yard.
{
  const game = fresh()
  assert.ok(game.rustValve && !game.rustValve.open, 'the valve starts rusted')
  for (const ledge of rust.ledges)
    for (let col = ledge.from; col <= ledge.to; col++)
      assert.equal(solidAt(game, col, ledge.row), 0, 'gutter ledges are folded')
  assert.ok(
    game.foes.some((foe) => foe.kind === 'rivet-roller'),
    'a rivet roller patrols the yard below the gutter',
  )
  assert.equal(game.gear?.taken, false)
}

// The wrench can't budge it, and neither can a Bottled Storm gust.
{
  const game = fresh()
  game.foes.length = 0
  standAt(game, rust.col - 1, rust.row + 1)
  frame(game, [], ['x'])
  for (let i = 0; i < 30; i++) frame(game)
  assert.equal(game.rustValve!.open, false, 'a wrench swing does not turn it')
  game.power = 'bottled-storm'
  standAt(game, rust.col - 4, rust.row + 1)
  frame(game, [], ['x'])
  for (let i = 0; i < 60; i++) frame(game)
  assert.equal(game.rustValve!.open, false, 'a gust does not turn it')
  assert.equal(ledgesUp(game), false)
}

// Stun the roller, kick it into the valve, climb the gutter, take the Gear.
{
  const game = fresh()
  const roller = game.foes.find((foe) => foe.kind === 'rivet-roller')!
  game.foes.splice(0, game.foes.length, roller)
  const rollerCol = Math.floor(roller.x / TILE)
  standAt(game, rollerCol - 2, rust.row + 1)
  // Let it wake and roll to her, then wrench it into a stun.
  let stunned = false
  for (let f = 0; f < 120 && !stunned; f++) {
    const near = roller.x - game.hero.x < 34
    frame(game, [], near ? ['x'] : [])
    stunned = roller.state === 'stunned'
  }
  assert.ok(stunned, 'the wrench stuns the rivet roller')
  for (let i = 0; i < 22; i++) frame(game)
  // Down+X lifts it; X throws it east along the yard.
  frame(game, ['down'], ['x'])
  assert.equal(game.heldRoller, roller, 'she lifts the stunned roller')
  for (let i = 0; i < 22; i++) frame(game, ['right'])
  frame(game, [], ['x'])
  assert.equal(roller.state, 'kicked', 'the throw sends it rolling')
  for (let f = 0; f < 120 && !game.rustValve!.open; f++) frame(game)
  assert.ok(game.rustValve!.open, 'the thrown roller slams the valve open')
  assert.ok(ledgesUp(game), 'the gutter ledges unfold')
  assert.ok(roller.fade > 0, 'the roller is spent against the valve')

  // Climb: ground -> first ledge -> raised ledges -> gutter.
  const [low, high] = rust.ledges
  standAt(game, 108, 19)
  assert.equal(hop(game, 112), 16, 'onto the ledge above the yard')
  assert.equal(hop(game, low!.from + 1), low!.row, 'onto the raised ledge')
  assert.equal(hop(game, high!.from + 1), high!.row, 'onto the gutter ledge')
  for (let f = 0; f < 3 && !game.gear!.taken; f++) hop(game, high!.from + 1)
  assert.ok(game.gear!.taken, 'a jump from the gutter takes the Gear')
  assert.ok(game.gears.has('1-1'))
  assert.deepEqual(readPlumberSave(game.save)!.gears, ['1-1'])

  // A fresh visit folds the gutter again, but the Gear stays found.
  game.loadStage(0)
  assert.equal(game.rustValve!.open, false)
  assert.equal(ledgesUp(game), false)
  assert.equal(game.gear!.taken, true)
}

console.log(
  'Save the Plumber 1-1 rust valve: wrench and gust refused, thrown roller raises the gutter, Gear taken and saved',
)
