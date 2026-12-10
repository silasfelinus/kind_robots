import { ACTS } from './campaign'
import { fire, roof, steps } from './acts/build56'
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

/** Three authored branches use the existing storm physics in different ways.
 * The old wind shrine still controls the special-world unlock. */
const STORMPASS_ROOMS: BellShrine[] = [
  {
    source: 's4a2',
    relic: 's4a2-miners-lamp',
    act: {
      id: 'canopy-mine',
      stage: 4,
      act: 0,
      stageName: 'STORM CROW PASS',
      actName: 'THE FORGOTTEN MINE',
      theme: 'stormpass',
      length: 2240,
      ground: [
        [0, 720],
        [860, 1520],
        [1660, 2320],
      ],
      ledges: [
        { x: 635, y: 174, w: 90 },
        { x: 740, y: 144, w: 90 },
        { x: 840, y: 174, w: 90 },
        { x: 1450, y: 174, w: 86 },
        { x: 1550, y: 142, w: 80 },
        { x: 1650, y: 174, w: 90 },
      ],
      blocks: [
        // A pair of low roofs provides cover from the harpies.
        { x: 260, y: 150, w: 140, h: 20, look: 'stone' },
        { x: 1000, y: 150, w: 180, h: 22, look: 'stone' },
        { x: 1860, y: 148, w: 150, h: 22, look: 'stone' },
      ],
      movers: [
        { x: 720, y: 208, w: 44, dx: 96, dy: 0, period: 240, look: 'lift' },
        { x: 1520, y: 208, w: 44, dx: 96, dy: 0, period: 260, look: 'lift' },
      ],
      hazards: [
        { x: 500, w: 32, kind: 'spikes', period: 150, on: 72 },
        { x: 1300, w: 32, kind: 'spikes', period: 140, on: 65 },
        { x: 2080, w: 32, kind: 'spikes', period: 160, on: 75 },
      ],
      crates: [
        { x: 130, holds: 'poncho' },
        { x: 920, holds: 'gear' },
        { x: 1770, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'mine-mouth',
          at: 180,
          squad: [
            { kind: 'hyena', x: 440 },
            { kind: 'harpy', x: 510, y: 100 },
          ],
        },
        {
          id: 'ore-cart',
          at: 580,
          squad: [
            { kind: 'crow', x: 900, y: 120 },
            { kind: 'wraith', x: 980, y: 150 },
          ],
        },
        {
          id: 'the-gallery',
          at: 1130,
          title: 'THE MINE GALLERY',
          lock: { from: 1070, to: 1430 },
          squad: [
            { kind: 'hyena', x: 1350 },
            { kind: 'harpy', x: 1410, y: 94, delay: 50 },
            { kind: 'wraith', x: 1420, y: 170, delay: 90 },
          ],
        },
        {
          id: 'last-lamp',
          at: 1780,
          squad: [
            { kind: 'harpy', x: 2070, y: 90 },
            { kind: 'crow', x: 2130, y: 130, delay: 40 },
          ],
        },
      ],
      checkpoints: [40, 1030, 1740],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE LAMP REVEALS AN OLD MINE.',
        'RIDE THE ORE LIFTS OVER THE GAPS.',
        'TAKE COVER WHEN THE HARPIES DIVE.',
      ],
    },
  },
  {
    source: 's4cliff',
    relic: 's4cliff-thunder-egg',
    act: {
      id: 'thunder-nest',
      stage: 4,
      act: 0,
      stageName: 'STORM CROW PASS',
      actName: 'THE THUNDER NEST',
      theme: 'stormpass',
      vertical: true,
      length: 1860,
      ground: [[0, 340]],
      ledges: [],
      blocks: [
        // Climb from the canyon floor, then take a rope lift to the nest.
        { x: 358, y: 172, w: 48, h: 12, look: 'rock' },
        { x: 422, y: 136, w: 48, h: 12, look: 'rock' },
        { x: 486, y: 100, w: 48, h: 12, look: 'rock' },
        { x: 550, y: 64, w: 170, h: 16, look: 'stone' },
        { x: 764, y: -42, w: 200, h: 16, look: 'stone' },
        { x: 988, y: -78, w: 48, h: 12, look: 'rock' },
        { x: 1052, y: -114, w: 48, h: 12, look: 'rock' },
        { x: 1116, y: -150, w: 220, h: 16, look: 'stone' },
        { x: 1380, y: -256, w: 240, h: 16, look: 'stone' },
        { x: 1644, y: -292, w: 48, h: 12, look: 'rock' },
        { x: 1708, y: -328, w: 260, h: 24, look: 'stone' },
      ],
      movers: [
        { x: 724, y: 64, w: 36, dx: 0, dy: -112, period: 270, look: 'lift' },
        { x: 1340, y: -150, w: 36, dx: 0, dy: -112, period: 300, look: 'lift' },
      ],
      hazards: [
        { x: 860, w: 36, kind: 'lightning', period: 230, on: 16 },
        { x: 1510, w: 36, kind: 'lightning', period: 210, on: 16 },
      ],
      crates: [
        { x: 140, holds: 'poncho' },
        { x: 240, holds: 'gear' },
      ],
      encounters: [
        { id: 'low-nest', at: 180, squad: [{ kind: 'crow', x: 460, y: 100 }] },
        {
          id: 'first-perch',
          at: 550,
          squad: [
            { kind: 'wraith', x: 850, y: -30 },
            { kind: 'crow', x: 920, y: -90, delay: 45 },
          ],
        },
        {
          id: 'high-perch',
          at: 1120,
          squad: [
            { kind: 'harpy', x: 1260, y: -230 },
            { kind: 'crow', x: 1480, y: -300, delay: 60 },
          ],
        },
        {
          id: 'the-nest',
          at: 1710,
          squad: [{ kind: 'harpy', x: 1840, y: -410 }],
        },
      ],
      checkpoints: [40, 590, 810, 1150, 1420, 1740],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE EGG ANSWERS A DISTANT CRY.',
        'CLIMB THE NEST ABOVE THE CLOUDS.',
        'THE STORM IS STRONGER UP HERE.',
      ],
    },
  },
  {
    source: 's4a3',
    relic: 's4a3-crown-of-quills',
    act: {
      id: 'quill-grotto',
      stage: 4,
      act: 0,
      stageName: 'STORM CROW PASS',
      actName: 'THE QUILL GROTTO',
      theme: 'stormpass',
      length: 2460,
      ground: [
        [0, 540],
        [700, 1280],
        [1440, 1970],
        [2130, 2540],
      ],
      ledges: [
        { x: 500, y: 172, w: 64 },
        { x: 590, y: 140, w: 80 },
        { x: 690, y: 170, w: 90 },
        { x: 1230, y: 172, w: 64 },
        { x: 1320, y: 140, w: 80 },
        { x: 1420, y: 170, w: 90 },
        { x: 1920, y: 172, w: 66 },
        { x: 2010, y: 140, w: 80 },
        { x: 2110, y: 170, w: 90 },
      ],
      updrafts: [
        { x: 540, w: 160, top: 80, lift: 0.26 },
        { x: 1280, w: 160, top: 80, lift: 0.26 },
        { x: 1970, w: 160, top: 80, lift: 0.26 },
      ],
      blocks: [
        { x: 270, y: 150, w: 140, h: 20, look: 'stone' },
        { x: 900, y: 150, w: 140, h: 20, look: 'stone' },
        { x: 1660, y: 150, w: 140, h: 20, look: 'stone' },
      ],
      hazards: [
        { x: 830, w: 36, kind: 'lightning', period: 210, on: 16 },
        { x: 1550, w: 36, kind: 'lightning', period: 230, on: 16 },
        { x: 2300, w: 36, kind: 'lightning', period: 200, on: 16 },
      ],
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 1120, holds: 'gear' },
        { x: 2200, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'first-gust',
          at: 180,
          squad: [
            { kind: 'crow', x: 450, y: 120 },
            { kind: 'wraith', x: 620, y: 150 },
          ],
        },
        {
          id: 'wind-nest',
          at: 760,
          squad: [
            { kind: 'harpy', x: 1020, y: 80 },
            { kind: 'crow', x: 1160, y: 110, delay: 50 },
          ],
        },
        {
          id: 'quill-watch',
          at: 1460,
          squad: [
            { kind: 'wraith', x: 1720, y: 150 },
            { kind: 'harpy', x: 1860, y: 80, delay: 40 },
          ],
        },
        {
          id: 'last-gust',
          at: 2160,
          squad: [
            { kind: 'harpy', x: 2370, y: 80 },
            { kind: 'crow', x: 2410, y: 120, delay: 60 },
          ],
        },
      ],
      checkpoints: [40, 1100, 1830],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE CROWN REVEALS THE GROTTO.',
        'RIDE THE GUSTS BETWEEN THE ROCKS.',
        'THE QUILL GUARDIANS STILL FLY.',
      ],
    },
  },
]

