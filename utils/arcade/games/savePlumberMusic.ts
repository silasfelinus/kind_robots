import type { ArcadeSoundName, MusicLoop, Note } from '../sound'
import type { ArcadeSoundLike } from '../types'

type WorldScore = {
  bpm: number
  melody: string
  bass: string
  harmony: string
  lead?: OscillatorType
}

/** Eight original motifs, in campaign order, scored for the shared WebAudio synth. */
const SCORES: WorldScore[] = [
  {
    bpm: 132,
    melody: 'E5 G5 A5 G5 E5 D5 C5 D5 G5 A5 C6 A5 G5 E5 D5 C5',
    bass: 'C3 G2 A2 F2',
    harmony: 'C4 E4 F4 G4',
  },
  {
    bpm: 118,
    melody: 'D5 F5 A5 G5 F5 D5 C5 D5 A5 C6 A5 G5 F5 E5 D5 C5',
    bass: 'D3 A2 C3 G2',
    harmony: 'D4 F4 G4 C4',
  },
  {
    bpm: 128,
    melody: 'B4 D5 G5 A5 B5 A5 G5 E5 D5 E5 G5 B5 A5 G5 E5 D5',
    bass: 'G2 D3 E3 C3',
    harmony: 'G3 B3 C4 A3',
  },
  {
    bpm: 148,
    melody: 'E5 G5 A5 B5 G5 F#5 E5 B4 G5 B5 D6 B5 A5 G5 F#5 E5',
    bass: 'E3 B2 C3 D3',
    harmony: 'E4 G4 D4 F#4',
    lead: 'square',
  },
  {
    bpm: 140,
    melody: 'A4 C#5 E5 F#5 E5 A5 G#5 E5 F#5 E5 C#5 B4 A4 C#5 E5 A4',
    bass: 'A2 E3 F#3 D3',
    harmony: 'A3 C#4 D4 E4',
  },
  {
    bpm: 124,
    melody: 'F#5 A5 C#6 B5 A5 G#5 F#5 E5 E5 F#5 A5 C#6 B5 G#5 F#5 E5',
    bass: 'F#2 C#3 D3 E3',
    harmony: 'F#3 A3 D4 E4',
    lead: 'sawtooth',
  },
  {
    bpm: 156,
    melody: 'G5 Bb5 C6 Bb5 G5 F5 Eb5 D5 C5 Eb5 G5 F5 Bb5 G5 Eb5 C5',
    bass: 'C3 G2 Ab2 Bb2',
    harmony: 'C4 Eb4 Ab3 F4',
    lead: 'square',
  },
  {
    bpm: 152,
    melody: 'D5 F5 A5 Bb5 A5 G5 F5 E5 D5 A5 C6 D6 C6 A5 F5 D5',
    bass: 'D3 A2 Bb2 C3',
    harmony: 'D4 F4 Bb3 G4',
    lead: 'sawtooth',
  },
]

const beat = 'x . . . x . x . x . . . x . x .'

function score(spec: WorldScore, boss = false): MusicLoop {
  const melody = spec.melody.split(' ')
  const bass = spec.bass.split(' ')
  const harmony = spec.harmony.split(' ')
  const tune = melody
    .flatMap((note, i) => [note, i % 8 === 7 ? '-' : '.'])
    .join(' ')
  const low = bass.flatMap((note) => [note, '-', '.', '.']).join(' ')
  const chime = harmony.flatMap((note) => [note, '.', '.', '.']).join(' ')
  const rhythm = boss ? 'x . x . x . x . x . x . x . x .' : beat
  return {
    bpm: spec.bpm,
    stepsPerBeat: 2,
    tracks: [
      { steps: tune, type: spec.lead ?? 'triangle', vol: 0.045 },
      { steps: `${low} ${low}`, type: 'sine', vol: 0.038 },
      { steps: `${chime} ${chime}`, type: 'triangle', vol: 0.018 },
      { steps: `${rhythm} ${rhythm}`, noise: true, vol: 0.014 },
    ],
  }
}

export const PLUMBER_WORLD_MUSIC: readonly MusicLoop[] = SCORES.map((each) =>
  score(each),
)

export const PLUMBER_WILDWATER_MUSIC: MusicLoop = score({
  bpm: 144,
  melody: 'F#5 A5 B5 A5 F#5 E5 D5 E5 A5 B5 D6 B5 A5 F#5 E5 D5',
  bass: 'D3 A2 B2 G2',
  harmony: 'D4 F#4 G4 A4',
})

