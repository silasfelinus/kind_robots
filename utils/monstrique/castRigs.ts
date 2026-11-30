/**
 * The Chapter One cast, Francesca, the Brine sisters, Chapter Four's
 * Countess, Vespa and Blobzo and Chapter Five's Nyx, Albina and Siobhan as
 * cut-out rigs (conductor monstress-convention/t-020, t-022, t-023 and t-009).
 *
 * Each cast member is cut by scripts/cut_monstrique_rig_parts.py from the
 * delivered rig source art of rounds monstrique-cast-rig-1 (CH1-CAST-RIG-R1:
 * A-poses and head sheets ArtImage 281226-281237), the Chapter Two
 * Francesca round (CH2-CAST-RIG-R1: 281435, 281436) and Chapter Three's
 * CH3-BRINE-BOTTOMS-R1 (Laguna 281544/281545, Delta 281546/281547, Cherie
 * 281548/281549) and Chapter Four's CH4-SILVER-BITE-R1 (Draculina
 * 281788/281789, Vespa 281790/281791, Blobzo 281792/281793) and Chapter Five's
 * CH5-SIX-DECADES-R1 (Nyx 282018/282019), Albina's ART-FIXES-R1 re-renders
 * (282535/282536, milk-white this time) and Siobhan's
 * CH56-RERENDER-R1 A-pose (282288, her wolf head this time) with her
 * CH5-SIX-DECADES-R1 head sheet (282017), which prints the painting blocks
 * below. NPCs stand on
 * their marks, so their legs stay with the hips and every rig shares one
 * part set: hips, torso, head, two-piece arms, a held prop where they have
 * one, and the mouth and eye swaps. Every frame fits the figure head to toe
 * between rig y CAST_TOP and the ground, so the stage can keep each NPC at
 * the height of the cut-out it replaces.
 *
 * Talk flaps the head-sheet mouths while a line is being spoken; the eyes
 * blink on painted lids (Marta's sunglasses blink as a brow dip, and the
 * Brine head sheets' eyes-shut cells came back open-eyed, so their blinks
 * are painted from the A-pose lids as well, like the Countess's and
 * Blobzo's; Vespa's compound eyes never close); the ghosts float. Each NPC
 * also has a signature move played when they start talking, skipped under
 * prefers-reduced-motion like every idle motion: Laguna hoses her gills
 * down, Delta wipes the grease off her hands, Cherie flips her hair, the
 * Countess gives a queenly little wave, Vespa presents like a TV host,
 * Blobzo jiggles, Nyx counts the band in with a raised hand, Albina flings
 * an arm out to a crowd that is not there and Siobhan headbangs with a fist
 * in the air. Nyx's head sheet came back
 * with a closed mouth on its ah cell, so her open mouth is painted.
 */
import { leadRigFor, cut, image, state, swap, union } from './leadRigs'
import type { Painting } from './leadRigs'
import {
  MERGED,
  type CutoutRig,
  type RigChannel,
  type RigChannelProp,
  type RigClip,
  type RigClipId,
  type RigKey,
  type RigPart,
  type RigSwap,
} from './rig'

export const CAST_RIG_IDS = [
  'odette',
  'violet',
  'marta',
  'dolores',
  'gavin',
  'cleo',
  'francesca',
  'laguna',
  'delta',
  'cherie',
  'draculina',
  'vespa',
  'blobzo',
  'nyx',
  'albina',
  'siobhan',
] as const
export type CastRigId = (typeof CAST_RIG_IDS)[number]
export const GHOST_RIGS: readonly CastRigId[] = ['odette', 'violet']

/** Rig y of the top of every cast figure's head. */
export const CAST_TOP = 6

const PARENTS: Record<string, string | null> = {
  hips: null,
  torso: 'hips',
  head: 'torso',
  eyes: 'head',
  mouth: 'head',
  armBackUpper: 'torso',
  armBackLower: 'armBackUpper',
  armFrontUpper: 'torso',
  armFrontLower: 'armFrontUpper',
  camera: 'armBackLower',
}
const Z: Record<string, number> = {
  hips: 2,
  torso: 4,
  armFrontUpper: 5,
  armFrontLower: 5.5,
  armBackUpper: 6,
  armBackLower: 6.5,
  head: 8,
  eyes: 9,
  mouth: 9.5,
  camera: 10,
}

const ch = (
  part: string,
  prop: RigChannelProp,
  ...keys: RigKey[]
): RigChannel => ({ part, prop, keys })

function idle(durationMs: number, ghost: boolean): RigClip {
  const breathe = ghost
    ? [
        ch('hips', 'y', [0, -1], [0.5, -5], [1, -1]),
        ch('hips', 'rotate', [0, -0.5], [0.5, 0.5], [1, -0.5]),
      ]
    : [ch('torso', 'sy', [0, 1], [0.5, 1.01], [1, 1])]
  return {
    durationMs,
    loop: true,
    drive: 'time',
    stillAt: 0,
    channels: [
      ...breathe,
      ch('head', 'y', [0, 0], [0.5, -0.6], [1, 0]),
      ch('head', 'rotate', [0, 0], [0.5, 1.2], [1, 0]),
      ch('armFrontUpper', 'rotate', [0, 0], [0.5, ghost ? -3 : -1.5], [1, 0]),
      ch('armBackUpper', 'rotate', [0, 0], [0.5, ghost ? 3 : 1.5], [1, 0]),
    ],
  }
}

