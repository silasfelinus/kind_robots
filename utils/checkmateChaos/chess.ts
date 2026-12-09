import {
  drawByMaterial,
  inCheck,
  makePosition,
  onBoard,
  pseudoMoves,
  squareIdx,
  squareName,
  underAttack,
  type ChessMove,
  type ChessPosition,
} from '../chessweeper/chessEngine'

import { appendPublicMove, type PublicMove } from './publicMoveLog'

export type CastleSide = 'king' | 'queen'
export type CastleRight = {
  color: number
  side: CastleSide
  rook: number
}
export type Position = ChessPosition & { rights: CastleRight[] }
export type Move = {
  from: number
  to: number
  promotion?: string
  castle?: CastleSide
  enPassant?: boolean
}

const files = 'abcdefgh'
const classicFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const home = (color: number) => (color === 1 ? 112 : 0)
const kingPiece = (color: number) => (color === 1 ? 'K' : 'k')
const rookPiece = (color: number) => (color === 1 ? 'R' : 'r')

function requireValid(valid: unknown): asserts valid {
  if (!valid) throw new Error('Invalid chess position')
}

export function parseFen(fen: string): Position {
  const fields = fen.trim().split(/\s+/)
  requireValid(fields.length === 6)
  const [placement, turn, castles, ep, half, full] = fields
  requireValid(turn === 'w' || turn === 'b')
  requireValid(/^\d+$/.test(half!) && /^\d+$/.test(full!))
  const b: string[] = Array(128).fill('.')
  const rows = placement!.split('/')
  requireValid(rows.length === 8)
  for (const [rank, row] of rows.entries()) {
    let file = 0
    for (const p of row) {
      if (/^[1-8]$/.test(p)) {
        file += Number(p)
      } else {
        requireValid(/^[prnbqkPRNBQK]$/.test(p) && file < 8)
        requireValid(p.toLowerCase() !== 'p' || (rank !== 0 && rank !== 7))
        b[rank * 16 + file++] = p
      }
      requireValid(file <= 8)
    }
    requireValid(file === 8)
  }
  requireValid(b.filter((p) => p === 'K').length === 1)
  requireValid(b.filter((p) => p === 'k').length === 1)
  const t = turn === 'w' ? 1 : -1
  const rights: CastleRight[] = []
  requireValid(castles === '-' || /^[KQkqA-Ha-h]+$/.test(castles!))
  if (castles !== '-') {
    for (const token of castles!) {
      const color = token === token.toUpperCase() ? 1 : -1
      const king = b.indexOf(kingPiece(color))
      const rank = home(color)
      requireValid(king >= rank && king < rank + 8)
      let rook: number
      if (/^[KQkq]$/.test(token)) {
        const kingSide = token.toLowerCase() === 'k'
        const candidates = Array.from({ length: 8 }, (_, i) => rank + i)
          .filter((i) => b[i] === rookPiece(color))
          .filter((i) => (kingSide ? i > king : i < king))
        rook = kingSide ? Math.max(...candidates) : Math.min(...candidates)
      } else {
        rook = rank + files.indexOf(token.toLowerCase())
      }
      requireValid(onBoard(rook) && b[rook] === rookPiece(color))
      requireValid(rook !== king)
      const side = rook > king ? 'king' : 'queen'
      requireValid(!rights.some((r) => r.color === color && r.side === side))
      rights.push({ color, side, rook })
    }
  }
  requireValid(ep === '-' || /^[a-h][36]$/.test(ep!))
  const epSquare = ep === '-' ? -1 : squareIdx(ep!)
  if (epSquare >= 0) {
    requireValid(ep![1] === (t === 1 ? '6' : '3'))
    requireValid(b[epSquare] === '.')
    requireValid(b[epSquare + 16 * t] === (t === 1 ? 'p' : 'P'))
    requireValid(b[epSquare - 16 * t] === '.')
  }
  const pos: Position = {
    b,
    t,
    c: 0,
    ep: epSquare,
    half: Number(half),
    full: Number(full),
    rights,
  }
  requireValid(Number.isSafeInteger(pos.half) && pos.half >= 0)
  requireValid(Number.isSafeInteger(pos.full) && pos.full >= 1)
  requireValid(!inCheck(pos, -t))
  return pos
}

