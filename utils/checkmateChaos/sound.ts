import type { MusicLoop, Note } from '../arcade/sound'
import { inCheck, type ChessPosition } from '../chessweeper/chessEngine'

export const CHAOS_MUSIC: Record<'menu' | 'battle', MusicLoop> = {
  menu: {
    bpm: 84,
    tracks: [
      {
        type: 'triangle',
        vol: 0.028,
        steps: 'D3 - . A3 F3 - . A3 G3 - . D4 E3 - . A3',
      },
      {
        type: 'sine',
        vol: 0.035,
        steps: 'D2 - - - . . A2 - G2 - - - A2 - - -',
      },
    ],
  },
  battle: {
    bpm: 104,
    tracks: [
      {
        type: 'triangle',
        vol: 0.03,
        steps: 'D3 . A3 . F3 A3 . D4 G3 . Bb3 . E3 G3 . C#4',
      },
      {
        type: 'sine',
        vol: 0.035,
        steps: 'D2 - . D2 . A2 . . G2 - . G2 A2 - . .',
      },
    ],
  },
}

const campaignScores = {
  'sugarbomb-kingdom': { prefix: 'sugar', bpm: 126 },
  'ashen-checkmate': { prefix: 'ashen', bpm: 76 },
  'jackpot-apocalypse': { prefix: 'jackpot', bpm: 134 },
} as const

type CampaignWorld = keyof typeof campaignScores
type CampaignVariant = 'stage' | 'finale'
export type ChaosMusicScene =
  keyof typeof CHAOS_MUSIC | `${CampaignWorld}:${CampaignVariant}`

export function campaignMusicScene(
  world: string,
  finale: boolean,
): ChaosMusicScene {
  return Object.hasOwn(campaignScores, world)
    ? `${world as CampaignWorld}:${finale ? 'finale' : 'stage'}`
    : 'battle'
}

export function chaosMusicLoop(scene: ChaosMusicScene): MusicLoop {
  if (scene === 'menu' || scene === 'battle') return CHAOS_MUSIC[scene]
  const [world, variant] = scene.split(':') as [CampaignWorld, CampaignVariant]
  const score = campaignScores[world]
  return {
    ...CHAOS_MUSIC.battle,
    bpm: score.bpm,
    recorded: {
      src: '/chessweeper/music/' + score.prefix + '-' + variant + '.wav',
    },
  }
}

export const CHAOS_MOVE: Note[] = [
  { freq: 370, to: 240, dur: 0.055, type: 'triangle', vol: 0.075 },
  { freq: 520, dur: 0.045, type: 'sine', vol: 0.035, at: 0.035 },
]

export type ChaosCue =
  'move' | 'capture' | 'check' | 'card' | 'victory' | 'defeat' | 'draw'

export const CHAOS_CUES: Record<ChaosCue, Note[]> = {
  move: CHAOS_MOVE,
  capture: [
    { freq: 220, to: 110, dur: 0.09, type: 'square', vol: 0.05 },
    { noise: true, freq: 900, dur: 0.06, vol: 0.05, at: 0.01 },
    { freq: 330, to: 180, dur: 0.07, type: 'triangle', vol: 0.05, at: 0.05 },
  ],
  check: [
    { freq: 784, dur: 0.08, type: 'triangle', vol: 0.06 },
    { freq: 1046, dur: 0.12, type: 'triangle', vol: 0.06, at: 0.09 },
  ],
  card: [
    { freq: 440, to: 880, dur: 0.12, type: 'sine', vol: 0.05 },
    { freq: 1320, dur: 0.1, type: 'triangle', vol: 0.03, at: 0.08 },
    { freq: 1760, dur: 0.14, type: 'sine', vol: 0.02, at: 0.14 },
  ],
  victory: [
    { freq: 523, dur: 0.14, type: 'triangle', vol: 0.06 },
    { freq: 659, dur: 0.14, type: 'triangle', vol: 0.06, at: 0.13 },
    { freq: 784, dur: 0.14, type: 'triangle', vol: 0.06, at: 0.26 },
    { freq: 1046, dur: 0.4, type: 'triangle', vol: 0.07, at: 0.39 },
  ],
  defeat: [
    { freq: 392, dur: 0.2, type: 'triangle', vol: 0.06 },
    { freq: 349, dur: 0.2, type: 'triangle', vol: 0.06, at: 0.2 },
    { freq: 311, dur: 0.2, type: 'triangle', vol: 0.06, at: 0.4 },
    { freq: 262, to: 196, dur: 0.5, type: 'sine', vol: 0.06, at: 0.6 },
  ],
  draw: [
    { freq: 523, dur: 0.18, type: 'sine', vol: 0.05 },
    { freq: 523, dur: 0.3, type: 'sine', vol: 0.04, at: 0.22 },
  ],
}

type CueBoard = { b: readonly string[]; t: number }
type CueMove = { ply: number; cardId?: string }

export function newCardPlayed(
  prior: readonly CueMove[] | undefined,
  next: readonly CueMove[] | undefined,
) {
  const last = next?.at(-1)
  return Boolean(last?.cardId && last.ply !== prior?.at(-1)?.ply)
}
type CueResult = { kind: string; winner?: number } | null | undefined

function pieceCount(board: CueBoard, color: number) {
  let count = 0
  for (const piece of board.b) {
    if (piece === '.' || !/[a-z]/i.test(piece)) continue
    if ((piece === piece.toUpperCase() ? 1 : -1) === color) count++
  }
  return count
}

function kingInCheck(board: CueBoard) {
  const king = board.t === 1 ? 'K' : 'k'
  if (!board.b.includes(king)) return false
  return inCheck(board as ChessPosition)
}

// Pick one cue per committed turn: the outcome first, then check, card,
// capture and an ordinary move. `human` is the listening seat, or null when
// both seats share the device.
export function chaosTurnCue(input: {
  before: CueBoard | null | undefined
  after: CueBoard
  card?: boolean
  result?: CueResult
  human?: number | null
}): ChaosCue {
  const result = input.result
  if (result) {
    if (result.kind === 'draw') return 'draw'
    if (typeof result.winner === 'number')
      return input.human == null || result.winner === input.human
        ? 'victory'
        : 'defeat'
  }
  if (kingInCheck(input.after)) return 'check'
  if (input.card) return 'card'
  if (
    input.before &&
    pieceCount(input.after, input.after.t) <
      pieceCount(input.before, input.after.t)
  )
    return 'capture'
  return 'move'
}
