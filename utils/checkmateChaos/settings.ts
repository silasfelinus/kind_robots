export const CHAOS_SETTINGS_KEY = 'kr-checkmate-settings-v1'
export const BOARD_SKINS = {
  ashen: {
    light: '#eedcb9',
    dark: '#9a7d88',
    ink: '#171221',
    edge: '#b68f53',
    selected: '#f3c44d',
    target: '#288b70',
    frame: '#2b1d2c',
    glow: '#e0863a',
    ivory: '#fbf1da',
    ivoryEdge: '#3a262c',
    ebony: '#241a2d',
    ebonyEdge: '#f0d6a2',
  },
  sugarbomb: {
    light: '#fff0f8',
    dark: '#dc8abf',
    ink: '#34152e',
    edge: '#ae3f8b',
    selected: '#ffe100',
    target: '#155b4c',
    frame: '#7c2a66',
    glow: '#ff9fd6',
    ivory: '#fffdf6',
    ivoryEdge: '#7c2a66',
    ebony: '#4b1741',
    ebonyEdge: '#ffd9ef',
  },
  jackpot: {
    light: '#d6e9d7',
    dark: '#7ba79a',
    ink: '#102c27',
    edge: '#e6bb58',
    selected: '#ffe184',
    target: '#204a8f',
    frame: '#0f2b25',
    glow: '#57d9a3',
    ivory: '#fbf5e2',
    ivoryEdge: '#3b2b0f',
    ebony: '#10241f',
    ebonyEdge: '#f1cd72',
  },
  contrast: {
    light: '#ffffff',
    dark: '#a0a0a0',
    ink: '#000000',
    edge: '#000000',
    selected: '#804000',
    target: '#003cff',
    frame: '#000000',
    glow: '#000000',
    ivory: '#ffffff',
    ivoryEdge: '#000000',
    ebony: '#000000',
    ebonyEdge: '#ffffff',
  },
} as const
export type BoardSkin = keyof typeof BOARD_SKINS
export const CHAOS_TEXT_SIZES = ['normal', 'large', 'larger'] as const
export type ChaosTextSize = (typeof CHAOS_TEXT_SIZES)[number]
export const CHAOS_TEXT_SCALE: Record<ChaosTextSize, number> = {
  normal: 1,
  large: 1.15,
  larger: 1.3,
}
export const DEFAULT_CHAOS_VOLUME = 80
export type ChaosSettings = {
  version: 1
  board: BoardSkin
  pieces: 'classic' | 'symbols' | 'letters' | 'painted'
  coordinates: boolean
  largePieces: boolean
  music: boolean
  effects: boolean
  musicVolume: number
  effectsVolume: number
  textSize: ChaosTextSize
}
export const DEFAULT_CHAOS_SETTINGS: ChaosSettings = {
  version: 1,
  board: 'ashen',
  pieces: 'classic',
  coordinates: true,
  largePieces: false,
  music: true,
  effects: true,
  musicVolume: DEFAULT_CHAOS_VOLUME,
  effectsVolume: DEFAULT_CHAOS_VOLUME,
  textSize: 'normal',
}
// Later fields stay optional inside version 1: an older save keeps its
// choices and gains defaults for the new ones.
export function parseChaosVolume(value: unknown): number {
  const volume = typeof value === 'number' ? value : Number.NaN
  if (!Number.isFinite(volume)) return DEFAULT_CHAOS_VOLUME
  return Math.round(Math.max(0, Math.min(100, volume)))
}
export function chaosAudioMix(settings: ChaosSettings) {
  return {
    music: settings.music ? settings.musicVolume / 100 : 0,
    effects: settings.effects ? settings.effectsVolume / 100 : 0,
  }
}
export function parseChaosSettings(raw: unknown): ChaosSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CHAOS_SETTINGS }
  const value = raw as Partial<ChaosSettings>
  if (value.version !== 1) return { ...DEFAULT_CHAOS_SETTINGS }
  return {
    version: 1,
    board:
      typeof value.board === 'string' && Object.hasOwn(BOARD_SKINS, value.board)
        ? value.board
        : 'ashen',
    pieces:
      value.pieces === 'letters' ||
      value.pieces === 'painted' ||
      value.pieces === 'symbols'
        ? value.pieces
        : 'classic',
    coordinates: value.coordinates !== false,
    largePieces: value.largePieces === true,
    music: value.music !== false,
    effects: value.effects !== false,
    musicVolume: parseChaosVolume(value.musicVolume),
    effectsVolume: parseChaosVolume(value.effectsVolume),
    textSize: CHAOS_TEXT_SIZES.includes(value.textSize as ChaosTextSize)
      ? (value.textSize as ChaosTextSize)
      : 'normal',
  }
}
export function settingsDeviceKey(account: number | null | undefined) {
  return (
    CHAOS_SETTINGS_KEY + ':' + (account && account !== 10 ? account : 'guest')
  )
}
export function boardStyle(settings: ChaosSettings) {
  const colors = BOARD_SKINS[settings.board]
  return {
    '--chaos-light': colors.light,
    '--chaos-dark': colors.dark,
    '--chaos-ink': colors.ink,
    '--chaos-edge': colors.edge,
    '--chaos-selected': colors.selected,
    '--chaos-target': colors.target,
    '--chaos-frame': colors.frame,
    '--chaos-glow': colors.glow,
    '--chaos-ivory': colors.ivory,
    '--chaos-ivory-edge': colors.ivoryEdge,
    '--chaos-ebony': colors.ebony,
    '--chaos-ebony-edge': colors.ebonyEdge,
    '--chaos-piece-size': settings.largePieces ? '11' : '9',
  }
}
// Both sides share the solid silhouettes; the board colours each side.
// The text selector keeps phones from swapping in an emoji pawn.
const PIECE_SILHOUETTES: Record<string, string> = {
  k: '\u265A\uFE0E',
  q: '\u265B\uFE0E',
  r: '\u265C\uFE0E',
  b: '\u265D\uFE0E',
  n: '\u265E\uFE0E',
  p: '\u265F\uFE0E',
}
export function pieceLabel(piece: string, settings: ChaosSettings) {
  if (piece === '.') return ''
  if (settings.pieces === 'letters') return piece
  return PIECE_SILHOUETTES[piece.toLowerCase()] ?? ''
}
export function pieceSide(piece: string): 'white' | 'black' | null {
  if (!/^[A-Za-z]$/.test(piece)) return null
  return piece === piece.toUpperCase() ? 'white' : 'black'
}
export function boardRimLabels(squares: readonly number[]) {
  return {
    ranks: Array.from({ length: 8 }, (_, row) =>
      String(8 - ((squares[row * 8] ?? 0) >> 4)),
    ),
    files: Array.from(
      { length: 8 },
      (_, column) => 'abcdefgh'[(squares[56 + column] ?? 0) & 7] ?? '',
    ),
  }
}
