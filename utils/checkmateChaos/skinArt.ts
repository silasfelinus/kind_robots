import type { BoardSkin } from './settings'
import { ASHEN_BLACK_ROOK_ART } from './ashenRookArt'

const root = '/images/chessweeper/'
const prefixes = {
  ashen: 'ashen',
  sugarbomb: 'sugarbomb',
  jackpot: 'jackpot',
} as const

export function paintedSkinArt(skin: BoardSkin) {
  if (skin === 'contrast') return null
  const prefix = prefixes[skin]
  return {
    board: root + prefix + '-board.webp',
    atlas: root + prefix + '-piece-atlas.webp',
  }
}

export const CHAOS_REUSED_ART_PATHS = [
  ...Object.keys(prefixes).flatMap((skin) => {
    const art = paintedSkinArt(skin as keyof typeof prefixes)!
    return [art.board, art.atlas]
  }),
  root + 'sugarbomb-kingdom.webp',
  root + 'ashen-checkmate.webp',
  root + 'jackpot-apocalypse.webp',
]

export function atlasPosition(piece: string): string | undefined {
  if (!/^[KQRBNPkqrbnp]$/.test(piece)) return undefined
  const column = 'kqrbnp'.indexOf(piece.toLowerCase())
  return `${column * 20}% ${piece === piece.toUpperCase() ? 0 : 100}%`
}

// Use the original rook silhouette for the single misrendered Ashen cell.
// The other eleven cells, and Chessweeper itself, still use the shared atlas.
export function paintedPieceOverride(skin: BoardSkin, piece: string) {
  return skin === 'ashen' && piece === 'r' ? ASHEN_BLACK_ROOK_ART : undefined
}

const worldRoot = '/checkmate-chaos/'
const pieceNames = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
} as const

export function worldHasArt(skin: BoardSkin) {
  return skin !== 'contrast'
}

export function worldPieceArt(skin: BoardSkin, piece: string) {
  if (!worldHasArt(skin) || !/^[KQRBNPkqrbnp]$/.test(piece)) return undefined
  const side = piece === piece.toUpperCase() ? 'white' : 'black'
  const name = pieceNames[piece.toLowerCase() as keyof typeof pieceNames]
  return `${worldRoot}pieces/${skin}/${side}-${name}.webp`
}

export function worldSurfaceArt(skin: BoardSkin) {
  if (!worldHasArt(skin)) return null
  const board = `${worldRoot}boards/${skin}/`
  return {
    light: board + 'light-tile.webp',
    dark: board + 'dark-tile.webp',
    frame: board + 'frame.webp',
  }
}
