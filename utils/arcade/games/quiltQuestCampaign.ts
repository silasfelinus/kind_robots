import {
  QUILT_FRAMES,
  QUILT_PICTURES,
  type FabricName,
  type PictureShape,
  type QuiltBlock,
  type QuiltPicture,
  endlessBlock,
} from './quiltQuestBlocks'

export const QUILT_CIRCLES = [
  'PATCHWORK PARLOUR',
  'HOOP STUDIO',
  'BUTTON BOX',
  'LACE LOFT',
  'STARLIGHT ATTIC',
  'HEIRLOOM FRAME',
] as const
export const QUILT_STORY_END = 30
export const QUILT_CAMPAIGN_END = 31
export const QUILT_CLEAR = 32
export const QUILT_ALL_GOLD = 31
export const GRAND_FABRICS = [0, 1, 2, 4, 5] as const

export function quiltEnding(completed: number): 'true' | 'normal' {
  return (completed & (1 << (QUILT_CAMPAIGN_END - 1))) !== 0 ? 'true' : 'normal'
}

function host(
  id: string,
  name: string,
  fabric: FabricName,
  sky: FabricName,
  shapes: readonly PictureShape[],
): QuiltPicture {
  return {
    id,
    name,
    theme: 'arcade-hosts',
    sky: { fabric: sky, shades: [4, 3, 2] },
    shapes: [
      {
        kind: 'ellipse',
        cx: 30,
        cy: 26,
        rx: 17,
        ry: 15,
        fabric,
        outline: true,
      },
      ...shapes,
      {
        kind: 'dots',
        points: [
          [26, 23],
          [34, 23],
          [27, 29],
          [28, 30],
          [29, 30],
          [30, 30],
          [31, 30],
          [32, 30],
          [33, 29],
        ],
        fabric: 'ink',
      },
    ],
    feature: { name: 'THE SMILE', x: 24, y: 21, w: 13, h: 11 },
  }
}

const HOSTS = [
  host('sunny-host', 'SUNNY', 'gold', 'teal', [
    ...Array.from({ length: 8 }, (_, i): PictureShape => {
      const a = (i * Math.PI) / 4
      return {
        kind: 'line',
        from: [30 + 18 * Math.cos(a), 26 + 16 * Math.sin(a)],
        to: [30 + 23 * Math.cos(a), 26 + 22 * Math.sin(a)],
        width: 3,
        fabric: 'gold',
      }
    }),
  ]),
  host('needle-host', 'NEEDLE BOT', 'teal', 'purple', [
    {
      kind: 'poly',
      points: [
        [30, 4],
        [23, 17],
        [37, 17],
      ],
      fabric: 'teal',
      outline: true,
    },
    { kind: 'rect', x: 16, y: 18, w: 28, h: 18, fabric: 'teal', outline: true },
    { kind: 'ellipse', cx: 30, cy: 37, rx: 5, ry: 3, fabric: 'gold' },
  ]),
  host('rescue-host', 'RESCUE ROBOT', 'purple', 'gold', [
    {
      kind: 'rect',
      x: 13,
      y: 14,
      w: 34,
      h: 23,
      fabric: 'purple',
      outline: true,
    },
    { kind: 'line', from: [30, 14], to: [30, 6], width: 2, fabric: 'rust' },
    { kind: 'ellipse', cx: 30, cy: 6, rx: 3, ry: 3, fabric: 'pink' },
    { kind: 'rect', x: 7, y: 21, w: 6, h: 9, fabric: 'gold', outline: true },
    { kind: 'rect', x: 47, y: 21, w: 6, h: 9, fabric: 'gold', outline: true },
  ]),
  host('post-host', 'PETAL COURIER', 'pink', 'leaf', [
    {
      kind: 'poly',
      points: [
        [12, 20],
        [17, 9],
        [43, 9],
        [49, 20],
      ],
      fabric: 'gold',
      outline: true,
    },
    { kind: 'rect', x: 20, y: 35, w: 20, h: 11, fabric: 'rust', outline: true },
    {
      kind: 'poly',
      points: [
        [20, 35],
        [30, 42],
        [40, 35],
      ],
      fabric: 'gold',
      outline: true,
    },
  ]),
  host('mop-host', 'STATION MOP', 'leaf', 'pink', [
    { kind: 'rect', x: 13, y: 14, w: 34, h: 22, fabric: 'leaf', outline: true },
    { kind: 'line', from: [49, 9], to: [43, 44], width: 2, fabric: 'rust' },
    { kind: 'rect', x: 37, y: 42, w: 13, h: 5, fabric: 'gold', outline: true },
  ]),
  host('hoop-wyrm', 'HOOP WYRM', 'rust', 'teal', [
    {
      kind: 'ellipse',
      cx: 13,
      cy: 34,
      rx: 8,
      ry: 6,
      fabric: 'rust',
      outline: true,
    },
    {
      kind: 'ellipse',
      cx: 9,
      cy: 42,
      rx: 5,
      ry: 4,
      fabric: 'pink',
      outline: true,
    },
    {
      kind: 'poly',
      points: [
        [17, 15],
        [15, 5],
        [25, 14],
      ],
      fabric: 'gold',
      outline: true,
    },
    {
      kind: 'poly',
      points: [
        [35, 14],
        [45, 5],
        [43, 15],
      ],
      fabric: 'gold',
      outline: true,
    },
  ]),
] as const