/** Mission branches teach timed tunnels, a service shaft, and bell crossings. */
const MISSION_ROOMS: BellShrine[] = [
  {
    source: 's5a2',
    relic: 's5a2-clapper',
    act: {
      id: 'clapper-workshop',
      stage: 5,
      act: 0,
      stageName: 'MISSION BELL TOWER',
      actName: 'THE CLAPPER WORKSHOP',
      theme: 'belltower',
      length: 2280,
      ground: [
        [0, 920],
        [964, 1720],
        [1768, 2360],
      ],
      ledges: [
        { x: 850, y: 172, w: 80 },
        { x: 944, y: 140, w: 80 },
        { x: 1040, y: 172, w: 80 },
        { x: 1640, y: 174, w: 80 },
        { x: 1730, y: 144, w: 88 },
      ],
      blocks: [
        // Walk the timed furnace tunnel, or take its roof via the steps.
        ...steps(300, [20, 40, 60], 40),
        roof(420, 240, 136, 32),
        ...steps(660, [60, 40, 20], 40),
        ...steps(1180, [20, 40], 40),
        roof(1260, 230, 148, 32),
        ...steps(1490, [40, 20], 40),
      ],
      hazards: [
        fire(470, 40, 180, 85),
        fire(570, 38, 180, 85),
        fire(1310, 42, 200, 92),
        fire(1410, 38, 200, 92),
        fire(2040, 36, 170, 75),
      ],
      movers: [
        { x: 1700, y: 186, w: 48, dx: 72, dy: 0, period: 220, look: 'bell' },
      ],
      crates: [
        { x: 140, holds: 'poncho' },
        { x: 1070, holds: 'gear' },
        { x: 1870, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'smiths',
          at: 180,
          squad: [
            { kind: 'imp', x: 280 },
            { kind: 'acolyte', x: 350 },
          ],
        },
        {
          id: 'furnace-mouth',
          at: 740,
          squad: [
            { kind: 'crow', x: 850, y: 120 },
            { kind: 'imp', x: 1030 },
          ],
        },
        {
          id: 'roof-watch',
          at: 1150,
          squad: [
            { kind: 'monk', x: 1390, y: 120 },
            { kind: 'crow', x: 1500, y: 95, delay: 60 },
          ],
        },
        {
          id: 'last-anvil',
          at: 1880,
          lock: { from: 1820, to: 2180 },
          title: 'THE LAST ANVIL',
          squad: [
            { kind: 'acolyte', x: 2030 },
            { kind: 'imp', x: 2130, delay: 45 },
            { kind: 'crow', x: 2150, y: 120, delay: 85 },
          ],
        },
      ],
      checkpoints: [40, 1080, 1820],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE CLAPPER OPENS THE WORKSHOP.',
        'WAIT FOR THE COALS TO COOL BELOW.',
        'OR CLIMB THE ROOF ABOVE THEM.',
      ],
    },
  },
  {
    source: 's5stair',
    relic: 's5stair-bell-rope',
    act: {
      id: 'bell-service-shaft',
      stage: 5,
      act: 0,
      stageName: 'MISSION BELL TOWER',
      actName: 'THE SERVICE SHAFT',
      theme: 'belltower',
      vertical: true,
      length: 1900,
      ground: [[0, 360]],
      ledges: [],
      blocks: [
        { x: 380, y: 172, w: 48, h: 12, look: 'stone' },
        { x: 444, y: 136, w: 48, h: 12, look: 'stone' },
        { x: 508, y: 100, w: 48, h: 12, look: 'stone' },
        { x: 572, y: 64, w: 180, h: 16, look: 'stone' },
        { x: 796, y: -40, w: 200, h: 16, look: 'stone' },
        { x: 1020, y: -76, w: 48, h: 12, look: 'stone' },
        { x: 1084, y: -112, w: 48, h: 12, look: 'stone' },
        { x: 1148, y: -148, w: 200, h: 16, look: 'stone' },
        { x: 1392, y: -252, w: 240, h: 16, look: 'stone' },
        { x: 1656, y: -288, w: 48, h: 12, look: 'stone' },
        { x: 1720, y: -324, w: 260, h: 24, look: 'stone' },
      ],
      movers: [
        { x: 756, y: 64, w: 36, dx: 0, dy: -110, period: 260, look: 'lift' },
        { x: 1352, y: -148, w: 36, dx: 0, dy: -110, period: 280, look: 'bell' },
      ],
      crates: [
        { x: 140, holds: 'poncho' },
        { x: 250, holds: 'gear' },
      ],
      encounters: [
        {
          id: 'rope-watch',
          at: 160,
          squad: [{ kind: 'crow', x: 450, y: 110 }],
        },
        {
          id: 'first-counterweight',
          at: 590,
          squad: [
            { kind: 'acolyte', x: 680, y: 64 },
            { kind: 'crow', x: 860, y: -90, delay: 60 },
          ],
        },
        {
          id: 'upper-landing',
          at: 1160,
          squad: [
            { kind: 'imp', x: 1240, y: -148 },
            { kind: 'crow', x: 1500, y: -290, delay: 60 },
          ],
        },
        {
          id: 'rope-keeper',
          at: 1730,
          squad: [
            { kind: 'acolyte', x: 1840, y: -324 },
            { kind: 'crow', x: 1890, y: -380 },
          ],
        },
      ],
      checkpoints: [40, 610, 850, 1190, 1440, 1760],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE ROPE OPENS A SERVICE SHAFT.',
        'FOLLOW THE OLD COUNTERWEIGHTS.',
        'THE HIGH LANDINGS ARE YOUR REST.',
      ],
    },
  },
  {
    source: 's5a3',
    relic: 's5a3-bell-order',
    act: {
      id: 'silent-choir',
      stage: 5,
      act: 0,
      stageName: 'MISSION BELL TOWER',
      actName: 'THE SILENT CHOIR',
      theme: 'belltower',
      length: 2440,
      ground: [
        [0, 540],
        [680, 1260],
        [1400, 1920],
        [2060, 2520],
      ],
      ledges: [
        { x: 464, y: 174, w: 80 },
        { x: 570, y: 142, w: 80 },
        { x: 670, y: 174, w: 80 },
        { x: 1184, y: 174, w: 80 },
        { x: 1290, y: 142, w: 80 },
        { x: 1390, y: 174, w: 80 },
        { x: 1844, y: 174, w: 80 },
        { x: 1950, y: 142, w: 80 },
        { x: 2050, y: 174, w: 80 },
      ],
      blocks: [
        ...steps(820, [20, 40, 60], 40),
        { x: 940, w: 120, h: 64, look: 'stone' },
        ...steps(1060, [40, 20], 40),
        { x: 1650, w: 64, h: 30, look: 'pillar' },
      ],
      movers: [
        { x: 540, y: 188, w: 44, dx: 96, dy: 0, period: 200, look: 'bell' },
        {
          x: 1260,
          y: 188,
          w: 44,
          dx: 96,
          dy: 0,
          period: 210,
          phase: 0.5,
          look: 'bell',
        },
        { x: 1920, y: 188, w: 44, dx: 96, dy: 0, period: 220, look: 'bell' },
      ],
      hazards: [
        fire(350, 36, 180, 80),
        fire(1110, 36, 180, 80),
        fire(1750, 36, 180, 80),
        fire(2190, 36, 180, 80),
      ],
      crates: [
        { x: 130, holds: 'poncho' },
        { x: 1150, holds: 'gear' },
        { x: 2140, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'first-voice',
          at: 180,
          squad: [
            { kind: 'acolyte', x: 420 },
            { kind: 'crow', x: 490, y: 100 },
          ],
        },
        {
          id: 'second-voice',
          at: 760,
          squad: [
            { kind: 'monk', x: 1000, y: 132 },
            { kind: 'imp', x: 1080, delay: 45 },
          ],
        },
        {
          id: 'silent-choir',
          at: 1500,
          lock: { from: 1440, to: 1800 },
          title: 'THE SILENT CHOIR',
          squad: [
            { kind: 'acolyte', x: 1640 },
            { kind: 'imp', x: 1700, delay: 45 },
            { kind: 'monk', x: 1750, y: 198, delay: 90 },
          ],
        },
        {
          id: 'last-voice',
          at: 2120,
          squad: [
            { kind: 'acolyte', x: 2310 },
            { kind: 'crow', x: 2360, y: 110, delay: 50 },
          ],
        },
      ],
      checkpoints: [40, 1140, 1820, 2110],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE ORDER REVEALS A SECOND CHOIR.',
        'THE BELLS KEEP ONE UNBROKEN BEAT.',
        'CROSS THE LAST THREE BELLS.',
      ],
    },
  },
]

