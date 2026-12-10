import type { BoardSkin } from './settings'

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
