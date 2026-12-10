import type { MusicLoop, Note } from '../arcade/sound'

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
  | keyof typeof CHAOS_MUSIC
  | `${CampaignWorld}:${CampaignVariant}`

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