export function toFen(pos: Position): string {
  const rows: string[] = []
  for (let rank = 0; rank < 8; rank++) {
    let row = ''
    let empty = 0
    for (let file = 0; file < 8; file++) {
      const p = pos.b[rank * 16 + file]!
      if (p === '.') {
        empty++
      } else {
        if (empty) row += empty
        empty = 0
        row += p
      }
    }
    if (empty) row += empty
    rows.push(row)
  }
  const rights = [...pos.rights]
    .sort((a, b) => b.color - a.color || b.rook - a.rook)
    .map((r) => {
      const file = files[r.rook & 7]!
      return r.color === 1 ? file.toUpperCase() : file
    })
    .join('')
  return [
    rows.join('/'),
    pos.t === 1 ? 'w' : 'b',
    rights || '-',
    pos.ep === -1 ? '-' : squareName(pos.ep),
    pos.half,
    pos.full,
  ].join(' ')
}

export function chess960BackRank(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index >= 960) {
    throw new Error('Chess960 index must be 0–959')
  }
  const rank: string[] = Array(8).fill('')
  rank[(index % 4) * 2 + 1] = 'b'
  index = Math.floor(index / 4)
  rank[(index % 4) * 2] = 'b'
  index = Math.floor(index / 4)
  const empty = () => rank.flatMap((p, i) => (p ? [] : [i]))
  rank[empty()[index % 6]!] = 'q'
  index = Math.floor(index / 6)
  const open = empty()
  const pairs: [number, number][] = []
  for (let a = 0; a < 5; a++) {
    for (let b = a + 1; b < 5; b++) pairs.push([a, b])
  }
  const [a, b] = pairs[index]!
  rank[open[a]!] = 'n'
  rank[open[b]!] = 'n'
  const rest = empty()
  rank[rest[0]!] = 'r'
  rank[rest[1]!] = 'k'
  rank[rest[2]!] = 'r'
  return rank.join('')
}

export function initialPosition(mode: 'classic' | '960', seed = 0): Position {
  if (mode === 'classic') return parseFen(classicFen)
  if (!Number.isSafeInteger(seed)) throw new Error('Invalid seed')
  const back = chess960BackRank(((seed % 960) + 960) % 960)
  const rooks = [...back]
    .flatMap((p, i) => (p === 'r' ? [files[i]!] : []))
    .reverse()
    .join('')
  return parseFen(
    [
      back + '/pppppppp/8/8/8/8/PPPPPPPP/' + back.toUpperCase(),
      'w',
      rooks.toUpperCase() + rooks,
      '- 0 1',
    ].join(' '),
  )
}

function path(from: number, to: number): number[] {
  const result = [from]
  while (from !== to) {
    from += Math.sign(to - from)
    result.push(from)
  }
  return result
}

export function castleMove(
  pos: Position,
  right: CastleRight,
  attack: (
    position: Position,
    target: number,
    by: number,
  ) => boolean = underAttack,
): Move | null {
  if (right.color !== pos.t) return null
  const from = pos.b.indexOf(kingPiece(pos.t))
  const rank = home(pos.t)
  if (from < rank || from >= rank + 8) return null
  if (pos.b[right.rook] !== rookPiece(pos.t)) return null
  const to = rank + (right.side === 'king' ? 6 : 2)
  const rookTo = rank + (right.side === 'king' ? 5 : 3)
  const kingPath = path(from, to)
  const rookPath = path(right.rook, rookTo)
  for (const sq of [...kingPath, ...rookPath]) {
    if (sq !== from && sq !== right.rook && pos.b[sq] !== '.') return null
  }
  if (attack(pos, from, -pos.t)) return null
  const transit = { ...pos, b: pos.b.slice() }
  transit.b[from] = '.'
  for (const sq of kingPath.slice(1, -1)) {
    if (attack(transit, sq, -pos.t)) return null
  }
  const move: Move = { from, to, castle: right.side }
  if (attack(applyUnchecked(pos, move), to, -pos.t)) return null
  return move
}

