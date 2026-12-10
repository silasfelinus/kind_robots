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

/** Extra regional rooms do not change the original six-shrine special-world gate. */
const GULCH_ROOMS: BellShrine[] = [
  {
    source: 's1a3',
    relic: 's1a3-guestbook',
    act: {
      id: 'hotel-attic',
      stage: 1,
      act: 0,
      stageName: 'GHOST TOWN',
      actName: 'THE HOTEL ATTIC',
      theme: 'town',
      length: 1680,
      ground: [
        [0, 520],
        [564, 1140],
        [1184, 1760],
      ],
      ledges: [
        { x: 430, y: 172, w: 84 },
        { x: 526, y: 140, w: 88 },
        { x: 630, y: 170, w: 80 },
        { x: 1060, y: 170, w: 84 },
        { x: 1156, y: 140, w: 84 },
      ],
      blocks: [{ x: 740, w: 24, h: 22, look: 'crate' }],
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 960, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'dust',
          at: 160,
          squad: [
            { kind: 'spirit', x: 320 },
            { kind: 'crow', x: 400, y: 118 },
          ],
        },
        {
          id: 'trunks',
          at: 650,
          squad: [
            { kind: 'ghoul', x: 850 },
            { kind: 'spirit', x: 920, delay: 50 },
          ],
        },
        {
          id: 'last-guest',
          at: 1280,
          squad: [
            { kind: 'crow', x: 1500, y: 120 },
            { kind: 'hyena', x: 1570 },
          ],
        },
      ],
      checkpoints: [40, 880],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE GUESTBOOK OPENS THE ATTIC.',
        'CROSS THE TRUNKS OF THE DEAD.',
        'RETURN TO YOUR MAIN TRAIL.',
      ],
    },
  },
  {
    source: 's1a4',
    relic: 's1a4-grave-bell',
    act: {
      id: 'gulch-crypt',
      stage: 1,
      act: 0,
      stageName: 'GHOST TOWN',
      actName: 'THE NAMELESS CRYPT',
      theme: 'town',
      length: 1840,
      ground: [
        [0, 440],
        [484, 1000],
        [1044, 1460],
        [1504, 1920],
      ],
      ledges: [
        { x: 365, y: 174, w: 84 },
        { x: 458, y: 142, w: 84 },
        { x: 924, y: 172, w: 84 },
        { x: 1020, y: 140, w: 84 },
        { x: 1380, y: 172, w: 84 },
        { x: 1470, y: 140, w: 84 },
      ],
      blocks: [
        { x: 650, w: 25, h: 18, look: 'grave' },
        { x: 1250, w: 24, h: 26, look: 'pillar' },
      ],
      crates: [
        { x: 100, holds: 'poncho' },
        { x: 900, holds: 'gear' },
        { x: 1680, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'nameless',
          at: 140,
          squad: [
            { kind: 'ghoul', x: 280 },
            { kind: 'spirit', x: 360 },
          ],
        },
        {
          id: 'watch',
          at: 560,
          squad: [
            { kind: 'ghoul', x: 820 },
            { kind: 'spirit', x: 890, delay: 60 },
          ],
        },
        {
          id: 'bell',
          at: 1110,
          squad: [
            { kind: 'gunslinger', x: 1300 },
            { kind: 'crow', x: 1390, y: 110 },
          ],
        },
        {
          id: 'end',
          at: 1560,
          squad: [
            { kind: 'hyena', x: 1730 },
            { kind: 'spirit', x: 1790, delay: 35 },
          ],
        },
      ],
      checkpoints: [40, 920],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE GRAVE BELL OPENS THE CRYPT.',
        'THE NAMELESS DEAD STAND WATCH.',
        'CROSS AND RETURN TO BOOT HILL.',
      ],
    },
  },
]