const TALK: RigClip = {
  durationMs: 1400,
  loop: true,
  drive: 'time',
  stillAt: 0,
  channels: [
    ch('head', 'rotate', [0, 0], [0.25, 2], [0.5, -1], [0.75, 1.5], [1, 0]),
    ch('torso', 'rotate', [0, 0], [0.5, 0.6], [1, 0]),
    ch('armFrontLower', 'rotate', [0, 0], [0.3, -8], [0.7, -3], [1, 0]),
  ],
}

/** A one-shot move that eases to `hold` by `at` and keeps it until it eases out. */
function signature(
  durationMs: number,
  at: number,
  hold: Record<string, number>,
  extra: RigChannel[] = [],
): RigClip {
  return {
    durationMs,
    loop: false,
    drive: 'time',
    stillAt: 0.5,
    skipWhenStill: true,
    channels: [
      ...Object.entries(hold).map(([part, value]) =>
        ch(part, 'rotate', [0, 0], [at, value], [1, value]),
      ),
      ...extra,
    ],
  }
}

interface CastSpec {
  id: CastRigId
  name: string
  seed: number
  frame: CutoutRig['frame']
  painting: Painting
  idleMs: number
  signature: RigClipId
  move: RigClip
}

function castRig(spec: CastSpec): CutoutRig {
  const parts: RigPart[] = []
  for (const [id, entry] of Object.entries(spec.painting)) {
    if (entry === MERGED) continue
    const parent = PARENTS[id] ?? null
    if ('states' in entry) {
      const box = union(Object.values(entry.states).map((c) => c.box))
      const states = Object.fromEntries(
        Object.entries(entry.states).map(([name, c]) => [
          name,
          image(spec.id, id + '-' + name, c, box),
        ]),
      )
      parts.push({
        id,
        parent,
        pivot: entry.pivot,
        box,
        z: Z[id] ?? 7,
        art: { kind: 'swap', channel: id, states } as RigSwap,
      })
    } else {
      parts.push({
        id,
        parent,
        pivot: entry.pivot,
        box: entry.box,
        z: Z[id] ?? 7,
        art: image(spec.id, id, entry),
      })
    }
  }
  const ghost = GHOST_RIGS.includes(spec.id)
  return {
    id: spec.id,
    name: spec.name,
    frame: spec.frame,
    parts,
    clips: {
      idle: idle(spec.idleMs, ghost),
      talk: TALK,
      [spec.signature]: spec.move,
    },
    gestures: {
      point: spec.signature,
      reach: spec.signature,
      recoil: spec.signature,
    },
    signature: spec.signature,
    handlesItems: false,
    strideHeights: 0,
    legs: [],
    seed: spec.seed,
  }
}

const FRAME = { h: 220, ground: 214 }

export const ODETTE_RIG = castRig({
  id: 'odette',
  name: 'Odette Harker',
  seed: 281226,
  frame: { ...FRAME, w: 94 },
  idleMs: 3600,
  signature: 'deal-flourish',
  move: signature(1700, 0.3, { armFrontUpper: -55, head: -4, torso: 2 }, [
    ch(
      'armFrontLower',
      'rotate',
      [0, 0],
      [0.3, -45],
      [0.6, -55],
      [0.8, -40],
      [1, -45],
    ),
  ]),
  painting: {
    head: cut([117, 153], [29.74, 5.64, 29.87, 39.17], [43.87, 42.3]),
    armBackLower: cut([99, 179], [4.17, 79.15, 25.22, 45.79], [22.41, 82.19]),
    armBackUpper: cut([73, 146], [15.97, 45.17, 18.6, 37.38], [25.09, 49.99]),
    armFrontLower: cut(
      [121, 150],
      [59.07, 79.86, 30.94, 38.45],
      [64.62, 82.37],
    ),
    armFrontUpper: cut([49, 144], [57.11, 45.88, 12.52, 36.66], [63.54, 49.99]),
    torso: cut([167, 245], [24.2, 41.41, 42.57, 62.6], [47.09, 97.39]),
    hips: cut([184, 478], [19.37, 92.38, 47.04, 122.15], [47.09, 100.97]),
    eyes: swap([52.99, 26.74], {
      open: state([50, 17], [46.55, 24.6, 12.7, 4.29]),
      blink: state([50, 17], [46.55, 24.6, 12.7, 4.29]),
    }),
    mouth: swap([52.99, 35.33], {
      rest: state([31, 16], [49.06, 33.36, 8.05, 4.11]),
      open: state([26, 23], [49.77, 32.47, 6.62, 5.9]),
      oh: state([22, 20], [50.31, 32.82, 5.54, 5.19]),
    }),
  },
})

