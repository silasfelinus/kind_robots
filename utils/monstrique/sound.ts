/**
 * MONSTRIQUE's original score and sound design: surf-noir and motel-lounge
 * themes written for this game (no samples, files or licensed music), a soft
 * rain bed, and short comic cues for evidence, items, doors, ghosts and Norb's
 * rebuffs. WebAudio starts only after a real player gesture. The cue and mood
 * rules are pure, so Node tests cover them without a browser.
 */
import type { CaseState, RoomId } from '../monstressConvention/prologue'
import { MoodScoreSound, REST as R, type AudioMix } from '../moodScoreSound'

const BEACH_ROOMS: readonly RoomId[] = [
  'drive-in',
  'projection-booth',
  'snack-bar',
  'starlite-office',
]
const LAB_ROOMS: readonly RoomId[] = ['science-cinema', 'francesca-lab']
const BAYOU_ROOMS: readonly RoomId[] = [
  'brine-bottoms',
  'laguna-trailer',
  'bait-shop',
  'airboat-dock',
  'gator-bait-bar',
]
const CRYPT_ROOMS: readonly RoomId[] = ['velvet-crypt', 'crypt-dressing-room']
const COUTURE_ROOMS: readonly RoomId[] = ['couture-house', 'couture-atelier']
const MANSION_ROOMS: readonly RoomId[] = [
  'mansion-parlour',
  'mansion-screening',
  'mansion-vanity',
  'mansion-crypt',
]
const CONVENTION_ROOMS: readonly RoomId[] = [
  'convention-center',
  'exhibit-hall',
  'next-stage',
  'hex-giggles',
  'hex-giggles-back',
]
const SEWER_ROOMS: readonly RoomId[] = ['sewer-tunnel', 'sewer-dressing-room']

export type MonstriqueMood =
  | 'title'
  | 'motel'
  | 'crime'
  | 'city'
  | 'convention'
  | 'ending-lead'
  | 'beach'
  | 'lab'
  | 'bayou'
  | 'crypt'
  | 'couture'
  | 'mansion'
  | 'dive'
  | 'sewer'

export type MonstriqueCue =
  | 'evidence'
  | 'item'
  | 'topic'
  | 'room'
  | 'ghost'
  | 'rebuff'
  | 'clank'
  | 'denied'
  | 'ending'

export type MonstriqueMix = AudioMix

export const MONSTRIQUE_MIX_KEY = 'kr-monstrique:audio-v1'
export const DEFAULT_MONSTRIQUE_MIX: Readonly<MonstriqueMix> = {
  master: 0.7,
  music: 0.45,
  effects: 0.75,
  muted: false,
}

export function monstriqueMoodFor(
  state: Pick<CaseState, 'room' | 'ending'> | null,
  onStage: boolean,
): MonstriqueMood {
  if (!state || !onStage) return 'title'
  if (state.ending) return 'ending-lead'
  if (state.room === 'odette-room') return 'crime'
  if (state.room === 'city-map') return 'city'
  if (CONVENTION_ROOMS.includes(state.room)) return 'convention'
  if (state.room === 'pack-dive-bar') return 'dive'
  if (SEWER_ROOMS.includes(state.room)) return 'sewer'
  if (BEACH_ROOMS.includes(state.room)) return 'beach'
  if (LAB_ROOMS.includes(state.room)) return 'lab'
  if (BAYOU_ROOMS.includes(state.room)) return 'bayou'
  if (CRYPT_ROOMS.includes(state.room)) return 'crypt'
  if (COUTURE_ROOMS.includes(state.room)) return 'couture'
  if (MANSION_ROOMS.includes(state.room)) return 'mansion'
  return 'motel'
}

const GHOST_FLAGS = ['odette-met', 'violet-met']

/** At most three cues per action, most important first. */
export function monstriqueCuesFor(
  previous: CaseState,
  next: CaseState,
): MonstriqueCue[] {
  if (!previous.ending && next.ending) return ['ending']
  const cues: MonstriqueCue[] = []
  if (previous.room !== next.room) cues.push('room')
  if (
    GHOST_FLAGS.some(
      (flag) => next.flags.includes(flag) && !previous.flags.includes(flag),
    )
  )
    cues.push('ghost')
  if (
    next.evidence.includes('ice-timing') &&
    !previous.evidence.includes('ice-timing')
  )
    cues.push('clank')
  if (
    next.evidence.length > previous.evidence.length ||
    (next.deductions?.length ?? 0) > (previous.deductions?.length ?? 0)
  )
    cues.push('evidence')
  if (next.inventory.some((item) => !previous.inventory.includes(item)))
    cues.push('item')
  if (next.rebuffs > previous.rebuffs) cues.push('rebuff')
  if (next.topics.length > previous.topics.length && cues.length === 0)
    cues.push('topic')
  return cues.slice(0, 3)
}