const BONEYARD_ROOMS: BellShrine[] = [
  {
    source: 's2a3',
    relic: 's2a3-mould',
    act: {
      id: 'foundry-vault',
      stage: 2,
      act: 0,
      stageName: 'THE BONE YARD',
      actName: 'THE MOULD VAULT',
      theme: 'boneyard',
      length: 1900,
      ground: [
        [0, 480],
        [526, 1130],
        [1176, 1980],
      ],
      ledges: [
        { x: 400, y: 172, w: 85 },
        { x: 490, y: 140, w: 85 },
        { x: 590, y: 172, w: 85 },
        { x: 1040, y: 170, w: 100 },
        { x: 1150, y: 140, w: 90 },
      ],
      blocks: [{ x: 730, w: 24, h: 28, look: 'stone' }],
      movers: [
        { x: 1450, y: 196, w: 64, dx: 0, dy: -68, period: 160, look: 'bell' },
      ],
      hazards: [{ x: 1510, w: 48, kind: 'spikes', period: 150, on: 75 }],
      crates: [
        { x: 140, holds: 'poncho' },
        { x: 980, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'watch',
          at: 160,
          squad: [
            { kind: 'ghoul', x: 320 },
            { kind: 'crow', x: 400, y: 110 },
          ],
        },
        {
          id: 'moulds',
          at: 670,
          squad: [
            { kind: 'monk', x: 900, y: 190 },
            { kind: 'spirit', x: 960 },
          ],
        },
        {
          id: 'vault',
          at: 1340,
          squad: [
            { kind: 'wraith', x: 1640, y: 182 },
            { kind: 'ghoul', x: 1770 },
          ],
        },
      ],
      checkpoints: [40, 950],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE MOULD OPENS THE VAULT.',
        'RIDE THE LIFT ABOVE THE SPURS.',
        'RETURN TO THE FOUNDRY ROAD.',
      ],
    },
  },
  {
    source: 's2a4',
    relic: 's2a4-horn',
    act: {
      id: 'bull-barrow',
      stage: 2,
      act: 0,
      stageName: 'THE BONE YARD',
      actName: 'THE HORN BARROW',
      theme: 'boneyard',
      length: 2040,
      ground: [
        [0, 520],
        [566, 1040],
        [1086, 1570],
        [1616, 2120],
      ],
      ledges: [
        { x: 440, y: 172, w: 90 },
        { x: 540, y: 140, w: 90 },
        { x: 960, y: 172, w: 90 },
        { x: 1060, y: 140, w: 90 },
        { x: 1490, y: 172, w: 90 },
        { x: 1590, y: 140, w: 90 },
      ],
      blocks: [
        { x: 760, w: 22, h: 20, look: 'grave' },
        { x: 1360, w: 28, h: 28, look: 'stone' },
      ],
      hazards: [
        { x: 870, w: 28, kind: 'spikes' },
        { x: 1780, w: 30, kind: 'spikes', period: 140, on: 65 },
      ],
      crates: [
        { x: 130, holds: 'poncho' },
        { x: 920, holds: 'gear' },
        { x: 1850, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'first-horn',
          at: 180,
          squad: [
            { kind: 'hyena', x: 380 },
            { kind: 'spirit', x: 460 },
          ],
        },
        {
          id: 'bone-pack',
          at: 630,
          squad: [
            { kind: 'hyena', x: 850 },
            { kind: 'hyena', x: 910, delay: 45 },
          ],
        },
        {
          id: 'chant',
          at: 1170,
          squad: [
            { kind: 'monk', x: 1400, y: 200 },
            { kind: 'crow', x: 1510, y: 120 },
          ],
        },
        {
          id: 'barrow',
          at: 1660,
          squad: [
            { kind: 'ghoul', x: 1840 },
            { kind: 'hyena', x: 1940, delay: 50 },
          ],
        },
      ],
      checkpoints: [40, 970],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE HORN OPENS THE BARROW.',
        'THE BULLS PACK STILL RUNS HERE.',
        'CROSS AND RETURN TO THE GATE.',
      ],
    },
  },
]