const FRIENDS = [
  host('clockwork-cat', 'CLOCKWORK CAT', 'rust', 'teal', [
    {
      kind: 'poly',
      points: [
        [16, 16],
        [15, 5],
        [25, 14],
        [35, 14],
        [45, 5],
        [44, 16],
      ],
      fabric: 'rust',
      outline: true,
    },
  ]),
  host('garden-bot', 'GARDEN BOT', 'leaf', 'pink', [
    { kind: 'line', from: [30, 10], to: [30, 2], width: 2, fabric: 'leaf' },
    { kind: 'ellipse', cx: 36, cy: 6, rx: 6, ry: 3, fabric: 'leaf' },
  ]),
  host('music-bot', 'MUSIC BOT', 'teal', 'gold', [
    {
      kind: 'rect',
      x: 11,
      y: 15,
      w: 7,
      h: 19,
      fabric: 'purple',
      outline: true,
    },
    {
      kind: 'rect',
      x: 42,
      y: 15,
      w: 7,
      h: 19,
      fabric: 'purple',
      outline: true,
    },
  ]),
  host('moon-bot', 'MOON BOT', 'purple', 'teal', [
    { kind: 'ellipse', cx: 13, cy: 12, rx: 7, ry: 7, fabric: 'gold' },
  ]),
  host('post-bot', 'POST BOT', 'pink', 'leaf', [
    { kind: 'rect', x: 19, y: 36, w: 22, h: 10, fabric: 'gold', outline: true },
  ]),
  host('button-baron', 'BUTTON BARON', 'gold', 'purple', [
    {
      kind: 'ellipse',
      cx: 30,
      cy: 26,
      rx: 21,
      ry: 19,
      fabric: 'gold',
      outline: true,
    },
    {
      kind: 'dots',
      points: [
        [24, 20],
        [36, 20],
        [24, 32],
        [36, 32],
      ],
      fabric: 'ink',
    },
  ]),
] as const

const SEASONS = [
  host('spring-lace', 'SPRING BLOSSOM', 'pink', 'leaf', [
    { kind: 'ellipse', cx: 30, cy: 8, rx: 8, ry: 5, fabric: 'pink' },
  ]),
  host('summer-lace', 'SUMMER SUN', 'gold', 'teal', [
    { kind: 'line', from: [8, 7], to: [18, 14], width: 4, fabric: 'gold' },
    { kind: 'line', from: [42, 14], to: [52, 7], width: 4, fabric: 'gold' },
  ]),
  host('autumn-lace', 'AUTUMN LEAF', 'rust', 'gold', [
    {
      kind: 'poly',
      points: [
        [30, 3],
        [48, 18],
        [30, 43],
        [12, 18],
      ],
      fabric: 'rust',
      outline: true,
    },
  ]),
  host('winter-lace', 'WINTER STAR', 'teal', 'purple', [
    { kind: 'line', from: [7, 6], to: [53, 44], width: 2, fabric: 'teal' },
    { kind: 'line', from: [53, 6], to: [7, 44], width: 2, fabric: 'teal' },
  ]),
  host('wind-lace', 'WINDOW WIND', 'leaf', 'teal', [
    { kind: 'line', from: [5, 12], to: [56, 12], width: 3, fabric: 'leaf' },
    { kind: 'line', from: [5, 40], to: [56, 40], width: 3, fabric: 'leaf' },
  ]),
  host('moth-matriarch', 'MOTH MATRIARCH', 'purple', 'pink', [
    {
      kind: 'ellipse',
      cx: 13,
      cy: 23,
      rx: 10,
      ry: 12,
      fabric: 'gold',
      outline: true,
    },
    {
      kind: 'ellipse',
      cx: 47,
      cy: 23,
      rx: 10,
      ry: 12,
      fabric: 'gold',
      outline: true,
    },
  ]),
] as const