export const VIOLET_RIG = castRig({
  id: 'violet',
  name: 'Violet Wisp',
  seed: 281228,
  frame: { ...FRAME, w: 110 },
  idleMs: 4000,
  signature: 'count-exits',
  move: signature(
    2400,
    0.3,
    { torso: -1.5, armFrontUpper: 8, armFrontLower: 40 },
    [
      ch('head', 'rotate', [0, 0], [0.25, -6], [0.6, 6], [1, 6]),
      ch('hips', 'x', [0, 0], [0.3, 2], [1, 2]),
    ],
  ),
  painting: {
    head: cut([188, 175], [28.22, 5.65, 47.52, 44.33], [58.72, 47.67]),
    armBackLower: cut([121, 198], [4.64, 82.25, 30.68, 50.18], [25.92, 85.8]),
    armBackUpper: cut([99, 134], [17.94, 52.99, 25.0, 33.87], [33.9, 59.2]),
    armFrontLower: cut([124, 144], [74.15, 87.57, 31.39, 36.53], [80.0, 90.23]),
    armFrontUpper: cut([80, 150], [66.7, 52.11, 20.21, 38.12], [72.91, 59.2]),
    torso: cut([274, 234], [19.36, 28.7, 69.51, 59.4], [56.95, 84.02]),
    hips: cut([354, 531], [8.54, 80.12, 89.55, 134.41], [56.95, 84.02]),
    eyes: swap([61.56, 27.46], {
      open: state([55, 22], [54.47, 24.8, 14.01, 5.5]),
      blink: state([55, 22], [54.47, 24.8, 14.01, 5.5]),
    }),
    mouth: swap([61.21, 37.92], {
      rest: state([43, 19], [55.89, 35.62, 10.82, 4.79]),
      open: state([26, 33], [58.01, 33.84, 6.56, 8.33]),
      oh: state([22, 31], [58.55, 34.02, 5.5, 7.98]),
    }),
  },
})

export const MARTA_RIG = castRig({
  id: 'marta',
  name: 'Marta',
  seed: 281230,
  frame: { ...FRAME, w: 118 },
  idleMs: 4400,
  signature: 'glove-tug',
  move: signature(
    1600,
    0.3,
    { armBackUpper: -10, armBackLower: -60, armFrontUpper: 12, head: 3 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, 55],
        [0.45, 62],
        [0.55, 52],
        [0.65, 62],
        [0.75, 52],
        [1, 55],
      ),
    ],
  ),
  painting: {
    head: cut([195, 209], [27.2, 5.63, 50.95, 54.79], [61.11, 45.95]),
    armBackLower: cut([120, 221], [4.11, 77.65, 31.52, 57.91], [20.79, 81.32]),
    armBackUpper: cut([102, 141], [9.98, 45.58, 26.57, 36.84], [25.37, 52.91]),
    armFrontLower: cut([122, 180], [82.0, 76.74, 32.07, 47.1], [88.05, 80.4]),
    armFrontUpper: cut([56, 122], [77.97, 50.53, 14.66, 31.89], [86.76, 52.91]),
    torso: cut([251, 290], [23.54, 41.55, 65.61, 76.05], [60.19, 111.56]),
    hips: cut([256, 398], [20.24, 110.27, 67.07, 104.27], [60.19, 111.56]),
    eyes: swap([62.94, 21.39], {
      open: state([74, 16], [52.68, 19.01, 19.24, 4.21]),
      blink: state([74, 16], [52.68, 19.01, 19.24, 4.21]),
    }),
    mouth: swap([63.67, 36.97], {
      rest: state([43, 18], [58.18, 34.95, 11.18, 4.58]),
      open: state([22, 18], [60.92, 34.95, 5.68, 4.58]),
      oh: state([14, 18], [62.0, 34.95, 3.52, 4.58]),
    }),
  },
})

export const DOLORES_RIG = castRig({
  id: 'dolores',
  name: 'Dolores',
  seed: 281232,
  frame: { ...FRAME, w: 120 },
  idleMs: 3800,
  signature: 'eavesdrop',
  move: signature(2000, 0.3, {
    head: -10,
    torso: -3,
    armFrontUpper: -15,
    armFrontLower: 110,
  }),
  painting: {
    head: cut([217, 214], [31.05, 5.64, 55.07, 54.18], [62.31, 58.04]),
    armBackLower: cut([133, 276], [4.4, 81.67, 33.75, 70.16], [24.12, 85.57]),
    armBackUpper: cut([106, 119], [11.68, 55.38, 26.82, 30.2], [29.45, 61.59]),
    armFrontLower: cut([113, 185], [87.18, 85.22, 28.6, 46.89], [93.39, 88.24]),
    armFrontUpper: cut([78, 130], [74.74, 55.38, 19.89, 32.86], [83.62, 63.37]),
    torso: cut([245, 227], [28.03, 48.8, 62.17, 57.73], [60.53, 101.56]),
    hips: cut([307, 449], [15.06, 100.67, 77.8, 113.86], [60.53, 102.45]),
    eyes: swap([67.82, 36.55], {
      open: state([77, 23], [57.87, 33.71, 19.54, 5.86]),
      blink: state([77, 23], [57.87, 33.71, 19.54, 5.86]),
    }),
    mouth: swap([67.64, 46.85], {
      rest: state([65, 22], [59.47, 44.19, 16.52, 5.51]),
      open: state([52, 38], [61.07, 42.05, 13.32, 9.77]),
      oh: state([32, 38], [63.6, 42.05, 8.26, 9.77]),
    }),
  },
})

