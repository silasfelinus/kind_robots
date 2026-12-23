// What Kind Band remembers between visits.
import type { HeroInstrumentId, HeroLevel } from './hero/instruments'
import type { FoundBeats } from './hero/beats'
import type { SceneId } from './hero/nam/scenes'
import type { Build, EndingId } from './hero/nam/stakes'
import type { SettingsView } from './ui/layout'

export type KindBandSave = {
  instrument: HeroInstrumentId
  songId: string
  level: HeroLevel
  speed: number
  settings: SettingsView
  best: Record<string, { stars: number; score: number }>
  /** Triangle Hero: Nam Edition. */
  nam?: NamSave
}

export type NamSave = {
  best: Record<string, { stars: number; score: number }>
  soft: boolean
  voice: 'full' | 'device' | 'captions'
  /** The note before the first night has been read. */
  read: boolean
  /** Scenes between the acts seen to the end, which may be skipped now. */
  heard?: SceneId[]
  /** Whether an act breaks off when it goes badly. */
  falls?: boolean
  /** How much brighter it gets while he keeps time. */
  build?: Build
  /** Whether the microphone listens for a quiet room while Sully wants one. */
  room?: boolean
  /** Every way the night has ended. */
  endings?: EndingId[]
  /** How many times it has been started, for lines with more than one take. */
  nights?: number
}

export const DEFAULT_SAVE: KindBandSave = {
  instrument: 'triangle',
  songId: 'mountain-king',
  level: 'easy',
  speed: 1,
  settings: {
    music: 0.8,
    instrument: 1,
    crowd: 0.7,
    voice: 1,
    nudge: 0,
    still: false,
    picture: 'auto',
  },
  best: {},
}

export type KeptRecording = {
  file: Blob
  name: string
  grid: FoundBeats
  nudge: number
}
