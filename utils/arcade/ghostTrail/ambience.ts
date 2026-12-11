// /utils/arcade/ghostTrail/ambience.ts
//
// Zuzu: Ghost Trail's ambience (conductor kr-arcade t-020): a quiet bed of synthesized weather and
// room tone under the score, one per painted world: wind on the road, crickets and an owl in the
// bone yard, the river at the watering hole, rain on the storm pass, the tower's wind and bell hum,
// the abbey's room tone and drips. Acts add their own layers: the tide's slosh, distant thunder where
// lightning walks.
//
// No audio files: every sound is a short note list played through the cabinet's playNotes (so the
// cabinet's mute, volume and effects mix apply, and nothing plays while the game is paused or in the
// headless tests). A layer starts its notes on a fixed beat of the act's clock and picks among its
// variations by a hash of the beat, never the game's random stream, so runs stay deterministic.

import type { Note } from '../sound'
import type { Act, StageTheme } from './world'

/** The loudest any ambience note may be: well under the score and the effects. */
export const AMBIENCE_MAX_VOL = 0.02
/** The longest an ambience note may ring, so a pause leaves no bed hanging on. */
export const AMBIENCE_MAX_SECONDS = 3

export type AmbienceLayer = {
  /** What it is (for the tests and the guide). */
  name: string
  /** Ticks between onsets. */
  every: number
  /** The tick of its first onset within `every`. */
  offset?: number
  /** Variations, picked by beat; an empty one is a beat of silence. */
  notes: Note[][]
}

export type AmbienceBed = { theme: StageTheme; layers: AmbienceLayer[] }

/** A swelling gust of filtered noise. */
const gust = (cutoff: number, vol: number, dur: number): Note => ({
  freq: 1,
  noise: true,
  dur,
  vol,
  attack: dur * 0.4,
  lowpass: cutoff,
})

const wind = (every: number, cutoff: number, vol: number): AmbienceLayer => ({
  name: 'wind',
  every,
  notes: [
    [gust(cutoff, vol, 2.4)],
    [gust(cutoff * 1.4, vol * 0.8, 2)],
    [gust(cutoff * 0.8, vol * 1.15, 2.8)],
  ],
})

/** A dry creak (a shutter, a sign, a bell rope). */
const creak = (from: number, to: number): Note => ({
  freq: from,
  to,
  dur: 0.3,
  type: 'sawtooth',
  vol: 0.004,
  attack: 0.05,
  lowpass: 800,
})

const chirp = (freq: number): Note[] =>
  [0, 0.07, 0.14].map((at) => ({
    freq,
    dur: 0.03,
    type: 'sine' as const,
    vol: 0.004,
    at,
  }))

const drip = (freq: number): Note[] => [
  { freq, to: freq * 0.6, dur: 0.06, type: 'sine', vol: 0.012 },
  { freq, to: freq * 0.6, dur: 0.06, type: 'sine', vol: 0.004, at: 0.22 },
]