export const GAVIN_RIG = castRig({
  id: 'gavin',
  name: 'Gavin',
  seed: 281234,
  frame: { ...FRAME, w: 98 },
  idleMs: 3300,
  signature: 'raise-lens',
  move: signature(1800, 0.35, {
    armBackUpper: -60,
    armBackLower: -75,
    camera: 30,
    head: 5,
  }),
  painting: {
    camera: cut([155, 179], [3.9, 113.34, 40.05, 46.18], [24.83, 117.85]),
    head: cut([115, 136], [45.21, 5.64, 29.77, 35.0], [61.45, 37.57]),
    armBackLower: cut([80, 144], [16.71, 78.16, 20.57, 36.98], [27.17, 80.86]),
    armBackUpper: cut([75, 140], [18.87, 44.78, 19.3, 36.08], [31.68, 51.1]),
    armFrontLower: cut([78, 190], [74.08, 79.96, 20.2, 49.07], [79.49, 82.67]),
    armFrontUpper: cut([58, 140], [65.96, 46.59, 14.97, 36.08], [72.27, 52.9]),
    torso: cut([186, 328], [31.32, 32.88, 47.99, 84.61], [53.33, 108.83]),
    hips: cut([202, 391], [29.88, 113.88, 51.96, 100.66], [53.33, 110.63]),
    eyes: swap([68.12, 21.87], {
      open: state([47, 17], [61.81, 19.89, 12.09, 4.33]),
      blink: state([47, 17], [61.81, 19.89, 12.09, 4.33]),
    }),
    mouth: swap([67.76, 31.44], {
      rest: state([33, 15], [63.61, 29.63, 8.48, 3.79]),
      open: state([29, 24], [64.15, 28.37, 7.4, 6.31]),
      oh: state([18, 24], [65.56, 28.37, 4.59, 6.31]),
    }),
  },
})

export const CLEO_RIG = castRig({
  id: 'cleo',
  name: 'Cleo Pappatra',
  seed: 281236,
  frame: { ...FRAME, w: 80 },
  idleMs: 5200,
  signature: 'mummy-reach',
  move: signature(2800, 0.45, {
    armFrontUpper: -75,
    armFrontLower: -8,
    armBackUpper: -70,
    armBackLower: -10,
    head: -3,
    torso: 2,
  }),
  painting: {
    head: cut([156, 148], [12.42, 5.63, 40.72, 38.72], [40.37, 43.62]),
    armBackLower: cut([74, 200], [3.66, 82.88, 19.18, 52.05], [12.97, 85.62]),
    armBackUpper: cut([69, 148], [7.13, 48.18, 17.9, 38.53], [15.71, 54.57]),
    armFrontLower: cut([97, 175], [51.32, 82.88, 25.2, 45.66], [58.08, 85.62]),
    armFrontUpper: cut([44, 140], [47.67, 49.09, 11.51, 36.52], [54.06, 54.57]),
    torso: cut([162, 216], [14.43, 39.96, 42.19, 56.25], [36.71, 92.92]),
    hips: cut([179, 465], [14.43, 93.11, 46.75, 121.44], [36.71, 93.84]),
    eyes: swap([42.74, 27.54], {
      open: state([51, 15], [35.8, 25.72, 13.33, 3.84]),
      blink: state([51, 15], [35.8, 25.72, 13.33, 3.84]),
    }),
    mouth: swap([42.92, 36.31], {
      rest: state([33, 18], [38.72, 34.12, 8.58, 4.57]),
      open: state([23, 20], [40.0, 33.75, 6.03, 5.3]),
      oh: state([20, 15], [40.37, 34.48, 5.3, 3.84]),
    }),
  },
})

export const FRANCESCA_RIG = castRig({
  id: 'francesca',
  name: 'Francesca Stein',
  seed: 281435,
  frame: { ...FRAME, w: 86 },
  idleMs: 3100,
  signature: 'eureka',
  move: signature(1400, 0.25, {
    armFrontUpper: -70,
    armFrontLower: -70,
    head: -5,
    torso: -1.5,
  }),
  painting: {
    head: cut([156, 207], [18.67, 5.65, 38.75, 51.44], [41.44, 54.65]),
    armBackLower: cut([84, 170], [4.25, 95.14, 20.85, 42.23], [16.59, 98.27]),
    armBackUpper: cut([76, 164], [8.77, 58.82, 18.94, 40.84], [18.85, 63.86]),
    armFrontLower: cut([99, 137], [57.42, 95.14, 24.5, 34.06], [64.2, 98.27]),
    armFrontUpper: cut([68, 160], [51.86, 60.39, 16.86, 39.79], [57.94, 64.73]),
    torso: cut([171, 174], [19.54, 53.61, 42.4, 43.27], [40.57, 94.27]),
    hips: cut([224, 486], [9.46, 93.92, 55.61, 120.6], [40.57, 94.62]),
    eyes: swap([46.82, 40.58], {
      open: state([53, 15], [40.05, 38.84, 13.21, 3.82]),
      blink: state([53, 15], [40.05, 38.84, 13.21, 3.82]),
    }),
    mouth: swap([47.0, 48.74], {
      rest: state([30, 19], [43.35, 46.49, 7.47, 4.69]),
      open: state([19, 24], [44.74, 45.79, 4.69, 6.08]),
      oh: state([16, 19], [45.09, 46.49, 4.0, 4.69]),
    }),
  },
})

