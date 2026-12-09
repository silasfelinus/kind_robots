import { ACTS } from './campaign'
import type { Act, FoeKind } from './world'

export type BellShrine = { source: string; relic: string; act: Act }

const NAMES = [
  'TIN STAR SHRINE',
  'CANYON SHRINE',
  'DROWNED SHRINE',
  'WIND SHRINE',
  'SILENT BELL SHRINE',
  'ABBESS SHRINE',
] as const
const FOES: FoeKind[] = ['spirit', 'hyena', 'drowned', 'harpy', 'imp', 'shade']

/** Optional exploration rooms, not inserted into the main campaign or relic count.
 * Each is entered via a secret exit near an existing off-path relic. */
export const BELL_SHRINES: BellShrine[] = NAMES.flatMap((name, i) => {
  const source = ACTS.find(
    (act) => act.stage === i + 1 && !act.boss && act.secrets.length,
  )
  if (!source) return []
  const foe = FOES[i]!
  const middle = 480 + i * 32
  const length = 1080 + i * 80
  const act: Act = {
    id: 'shrine-' + source.stage,
    stage: source.stage,
    act: 0,
    stageName: source.stageName,
    actName: name,
    theme: source.theme,
    length,
    ground: [
      [0, middle],
      [middle + 44, length + 80],
    ],
    ledges: [
      { x: middle - 100, y: 170, w: 64 },
      { x: middle - 12, y: 140, w: 70 },
      { x: middle + 90, y: 170, w: 90 },
    ],
    blocks: [
      { x: 200, w: 25, h: 18, look: 'stone' },
      { x: length - 200, w: 30, h: 25, look: 'pillar' },
    ],
    crates: [
      { x: 100, holds: 'poncho' },
      { x: length - 150, holds: 'heart' },
    ],
    encounters: [
      { id: 'guardian', at: 150, squad: [{ kind: foe, x: 280 }] },
      {
        id: 'shrine-watch',
        at: middle + 65,
        squad: [
          { kind: foe, x: middle + 180 },
          { kind: 'spirit', x: middle + 240, delay: 40 },
        ],
      },
    ],
    checkpoints: [40, middle + 100],
    secrets: [],
    ambient: [],
    seconds: 120,
    intro: [
      'THE RELIC ANSWERS THE HIDDEN BELL.',
      'CROSS THE SHRINE AND RETURN.',
      'YOUR MAIN TRAIL WILL BE WAITING.',
    ],
  }
  return [{ source: source.id, relic: source.secrets[0]!.id, act }]
})

export const shrineForSource = (id: string) =>
  BELL_SHRINES.find((shrine) => shrine.source === id)
export const shrineForNode = (id: string) =>
  BELL_SHRINES.find((shrine) => shrine.act.id === id)

export const BELL_SPECIAL_ID = 'lantern-between-worlds'

export const BELL_SPECIAL_ACT: Act = {
  id: BELL_SPECIAL_ID,
  stage: 6,
  act: 0,
  stageName: 'THE HUSH BETWEEN BELLS',
  actName: 'LANTERN BETWEEN WORLDS',
  theme: 'abbey',
  length: 1840,
  ground: [
    [0, 380],
    [428, 830],
    [880, 1320],
    [1370, 1920],
  ],
  ledges: [
    { x: 335, y: 170, w: 64 },
    { x: 390, y: 145, w: 70 },
    { x: 780, y: 160, w: 70 },
    { x: 835, y: 140, w: 78 },
    { x: 1270, y: 165, w: 80 },
    { x: 1330, y: 140, w: 80 },
  ],
  blocks: [
    { x: 620, w: 30, h: 24, look: 'pillar' },
    { x: 1120, w: 28, h: 18, look: 'stone' },
    { x: 1580, w: 30, h: 24, look: 'pillar' },
  ],
  crates: [
    { x: 120, holds: 'poncho' },
    { x: 980, holds: 'heart' },
    { x: 1500, holds: 'poncho' },
  ],
  encounters: [
    {
      id: 'first-bell',
      at: 160,
      squad: [
        { kind: 'spirit', x: 260 },
        { kind: 'hyena', x: 320 },
      ],
    },
    {
      id: 'second-bell',
      at: 490,
      squad: [
        { kind: 'harpy', x: 680 },
        { kind: 'imp', x: 730 },
      ],
    },
    {
      id: 'third-bell',
      at: 910,
      squad: [
        { kind: 'drowned', x: 1100 },
        { kind: 'shade', x: 1200 },
      ],
    },
    {
      id: 'last-bell',
      at: 1410,
      squad: [
        { kind: 'shade', x: 1560 },
        { kind: 'harpy', x: 1680, delay: 40 },
        { kind: 'spirit', x: 1750, delay: 75 },
      ],
    },
  ],
  checkpoints: [40, 950],
  secrets: [],
  ambient: [],
  seconds: 180,
  intro: [
    'SIX SHRINES RING AS ONE.',
    'CROSS THE ROAD BETWEEN WORLDS.',
    'THE TRAIL WILL REMEMBER.',
  ],
}

export const optionalBellRoomForNode = (id: string) =>
  id === BELL_SPECIAL_ID
    ? { source: BELL_SHRINES.at(-1)!.source, act: BELL_SPECIAL_ACT }
    : shrineForNode(id)