export const PLUMBER_BOSS_MUSIC: MusicLoop = score(
  {
    bpm: 164,
    melody: 'D5 D5 F5 E5 C5 D5 A4 D5 F5 A5 G5 E5 D5 C5 A4 D5',
    bass: 'D3 A2 F3 C3',
    harmony: 'D4 F4 C4 A3',
    lead: 'square',
  },
  true,
)

/** Original, restrained jump and landing gestures, not borrowed game audio. */
export const PLUMBER_JUMP_NOTES: Note[] = [
  { freq: 510, to: 920, dur: 0.11, type: 'sine', vol: 0.065 },
  { freq: 760, to: 1040, dur: 0.07, type: 'triangle', vol: 0.024, at: 0.035 },
]

export const PLUMBER_LAND_NOTES: Note[] = [
  { freq: 155, to: 83, dur: 0.09, type: 'triangle', vol: 0.07 },
  { freq: 240, dur: 0.045, noise: true, vol: 0.025 },
]

export const PLUMBER_ACTION_CUES = {
  token: {
    fallback: 'pickup',
    notes: [
      { freq: 880, dur: 0.045, type: 'sine', vol: 0.055 },
      { freq: 1320, dur: 0.07, type: 'triangle', vol: 0.035, at: 0.04 },
    ],
  },
  key: {
    fallback: 'blip',
    notes: [
      { freq: 680, dur: 0.04, noise: true, vol: 0.035 },
      { freq: 1240, to: 960, dur: 0.09, type: 'triangle', vol: 0.05 },
    ],
  },
  bolt: {
    fallback: 'extra',
    notes: [
      { freq: 280, dur: 0.055, noise: true, vol: 0.065 },
      { freq: 170, to: 420, dur: 0.12, type: 'triangle', vol: 0.055 },
      { freq: 740, dur: 0.15, type: 'sine', vol: 0.035, at: 0.1 },
    ],
  },
  checkpoint: {
    fallback: 'extra',
    notes: [
      { freq: 440, dur: 0.08, type: 'triangle', vol: 0.055 },
      { freq: 660, dur: 0.08, type: 'triangle', vol: 0.055, at: 0.08 },
      { freq: 880, dur: 0.21, type: 'sine', vol: 0.045, at: 0.16 },
    ],
  },
  heart: {
    fallback: 'level',
    notes: [
      { freq: 330, to: 494, dur: 0.16, type: 'sine', vol: 0.05 },
      { freq: 660, dur: 0.16, type: 'sine', vol: 0.04, at: 0.11 },
    ],
  },
  power: {
    fallback: 'level',
    notes: [
      { freq: 392, to: 784, dur: 0.17, type: 'triangle', vol: 0.055 },
      { freq: 587, dur: 0.09, type: 'triangle', vol: 0.05, at: 0.13 },
      { freq: 988, dur: 0.23, type: 'sine', vol: 0.04, at: 0.21 },
    ],
  },
  gear: {
    fallback: 'level',
    notes: [
      { freq: 523, dur: 0.11, type: 'triangle', vol: 0.06 },
      { freq: 784, dur: 0.11, type: 'triangle', vol: 0.06, at: 0.11 },
      { freq: 1047, dur: 0.3, type: 'sine', vol: 0.055, at: 0.22 },
      { freq: 1319, dur: 0.22, type: 'sine', vol: 0.025, at: 0.28 },
    ],
  },
  spring: {
    fallback: 'extra',
    notes: [
      { freq: 140, to: 1080, dur: 0.19, type: 'triangle', vol: 0.065 },
      { freq: 540, to: 1300, dur: 0.09, type: 'sine', vol: 0.035, at: 0.1 },
    ],
  },
  portal: {
    fallback: 'extra',
    notes: [
      { freq: 480, to: 180, dur: 0.12, type: 'sine', vol: 0.05 },
      { freq: 200, to: 760, dur: 0.2, type: 'triangle', vol: 0.055, at: 0.1 },
    ],
  },
  wrench: {
    fallback: 'shoot',
    notes: [
      { freq: 900, to: 300, dur: 0.075, noise: true, vol: 0.035 },
      { freq: 210, to: 150, dur: 0.065, type: 'triangle', vol: 0.04 },
    ],
  },
  strike: {
    fallback: 'pop',
    notes: [
      { freq: 350, dur: 0.06, noise: true, vol: 0.075 },
      { freq: 410, to: 115, dur: 0.09, type: 'triangle', vol: 0.06 },
    ],
  },
  bossHit: {
    fallback: 'boom',
    notes: [
      { freq: 140, to: 55, dur: 0.23, type: 'triangle', vol: 0.09 },
      { freq: 210, dur: 0.16, noise: true, vol: 0.075 },
    ],
  },
  hurt: {
    fallback: 'warn',
    notes: [
      { freq: 410, to: 140, dur: 0.18, type: 'triangle', vol: 0.07 },
      { freq: 290, dur: 0.045, noise: true, vol: 0.04 },
    ],
  },
  death: {
    fallback: 'die',
    notes: [
      { freq: 494, dur: 0.12, type: 'triangle', vol: 0.065 },
      { freq: 330, dur: 0.14, type: 'triangle', vol: 0.065, at: 0.12 },
      { freq: 220, to: 110, dur: 0.36, type: 'sine', vol: 0.065, at: 0.26 },
    ],
  },
  hareThump: {
    fallback: 'pop',
    notes: [
      { freq: 96, to: 58, dur: 0.12, type: 'triangle', vol: 0.09 },
      { freq: 180, dur: 0.05, noise: true, vol: 0.05 },
    ],
  },
  /** The Becalmed Inn: a window's shutters creak open on a breath of draught. */
  innWindowOpen: {
    fallback: 'blip',
    notes: [
      { freq: 260, to: 340, dur: 0.12, type: 'triangle', vol: 0.04 },
      {
        freq: 1800,
        to: 600,
        dur: 0.32,
        noise: true,
        vol: 0.03,
        at: 0.08,
        attack: 0.08,
        lowpass: 1400,
      },
    ],
  },
  /** ...and slams shut in the still air when its time runs out. */
  innWindowSlam: {
    fallback: 'pop',
    notes: [
      { freq: 120, to: 70, dur: 0.09, type: 'square', vol: 0.06 },
      { freq: 640, to: 260, dur: 0.05, noise: true, vol: 0.05, at: 0.01 },
    ],
  },
  /** Hall of Hums: each door's hum, DO RE MI SOL LA (savePlumberLevels HUM_NOTES). */
  humDoor0: {
    fallback: 'blip',
    notes: [
      { freq: 262, to: 264, dur: 0.3, type: 'sine', vol: 0.04, attack: 0.06 },
    ],
  },
  humDoor1: {
    fallback: 'blip',
    notes: [
      { freq: 294, to: 296, dur: 0.3, type: 'sine', vol: 0.04, attack: 0.06 },
    ],
  },
  humDoor2: {
    fallback: 'blip',
    notes: [
      { freq: 330, to: 332, dur: 0.3, type: 'sine', vol: 0.04, attack: 0.06 },
    ],
  },
  humDoor3: {
    fallback: 'blip',
    notes: [
      { freq: 392, to: 394, dur: 0.3, type: 'sine', vol: 0.04, attack: 0.06 },
    ],
  },
  humDoor4: {
    fallback: 'blip',
    notes: [
      { freq: 440, to: 442, dur: 0.3, type: 'sine', vol: 0.04, attack: 0.06 },
    ],
  },
  /** ...and the same note a haunt sings, an octave up with a little waver. */
  humSing0: {
    fallback: 'extra',
    notes: [
      {
        freq: 524,
        to: 520,
        dur: 0.36,
        type: 'triangle',
        vol: 0.045,
        attack: 0.04,
      },
    ],
  },
  humSing1: {
    fallback: 'extra',
    notes: [
      {
        freq: 588,
        to: 584,
        dur: 0.36,
        type: 'triangle',
        vol: 0.045,
        attack: 0.04,
      },
    ],
  },
  humSing2: {
    fallback: 'extra',
    notes: [
      {
        freq: 660,
        to: 655,
        dur: 0.36,
        type: 'triangle',
        vol: 0.045,
        attack: 0.04,
      },
    ],
  },
  humSing3: {
    fallback: 'extra',
    notes: [
      {
        freq: 784,
        to: 778,
        dur: 0.36,
        type: 'triangle',
        vol: 0.045,
        attack: 0.04,
      },
    ],
  },
  humSing4: {
    fallback: 'extra',
    notes: [
      {
        freq: 880,
        to: 873,
        dur: 0.36,
        type: 'triangle',
        vol: 0.045,
        attack: 0.04,
      },
    ],
  },
  /** A wallpaper shade peels awake with a papery hiss. */
  humShadeWake: {
    fallback: 'warn',
    notes: [
      { freq: 2200, to: 900, dur: 0.28, noise: true, vol: 0.04, lowpass: 2600 },
      { freq: 180, to: 140, dur: 0.24, type: 'sine', vol: 0.04, at: 0.06 },
    ],
  },
  /** Hush Breaks: every haunt in the house sings at once. */
  hushBreaks: {
    fallback: 'warn',
    notes: [
      { freq: 524, dur: 0.45, type: 'triangle', vol: 0.03 },
      { freq: 588, dur: 0.42, type: 'triangle', vol: 0.03, at: 0.02 },
      { freq: 660, dur: 0.4, type: 'triangle', vol: 0.03, at: 0.04 },
      { freq: 784, dur: 0.38, type: 'triangle', vol: 0.03, at: 0.06 },
      { freq: 880, dur: 0.36, type: 'triangle', vol: 0.03, at: 0.08 },
    ],
  },
  /** Windmill Platform: her fins catch an updraft and lift. */
  updraft: {
    fallback: 'extra',
    notes: [
      { freq: 260, to: 620, dur: 0.32, noise: true, vol: 0.03 },
      { freq: 392, to: 698, dur: 0.28, type: 'sine', vol: 0.035, at: 0.06 },
    ],
  },
  /** Tailwind: every wind corridor swings round to blow her on. */
  tailwind: {
    fallback: 'level',
    notes: [
      { freq: 700, to: 240, dur: 0.22, noise: true, vol: 0.035 },
      { freq: 330, dur: 0.1, type: 'triangle', vol: 0.045, at: 0.12 },
      { freq: 494, dur: 0.1, type: 'triangle', vol: 0.045, at: 0.22 },
      { freq: 659, dur: 0.22, type: 'sine', vol: 0.04, at: 0.32 },
    ],
  },
  /** Gondola Keep: the Weathercock's tail rattles before it spins. */
  tailRattle: {
    fallback: 'blip',
    notes: [
      { freq: 520, to: 470, dur: 0.04, type: 'square', vol: 0.03 },
      { freq: 560, to: 500, dur: 0.04, type: 'square', vol: 0.03, at: 0.05 },
      { freq: 1500, to: 900, dur: 0.06, noise: true, vol: 0.025, at: 0.02 },
    ],
  },
  /** The Weathercock spins on its pivot and swings the wind round. */
  vaneSpin: {
    fallback: 'warn',
    notes: [
      { freq: 900, to: 300, dur: 0.45, noise: true, vol: 0.04 },
      { freq: 196, to: 392, dur: 0.3, type: 'triangle', vol: 0.04, at: 0.05 },
      { freq: 392, to: 247, dur: 0.2, type: 'triangle', vol: 0.035, at: 0.3 },
    ],
  },
  /** A Bottled Storm gust jams the Weathercock's pivot with a clank. */
  pivotJam: {
    fallback: 'extra',
    notes: [
      { freq: 180, to: 120, dur: 0.08, type: 'square', vol: 0.06 },
      { freq: 1240, to: 1180, dur: 0.18, type: 'sine', vol: 0.03, at: 0.02 },
    ],
  },
  /** Dead Calm: every wind in the keep drops away to stillness. */
  deadCalm: {
    fallback: 'level',
    notes: [
      { freq: 600, to: 120, dur: 0.4, noise: true, vol: 0.03, lowpass: 900 },
      { freq: 330, dur: 0.3, type: 'sine', vol: 0.035, at: 0.2 },
      { freq: 262, dur: 0.4, type: 'sine', vol: 0.03, at: 0.45 },
    ],
  },
  /** Lightning Rod Run: a rod hums as its strike gathers (the telegraph). */
  rodHum: {
    fallback: 'warn',
    notes: [
      { freq: 110, to: 220, dur: 0.5, type: 'sawtooth', vol: 0.02 },
      { freq: 880, to: 1320, dur: 0.5, type: 'sine', vol: 0.015, at: 0.1 },
    ],
  },
  /** A strike cracks down onto a rod. */
  rodStrike: {
    fallback: 'boom',
    notes: [
      { freq: 1800, to: 160, dur: 0.16, noise: true, vol: 0.06 },
      { freq: 90, to: 40, dur: 0.4, type: 'sine', vol: 0.06, at: 0.04 },
    ],
  },
  /** Airship Sorting Yard: a deck crate groans under her before it drops. */
  crateCreak: {
    fallback: 'warn',
    notes: [
      { freq: 150, to: 118, dur: 0.16, type: 'sawtooth', vol: 0.035 },
      { freq: 260, to: 205, dur: 0.1, type: 'triangle', vol: 0.03, at: 0.12 },
    ],
  },
  /** The Gear's parcel is stamped and opened on the next ship's bay. */
  parcelStamp: {
    fallback: 'extra',
    notes: [
      { freq: 120, dur: 0.06, noise: true, vol: 0.06 },
      { freq: 740, dur: 0.08, type: 'square', vol: 0.03, at: 0.07 },
      { freq: 988, dur: 0.18, type: 'sine', vol: 0.04, at: 0.14 },
    ],
  },
  /** Silica Steps: a gust glances off a crystal face with a glassy ping. */
  crystalPing: {
    fallback: 'blip',
    notes: [
      { freq: 1568, to: 2093, dur: 0.06, type: 'sine', vol: 0.035 },
      { freq: 1175, dur: 0.16, type: 'triangle', vol: 0.025, at: 0.04 },
    ],
  },
  /** A prism catches the gust and rings as it lights. */
  prismRing: {
    fallback: 'extra',
    notes: [
      { freq: 1047, dur: 0.12, type: 'sine', vol: 0.04 },
      { freq: 1568, dur: 0.24, type: 'sine', vol: 0.03, at: 0.06 },
      { freq: 2093, dur: 0.3, type: 'triangle', vol: 0.02, at: 0.12 },
    ],
  },
  extraLife: {
    fallback: 'level',
    notes: [
      { freq: 660, dur: 0.07, type: 'triangle', vol: 0.05 },
      { freq: 880, dur: 0.07, type: 'triangle', vol: 0.05, at: 0.07 },
      { freq: 1109, dur: 0.08, type: 'triangle', vol: 0.05, at: 0.14 },
      { freq: 1320, dur: 0.24, type: 'sine', vol: 0.05, at: 0.22 },
    ],
  },
  /** Valveheart: the valve Lady Spigot is about to open hisses. */
  valveHiss: {
    fallback: 'warn',
    notes: [
      { freq: 5200, to: 3400, dur: 0.13, noise: true, vol: 0.035 },
      { freq: 340, to: 410, dur: 0.1, type: 'triangle', vol: 0.02 },
    ],
  },
  /** Valveheart: Teo raps twice on the pipe behind the quiet valve. */
  teoKnock: {
    fallback: 'blip',
    notes: [
      { freq: 392, to: 330, dur: 0.06, type: 'triangle', vol: 0.06 },
      { freq: 392, to: 330, dur: 0.06, type: 'triangle', vol: 0.06, at: 0.13 },
      { freq: 784, dur: 0.05, type: 'sine', vol: 0.025, at: 0.13 },
    ],
  },
  /** Teo's Tap: the heart lets go and every river turns downstream. */
  teosTap: {
    fallback: 'extra',
    notes: [
      { freq: 110, to: 55, dur: 0.6, noise: true, vol: 0.05 },
      { freq: 262, dur: 0.12, type: 'triangle', vol: 0.05, at: 0.1 },
      { freq: 392, dur: 0.12, type: 'triangle', vol: 0.05, at: 0.22 },
      { freq: 523, dur: 0.14, type: 'triangle', vol: 0.05, at: 0.34 },
      { freq: 784, dur: 0.34, type: 'sine', vol: 0.05, at: 0.48 },
    ],
  },
  /** Ropeway Home: a station bell as a nearby cable car is about to leave. */
  cableBell: {
    fallback: 'blip',
    notes: [
      { freq: 1568, dur: 0.05, type: 'sine', vol: 0.04 },
      { freq: 1175, dur: 0.18, type: 'sine', vol: 0.035, at: 0.06 },
    ],
  },
  /** Cables Snap Loose: a loose cable slapping the step at her feet. */
  ropeWhip: {
    fallback: 'pop',
    notes: [
      { freq: 520, to: 140, dur: 0.07, noise: true, vol: 0.045 },
      { freq: 230, to: 120, dur: 0.06, type: 'triangle', vol: 0.03 },
    ],
  },
} satisfies Record<string, { fallback: ArcadeSoundName; notes: Note[] }>

export function playPlumberCue(
  sound: ArcadeSoundLike,
  cue: keyof typeof PLUMBER_ACTION_CUES,
) {
  const effect = PLUMBER_ACTION_CUES[cue]
  if (sound.playNotes) sound.playNotes(effect.notes)
  else sound.play(effect.fallback)
}