export function applyUnchecked(pos: Position, move: Move): Position {
  const { from, to, promotion, castle, enPassant } = move
  const piece = pos.b[from]!
  const rights = pos.rights.filter(
    (r) =>
      !(r.color === pos.t && piece === kingPiece(pos.t)) &&
      !(r.color === pos.t && r.rook === from) &&
      !(r.color !== pos.t && r.rook === to),
  )
  if (castle) {
    const right = pos.rights.find(
      (r) => r.color === pos.t && r.side === castle,
    )!
    const b = pos.b.slice()
    b[from] = '.'
    b[right.rook] = '.'
    b[to] = kingPiece(pos.t)
    b[home(pos.t) + (castle === 'king' ? 5 : 3)] = rookPiece(pos.t)
    return {
      b,
      t: -pos.t,
      c: 0,
      ep: -1,
      half: pos.half + 1,
      full: pos.full + (pos.t === -1 ? 1 : 0),
      rights,
    }
  }
  const tuple: ChessMove = [from, to, promotion ?? '', enPassant ? 'ep' : '']
  return { ...makePosition(pos, tuple), c: 0, rights }
}

export function moveKey(move: Move): string {
  return [
    squareName(move.from),
    squareName(move.to),
    move.promotion ?? '',
    move.castle ?? '',
    move.enPassant ? 'ep' : '',
  ].join(':')
}

export function legalMoves(pos: Position): Move[] {
  const moves: Move[] = []
  for (const [from, to, promotion, flag] of pseudoMoves({ ...pos, c: 0 })) {
    const move: Move = { from, to }
    if (promotion) move.promotion = promotion
    if (flag === 'ep') move.enPassant = true
    if (!inCheck(applyUnchecked(pos, move), pos.t)) moves.push(move)
  }
  for (const right of pos.rights) {
    const move = castleMove(pos, right)
    if (move) moves.push(move)
  }
  return moves
}

export function applyMove(pos: Position, move: Move): Position {
  const legal = legalMoves(pos).find(
    (m) =>
      m.from === move.from &&
      m.to === move.to &&
      m.promotion === move.promotion &&
      m.castle === move.castle &&
      Boolean(m.enPassant) === Boolean(move.enPassant),
  )
  if (!legal) throw new Error('Illegal chess move')
  return applyUnchecked(pos, legal)
}

export function repetitionKey(pos: Position): string {
  const fen = toFen(pos).split(' ')
  if (!legalMoves(pos).some((m) => m.enPassant)) fen[3] = '-'
  return fen.slice(0, 4).join(' ')
}

export type GameResult =
  | { kind: 'checkmate'; winner: number }
  | {
      kind: 'draw'
      reason:
        | 'stalemate'
        | 'dead-material'
        | 'fivefold'
        | '75-move'
        | 'claim'
        | 'agreement'
    }
  | { kind: 'resignation'; winner: number }

export type Game = {
  position: Position
  history: string[]
  publicMoves?: PublicMove[]
  result: GameResult | null
}

