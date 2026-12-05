import assert from 'node:assert/strict'
import {
  applyMove,
  canClaimDraw,
  chess960BackRank,
  createGame,
  initialPosition,
  isDeadPosition,
  legalMoves,
  parseFen,
  playMove,
  replayChess,
  repetitionKey,
  toFen,
  type ChessCommand,
  type Position,
} from '../checkmateChaos/chess'

function perft(pos: Position, depth: number): number {
  if (!depth) return 1
  const moves = legalMoves(pos)
  if (depth === 1) return moves.length
  return moves.reduce(
    (total, move) => total + perft(applyMove(pos, move), depth - 1),
    0,
  )
}

const standard = initialPosition('classic')
assert.equal(perft(standard, 1), 20)
assert.equal(perft(standard, 2), 400)
assert.equal(perft(standard, 3), 8902)
assert.equal(chess960BackRank(518), 'rnbqkbnr')
const unique = new Set<string>()
for (let i = 0; i < 960; i++) {
  const rank = chess960BackRank(i)
  unique.add(rank)
  assert.ok(rank.indexOf('r') < rank.indexOf('k'))
  assert.ok(rank.lastIndexOf('r') > rank.indexOf('k'))
  assert.notEqual(rank.indexOf('b') % 2, rank.lastIndexOf('b') % 2)
  const p = initialPosition('960', i)
  assert.equal(toFen(parseFen(toFen(p))), toFen(p))
  assert.equal(p.rights.length, 4)
}
assert.equal(unique.size, 960)
assert.throws(() => parseFen('8/8/8/8/8/8/8/8 w - - 0 1'))
assert.throws(() => parseFen('4k3/8/8/8/8/8/8/4K3 w H - 0 1'))

for (const [fen, side, expected] of [
  ['4k3/8/8/8/8/8/8/6KR w H - 0 1', 'king', '5RK1'],
  ['4k3/8/8/8/8/8/8/4KR2 w F - 0 1', 'king', '5RK1'],
  ['4k3/8/8/8/8/8/8/5KR1 w G - 0 1', 'king', '5RK1'],
  ['4k3/8/8/8/8/8/8/2RK4 w C - 0 1', 'queen', '2KR4'],
] as const) {
  const p = parseFen(fen)
  const move = legalMoves(p).find((m) => m.castle === side)
  assert.ok(move, fen)
  const after = applyMove(p, move)
  assert.ok(toFen(after).startsWith('4k3/8/8/8/8/8/8/' + expected))
  assert.equal(after.rights.length, 0)
}

const attacked = parseFen('4kr2/8/8/8/8/8/8/4K2R w K - 0 1')
assert.ok(!legalMoves(attacked).some((m) => m.castle))
const exposed = parseFen('4k3/8/8/8/8/8/8/rRK5 w B - 0 1')
assert.ok(!legalMoves(exposed).some((m) => m.castle))
const pinned = parseFen('k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1')
assert.ok(!legalMoves(pinned).some((m) => m.enPassant))
assert.equal(repetitionKey(pinned).split(' ')[3], '-')
const promotion = parseFen('4k3/P7/8/8/8/8/8/4K3 w - - 0 1')
assert.equal(legalMoves(promotion).filter((m) => m.promotion).length, 4)
assert.deepEqual(
  createGame(parseFen('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1')).result,
  { kind: 'checkmate', winner: 1 },
)
assert.deepEqual(
  createGame(parseFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).result,
  { kind: 'draw', reason: 'stalemate' },
)
let game = createGame(standard)
for (let cycle = 0; cycle < 4; cycle++) {
  for (const [from, to] of [
    [118, 85],
    [6, 37],
    [85, 118],
    [37, 6],
  ]) {
    const move = legalMoves(game.position).find(
      (m) => m.from === from && m.to === to,
    )
    assert.ok(move)
    game = playMove(game, move)
  }
  if (cycle === 1) assert.ok(canClaimDraw(game))
}
assert.deepEqual(game.result, { kind: 'draw', reason: 'fivefold' })
assert.equal(toFen(standard), toFen(initialPosition('classic')))
const locked = parseFen(
  '4k3/8/8/p1p1p1p1/P1P1P1P1/8/8/4K3 w - - 0 1',
)
assert.ok(isDeadPosition(locked))
assert.deepEqual(createGame(locked).result, {
  kind: 'draw',
  reason: 'dead-material',
})
const openWall = parseFen('4k3/8/8/p1p1p1p1/P1P1P3/8/8/4K3 w - - 0 1')
assert.ok(!isDeadPosition(openWall))
assert.ok(!isDeadPosition(parseFen('4k3/8/8/8/8/8/P7/4K3 w - - 0 1')))
assert.ok(!isDeadPosition(parseFen('4k3/8/8/8/8/8/8/2NNK3 w - - 0 1')))
assert.ok(isDeadPosition(parseFen('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1')))

for (const position of [standard, initialPosition('960', 73)]) {
  let direct = createGame(position)
  const commands: ChessCommand[] = []
  const original = JSON.stringify(direct)
  for (let ply = 0; ply < 20 && !direct.result; ply++) {
    const choices = legalMoves(direct.position)
    const move = choices[(ply * 17 + 5) % choices.length]!
    commands.push({ kind: 'move', move })
    direct = playMove(direct, move)
  }
  const log = { version: 1 as const, initialFen: toFen(position), commands }
  const restored = JSON.parse(JSON.stringify(log)) as typeof log
  assert.deepEqual(replayChess(restored), direct)
  assert.deepEqual(replayChess(log), replayChess(log))
  assert.equal(JSON.stringify(createGame(position)), original)
  assert.throws(() =>
    replayChess({
      ...log,
      commands: [{ kind: 'move', move: { from: 0, to: 0 } }],
    }),
  )
  if (!direct.result) {
    const resigned = replayChess({
      ...log,
      commands: [...commands, { kind: 'resign', color: 1 }],
    })
    assert.deepEqual(resigned.result, { kind: 'resignation', winner: -1 })
    assert.throws(() =>
      replayChess({
        ...log,
        commands: [
          ...commands,
          { kind: 'agree-draw' },
          { kind: 'resign', color: 1 },
        ],
      }),
    )
  }
}

const replayCastle = parseFen('4k3/8/8/8/8/8/8/5KR1 w G - 0 1')
const castle = legalMoves(replayCastle).find((move) => move.castle === 'king')!
assert.deepEqual(
  replayChess({
    version: 1,
    initialFen: toFen(replayCastle),
    commands: [{ kind: 'move', move: castle }],
  }),
  playMove(createGame(replayCastle), castle),
)

const fifty = parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 99 1')
const quietMove = legalMoves(fifty).find((move) => move.from === 112)!
assert.ok(canClaimDraw(createGame(fifty), quietMove))
assert.deepEqual(
  replayChess({
    version: 1,
    initialFen: toFen(fifty),
    commands: [{ kind: 'claim-draw', intendedMove: quietMove }],
  }).result,
  { kind: 'draw', reason: 'claim' },
)
assert.deepEqual(
  createGame(parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 150 1')).result,
  { kind: 'draw', reason: '75-move' },
)
assert.deepEqual(
  createGame(parseFen('7k/6Q1/6K1/8/8/8/8/8 b - - 150 1')).result,
  { kind: 'checkmate', winner: 1 },
)
console.log('Checkmate Chaos classic and Chess960 fixtures passed')