export const LAGUNA_RIG = castRig({
  id: 'laguna',
  name: 'Laguna Brine',
  seed: 281544,
  frame: { ...FRAME, w: 114 },
  idleMs: 3900,
  signature: 'hose-down',
  move: signature(
    2600,
    0.3,
    { armFrontUpper: -125, armFrontLower: -35, head: -7, torso: -1.5 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, -35],
        [0.45, -50],
        [0.6, -30],
        [0.75, -50],
        [1, -35],
      ),
    ],
  ),
  painting: {
    head: cut([202, 149], [26.05, 5.64, 51.38, 38.0], [57.8, 40.78]),
    armBackLower: cut([130, 232], [4.64, 73.25, 33.0, 59.23], [22.48, 75.93]),
    armBackUpper: cut([108, 139], [14.99, 42.92, 27.47, 35.32], [33.18, 51.49]),
    armFrontLower: cut(
      [117, 187],
      [79.74, 75.93, 29.79, 47.63],
      [85.45, 79.49],
    ),
    armFrontUpper: cut([83, 137], [67.61, 44.71, 21.05, 34.96], [73.5, 53.63]),
    torso: cut([233, 276], [24.8, 35.43, 59.4, 70.46], [54.23, 100.01]),
    hips: cut([287, 449], [16.95, 100.01, 73.14, 114.53], [54.23, 103.58]),
    eyes: swap([63.51, 21.16], {
      open: state([83, 29], [52.09, 17.59, 21.23, 7.31]),
      blink: state([83, 29], [52.09, 17.59, 21.23, 7.31]),
    }),
    mouth: swap([61.73, 30.26], {
      rest: state([94, 26], [49.78, 27.05, 24.08, 6.6]),
      open: state([58, 31], [54.41, 26.33, 14.81, 8.03]),
      oh: state([36, 31], [57.23, 26.33, 9.18, 8.03]),
    }),
  },
})

export const DELTA_RIG = castRig({
  id: 'delta',
  name: 'Delta Brine',
  seed: 281546,
  frame: { ...FRAME, w: 96 },
  idleMs: 4200,
  signature: 'wipe-hands',
  move: signature(
    2000,
    0.3,
    { armFrontUpper: 14, armBackUpper: -12, armBackLower: -55, head: 4 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, 62],
        [0.42, 74],
        [0.54, 58],
        [0.66, 74],
        [0.78, 58],
        [1, 62],
      ),
    ],
  ),
  painting: {
    head: cut([197, 176], [20.04, 5.66, 48.95, 43.72], [46.69, 47.29]),
    armBackLower: cut([95, 206], [3.84, 82.13, 23.69, 51.39], [21.26, 85.27]),
    armBackUpper: cut([80, 143], [15.16, 49.21, 20.03, 35.54], [29.27, 56.0]),
    armFrontLower: cut([97, 136], [68.12, 89.45, 24.21, 33.79], [74.22, 92.93]),
    armFrontUpper: cut([85, 172], [57.32, 49.56, 21.25, 42.85], [62.72, 56.0]),
    torso: cut([168, 208], [28.75, 45.72, 41.81, 51.74], [49.13, 94.32]),
    hips: cut([240, 514], [16.38, 86.49, 59.75, 128.04], [49.13, 95.2]),
    eyes: swap([53.66, 29.52], {
      open: state([59, 22], [46.0, 26.91, 14.63, 5.4]),
      blink: state([59, 22], [46.0, 26.91, 14.63, 5.4]),
    }),
    mouth: swap([54.36, 38.06], {
      rest: state([30, 18], [50.7, 35.97, 7.49, 4.35]),
      open: state([23, 26], [51.57, 34.92, 5.75, 6.45]),
      oh: state([14, 26], [52.66, 34.92, 3.56, 6.45]),
    }),
  },
})

export const CHERIE_RIG = castRig({
  id: 'cherie',
  name: 'Cherie Brine',
  seed: 281548,
  frame: { ...FRAME, w: 110 },
  idleMs: 3000,
  signature: 'hair-flip',
  move: signature(
    1500,
    0.25,
    { armFrontUpper: -140, armFrontLower: -55, torso: 1.5 },
    [
      ch('head', 'rotate', [0, 0], [0.25, -9], [0.5, 10], [1, 4]),
      ch('hips', 'x', [0, 0], [0.3, 2], [1, 2]),
    ],
  ),
  painting: {
    head: cut([241, 210], [18.03, 5.64, 61.74, 53.84], [55.18, 57.32]),
    armBackLower: cut([120, 158], [4.39, 91.6, 30.69, 40.38], [26.64, 95.01]),
    armBackUpper: cut([88, 149], [18.39, 56.07, 22.61, 38.23], [33.64, 61.99]),
    armFrontLower: cut([121, 127], [74.74, 92.5, 31.05, 32.48], [80.48, 96.09]),
    armFrontUpper: cut([89, 153], [63.79, 56.07, 22.79, 39.12], [69.54, 61.99]),
    torso: cut([174, 195], [32.75, 54.09, 44.69, 50.07], [54.28, 100.04]),
    hips: cut([245, 442], [22.7, 101.11, 62.81, 113.43], [54.28, 101.83]),
    eyes: swap([58.59, 32.91], {
      open: state([73, 26], [48.9, 29.68, 18.66, 6.64]),
      blink: state([73, 26], [48.9, 29.68, 18.66, 6.64]),
    }),
    mouth: swap([58.41, 42.79], {
      rest: state([54, 31], [51.59, 38.84, 13.82, 8.08]),
      open: state([52, 40], [51.77, 37.76, 13.46, 10.23]),
      oh: state([32, 40], [54.33, 37.76, 8.35, 10.23]),
    }),
  },
})