export function isDeadPosition(pos: Position): boolean {
  if (drawByMaterial(pos)) return true

  // Prove a closed pawn position by exhausting its finite king-only graph.
  // A pawn move, capture or reachable mate invalidates the proof. Do not
  // assume that a position is dead just because neither player can force mate.
  if (pos.b.some((piece) => !['.', 'p', 'P', 'k', 'K'].includes(piece))) {
    return false
  }
  const key = (state: Position) =>
    [state.b.indexOf('K'), state.b.indexOf('k'), state.t, state.ep].join(':')
  const seen = new Set<string>([key(pos)])
  const queue = [pos]
  for (let index = 0; index < queue.length; index++) {
    const state = queue[index]!
    const moves = legalMoves(state)
    if (!moves.length && inCheck(state)) return false
    for (const move of moves) {
      if (
        state.b[move.from]!.toLowerCase() !== 'k' ||
        state.b[move.to] !== '.'
      ) {
        return false
      }
      const next = applyUnchecked(state, move)
      const id = key(next)
      if (!seen.has(id)) {
        seen.add(id)
        queue.push(next)
      }
    }
  }
  return true
}

function automaticResult(pos: Position, history: string[]): GameResult | null {
  if (!legalMoves(pos).length) {
    return inCheck(pos)
      ? { kind: 'checkmate', winner: -pos.t }
      : { kind: 'draw', reason: 'stalemate' }
  }
  if (isDeadPosition(pos)) return { kind: 'draw', reason: 'dead-material' }
  if (pos.half >= 150) return { kind: 'draw', reason: '75-move' }
  const key = repetitionKey(pos)
  if (history.filter((item) => item === key).length >= 5) {
    return { kind: 'draw', reason: 'fivefold' }
  }
  return null
}

export function createGame(position: Position): Game {
  const history = [repetitionKey(position)]
  return {
    position,
    history,
    publicMoves: [],
    result: automaticResult(position, history),
  }
}

export function playMove(game: Game, move: Move): Game {
  if (game.result) throw new Error('Game is finished')
  const position = applyMove(game.position, move)
  const history = [...game.history, repetitionKey(position)]
  return {
    position,
    history,
    publicMoves: appendPublicMove(
      game.publicMoves,
      history.length - 1,
      game.position.t as 1 | -1,
      { move },
    ),
    result: automaticResult(position, history),
  }
}

export function canClaimDraw(game: Game, intendedMove?: Move): boolean {
  if (game.result) return false
  const position = intendedMove
    ? applyMove(game.position, intendedMove)
    : game.position
  const key = repetitionKey(position)
  const count = game.history.filter((item) => item === key).length
  return position.half >= 100 || count + (intendedMove ? 1 : 0) >= 3
}

export function claimDraw(game: Game, intendedMove?: Move): Game {
  if (!canClaimDraw(game, intendedMove)) throw new Error('Invalid draw claim')
  return { ...game, result: { kind: 'draw', reason: 'claim' } }
}

export function agreeDraw(game: Game): Game {
  if (game.result) throw new Error('Game is finished')
  return { ...game, result: { kind: 'draw', reason: 'agreement' } }
}

export function resign(game: Game, color: number): Game {
  if (game.result || (color !== 1 && color !== -1)) {
    throw new Error('Invalid resignation')
  }
  return { ...game, result: { kind: 'resignation', winner: -color } }
}

export type ChessCommand =
  | { kind: 'move'; move: Move }
  | { kind: 'claim-draw'; intendedMove?: Move }
  | { kind: 'agree-draw' }
  | { kind: 'resign'; color: 1 | -1 }

export type ChessReplay = {
  version: 1
  initialFen: string
  commands: readonly ChessCommand[]
}

export function applyChessCommand(game: Game, command: ChessCommand): Game {
  switch (command.kind) {
    case 'move':
      return playMove(game, command.move)
    case 'claim-draw':
      return claimDraw(game, command.intendedMove)
    case 'agree-draw':
      return agreeDraw(game)
    case 'resign':
      return resign(game, command.color)
    default:
      throw new Error('Unknown chess command')
  }
}

export function replayChess(replay: ChessReplay): Game {
  if (replay.version !== 1) throw new Error('Unsupported chess replay version')
  let game = createGame(parseFen(replay.initialFen))
  for (const command of replay.commands) {
    game = applyChessCommand(game, command)
  }
  return game
}