const WATERHOLE_ROOMS: BellShrine[] = [
  {
    source: 's3a2',
    relic: 's3a2-chapel-chalice',
    act: {
      id: 'chapel-cistern',
      stage: 3,
      act: 0,
      stageName: 'DROWNED WATERING HOLE',
      actName: 'THE CHAPEL CISTERN',
      theme: 'waterhole',
      length: 1900,
      ground: [
        [0, 440],
        [560, 1170],
        [1290, 1980],
      ],
      ledges: [
        { x: 365, y: 174, w: 80 },
        { x: 465, y: 144, w: 80 },
        { x: 560, y: 174, w: 80 },
        { x: 1090, y: 174, w: 85 },
        { x: 1190, y: 144, w: 85 },
        { x: 1290, y: 174, w: 90 },
      ],
      movers: [
        { x: 440, y: 180, w: 48, dx: 72, dy: 0, period: 240, look: 'raft' },
        { x: 1170, y: 180, w: 48, dx: 72, dy: 0, period: 260, look: 'raft' },
      ],
      blocks: [
        { x: 180, w: 64, h: 30, look: 'stone' },
        { x: 760, w: 100, h: 30, look: 'stone' },
        { x: 1450, w: 100, h: 30, look: 'stone' },
      ],
      tide: { low: 236, high: 184, period: 1100 },
      crates: [
        { x: 100, holds: 'poncho' },
        { x: 980, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'cistern-watch',
          at: 180,
          squad: [
            { kind: 'drowned', x: 340 },
            { kind: 'leech', x: 400 },
          ],
        },
        {
          id: 'old-font',
          at: 660,
          squad: [
            { kind: 'monk', x: 910, y: 170 },
            { kind: 'crow', x: 990, y: 120 },
          ],
        },
        {
          id: 'drain',
          at: 1370,
          squad: [
            { kind: 'drowned', x: 1610 },
            { kind: 'spirit', x: 1760, delay: 60 },
          ],
        },
      ],
      checkpoints: [40, 920],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE CHALICE OPENS THE CISTERN.',
        'KEEP ABOVE THE RISING WATER.',
        'CROSS AND RETURN TO THE CHAPEL.',
      ],
    },
  },
  {
    source: 's3a4',
    relic: 's3a4-signal-lantern',
    act: {
      id: 'lockhouse-pump',
      stage: 3,
      act: 0,
      stageName: 'DROWNED WATERING HOLE',
      actName: 'THE PUMP HOUSE',
      theme: 'waterhole',
      length: 2040,
      ground: [
        [0, 540],
        [588, 1080],
        [1200, 1620],
        [1668, 2120],
      ],
      ledges: [
        { x: 460, y: 174, w: 88 },
        { x: 560, y: 146, w: 88 },
        { x: 1010, y: 174, w: 80 },
        { x: 1110, y: 144, w: 82 },
        { x: 1205, y: 174, w: 86 },
        { x: 1540, y: 174, w: 86 },
        { x: 1640, y: 144, w: 86 },
      ],
      movers: [
        { x: 1080, y: 180, w: 48, dx: 72, dy: 0, period: 230, look: 'raft' },
        { x: 1350, y: 196, w: 64, dx: 0, dy: -68, period: 190, look: 'lift' },
      ],
      blocks: [
        { x: 290, w: 64, h: 28, look: 'stone' },
        { x: 790, w: 90, h: 32, look: 'stone' },
        { x: 1820, w: 90, h: 28, look: 'stone' },
      ],
      tide: { low: 236, high: 190, period: 820 },
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 950, holds: 'gear' },
        { x: 1910, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'pump-watch',
          at: 180,
          squad: [
            { kind: 'leech', x: 380 },
            { kind: 'drowned', x: 480 },
          ],
        },
        {
          id: 'pistons',
          at: 680,
          squad: [
            { kind: 'monk', x: 920, y: 172 },
            { kind: 'crow', x: 1000, y: 120 },
          ],
        },
        {
          id: 'floodgate',
          at: 1260,
          squad: [
            { kind: 'drowned', x: 1490 },
            { kind: 'leech', x: 1570, delay: 40 },
          ],
        },
        {
          id: 'outflow',
          at: 1740,
          squad: [
            { kind: 'spirit', x: 1890 },
            { kind: 'drowned', x: 1970, delay: 50 },
          ],
        },
      ],
      checkpoints: [40, 960],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE SIGNAL LIGHT OPENS THE PUMP.',
        'RIDE THE PLATFORMS OVER THE FLOOD.',
        'RETURN TO THE LOCK GATES.',
      ],
    },
  },
]

export const BELL_ROOMS = [
  ...BELL_SHRINES,
  ...GULCH_ROOMS,
  ...BONEYARD_ROOMS,
  ...WATERHOLE_ROOMS,
]

export const shrineForSource = (id: string) =>
  BELL_ROOMS.find((shrine) => shrine.source === id)
export const shrineForNode = (id: string) =>
  BELL_ROOMS.find((shrine) => shrine.act.id === id)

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
