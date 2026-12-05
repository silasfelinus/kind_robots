import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import seedBurst from '../arcade/games/seedBurst'
import {
  FLOWER_ARENAS,
  FlowerShow,
  REGULATION,
  LAST_BLOOM,
  DIZZY_TICKS,
} from '../arcade/seedBurst/flowerShow'
import { isWebGLInstance, type InputFrame } from '../arcade/types'
const quiet = { play: () => {} }
const frame = (button?: keyof InputFrame['held']): InputFrame => {
  const held = {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
  }
  const pressed = { ...held }
  if (button) {
    Object.assign(held, { [button]: true })
    Object.assign(pressed, { [button]: true })
  }
  return { held, pressed }
}
assert.equal(FLOWER_ARENAS.length, 8)
for (const seats of [2, 3, 4]) {
  for (let arena = 0; arena < 8; arena++) {
    const match = new FlowerShow(seats, mulberry32(5), quiet)
    match.arenaIndex = arena
    match.update([frame('a')])
    assert.equal(match.players.length, seats)
    assert.equal(match.phase, 'regulation')
    const before = match.players[1]!.k
    match.update([frame('a'), frame('left')])
    assert.equal(match.pods[0]?.owner, 0)
    assert.notEqual(
      match.players[1]!.k,
      before,
      'second seat moves independently',
    )
    for (let tick = 0; tick < REGULATION + LAST_BLOOM; tick++) {
      const inputs = Array.from({ length: seats }, (_, i) =>
        frame(tick % 155 === i ? 'a' : tick % 2 ? 'down' : 'right'),
      )
      match.update(inputs)
    }
    assert.equal(match.phase, 'podium')
    assert.equal(match.ring, 3)
    assert.equal(match.podium.length, seats)
    assert.equal(new Set(match.podium).size, seats)
    assert.ok(
      match.regulation[match.podium[0]!]! >=
        match.regulation[match.podium[seats - 1]!]!,
    )
  }
}
{
  const match = new FlowerShow(2, mulberry32(8), quiet)
  match.start()
  const a = match.players[0]!,
    b = match.players[1]!
  a.k = 16
  b.k = 17
  match.grid[16] = 0
  match.grid[17] = 0
  match.update([frame('a'), frame()])
  for (let i = 0; i < 119; i++) match.update([frame(), frame()])
  assert.equal(match.beds.get(17), 0)
  assert.equal(b.dizzy, DIZZY_TICKS)
  assert.equal(a.dizzy, 0)
  assert.ok(match.drops.has(b.k))
  for (let i = 0; i < DIZZY_TICKS; i++) match.update([frame(), frame()])
  assert.equal(b.dizzy, 0)
  b.k = 47
  a.k = 47
  a.curse = 'reverse'
  a.cursed = 300
  a.pass = 0
  b.pass = 0
  match.update([frame(), frame()])
  assert.equal(b.curse, 'reverse')
  assert.equal(a.curse, null)
  match.update([frame(), frame()])
  assert.equal(
    b.curse,
    'reverse',
    'contact cooldown prevents immediate passback',
  )
}
{
  const game = seedBurst.create({
    rng: mulberry32(9),
    sound: quiet,
    demo: false,
    hiScore: 0,
    players: 2,
    selectScreen: true,
    resume: { v: 1, season: 2, score: 12345 },
  })
  assert.ok(!isWebGLInstance(game), 'Seed Burst uses the 2D cabinet')
  const before = JSON.stringify(game.save)
  game.update(frame('down'))
  game.update(frame('a'))
  assert.ok(game.menuOpen)
  game.update(frame('a'))
  assert.equal(game.menuOpen, false)
  assert.equal(game.scoreBoard, null)
  for (let i = 0; i < REGULATION + LAST_BLOOM; i++)
    game.update(frame(), [frame(), frame()])
  assert.ok(game.menuOpen)
  game.update(frame('b'))
  assert.equal(
    JSON.stringify(game.save),
    before,
    'Flower Show cannot overwrite Tour checkpoint',
  )
}
console.log(
  'Flower Show: eight arenas, 2/3/4 seats, terminal podium, rival stuns, spore handoff and save isolation',
)