const NIGHT = [
  host('attic-moon', 'SILVER MOON', 'teal', 'purple', [
    { kind: 'ellipse', cx: 20, cy: 13, rx: 11, ry: 10, fabric: 'gold' },
    { kind: 'ellipse', cx: 25, cy: 9, rx: 9, ry: 8, fabric: 'purple' },
  ]),
  host('attic-comet', 'COMET TRAIL', 'gold', 'purple', [
    { kind: 'line', from: [5, 43], to: [45, 9], width: 5, fabric: 'pink' },
    { kind: 'ellipse', cx: 45, cy: 9, rx: 6, ry: 6, fabric: 'gold' },
  ]),
  host('attic-saturn', 'RINGED PLANET', 'rust', 'purple', [
    {
      kind: 'ellipse',
      cx: 30,
      cy: 27,
      rx: 27,
      ry: 7,
      fabric: 'gold',
      outline: true,
    },
    {
      kind: 'ellipse',
      cx: 30,
      cy: 23,
      rx: 13,
      ry: 13,
      fabric: 'rust',
      outline: true,
    },
  ]),
  host('attic-aurora', 'AURORA', 'leaf', 'purple', [
    { kind: 'line', from: [4, 8], to: [55, 19], width: 8, fabric: 'teal' },
    { kind: 'line', from: [4, 17], to: [55, 8], width: 5, fabric: 'leaf' },
  ]),
  host('attic-constellation', 'NEEDLE STARS', 'gold', 'purple', [
    { kind: 'line', from: [8, 35], to: [50, 12], width: 2, fabric: 'gold' },
    {
      kind: 'dots',
      points: [
        [8, 35],
        [20, 28],
        [36, 19],
        [50, 12],
      ],
      fabric: 'gold',
    },
  ]),
  host('attic-unravel', 'THE UNRAVEL', 'pink', 'purple', [
    {
      kind: 'ellipse',
      cx: 30,
      cy: 25,
      rx: 22,
      ry: 18,
      fabric: 'rust',
      outline: true,
    },
    { kind: 'line', from: [12, 9], to: [47, 40], width: 3, fabric: 'gold' },
    { kind: 'line', from: [47, 9], to: [12, 40], width: 3, fabric: 'teal' },
  ]),
] as const

const CENTREPIECE = host('heirloom-centre', 'THE HEIRLOOM', 'gold', 'purple', [
  ...(['pink', 'gold', 'teal', 'leaf', 'rust'] as const).map(
    (fabric, i): PictureShape => ({
      kind: 'ellipse',
      cx: 30 + Math.cos((i * Math.PI * 2) / 5) * 18,
      cy: 25 + Math.sin((i * Math.PI * 2) / 5) * 17,
      rx: 8,
      ry: 8,
      fabric,
      outline: true,
    }),
  ),
])

export const WORKROOM = [
  { name: 'STARTING THIMBLE', cost: 2, max: 1 },
  { name: 'LONGER FUSE', cost: 2, max: 3 },
  { name: 'FASTER NEEDLE', cost: 3, max: 3 },
  { name: 'BIGGER CLOCK', cost: 2, max: 3 },
  { name: 'PICTURE PEEK', cost: 3, max: 1 },
] as const
export type WorkroomSave = { buttons: number; upgrades: number[] }
export const emptyWorkroom = (): WorkroomSave => ({
  buttons: 0,
  upgrades: [0, 0, 0, 0, 0],
})

export type CampaignBlock = QuiltBlock & {
  circle: 0 | 1 | 2 | 3 | 4 | 5
  bobbins: number
  pincushions: number
  beetles: number
  fluff: number
  moths: number
  serpents: number
  wind: boolean
  lace: readonly { c: number; r: number; radius: number }[]
  boss: 'mama' | 'wyrm' | 'baron' | 'matriarch' | 'unravel' | 'grand' | null
}

export function campaignBlock(level: number): CampaignBlock | null {
  if (!Number.isInteger(level) || level < 1 || level > QUILT_CAMPAIGN_END)
    return null
  const circle = Math.floor((level - 1) / 6) as CampaignBlock['circle']
  const slot = (level - 1) % 6
  const boss =
    circle === 5
      ? 'grand'
      : slot === 5
        ? (['mama', 'wyrm', 'baron', 'matriarch', 'unravel'] as const)[circle]!
        : null
  // Preserve authored story timing while Endless gains a longer foe ladder.
  const block = endlessBlock(level, true)
  const twins = !boss && (slot === 3 || slot === 4)
  const frame =
    QUILT_FRAMES[
      circle === 0
        ? slot % 2
        : circle === 1
          ? slot % 2
            ? 4
            : 2
          : circle === 2
            ? 3
            : circle === 3
              ? 5
              : circle === 4
                ? 6
                : 3
    ]!
  return {
    ...block,
    circle,
    picture: [QUILT_PICTURES, HOSTS, FRIENDS, SEASONS, NIGHT, [CENTREPIECE]][
      circle
    ]![slot]!,
    frame,
    tangles: circle === 4 && !boss ? 2 : twins ? 2 : 1,
    twins: circle < 4 && twins,
    tanglets: circle === 0 && slot >= 2 && !boss ? 1 : 0,
    bobbins:
      circle === 1 && !boss
        ? Math.min(2, 1 + Math.floor(slot / 3))
        : circle >= 4 && !boss && slot === 0
          ? 1
          : 0,
    pincushions:
      (circle === 1 && slot >= 1 && !boss) || (circle === 4 && slot === 1)
        ? 1
        : 0,
    beetles: (circle === 2 && !boss) || (circle === 4 && slot === 2) ? 1 : 0,
    fluff:
      (circle === 2 && slot >= 1 && !boss) || (circle === 4 && slot === 2)
        ? 1
        : 0,
    moths: (circle === 3 && !boss) || (circle === 4 && slot === 3) ? 1 : 0,
    serpents:
      (circle === 3 && slot >= 1 && !boss) || (circle === 4 && slot === 4)
        ? 1
        : 0,
    wind: circle === 3 || circle === 5 || (circle === 4 && slot === 4),
    lace:
      circle === 3 || circle === 5
        ? [
            { c: 22, r: 19, radius: 2 },
            { c: 38, r: 19, radius: 2 },
            { c: 30, r: 37, radius: 2 },
          ]
        : [],
    wildSparks: circle === 0 && slot < 2 ? 0 : 1,
    unlock: null,
    heat: 0,
    boss,
  }
}