export type MonstriqueTheme = {
  bpm: number
  /** Four bars of chords (MIDI), one per bar. */
  chords: readonly (readonly number[])[]
  /** Sixteen sixteenth-note steps; -1 rests. Repeats each bar. */
  lead: readonly number[]
  /** Walking bass, four quarter notes per bar for each of the four bars. */
  bass: readonly number[]
  leadWave: OscillatorType
  padWave: OscillatorType
  energy: number
  /** Rain bed level, 0 to 1. */
  rain: number
  brushes: boolean
}

// Original themes. Title and city are reverb-drenched surf-noir in E minor;
// the motel is a slinky lounge walk; Room 205 is a low drone with a tritone
// sting; the convention is a campy organ shuffle; endings resolve or deflate.
export const MONSTRIQUE_THEMES: Record<MonstriqueMood, MonstriqueTheme> = {
  title: {
    bpm: 132,
    chords: [
      [52, 55, 59],
      [48, 52, 55],
      [50, 54, 57],
      [47, 51, 54],
    ],
    lead: [76, 76, 79, 76, 74, R, 71, R, 72, 72, 74, 72, 71, R, 67, R],
    bass: [40, 43, 47, 43, 36, 40, 43, 40, 38, 42, 45, 42, 35, 39, 42, 39],
    leadWave: 'square',
    padWave: 'sawtooth',
    energy: 0.7,
    rain: 0.5,
    brushes: false,
  },
  motel: {
    bpm: 92,
    chords: [
      [50, 53, 57, 60],
      [55, 59, 62, 65],
      [48, 52, 55, 59],
      [45, 49, 52, 55],
    ],
    lead: [R, R, 69, R, 72, R, R, 71, R, 69, R, R, 67, R, R, R],
    bass: [38, 41, 45, 44, 43, 47, 50, 49, 36, 40, 43, 42, 33, 37, 40, 39],
    leadWave: 'triangle',
    padWave: 'sine',
    energy: 0.55,
    rain: 0.35,
    brushes: true,
  },
  crime: {
    bpm: 70,
    chords: [
      [40, 47, 52],
      [40, 46, 52],
      [41, 47, 53],
      [40, 46, 52],
    ],
    lead: [R, R, R, R, 64, R, R, R, R, R, 70, R, R, R, R, R],
    bass: [28, R, R, R, 28, R, R, R, 29, R, R, R, 28, R, 34, R],
    leadWave: 'sine',
    padWave: 'triangle',
    energy: 0.5,
    rain: 0.25,
    brushes: false,
  },
  city: {
    bpm: 140,
    chords: [
      [52, 55, 59],
      [55, 59, 62],
      [57, 60, 64],
      [59, 63, 66],
    ],
    lead: [71, R, 74, 76, R, 74, 71, R, 69, R, 71, 74, R, 71, 67, R],
    bass: [40, 40, 47, 40, 43, 43, 50, 43, 45, 45, 52, 45, 47, 47, 54, 47],
    leadWave: 'square',
    padWave: 'sawtooth',
    energy: 0.75,
    rain: 0,
    brushes: false,
  },
  convention: {
    bpm: 116,
    chords: [
      [53, 57, 60, 63],
      [58, 62, 65, 68],
      [53, 57, 60, 63],
      [48, 52, 55, 58],
    ],
    lead: [72, R, 75, R, 77, 75, 72, R, 70, R, 72, R, 69, R, R, R],
    bass: [41, 45, 48, 45, 46, 50, 53, 50, 41, 45, 48, 45, 36, 40, 43, 40],
    leadWave: 'square',
    padWave: 'square',
    energy: 0.6,
    rain: 0,
    brushes: true,
  },
  'ending-lead': {
    bpm: 100,
    chords: [
      [52, 56, 59, 63],
      [57, 61, 64, 68],
      [54, 57, 61, 64],
      [59, 63, 66, 69],
    ],
    lead: [76, R, 80, R, 83, R, 80, 81, R, R, 78, R, 76, R, R, R],
    bass: [40, 44, 47, 44, 45, 49, 52, 49, 42, 45, 49, 45, 47, 51, 54, 51],
    leadWave: 'triangle',
    padWave: 'sine',
    energy: 0.6,
    rain: 0,
    brushes: true,
  },
  beach: {
    bpm: 150,
    chords: [
      [52, 56, 59],
      [57, 61, 64],
      [59, 63, 66],
      [57, 61, 64],
    ],
    lead: [76, 76, 76, 75, 76, R, 71, R, 73, 73, 73, 71, 73, R, 68, R],
    bass: [40, 44, 47, 44, 45, 49, 52, 49, 47, 51, 54, 51, 45, 49, 52, 49],
    leadWave: 'square',
    padWave: 'triangle',
    energy: 0.8,
    rain: 0,
    brushes: true,
  },
  lab: {
    bpm: 104,
    chords: [
      [45, 48, 52],
      [44, 48, 51],
      [43, 46, 50],
      [44, 47, 52],
    ],
    lead: [69, R, 72, 76, R, 75, R, 72, 68, R, 71, 75, R, 74, R, R],
    bass: [33, R, 40, R, 32, R, 39, R, 31, R, 38, R, 32, R, 40, R],
    leadWave: 'sawtooth',
    padWave: 'sine',
    energy: 0.55,
    rain: 0.15,
    brushes: false,
  },
  bayou: {
    bpm: 92,
    chords: [
      [55, 59, 62],
      [48, 52, 55],
      [50, 54, 57],
      [55, 59, 62],
    ],
    lead: [67, R, 70, 71, R, 74, 71, R, 67, R, 64, 67, R, 62, R, R],
    bass: [43, R, 50, R, 36, R, 43, R, 38, R, 45, R, 43, R, 50, R],
    leadWave: 'triangle',
    padWave: 'sine',
    energy: 0.5,
    rain: 0.05,
    brushes: true,
  },
  crypt: {
    bpm: 120,
    chords: [
      [52, 59, 64],
      [50, 57, 62],
      [48, 55, 60],
      [50, 57, 62],
    ],
    lead: [76, R, 76, 74, R, 71, R, 74, 76, R, 79, R, 76, 74, 71, R],
    bass: [40, 40, R, 40, 38, 38, R, 38, 36, 36, R, 36, 38, 38, R, 38],
    leadWave: 'sawtooth',
    padWave: 'square',
    energy: 0.85,
    rain: 0,
    brushes: false,
  },
  // Cleo's couture house: a 1980s synth-pop strut slowed to a runway walk.
  couture: {
    bpm: 104,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [52, 55, 59],
    ],
    lead: [69, R, 72, R, 76, 74, 72, R, 69, R, 67, R, 64, R, 67, R],
    bass: [45, R, 45, R, 41, R, 41, R, 43, R, 43, R, 40, R, 40, R],
    leadWave: 'square',
    padWave: 'sawtooth',
    energy: 0.6,
    rain: 0,
    brushes: false,
  },
  // Fang Heights: a slow 1990s minor waltz for a house with no mirrors.
  mansion: {
    bpm: 72,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [48, 52, 55],
      [45, 49, 52],
    ],
    lead: [74, R, R, 72, 70, R, 69, R, 74, R, 77, R, 76, R, 73, R],
    bass: [38, R, R, 38, 34, R, R, 34, 36, R, R, 36, 33, R, R, 33],
    leadWave: 'triangle',
    padWave: 'sine',
    energy: 0.4,
    rain: 0.1,
    brushes: true,
  },
  // The Kennel: a fast, scrappy pop-punk shuffle in a basement.
  dive: {
    bpm: 148,
    chords: [
      [52, 56, 59],
      [57, 61, 64],
      [59, 63, 66],
      [57, 61, 64],
    ],
    lead: [76, 76, R, 74, 76, R, 79, R, 76, R, 74, 71, R, 69, 71, R],
    bass: [40, 40, 40, 40, 45, 45, 45, 45, 47, 47, 47, 47, 45, 45, 45, 45],
    leadWave: 'sawtooth',
    padWave: 'square',
    energy: 0.8,
    rain: 0,
    brushes: false,
  },
  // Under the motel: a dripping old-Hollywood torch song in a drain.
  sewer: {
    bpm: 66,
    chords: [
      [53, 56, 60],
      [49, 53, 56],
      [51, 55, 58],
      [48, 52, 55],
    ],
    lead: [72, R, R, 75, 77, R, 75, R, 72, R, 70, R, 68, R, R, R],
    bass: [41, R, R, R, 37, R, R, R, 39, R, R, R, 36, R, R, R],
    leadWave: 'triangle',
    padWave: 'sine',
    energy: 0.3,
    rain: 0.3,
    brushes: true,
  },
}