export const DRACULINA_RIG = castRig({
  id: 'draculina',
  name: 'Countess Draculina',
  seed: 281788,
  frame: { ...FRAME, w: 98 },
  idleMs: 4600,
  signature: 'queen-wave',
  move: signature(
    2200,
    0.3,
    { armFrontUpper: -105, armFrontLower: -45, head: -5 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, -45],
        [0.45, -30],
        [0.6, -50],
        [0.75, -30],
        [1, -45],
      ),
    ],
  ),
  painting: {
    head: cut([148, 140], [29.04, 5.65, 37.27, 35.16], [52.6, 39.41]),
    armBackLower: cut([102, 235], [4.08, 68.07, 25.67, 59.08], [21.31, 71.59]),
    armBackUpper: cut([66, 116], [17.79, 44.33, 16.53, 29.19], [26.23, 48.73]),
    armFrontLower: cut(
      [114, 201],
      [65.44, 68.95, 28.66, 50.46],
      [71.59, 72.46],
    ),
    armFrontUpper: cut([58, 127], [58.76, 42.58, 14.59, 31.82], [65.26, 48.2]),
    torso: cut([244, 290], [17.26, 33.61, 61.36, 72.79], [49.09, 102.35]),
    hips: cut([243, 444], [16.21, 102.88, 61.01, 111.65], [49.09, 100.6]),
    eyes: swap([54.01, 24.29], {
      open: state([58, 20], [46.27, 22.0, 14.59, 4.92]),
      blink: state([58, 20], [46.27, 22.0, 14.59, 4.92]),
    }),
    mouth: swap([54.19, 33.26], {
      rest: state([34, 18], [49.97, 31.15, 8.62, 4.4]),
      open: state([24, 24], [51.2, 30.27, 6.15, 6.15]),
      oh: state([12, 16], [52.78, 31.32, 2.99, 4.04]),
    }),
  },
})

export const VESPA_RIG = castRig({
  id: 'vespa',
  name: 'Dr. Vespa Vane',
  seed: 281790,
  frame: { ...FRAME, w: 104 },
  idleMs: 3700,
  signature: 'host-flourish',
  move: signature(
    1800,
    0.3,
    { armFrontUpper: -62, armFrontLower: -20, head: 5, torso: -1 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, -20],
        [0.55, -34],
        [0.8, -20],
        [1, -20],
      ),
    ],
  ),
  painting: {
    head: cut([150, 142], [35.38, 5.63, 39.26, 37.07], [54.92, 41.24]),
    armBackLower: cut([91, 201], [13.47, 77.22, 23.74, 52.41], [28.44, 80.87]),
    armBackUpper: cut([100, 161], [19.31, 40.88, 26.11, 42.0], [32.09, 52.56]),
    armFrontLower: cut([117, 176], [69.53, 76.3, 30.5, 46.02], [75.92, 79.96]),
    armFrontUpper: cut([74, 150], [63.14, 42.34, 19.18, 39.08], [72.27, 52.56]),
    torso: cut([288, 381], [4.15, 36.31, 75.24, 99.35], [55.84, 90.0]),
    hips: cut([206, 470], [27.71, 92.01, 53.69, 122.54], [55.84, 89.09]),
    eyes: swap([60.4, 23.34], {
      open: state([111, 78], [45.79, 13.3, 28.85, 20.27]),
      blink: state([111, 78], [45.79, 13.3, 28.85, 20.27]),
    }),
    mouth: swap([65.51, 34.67], {
      rest: state([38, 19], [60.58, 32.29, 10.04, 4.93]),
      open: state([22, 22], [62.77, 31.93, 5.66, 5.66]),
      oh: state([14, 22], [63.85, 31.93, 3.51, 5.66]),
    }),
  },
})

