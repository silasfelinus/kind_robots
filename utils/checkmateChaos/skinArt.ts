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