export const MONSTRIQUE_CUE_NOTES: Record<MonstriqueCue, readonly number[]> = {
  evidence: [84, 91],
  item: [72, 76, 79],
  topic: [79, 83],
  room: [55, 50],
  ghost: [67, 71, 74, 79],
  rebuff: [58, 57, 56, 55],
  clank: [43, 43],
  denied: [52, 49],
  ending: [64, 67, 71, 76],
}

/** One gesture-unlocked WebAudio player for the title console and the stage. */
export class MonstriqueSound extends MoodScoreSound<
  MonstriqueMood,
  MonstriqueCue
> {
  private rain: GainNode | null = null
  private rainSource: AudioBufferSourceNode | null = null
  private noise: AudioBuffer | null = null

  constructor() {
    super(DEFAULT_MONSTRIQUE_MIX, 'title', 0.2)
  }

  protected bpm(): number {
    return MONSTRIQUE_THEMES[this.mood].bpm
  }

  protected override onUnlock(context: AudioContext): void {
    this.rain = context.createGain()
    this.rain.connect(this.music!)
    this.noise = context.createBuffer(
      1,
      context.sampleRate * 2,
      context.sampleRate,
    )
    const data = this.noise.getChannelData(0)
    for (let index = 0; index < data.length; index++)
      data[index] = Math.random() * 2 - 1
    const source = context.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 2400
    filter.Q.value = 0.6
    source.connect(filter)
    filter.connect(this.rain)
    source.start()
    this.rainSource = source
  }

  protected override onDispose(): void {
    this.rainSource?.stop()
    this.rainSource?.disconnect()
    this.rainSource = null
    this.rain = null
    this.noise = null
  }

  protected override applyExtraMix(at: number): void {
    this.rain?.gain.setTargetAtTime(
      0.06 * MONSTRIQUE_THEMES[this.mood].rain,
      at,
      0.4,
    )
  }

  protected playCue(cue: MonstriqueCue, at: number, effects: GainNode): void {
    if (cue === 'clank' || cue === 'room')
      this.hit(at, cue === 'clank' ? 0.09 : 0.05, cue === 'clank' ? 900 : 300)
    const spacing = cue === 'rebuff' ? 0.16 : cue === 'ghost' ? 0.09 : 0.06
    const wave: OscillatorType =
      cue === 'ghost' ? 'sine' : cue === 'rebuff' ? 'sawtooth' : 'triangle'
    MONSTRIQUE_CUE_NOTES[cue].forEach((note, part) =>
      this.note(
        note,
        at + part * spacing,
        cue === 'rebuff' ? 0.2 : 0.12,
        0.08,
        effects,
        wave,
        cue === 'ghost' ? 6 : 0,
      ),
    )
  }

  protected scheduleStep(
    at: number,
    step: number,
    stepSeconds: number,
    music: GainNode,
  ): void {
    const theme = MONSTRIQUE_THEMES[this.mood]
    const beat = step % 16
    const bar = Math.floor((step % 64) / 16)
    if (beat === 0)
      theme.chords[bar]!.forEach((pitch) =>
        this.note(
          pitch,
          at,
          stepSeconds * 15,
          0.014 * theme.energy,
          music,
          theme.padWave,
        ),
      )
    if (beat % 4 === 0) {
      const walk = theme.bass[bar * 4 + beat / 4]
      if (walk !== undefined && walk !== R)
        this.note(
          walk,
          at,
          stepSeconds * 3.2,
          0.08 * theme.energy,
          music,
          'triangle',
        )
    }
    const melody = theme.lead[beat]
    if (melody !== undefined && melody !== R)
      this.note(
        melody,
        at,
        stepSeconds * 1.6,
        0.035 * theme.energy,
        music,
        theme.leadWave,
        theme.leadWave === 'square' ? 4 : 0,
      )
    if (theme.brushes && beat % 2 === 0)
      this.hit(at, (beat % 4 === 2 ? 0.035 : 0.015) * theme.energy, 6000, music)
  }

  private hit(at: number, level: number, cutoff: number, bus?: GainNode): void {
    const context = this.context
    const target = bus ?? this.effects
    if (!context || !this.noise || !target) return
    const source = context.createBufferSource()
    source.buffer = this.noise
    const filter = context.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = cutoff
    const gain = context.createGain()
    gain.gain.setValueAtTime(level, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(target)
    this.track(source, gain, target)
    source.start(at, Math.random())
    source.stop(at + 0.09)
  }
}