export type QuiltCheckpoint = {
  level: 1 | 7 | 13 | 19 | 25 | 31 | 32
  score: number
  lives: number
  thimbles: number
  nextMult: number
}

export type QuiltCampaignSave = {
  v: 1
  completed: number
  golden: number
  run: QuiltCheckpoint
  workroom?: WorkroomSave
  doubleStitch?: boolean
  medals?: number[]
}

export const newQuiltCheckpoint = (): QuiltCheckpoint => ({
  level: 1,
  score: 0,
  lives: 3,
  thimbles: 0,
  nextMult: 1,
})

export function readQuiltCampaignSave(raw: unknown): QuiltCampaignSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const s = raw as Record<string, unknown>
  const integer = (v: unknown, min: number, max: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
  if (
    s.v !== 1 ||
    !integer(s.completed, 0, 2 ** QUILT_CAMPAIGN_END - 1) ||
    !integer(s.golden, 0, QUILT_ALL_GOLD) ||
    !s.run ||
    typeof s.run !== 'object' ||
    Array.isArray(s.run)
  )
    return null
  const run = s.run as Record<string, unknown>
  if (
    (run.level !== 1 &&
      run.level !== 7 &&
      run.level !== 13 &&
      run.level !== 19 &&
      run.level !== 25 &&
      run.level !== 31 &&
      run.level !== 32) ||
    !integer(run.score, 0, 10_000_000) ||
    !integer(run.lives, 1, 401) ||
    !integer(run.thimbles, 0, 2) ||
    !integer(run.nextMult, 1, 2)
  )
    return null
  if (run.level >= 7 && (s.completed & 63) !== 63) return null
  const required = 2 ** Math.min(run.level - 1, QUILT_STORY_END) - 1
  if (
    (run.level === 31 || quiltEnding(s.completed) === 'true') &&
    s.golden !== QUILT_ALL_GOLD
  )
    return null
  if ((s.completed & required) !== required) return null
  const w = s.workroom as WorkroomSave | undefined
  if (
    w &&
    (!integer(w.buttons, 0, 999) ||
      !Array.isArray(w.upgrades) ||
      w.upgrades.length !== WORKROOM.length ||
      w.upgrades.some((n, i) => !integer(n, 0, WORKROOM[i]!.max)))
  )
    return null
  const medals = s.medals
  if (
    medals !== undefined &&
    (!Array.isArray(medals) ||
      medals.length !== QUILT_CAMPAIGN_END ||
      !medals.every((n) => integer(n, 0, 7)))
  )
    return null
  return {
    v: 1,
    completed: s.completed,
    ...(Array.isArray(medals) ? { medals: [...medals] } : {}),
    golden: s.golden,
    ...(s.doubleStitch === true ? { doubleStitch: true } : {}),
    ...(w
      ? { workroom: { buttons: w.buttons, upgrades: [...w.upgrades] } }
      : {}),
    run: {
      level: run.level,
      score: run.score,
      lives: run.lives,
      thimbles: run.thimbles,
      nextMult: run.nextMult,
    },
  }
}

/** The secret frame opens only when the fifth circle is finished and all gold thimbles are earned. */
export function quiltNextCheckpoint(
  level: number,
  golden: number,
): QuiltCheckpoint['level'] | null {
  if (level === QUILT_CAMPAIGN_END) return QUILT_CLEAR
  if (level === QUILT_STORY_END)
    return golden === QUILT_ALL_GOLD ? 31 : QUILT_CLEAR
  return level % 6 === 0 ? ((level + 1) as QuiltCheckpoint['level']) : null
}