/** Each world's own bed. */
export const AMBIENCE: Record<StageTheme, AmbienceLayer[]> = {
  town: [
    wind(84, 420, 0.012),
    {
      name: 'howl',
      every: 420,
      offset: 200,
      notes: [
        [
          {
            freq: 330,
            to: 420,
            dur: 2.2,
            type: 'sine',
            vol: 0.004,
            attack: 0.9,
          },
        ],
        [
          {
            freq: 294,
            to: 247,
            dur: 2.2,
            type: 'sine',
            vol: 0.004,
            attack: 0.9,
          },
        ],
        [],
      ],
    },
    {
      name: 'shutter',
      every: 270,
      offset: 90,
      notes: [[creak(140, 110)], [], [creak(120, 96)]],
    },
  ],
  boneyard: [
    wind(96, 300, 0.01),
    {
      name: 'crickets',
      every: 53,
      offset: 11,
      notes: [chirp(4400), chirp(4700), [], chirp(4200)],
    },
    {
      name: 'owl',
      every: 600,
      offset: 300,
      notes: [
        [
          {
            freq: 392,
            to: 370,
            dur: 0.35,
            type: 'sine',
            vol: 0.006,
            attack: 0.08,
          },
          {
            freq: 349,
            to: 330,
            dur: 0.5,
            type: 'sine',
            vol: 0.006,
            attack: 0.08,
            at: 0.5,
          },
        ],
      ],
    },
  ],
  waterhole: [
    {
      name: 'river',
      every: 40,
      notes: [
        [gust(800, 0.01, 1.6)],
        [gust(650, 0.011, 1.6)],
        [gust(950, 0.009, 1.4)],
      ],
    },
    {
      name: 'lapping',
      every: 150,
      offset: 70,
      notes: [[gust(1200, 0.008, 0.5)], [gust(1000, 0.008, 0.6)]],
    },
    {
      name: 'frogs',
      every: 230,
      offset: 30,
      notes: [
        [
          { freq: 150, to: 120, dur: 0.12, type: 'triangle', vol: 0.006 },
          {
            freq: 150,
            to: 120,
            dur: 0.12,
            type: 'triangle',
            vol: 0.006,
            at: 0.18,
          },
        ],
        [],
      ],
    },
  ],
  stormpass: [
    {
      name: 'rain',
      every: 30,
      notes: [[gust(3000, 0.007, 1.2)], [gust(2600, 0.007, 1.2)]],
    },
    wind(110, 500, 0.012),
  ],
  belltower: [
    wind(100, 700, 0.009),
    {
      name: 'bell hum',
      every: 360,
      offset: 120,
      notes: [
        [
          { freq: 110, dur: 2.8, type: 'sine', vol: 0.006, attack: 0.3 },
          { freq: 165, dur: 2.2, type: 'sine', vol: 0.003, attack: 0.3 },
        ],
      ],
    },
    {
      name: 'rope',
      every: 250,
      offset: 40,
      notes: [[creak(90, 72)], []],
    },
  ],
  abbey: [
    {
      name: 'room tone',
      every: 120,
      notes: [
        [
          { freq: 55, dur: 2.6, type: 'sine', vol: 0.008, attack: 1 },
          { freq: 82.5, dur: 2.4, type: 'sine', vol: 0.004, attack: 1 },
        ],
      ],
    },
    {
      name: 'drips',
      every: 97,
      offset: 20,
      notes: [drip(1900), drip(1600), [], drip(2200)],
    },
  ],
}

/** The Drowned Watering Hole's tide sloshing in and out. */
export const TIDE_LAYER: AmbienceLayer = {
  name: 'tide',
  every: 300,
  offset: 150,
  notes: [[gust(600, 0.012, 2.4)], [gust(500, 0.013, 2.6)]],
}

/** Thunder rolling far off, where lightning walks the act. */
export const THUNDER_LAYER: AmbienceLayer = {
  name: 'thunder',
  every: 720,
  offset: 360,
  notes: [
    [
      {
        freq: 1,
        dur: 2.8,
        noise: true,
        vol: 0.016,
        attack: 0.25,
        lowpass: 180,
      },
      { freq: 55, to: 35, dur: 2.4, type: 'triangle', vol: 0.012, at: 0.1 },
    ],
    [],
  ],
}

const beds = new WeakMap<Act, AmbienceBed>()

/** The ambience bed for an act: its world's layers and the act's own. */
export function ambienceFor(act: Act): AmbienceBed {
  const known = beds.get(act)
  if (known) return known
  const layers = [...AMBIENCE[act.theme]]
  if (act.tide) layers.push(TIDE_LAYER)
  if (act.hazards?.some((h) => h.kind === 'lightning'))
    layers.push(THUNDER_LAYER)
  const bed = { theme: act.theme, layers }
  beds.set(act, bed)
  return bed
}

/** The notes the bed starts on `tick` of the act's clock (none on most ticks). */
export function ambienceAt(bed: AmbienceBed, tick: number): Note[] {
  const out: Note[] = []
  for (const layer of bed.layers) {
    const since = tick - (layer.offset ?? 0)
    if (since < 0 || since % layer.every !== 0) continue
    const beat = since / layer.every
    const pick = (Math.imul(beat + 1, 2654435761) >>> 0) % layer.notes.length
    out.push(...layer.notes[pick]!)
  }
  return out
}