export const BLOBZO_RIG = castRig({
  id: 'blobzo',
  name: 'Blobzo',
  seed: 281792,
  frame: { ...FRAME, w: 132 },
  idleMs: 3200,
  signature: 'jiggle',
  move: signature(1400, 0.2, { head: 4, armFrontUpper: -12 }, [
    ch(
      'torso',
      'sx',
      [0, 1],
      [0.2, 1.06],
      [0.4, 0.95],
      [0.6, 1.04],
      [0.8, 0.98],
      [1, 1],
    ),
    ch(
      'torso',
      'sy',
      [0, 1],
      [0.2, 0.95],
      [0.4, 1.05],
      [0.6, 0.97],
      [0.8, 1.02],
      [1, 1],
    ),
    ch('head', 'y', [0, 0], [0.2, 2], [0.4, -2], [0.6, 1], [1, 0]),
  ]),
  painting: {
    head: cut([195, 220], [43.41, 5.64, 50.24, 56.74], [66.9, 63.11]),
    armBackLower: cut([181, 191], [4.02, 100.33, 46.8, 49.33], [38.35, 107.56]),
    armBackUpper: cut([117, 162], [24.8, 68.17, 30.18, 41.74], [46.12, 75.4]),
    armFrontLower: cut(
      [141, 150],
      [91.66, 102.86, 36.5, 38.67],
      [97.99, 108.65],
    ),
    armFrontUpper: cut([94, 156], [81.36, 69.43, 24.22, 40.3], [86.78, 77.2]),
    torso: cut([194, 277], [44.86, 60.4, 50.06, 71.56], [70.52, 128.7]),
    hips: cut([281, 368], [30.22, 119.67, 72.46, 94.87], [70.52, 125.99]),
    eyes: swap([74.49, 33.11], {
      open: state([102, 70], [61.3, 24.07, 26.2, 18.07]),
      blink: state([102, 70], [61.3, 24.07, 26.2, 18.07]),
    }),
    mouth: swap([72.51, 48.11], {
      rest: state([79, 26], [62.39, 44.86, 20.42, 6.69]),
      open: state([75, 52], [62.93, 41.42, 19.34, 13.55]),
      oh: state([33, 54], [68.35, 41.24, 8.49, 13.91]),
    }),
  },
})

export const NYX_RIG = castRig({
  id: 'nyx',
  name: 'Nyx Sable',
  seed: 282018,
  frame: { ...FRAME, w: 108 },
  idleMs: 4200,
  signature: 'count-in',
  move: signature(
    1700,
    0.3,
    { armFrontUpper: -35, armFrontLower: -80, head: 4 },
    [
      ch(
        'armFrontLower',
        'rotate',
        [0, 0],
        [0.3, -80],
        [0.45, -70],
        [0.6, -80],
        [0.75, -70],
        [1, -80],
      ),
    ],
  ),
  painting: {
    head: cut([113, 120], [44.7, 5.64, 28.97, 30.58], [59.9, 34.43]),
    armBackLower: cut([92, 204], [16.62, 68.24, 23.61, 52.05], [31.64, 71.81]),
    armBackUpper: cut([69, 147], [27.71, 36.22, 17.53, 37.56], [36.65, 42.3]),
    armFrontLower: cut(
      [127, 184],
      [71.89, 68.24, 32.55, 47.04],
      [78.68, 71.81],
    ),
    armFrontUpper: cut([42, 111], [71.35, 42.66, 10.73, 28.26], [74.57, 45.52]),
    torso: cut([181, 258], [33.61, 30.68, 46.14, 65.82], [56.33, 92.38]),
    hips: cut([310, 473], [3.03, 93.46, 79.23, 120.9], [56.33, 91.49]),
    eyes: swap([63.84, 20.48], {
      open: state([65, 23], [56.5, 17.62, 16.63, 5.9]),
      blink: state([65, 23], [56.5, 17.62, 16.63, 5.9]),
    }),
    mouth: swap([66.34, 30.86], {
      rest: state([41, 16], [61.15, 28.89, 10.55, 4.11]),
      open: state([22, 18], [63.66, 28.71, 5.54, 4.47]),
      oh: state([23, 19], [63.48, 28.53, 5.9, 4.83]),
    }),
  },
})

export const ALBINA_RIG = castRig({
  id: 'albina',
  name: 'Albina “Allie Gator”',
  seed: 282535,
  frame: { ...FRAME, w: 142 },
  idleMs: 5200,
  signature: 'diva-fling',
  move: signature(2400, 0.35, {
    armFrontUpper: -35,
    armFrontLower: -12,
    head: -6,
    torso: -1,
  }),
  painting: {
    head: cut([241, 181], [56.95, 5.08, 62.95, 47.26], [78.3, 50.33]),
    armBackLower: cut(
      [106, 147],
      [25.75, 97.59, 27.73, 38.32],
      [42.72, 103.25],
    ),
    armBackUpper: cut([79, 153], [33.05, 61.46, 20.62, 39.96], [45.09, 73.51]),
    armFrontLower: cut(
      [138, 130],
      [104.39, 91.75, 35.94, 33.94],
      [112.97, 100.51],
    ),
    armFrontUpper: cut(
      [76, 88],
      [104.76, 75.88, 19.71, 22.81],
      [107.86, 80.07],
    ),
    torso: cut([286, 268], [36.7, 40.3, 74.44, 69.88], [80.12, 104.16]),
    hips: cut([433, 447], [2.76, 98.5, 112.76, 116.59], [80.12, 104.16]),
    eyes: swap([82.68, 26.98], {
      open: state([37, 24], [77.93, 23.88, 9.67, 6.39]),
      blink: state([37, 24], [77.93, 23.88, 9.67, 6.39]),
    }),
    mouth: swap([97.82, 38.66], {
      rest: state([166, 34], [76.29, 34.28, 43.24, 8.94]),
      open: state([186, 79], [65.34, 38.47, 48.35, 20.62]),
      oh: state([115, 79], [74.53, 38.47, 29.98, 20.62]),
    }),
  },
})

