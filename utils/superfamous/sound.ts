import type { InjectionKey } from 'vue'
import {
  createArcadeSound,
  noteFreq,
  type ArcadeSound,
  type MusicLoop,
} from '../arcade/sound'
import type { SfSettings } from './frontEnd'

export type SfAudioMood = 'title' | 'table' | 'finale'
export type SfAudioCue =
  | 'token-place'
  | 'bid-seal'
  | 'reveal'
  | 'showdown-hit'
  | 'plot-armor'
  | 'power-discovered'
  | 'npc-recruited'
  | 'headline'
  | 'doom'

export const SF_THEMES: Record<SfAudioMood, MusicLoop> = {
  title: {
    bpm: 108,
    tracks: [
      { steps: 'C3 . G3 . A2 . E3 . F2 . C3 . G2 . D3 .', type: 'triangle' },
      {
        steps: 'E4 G4 Bb4 . A4 G4 E4 . F4 A4 C5 . B4 G4 D4 .',
        type: 'triangle',
        vol: 0.035,
      },
      { steps: 'x . . x . . x . x . . x . . x .', noise: true, vol: 0.012 },
    ],
  },
  table: {
    bpm: 88,
    tracks: [
      { steps: 'D3 . A2 . F3 . C3 . G2 . D3 . A2 . E3 .', type: 'sine' },
      {
        steps: 'F4 . A4 . C5 A4 . . G4 . Bb4 . E4 G4 . .',
        type: 'triangle',
        vol: 0.028,
      },
    ],
  },
  finale: {
    bpm: 136,
    tracks: [
      {
        steps: 'D2 . D2 A2 Bb1 . Bb1 F2 G2 . G2 D3 A2 . A2 E3',
        type: 'triangle',
      },
      {
        steps: 'D4 F4 A4 . C5 Bb4 F4 . G4 Bb4 D5 . C#5 A4 E4 .',
        type: 'triangle',
        vol: 0.04,
      },
      { steps: 'x . x . x . . x x . x . x . . x', noise: true, vol: 0.018 },
    ],
  },
}

export const SF_CUE_NOTES: Record<SfAudioCue, readonly string[]> = {
  'token-place': ['C5', 'G4'],
  'bid-seal': ['G3', 'D4', 'G4'],
  reveal: ['E4', 'G4', 'C5'],
  'showdown-hit': ['D3', 'A3', 'D4'],
  'plot-armor': ['A4', 'E5'],
  'power-discovered': ['F4', 'A4', 'C5', 'F5'],
  'npc-recruited': ['G4', 'B4', 'D5'],
  headline: ['C5', 'E5', 'G5'],
  doom: ['Bb3', 'Ab3', 'D3'],
}

export class SuperfamousSound {
  private music: ArcadeSound | null = null
  private effects: ArcadeSound | null = null
  private mood: SfAudioMood = 'title'
  private playing: SfAudioMood | null = null
  private mix = { music: 70, effects: 80 }
  private hidden = false

  constructor(private create = createArcadeSound) {}

  configure(settings: Pick<SfSettings, 'music' | 'effects'>, hidden: boolean) {
    this.mix = { music: settings.music, effects: settings.effects }
    this.hidden = hidden
    this.sync()
  }

  unlock() {
    if (this.hidden || typeof window === 'undefined') return
    try {
      this.music ??= this.create()
      this.effects ??= this.create()
      this.music.unlock()
      this.effects.unlock()
      this.sync()
    } catch {
      this.dispose()
    }
  }

  setMood(mood: SfAudioMood) {
    this.mood = mood
    this.sync()
  }

  private sync() {
    const music = this.music
    const effects = this.effects
    const musicLevel = this.hidden ? 0 : this.mix.music / 100
    const effectLevel = this.hidden ? 0 : this.mix.effects / 100
    music?.setVolume(musicLevel)
    effects?.setVolume(effectLevel)
    effects?.setMuted(effectLevel === 0)
    if (!music) return
    music.setMuted(musicLevel === 0)
    if (musicLevel === 0) {
      music.stopMusic()
      this.playing = null
    } else if (this.playing !== this.mood) {
      music.startMusic(SF_THEMES[this.mood])
      this.playing = this.mood
    }
  }

  play(cue: SfAudioCue) {
    if (this.hidden || !this.mix.effects) return
    this.effects?.playNotes(
      SF_CUE_NOTES[cue].map((pitch, index) => ({
        freq: noteFreq(pitch)!,
        type: 'triangle',
        dur: 0.14,
        vol: 0.075,
        at: index * 0.065,
      })),
    )
  }

  dispose() {
    this.music?.dispose()
    this.effects?.dispose()
    this.music = null
    this.effects = null
    this.playing = null
  }
}

export const SF_AUDIO_KEY: InjectionKey<SuperfamousSound> =
  Symbol('superfamous-audio')
