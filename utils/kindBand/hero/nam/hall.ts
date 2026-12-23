// How Carnegie Hall is lit and dressed at each part of the night. The show
// calls cues by name; both versions ask here what that looks like. Nothing in
// it is a second of time: the show says when, this says how.

/** Everything the show can turn, each from 0 to 1. */
export type HallCue =
  /** The red standby lamp in the wing. */
  | 'lamp'
  /** The blade of light under the house curtain. */
  | 'gap'
  /** The house curtain: 0 is down, 1 is out of sight. */
  | 'curtain'
  /** How far one ring of the chandelier has dimmed. */
  | 'ring'
  | 'mist'
  /** House lights gone, bank by bank from the back row. */
  | 'house'
  /** The hall rising through the village, tier by tier. */
  | 'rise'
  /** Fires turning into chandeliers; and at the bow, how brightly they burn. */
  | 'gold'
  /** What lands on the stage at the bow. */
  | 'roses'
  /** The one lamp left on, after everybody has gone. */
  | 'bulb'

export type HallCues = Partial<Record<HallCue, number>>
export type HallPlace = 'backstage' | 'hall' | 'finale' | 'afterwards'

export type HallState = {
  /** Lamps, one number for each group of light kept on the walls. */
  stage: number
  rings: readonly [number, number, number]
  house: number
  bulb: number
  /** How far back the house lamps still burn: 0 none, 1 to the last row. */
  bank: number
  /** Fire in the boxes and the stalls. */
  fire: number
  lamp: number
  gap: number
  curtain: number
  mist: number
  rise: number
  roses: number
  /** The orchestra has gone home and taken everything with it. */
  swept: boolean
  /** Steps from where he waits to where he plays: 1 is there. */
  walk: number
}

/** Where a cue rests when the show has not called it. */
const RESTS: Record<HallPlace, HallCues> = {
  backstage: { lamp: 1, gap: 0.6, curtain: 0 },
  hall: { curtain: 1 },
  finale: { curtain: 1, rise: 1, gold: 0 },
  afterwards: { curtain: 1, house: 1, bulb: 1 },
}
export const HALL_PLACES: readonly string[] = Object.keys(RESTS)

const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function hallState(place: HallPlace, cues: HallCues = {}): HallState {
  const at = (cue: HallCue) =>
    Math.min(1, Math.max(0, cues[cue] ?? RESTS[place][cue] ?? 0))
  const curtain = at('curtain')
  const shared = {
    lamp: at('lamp') * (place === 'backstage' ? 1 - curtain : 0),
    gap: at('gap') * (1 - curtain) ** 6,
    curtain,
    mist: at('mist'),
    rise: place === 'finale' ? at('rise') : 1,
    roses: at('roses'),
    swept: place === 'afterwards',
    walk: place === 'backstage' ? curtain : 1,
    bank: 1 - at('house'),
  }
  if (place === 'afterwards')
    return {
      ...shared,
      stage: 0,
      rings: [0, 0, 0],
      house: 0,
      bulb: at('bulb'),
      fire: 0,
    }
  if (place === 'finale') {
    const gold = at('gold')
    const ring = mix(0.12, 1.25, gold)
    return {
      ...shared,
      stage: mix(0.4, 1.1, gold),
      rings: [ring, ring, ring],
      house: mix(0.45, 1.2, gold),
      bulb: 0,
      fire: 1 - gold * 0.75,
    }
  }
  const lights = shared.bank
  // The house on its feet: everything that shines, shines more.
  const shine = 1 + 0.22 * at('gold')
  const ring = mix(0.12, 1, lights) * shine
  return {
    ...shared,
    stage: place === 'backstage' ? mix(0.75, 1.25, curtain) : shine,
    rings: [ring, ring * (1 - at('ring') / 3), ring],
    house: 1.05 * shine,
    bulb: at('bulb'),
    fire: 0,
  }
}

/** Where the rows stand, for lights that go out from the back: z of the arch and of the last row. */
export const HALL_DEPTH = { arch: -12, back: -37 } as const

/** Tall things come up later than low ones. Metres still to rise, for a height. */
export const RISE_GLSL = /* glsl */ `
  float stillToRise(float height, float rise) {
    float tier = max(0.0, height - 0.9) / 2.75;
    return (1.0 - smoothstep(tier * 0.13, tier * 0.13 + 0.45, rise)) * step(0.9, height) * 11.0;
  }`

/** The older hall, made in code, has no curtain and no bare bulb: it is only darker. */
export const plainLight = (place: string, cues: HallCues) => {
  const { curtain = 0, gap = 0, ring = 0, house = 0, bulb = 1 } = cues
  if (place === 'backstage')
    return 0.04 + 0.08 * gap * (1 - curtain) + 0.96 * curtain
  if (place === 'afterwards') return 0.16 * bulb
  return place === 'hall' ? (1 - 0.14 * ring) * (1 - 0.55 * house) : 1
}
/** How each place is found, before the show has called anything. */
export const HALL_OPENS: Partial<Record<string, HallCues>> = {
  backstage: { lamp: 0, gap: 0, curtain: 0 },
  finale: { rise: 0, gold: 0 },
  afterwards: { bulb: 0 },
}
