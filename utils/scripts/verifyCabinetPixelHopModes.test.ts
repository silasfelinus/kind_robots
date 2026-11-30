import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/pixelHop'
import { ARCADE_GAMES } from '../arcade/games'
import { boardConnected, cellKey } from '../arcade/games/pixelHopBoards'
import type { warBoard } from '../arcade/games/pixelHopModes'
import {
  HOP_PUZZLES,
  WAR_TICKS,
  WAR_STUN,
  puzzleUnlocked,
  warCounts,
  warSpawn,
  warWinners,
} from '../arcade/games/pixelHopModes'
import { readHopSave } from '../arcade/games/pixelHopPlanets'
import { emptyInput, type InputFrame } from '../arcade/types'

type Cell = { r: number; c: number }
type Hopper = Cell & { fr: number; fc: number; hop: number; falling: number }
type Probe = {
  mode: string
  score: number
  lives: number
  save: unknown
  scoreBoard: string | null
  mastered: readonly string[]
  me: Hopper
  peers: Array<{ me: Hopper; stun: number }>
  board: ReturnType<typeof warBoard>
  paint: number[][]
  brush: number
  hops: number
  clear: number
  screens: Array<{ kind: string }>
  warLeft: number
  warOwners: Map<string, number>
  startPuzzle(index: number): void
  startWar(index: number): void
  startCoop(index: number): void
  land(): void
  update(input: InputFrame, players?: InputFrame[]): void
}
function make(players = 1, resume?: unknown) {
  return create({
    rng: mulberry32(41),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    players,
    resume,
    selectScreen: true,
  }) as unknown as Probe
}
const frame = (key: 'up' | 'down' | 'left' | 'right') => {
  const f = emptyInput()
  f.pressed[key] = true
  return f
}
const landAt = (h: Hopper, c: Cell) =>
  Object.assign(h, { ...c, fr: c.r, fc: c.c, hop: 1, falling: 0 })

assert.equal(ARCADE_GAMES.find((g) => g.slug === 'pixel-hop')!.maxPlayers, 4)
assert.equal(HOP_PUZZLES.length, 30)
assert.equal(
  new Set(HOP_PUZZLES.map((p) => JSON.stringify(p.board.target))).size,
  30,
)
for (const p of HOP_PUZZLES) {
  assert.ok(boardConnected(p.board))
  assert.equal(p.board.cells.length, 25)
  assert.equal(Object.keys(p.board.target!).length, 22)
  assert.deepEqual([...new Set(Object.values(p.board.pots!))].sort(), [1, 2, 3])
}
assert.equal(puzzleUnlocked(5, 0), false)
assert.equal(puzzleUnlocked(29, 5), true)
const raw = {
  v: 1,
  planet: 1,
  score: 100,
  lives: 3,
  gallery: {},
  brushes: [],
  reachedPlanet: 2,
  medals: { '0': 7, '40': 1, '41': 7, no: 1 },
  puzzleBest: { 'puzzle-1': 23, 'puzzle-30': 55, 'puzzle-31': 2 },
}
const save = readHopSave(raw)!
assert.deepEqual(save.medals, { '0': 7, '40': 1 })
assert.deepEqual(save.puzzleBest, { 'puzzle-1': 23, 'puzzle-30': 55 })
{
  const game = make(1, raw)
  game.startPuzzle(0)
  assert.equal(game.mode, 'puzzle')
  assert.equal(game.scoreBoard, null)
  // Exercise the actual picture landing and best-hop persistence.
  game.hops = 42
  for (const cell of game.board.cells) {
    const target = game.board.target![cellKey(cell.r, cell.c)]
    if (!target) continue
    game.brush = target
    Object.assign(game.me, cell)
    game.land()
  }
  assert.ok(game.clear > 0)
  assert.equal(readHopSave(game.save)!.puzzleBest!['puzzle-1'], 23)
  assert.equal(readHopSave(game.save)!.planet, 1)
}
{
  const game = make(2)
  game.startCoop(0)
  const first = game.board.cells[0]!
  landAt(game.me, first)
  landAt(game.peers[0]!.me, first)
  game.update(emptyInput(), [emptyInput(), emptyInput()])
  assert.ok(game.mastered.includes('high-five'))
  assert.ok(game.score >= 500)
  const old = game.score
  game.update(emptyInput())
  assert.equal(game.score, old, 'stationary overlap is not another High Five')
  assert.equal(game.scoreBoard, null)
}
for (const board of [0, 1]) {
  const game = make(4)
  game.startWar(board)
  assert.equal(game.peers.length, 3)
  assert.equal(game.scoreBoard, null)
  assert.ok(boardConnected(game.board))
  assert.equal(
    new Set(
      Array.from({ length: 4 }, (_, seat) => {
        const cell = warSpawn(game.board, seat)
        return cellKey(cell.r, cell.c)
      }),
    ).size,
    4,
  )
  for (let i = 0; i < 4; i++) {
    const h = i === 0 ? game.me : game.peers[i - 1]!.me
    landAt(h, game.board.cells[i]!)
  }
  game.update(
    emptyInput(),
    Array.from({ length: 4 }, () => emptyInput()),
  )
  assert.deepEqual(warCounts(game.warOwners, 4), [1, 1, 1, 1])
  assert.deepEqual(warWinners([1, 1, 1, 1]), [0, 1, 2, 3])
  // Only seat 4 takes a directional input.
  const before = { ...game.peers[2]!.me }
  game.update(emptyInput(), [
    emptyInput(),
    emptyInput(),
    emptyInput(),
    frame('down'),
  ])
  assert.notDeepEqual(game.peers[2]!.me, before)
  const cell = game.board.cells[0]!
  landAt(game.me, cell)
  landAt(game.peers[0]!.me, cell)
  game.update(emptyInput())
  assert.equal(game.peers[0]!.stun, WAR_STUN)
  assert.equal(game.lives, 3)
  game.warLeft = 1
  game.update(emptyInput())
  assert.equal(game.screens[0]!.kind, 'war-result')
  assert.equal(game.warLeft, 0)
}
assert.equal(WAR_TICKS, 5400)
console.log(
  'Pixel Hop modes: 30 puzzles, saved records, co-op, four-seat war and medals OK',
)