export const SIOBHAN_RIG = castRig({
  id: 'siobhan',
  name: 'Siobhan MacRae',
  seed: 282288,
  frame: { ...FRAME, w: 94 },
  idleMs: 3400,
  signature: 'headbang',
  move: signature(1600, 0.25, { armFrontUpper: -25, armFrontLower: -70 }, [
    ch(
      'head',
      'rotate',
      [0, 0],
      [0.25, 4],
      [0.4, -2],
      [0.55, 4],
      [0.7, -2],
      [0.85, 4],
      [1, 2],
    ),
  ]),
  painting: {
    head: cut([201, 232], [17.37, 5.65, 49.87, 57.52], [51.43, 47.88]),
    armBackLower: cut([98, 166], [3.99, 86.45, 24.33, 41.18], [21.54, 90.45]),
    armBackUpper: cut([74, 139], [15.11, 55.0, 18.25, 34.58], [27.1, 60.91]),
    armFrontLower: cut([107, 135], [63.6, 87.15, 26.59, 33.54], [69.68, 90.45]),
    armFrontUpper: cut([64, 151], [58.38, 54.83, 15.99, 37.53], [63.6, 61.78]),
    torso: cut([193, 189], [18.94, 46.66, 47.96, 46.92], [48.82, 90.45]),
    hips: cut([232, 499], [16.68, 90.62, 57.52, 123.9], [48.82, 90.45]),
    eyes: swap([53.17, 33.45], {
      open: state([64, 24], [44.48, 30.5, 15.99, 6.08]),
      blink: state([64, 24], [44.48, 30.5, 15.99, 6.08]),
    }),
    mouth: swap([56.3, 42.66], {
      rest: state([58, 26], [49.17, 39.53, 14.42, 6.43]),
      open: state([27, 24], [53.0, 39.71, 6.78, 6.08]),
      oh: state([17, 24], [54.28, 39.71, 4.2, 6.08]),
    }),
  },
})

export const CAST_RIGS: Record<CastRigId, CutoutRig> = {
  odette: ODETTE_RIG,
  violet: VIOLET_RIG,
  marta: MARTA_RIG,
  dolores: DOLORES_RIG,
  gavin: GAVIN_RIG,
  cleo: CLEO_RIG,
  francesca: FRANCESCA_RIG,
  laguna: LAGUNA_RIG,
  delta: DELTA_RIG,
  cherie: CHERIE_RIG,
  draculina: DRACULINA_RIG,
  vespa: VESPA_RIG,
  blobzo: BLOBZO_RIG,
  nyx: NYX_RIG,
  albina: ALBINA_RIG,
  siobhan: SIOBHAN_RIG,
}

export function isCastRig(id: string): id is CastRigId {
  return (CAST_RIG_IDS as readonly string[]).includes(id)
}

export function castRigFor(id: string): CutoutRig | null {
  return isCastRig(id) ? CAST_RIGS[id] : null
}

/**
 * The rig the stage draws for a character: a lead's painted rig (or its
 * vector stand-in when a painted part fails), or a cast rig. A cast member
 * whose paint fails falls back to their cut-out or sprite in the scene, so
 * there is no vector cast rig.
 */
export function stageRigFor(
  id: string,
  { painted = true }: { painted?: boolean } = {},
): CutoutRig | null {
  return leadRigFor(id, { painted }) ?? castRigFor(id)
}

/**
 * Where a cast rig sits on its mark. A cut-out filled `figureHeight` percent
 * of the stage from its feet to the top of its head; the rig's element is
 * taller by the frame's margins, lifted so the feet stay on the mark, and a
 * figure standing behind a counter (`cut`) keeps the same share of its body
 * hidden. Heights are stage percentages; `lift` and `clip` are percentages
 * of the element.
 */
export function castStaging(
  rig: CutoutRig,
  figureHeight: number,
  cut = 0,
): { height: number; lift: number; clip: number } {
  const body = rig.frame.ground - CAST_TOP
  return {
    height: (figureHeight * rig.frame.h) / body,
    lift: (rig.frame.ground / rig.frame.h) * 100,
    clip: ((cut * body + rig.frame.h - rig.frame.ground) / rig.frame.h) * 100,
  }
}

/**
 * The ghosts' cut-outs hovered: their heels sat at this share of the cut-out's
 * height, above the mark. Their rigs keep that size and float from there.
 */
export const GHOST_STATURE = 0.93

export const TALK_MS_PER_CHAR = 45
export const TALK_MS = { min: 900, max: 6500 }

/** How long a speaker's mouth flaps for one printed line, after its `Name:` tag. */
export function talkWindowMs(line: string): number {
  const spoken = line.replace(/^\s*[A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)?:\s*/, '')
  const ms = spoken.trim().length * TALK_MS_PER_CHAR
  return Math.min(TALK_MS.max, Math.max(TALK_MS.min, ms))
}
