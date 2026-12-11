export const CHAOS_SETTINGS_KEY = 'kr-checkmate-settings-v1'
export const BOARD_SKINS = {
  ashen: {
    light: '#eedcb9',
    dark: '#9a7d88',
    ink: '#171221',
    edge: '#b68f53',
    selected: '#f3c44d',
    target: '#288b70',
  },
  sugarbomb: {
    light: '#fff0f8',
    dark: '#dc8abf',
    ink: '#34152e',
    edge: '#ae3f8b',
    selected: '#ffe100',
    target: '#155b4c',
  },
  jackpot: {
    light: '#d6e9d7',
    dark: '#7ba79a',
    ink: '#102c27',
    edge: '#e6bb58',
    selected: '#ffe184',
    target: '#204a8f',
  },
  contrast: {
    light: '#ffffff',
    dark: '#a0a0a0',
    ink: '#000000',
    edge: '#000000',
    selected: '#804000',
    target: '#003cff',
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
  pieces: 'classic' | 'letters' | 'painted'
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
      value.pieces === 'letters' || value.pieces === 'painted'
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
    '--chaos-piece-size': settings.largePieces ? '11' : '9',
  }
}
export function pieceLabel(
  piece: string,
  glyphs: Record<string, string>,
  settings: ChaosSettings,
) {
  if (piece === '.') return ''
  return settings.pieces === 'letters' ? piece : (glyphs[piece] ?? '')
}