const ABBEY_ROOMS: BellShrine[] = [
  {
    source: 's6a2',
    relic: 's6a2-confession',
    act: {
      id: 'confessional-vault',
      stage: 6,
      act: 0,
      stageName: 'ABBEY BENEATH THE BELL',
      actName: 'THE CONFESSIONAL VAULT',
      theme: 'abbey',
      length: 1860,
      ground: [[0, 1940]],
      ledges: [],
      blocks: [
        ...steps(240, [20, 40, 60], 40),
        roof(360, 360, 136),
        ...steps(720, [60, 40, 20], 40),
        ...steps(1100, [20, 40, 60], 40),
        roof(1220, 320, 136),
        ...steps(1540, [60, 40, 20], 40),
      ],
      hazards: [
        fire(420, 40, 180, 70, 'ritual'),
        fire(620, 40, 180, 80, 'ritual'),
        fire(1320, 40, 200, 90, 'ritual'),
        fire(1460, 40, 180, 70, 'ritual'),
      ],
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 1000, holds: 'gear' },
      ],
      encounters: [
        {
          id: 'confessor',
          at: 160,
          squad: [
            { kind: 'shade', x: 500, y: 200 },
            { kind: 'sister', x: 680, delay: 60 },
          ],
        },
        {
          id: 'last-confession',
          at: 1040,
          squad: [
            { kind: 'shade', x: 1350, y: 200 },
            { kind: 'acolyte', x: 1680, delay: 90 },
          ],
        },
      ],
      checkpoints: [40, 980, 1700],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE CONFESSION OPENS A DARK VAULT.',
        'WAIT FOR FIRE OR TAKE THE ROOF.',
        'NOT EVERY PRAYER WAS ANSWERED.',
      ],
    },
  },
  {
    source: 's6vespers',
    relic: 's6vespers-seal',
    act: {
      id: 'seal-wind-chamber',
      stage: 6,
      act: 0,
      stageName: 'ABBEY BENEATH THE BELL',
      actName: 'THE SEALED WIND CHAMBER',
      theme: 'abbey',
      length: 2040,
      ground: [[0, 2120]],
      ledges: [
        { x: 610, y: 102, w: 90 },
        { x: 850, y: 126, w: 90 },
        { x: 1390, y: 102, w: 90 },
        { x: 1640, y: 126, w: 90 },
      ],
      blocks: [
        { x: 530, w: 60, h: 72 },
        { x: 1310, w: 60, h: 72 },
      ],
      updrafts: [
        { x: 486, w: 44, top: 60, lift: 0.23 },
        { x: 1266, w: 44, top: 60, lift: 0.23 },
      ],
      movers: [
        { x: 710, y: 112, w: 44, dx: 100, dy: 0, period: 220, look: 'bell' },
        { x: 1490, y: 112, w: 44, dx: 100, dy: 0, period: 240, look: 'bell' },
      ],
      hazards: [
        fire(780, 100, 240, 90, 'ritual'),
        fire(1560, 100, 240, 90, 'ritual'),
      ],
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 1100, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'first-wind',
          at: 400,
          squad: [
            { kind: 'wraith', x: 640, y: 90 },
            { kind: 'crow', x: 870, y: 100, delay: 40 },
          ],
        },
        {
          id: 'second-wind',
          at: 1200,
          squad: [
            { kind: 'wraith', x: 1440, y: 90 },
            { kind: 'sister', x: 1830, delay: 70 },
          ],
        },
      ],
      checkpoints: [40, 1040, 1800],
      secrets: [],
      ambient: [],
      seconds: 180,
      intro: [
        'THE SEAL OPENS A CHAMBER OF WIND.',
        'FOLLOW THE BELLS ABOVE THE FIRE.',
        'RETURN BEFORE THE LAST VESPERS.',
      ],
    },
  },
  {
    source: 's6a3',
    relic: 's6a3-ledger',
    act: {
      id: 'abbess-archive',
      stage: 6,
      act: 0,
      stageName: 'ABBEY BENEATH THE BELL',
      actName: 'THE ABBESS ARCHIVE',
      theme: 'abbey',
      length: 2240,
      ground: [
        [0, 760],
        [808, 1520],
        [1568, 2320],
      ],
      ledges: [
        { x: 690, y: 174, w: 84 },
        { x: 778, y: 142, w: 84 },
        { x: 870, y: 174, w: 80 },
        { x: 1450, y: 174, w: 84 },
        { x: 1538, y: 142, w: 84 },
      ],
      blocks: [
        { x: 400, w: 32, h: 22, look: 'pillar' },
        { x: 1190, w: 64, h: 32, look: 'stone' },
        { x: 1800, w: 32, h: 22, look: 'pillar' },
      ],
      hazards: [
        fire(500, 36, 180, 70, 'ritual'),
        fire(1370, 36, 200, 80, 'ritual'),
      ],
      crates: [
        { x: 120, holds: 'poncho' },
        { x: 930, holds: 'gear' },
        { x: 2060, holds: 'heart' },
      ],
      encounters: [
        {
          id: 'the-records',
          at: 180,
          squad: [
            { kind: 'monk', x: 480, y: 198 },
            { kind: 'spirit', x: 620, delay: 50 },
          ],
        },
        {
          id: 'the-witnesses',
          at: 1040,
          lock: { from: 1000, to: 1400 },
          title: 'THE WITNESSES',
          squad: [
            { kind: 'sister', x: 1150 },
            { kind: 'shade', x: 1280, y: 200, delay: 45 },
            { kind: 'acolyte', x: 1360, delay: 90 },
          ],
        },
        {
          id: 'the-last-page',
          at: 1700,
          squad: [
            { kind: 'wraith', x: 1940, y: 100 },
            { kind: 'sister', x: 2110, delay: 50 },
          ],
        },
      ],
      checkpoints: [40, 960, 1680],
      secrets: [],
      ambient: [],
      seconds: 210,
      intro: [
        'THE LEDGER OPENS THE LOST ARCHIVE.',
        'THE WITNESSES HAVE NO LIVING NAMES.',
        'CARRY THEIR MEMORY TO THE BELL.',
      ],
    },
  },
]

export const BELL_ROOMS = [
  ...BELL_SHRINES,
  ...GULCH_ROOMS,
  ...BONEYARD_ROOMS,
  ...WATERHOLE_ROOMS,
  ...STORMPASS_ROOMS,
  ...MISSION_ROOMS,
  ...ABBEY_ROOMS,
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
