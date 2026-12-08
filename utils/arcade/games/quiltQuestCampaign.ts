import {
  QUILT_FRAMES,
  QUILT_PICTURES,
  type FabricName,
  type PictureShape,
  type QuiltBlock,
  type QuiltPicture,
  endlessBlock,
} from './quiltQuestBlocks'

export const QUILT_CIRCLES = ['PATCHWORK PARLOUR', 'HOOP STUDIO'] as const
export const QUILT_CAMPAIGN_END = 12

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

export type CampaignBlock = QuiltBlock & {
  circle: 0 | 1
  bobbins: number
  pincushions: number
  boss: 'mama' | 'wyrm' | null
}

export function campaignBlock(level: number): CampaignBlock | null {
  if (!Number.isInteger(level) || level < 1 || level > QUILT_CAMPAIGN_END)
    return null
  const circle = level <= 6 ? 0 : 1
  const slot = (level - 1) % 6
  const boss = slot === 5 ? (circle === 0 ? 'mama' : 'wyrm') : null
  const block = endlessBlock(level)
  const twins = !boss && (slot === 3 || slot === 4)
  return {
    ...block,
    circle,
    picture: circle === 0 ? QUILT_PICTURES[slot]! : HOSTS[slot]!,
    frame: QUILT_FRAMES[circle === 0 ? slot % 2 : slot % 2 ? 4 : 2]!,
    tangles: twins ? 2 : 1,
    twins,
    tanglets: circle === 0 && slot >= 2 && !boss ? 1 : 0,
    bobbins: circle === 1 && !boss ? Math.min(2, 1 + Math.floor(slot / 3)) : 0,
    pincushions: circle === 1 && slot >= 1 && !boss ? 1 : 0,
    wildSparks: circle === 0 && slot < 2 ? 0 : 1,
    unlock: null,
    heat: 0,
    boss,
  }
}

export type QuiltCheckpoint = {
  level: 1 | 7 | 13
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
    !integer(s.completed, 0, 4095) ||
    !integer(s.golden, 0, 3) ||
    !s.run ||
    typeof s.run !== 'object' ||
    Array.isArray(s.run)
  )
    return null
  const run = s.run as Record<string, unknown>
  if (
    (run.level !== 1 && run.level !== 7 && run.level !== 13) ||
    !integer(run.score, 0, 10_000_000) ||
    !integer(run.lives, 1, 401) ||
    !integer(run.thimbles, 0, 2) ||
    !integer(run.nextMult, 1, 2)
  )
    return null
  if (run.level >= 7 && (s.completed & 63) !== 63) return null
  if (run.level === 13 && s.completed !== 4095) return null
  return {
    v: 1,
    completed: s.completed,
    golden: s.golden,
    run: {
      level: run.level,
      score: run.score,
      lives: run.lives,
      thimbles: run.thimbles,
      nextMult: run.nextMult,
    },
  }
}
