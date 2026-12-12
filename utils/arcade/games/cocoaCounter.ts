// /utils/arcade/games/cocoaCounter.ts
//
// Cocoa Counter -- the Kind Robots Arcade's Tapper riff (conductor
// kr-arcade/t-009 game factory, batch 4). Thirsty robots shuffle up four long
// counters toward the cocoa urns. Pour a mug at an urn and it slides down that
// counter; the first shuffling robot it reaches catches it and is nudged back
// toward the door (out of the door, it leaves happy). A robot that is still
// thirsty drinks up, slides the empty mug back, and shuffles on.
//
// Three things cost a mug-bot (a life): a robot reaching the urns, a full mug
// sliding off the far end with nobody to catch it, and an empty mug sliding off
// the urn end because nobody was there to catch it. Some robots leave a tip on
// the counter; walk down the counter to pick it up. Serve every robot in the
// round to clear it; COCOA_CURVES ramp the crowd, its pace and its thirst.
//
// Up/down hop between counters (always to the urn end), left/right walk along
// one, A pours.
//
// Depth pass slice 1 (conductor kr-arcade/t-122), Orders and the Cozy core:
// every robot shows an order bubble. Tap A for plain cocoa, hold A for
// marshmallows, hold A and press B for a peppermint swirl; a wrong drink is
// politely handed back full and has to be caught. Right drinks, caught empties
// and tips fill the Cozy meter, and B on a full meter starts the Sing-along
// (everyone stops to sway for 5 s). Tips also pay into the Cafe Fund and can
// be snatched by a patron that steals them. Clean serves build the Rush combo
// (x1 to x5), an empty caught as a pour goes out is a Juggle, and 30k, 80k and
// 150k each bring an extra mug-bot. Venues, counter features, patrons and the
// Endless Shift ladder (something new every round, then rush steps that keep
// climbing past the old round-12 plateau) are data in ../cocoaCounter/.
//
// Depth pass slice 2 (conductor kr-arcade/t-123), the Cozy Cafe Tour's first
// two venues. With the cabinet's select screen, A picks the Tour (or continues
// one at the venue it was saved at) or the Endless Shift. The Snowdrop Cafe and
// the Seaside Smoothie Shack each run four shifts, a Rush Hour regular (the
// Snow Golem Regular, Captain Crab), a bonus round (Marshmallow Mix-up, Catch
// the Coconuts) and the Cafe Fund shop. The Shack's boardwalk counters have
// gaps that sink slow mugs; the roster adds the toddler-bot, the trio, the
// surfer-bot, the seagull-bot and the VIP. A no-spill shift wins the venue's
// golden mug, kept on this device with the tour's resume point.

import { createBonus } from '../cocoaCounter/bonus'
import { mulberry32 } from '../curve'
import {
  COCOA_BONUSES,
  COCOA_MEDALS,
  HANDOFF_POINTS,
  TIP_MEDAL,
  cocoaMedalMask,
  dailySpecial,
  medalKey,
} from '../cocoaCounter/modes'
import { emptyInput } from '../types'
import type { BonusRound } from '../cocoaCounter/bonus'
import { COCOA_MUSIC } from '../cocoaCounter/music'
import {
  POUR_TICKS,
  RUSH_AFTER,
  RUSH_HOUR,
  TOPPING_TICKS,
  TOUR_SHIFTS,
  comboMultiplier,
  extraMugBotsBetween,
  isJuggle,
  mugPace,
  mugLift,
  newPour,
  pickOrder,
  pickPatron,
  pourStep,
  readCocoaSave,
  shiftRules,
  sinksAt,
  sinksBefore,
  tourRules,
} from '../cocoaCounter/rules'
import type {
  CocoaSave,
  Pour,
  ShiftRules,
  TourSave,
} from '../cocoaCounter/rules'
import {
  BIG_SING_TICKS,
  BONUSES,
  BOSSES,
  COUNTER_FEATURES,
  COZY,
  DRINKS,
  ENDLESS_LADDER,
  EXTRA_MUG_BOTS,
  FAST_POUR_TICKS,
  HANDBACK_CATCH_POINTS,
  JUGGLE_POINTS,
  PATRONS,
  RUSH_COMBO,
  STICKY_PUSH,
  TOPPINGS,
  TOPPING_ORDER,
  UPGRADES,
  VENUES,
  MAIN_VENUES,
  rainbowUnlocked,
} from '../cocoaCounter/tables'
import type {
  BossId,
  BonusId,
  CounterDef,
  DrinkId,
  PatronId,
  Topping,
  UpgradeId,
  VenueDef,
  VenueId,
} from '../cocoaCounter/tables'
import { drawText } from '../font'
import type { MusicLoop } from '../sound'
import { drawPainted, paintedPlate } from '../paintedArt'
import { drawPaintedSprite } from '../paintedFit'
import {
  PAINTED_BACKDROPS,
  PAINTED_MUG_BOT,
  PAINTED_MUGS,
  PAINTED_PATRONS,
} from '../cocoaCounter/painted'
import {
  INK,
  RAMPS,
  Sparkles,
  backdropRng,
  bandedGradient,
  bevel,
  cachedLayer,
  drawRidge,
  drawSprite,
  drawStars,
  dropShadow,
  glow,
  hudPanel,
  mix,
  pixelSprite,
  rgba,
  ridge,
  shadedOrb,
  starField,
  vignette,
} from '../snes'
import type { PixelSprite, Ramp, SpriteDrawOptions } from '../snes'
import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  ArcadeGuidePage,
  InputFrame,
} from '../types'

const W = 320
const H = 240
const HUD_H = 26
const ROWS = 4
const ROW_GAP = 52
const FIRST_COUNTER = HUD_H + 40
const DOOR_X = 18
const TAP_X = 284
const WALK_SPEED = 1.6
const MUG_SPEED = 2.4
const PUSH_SPEED = 2.2
const LEAVE_SPEED = 1.1
const CATCH_RANGE = 7
const REACH_X = TAP_X - 14
const TIP_LIFE = 360
const START_LIVES = 3
/** Spills the mop-bot cleans up for free, per life. */
const MOPS = 2
const LOSE_TICKS = 110
const CLEAR_TICKS = 130
/** How long a robot handed the wrong drink stands shaking its head. */
const REFUSE_TICKS = 40
/** A handed-back mug comes home a little quicker than an empty. */
const HANDBACK_SPEED = 1.15

const DOOR_POINTS = 100
const EMPTY_POINTS = 100
const ROUND_BONUS = 500
/** The surfer-bot's wave speed. */
const SURF_SPEED = 2.4
/** A seagull's shadow glides for this long before it swoops. */
const GULL_TELL = 70
const GULL_SWOOP = 18
const GULL_RANGE = 16
/** Snowballs and the mug-bot they bonk. */
const SNOWBALL_SPEED = 2.2
const BONK_TICKS = 40
const TITLE_TICKS = 200
const SHOP_TICKS = 60 * 30

export { COCOA_CURVES } from '../cocoaCounter/rules'

type RobotState = 'walk' | 'pushed' | 'drink' | 'leave' | 'refuse' | 'melt'
/** A rush-hour regular's own state, carried on its robot. */
type BossPart = {
  kind: BossId
  /** The golem's halves in phase 2. */
  part: 'whole' | 'body' | 'head'
  hp: number
  /** Phase, from 0. */
  stage: number
  /** Ticks to the next wind-up (golem) or sidestep (crab). */
  cool: number
  /** Ticks left in the tell: the golem's raised arm, the crab's click-clack. */
  tell: number
  /** The crab: right drinks served on this row since he last moved. */
  onRow: number
  /** The crab: the row he is about to step to. */
  toRow: number
}
type Robot = {
  row: number
  x: number
  state: RobotState
  timer: number
  phase: number
  color: string
  thirsty: boolean
  patron: PatronId
  /** What its bubble asks for. */
  order: Topping
  stealsTips: boolean
  /** Mugs it will still come back for. */
  refills: number
  /** Where a surfer's wave stops (null once it is shuffling). */
  surfTo: number | null
  boss: BossPart | null
  special?: number
  split?: boolean
  beam?: number
  servedBy?: 0 | 1
}
/** A sliding mug: full ones slide to the door, empties and handed-back ones to the urn. */
type Mug = {
  row: number
  x: number
  full: boolean
  topping: Topping
  /** A full mug handed back because it was the wrong drink. */
  back: boolean
  /** Where it left the urn (a boardwalk counter slows it with distance). */
  from: number
  turned?: boolean
  owner?: 0 | 1
}
/** A seagull-bot: its shadow crosses a counter, then it swoops on anything sliding there. */
type Gull = {
  row: number
  x: number
  target: number
  timer: number
  state: 'glide' | 'swoop' | 'away'
  carrying: boolean
  y: number
}
type Snowball = { row: number; x: number }
type Stage =
  | 'menu'
  | 'title'
  | 'play'
  | 'bonus'
  | 'shop'
  | 'tourEnd'
  | 'bonusMenu'
  | 'medals'
  | 'modeEnd'
type MenuItem =
  | 'continue'
  | 'tour'
  | 'endless'
  | 'double'
  | 'daily'
  | 'bonusBar'
  | 'medals'
  | 'battle'
type Seat = {
  row: number
  x: number
  walkFrom: number
  pouring: Pour | null
  prevUp: boolean
  prevDown: boolean
  bonked: number
  lastPourTick: number
  lastCatchTick: number
}
const secondSeat = (): Seat => ({
  row: 2,
  x: TAP_X,
  walkFrom: TAP_X,
  pouring: null,
  prevUp: false,
  prevDown: false,
  bonked: 0,
  lastPourTick: -999,
  lastCatchTick: -999,
})
type Tip = {
  row: number
  x: number
  life: number
  points: number
  coins: number
}
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}
type Floater = { x: number; y: number; text: string; life: number }

const ROBOT_COLORS = ['#38bdf8', '#f472b6', '#a3e635', '#facc15', '#c084fc']

const rowY = (row: number) => FIRST_COUNTER + row * ROW_GAP

// --- 16-bit art (utils/arcade/snes.ts) -------------------------------------------

const blendRamp = (a: Ramp, b: Ramp, t: number): Ramp => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
  mix(a[3], b[3], t),
  mix(a[4], b[4], t),
]

/** Warm honey wood for the counter tops and window frames. */
const WOOD = blendRamp(RAMPS.earth, RAMPS.rust, 0.3)
/** Darker stained wood for the counter fronts, wainscot and ceiling beam. */
const WOOD_DARK = blendRamp(RAMPS.earth, RAMPS.night, 0.35)
/** Plum-and-burgundy wallpaper. */
const WALL = ['#20081a', '#3a0f26', '#561a32', '#7a2a3e', '#a8475a'] as const
const SNOW = mix(RAMPS.steel[3], RAMPS.purple[3], 0.35)

/** Where the back wall opens onto the snowy night: three windows a counter, plus the door. */
const WIN_W = 28
const WIN_H = 17
const WIN_TOP = -35
const WINDOWS_X = [34, 122, 210] as const
const DOOR_W = 12
const DOOR_TOP = -30
const OPENINGS = [
  { x: 0, w: DOOR_W },
  ...WINDOWS_X.map((x) => ({ x, w: WIN_W })),
]
/** Lamps and shelves fill the wall between the windows. */
const GAPS = [93, 181, 269] as const
const URN_X = TAP_X + 22

const inOpening = (x: number) => OPENINGS.some((o) => x >= o.x && x < o.x + o.w)

const ROW_STARS = Array.from({ length: ROWS }, (_, r) =>
  starField(80 + r, 70, W, 14)
    .filter((s) => inOpening(s.x))
    .map((s) => ({ ...s, y: s.y + rowY(r) + WIN_TOP })),
)

const FLAKES = (() => {
  const rand = backdropRng(57)
  return Array.from({ length: 30 }, () => {
    const o = OPENINGS[Math.floor(rand() * OPENINGS.length)]!
    return {
      x: o.x + 1 + rand() * (o.w - 2),
      y: rand() * 48,
      speed: 0.12 + rand() * 0.2,
      sway: rand() * Math.PI * 2,
      near: rand() < 0.35,
    }
  })
})()

const robotHead = (happy: boolean) => [
  '.......a......',
  '.......a......',
  '...hLLLLLLB...',
  '..hLBBBBBBBBs.',
  '..LkkkkkkkkBs.',
  '..LkkkEkkEkBs.',
  happy ? '..LkkEkEEkEBs.' : '..LkkkEkkEkBs.',
  '..LkkkkkkkkBs.',
  '..BBBBBBBBBss.',
  '...sssssssss..',
]
const TORSO_DOWN = [
  '......TT......',
  '...hBBBBBBBs..',
  '..thLccccBBst.',
  '..thLcGGcBBst.',
  '..thLccccBBst.',
  '..TsBBBBBBBsT.',
  '...ddddddddd..',
]
const TORSO_HOLD = [
  '......TT......',
  '...hBBBBBBBs..',
  '..thLccccBBst.',
  '..thLcGGcBBsTT',
  '..thLccccBBs..',
  '..TsBBBBBBBs..',
  '...ddddddddd..',
]
const TORSO_UP = [
  '......TT...tT.',
  '...hBBBBBBBst.',
  '..thLccccBBs..',
  '..thLcGGcBBs..',
  '..thLccccBBs..',
  '..TsBBBBBBBs..',
  '...ddddddddd..',
]
const LEGS_STAND = ['....tt...tt...', '....tt...tt...', '...uuu...uuu..']
const LEGS_STRIDE = ['....tt...tt...', '...tt.....tt..', '..uuu.....uuu.']

/** The toddler-bot: the same robot, a size smaller. */
const TODDLER_HEAD = [
  '.....a.....',
  '..hLLLLB...',
  '.hLkkkkkBs.',
  '.LkEkkEkBs.',
  '.LkkkkkkBs.',
  '..BBBBBBs..',
]
const TODDLER_BODY = ['..hBBBBs...', '.thLccBst..', '..TBBBBsT..']
const TODDLER_LEGS = [
  ['...t..t....', '..uu..uu...'],
  ['..t....t...', '.uu....uu..'],
] as const

type RobotLook = {
  walk: readonly [PixelSprite, PixelSprite]
  happy: readonly [PixelSprite, PixelSprite]
  hold: PixelSprite
  drink: PixelSprite
  small: readonly [PixelSprite, PixelSprite]
}

/** The thirsty robots, one shaded look per colour, drawn facing the urns. */
function robotLook(ramp: Ramp): RobotLook {
  const palette = {
    a: RAMPS.steel[3],
    h: ramp[4],
    L: ramp[3],
    B: ramp[2],
    s: ramp[1],
    d: ramp[0],
    k: RAMPS.night[1],
    E: RAMPS.teal[3],
    c: RAMPS.cream[3],
    G: RAMPS.gold[3],
    t: RAMPS.steel[2],
    T: RAMPS.steel[3],
    u: RAMPS.steel[1],
  }
  const make = (happy: boolean, torso: string[], legs: string[]) =>
    pixelSprite([...robotHead(happy), ...torso, ...legs], palette)
  return {
    walk: [
      make(false, TORSO_DOWN, LEGS_STAND),
      make(false, TORSO_DOWN, LEGS_STRIDE),
    ],
    happy: [
      make(true, TORSO_DOWN, LEGS_STAND),
      make(true, TORSO_DOWN, LEGS_STRIDE),
    ],
    hold: make(false, TORSO_HOLD, LEGS_STAND),
    drink: make(true, TORSO_UP, LEGS_STAND),
    small: [
      pixelSprite(
        [...TODDLER_HEAD, ...TODDLER_BODY, ...TODDLER_LEGS[0]],
        palette,
      ),
      pixelSprite(
        [...TODDLER_HEAD, ...TODDLER_BODY, ...TODDLER_LEGS[1]],
        palette,
      ),
    ],
  }
}

const ROBOT_RAMPS: readonly Ramp[] = [
  RAMPS.sky,
  RAMPS.pink,
  RAMPS.leaf,
  RAMPS.gold,
  RAMPS.purple,
]
const ROBOT_LOOKS = new Map(
  ROBOT_COLORS.map((colour, i) => [colour, robotLook(ROBOT_RAMPS[i]!)]),
)

const SERVER_TOP = [
  '....hTTTt....',
  '...hTTTTTtS..',
  '...TkkkkkkS..',
  '...TkkEkkES..',
  '...TkkkkkkS..',
  '...tTTTTTSS..',
  '....tRrRt....',
  '...hTTTTTTt..',
]
const SERVER_ARMS_DOWN = [
  '..ThAAAAAAtT.',
  '..TAAaaAAAtT.',
  '..tAAAAAAAst.',
  '..HAAAAAAAsH.',
]
const SERVER_ARMS_POUR = [
  '..ThAAAAAAtT.',
  '..TAAaaAAAtTH',
  '..tAAAAAAAs..',
  '..HAAAAAAAs..',
]
const SERVER_HEM = ['...aaaaaaas..']
const SERVER_LEGS_STAND = ['....uu..uu...', '....uu..uu...', '...TTu..TTu..']
const SERVER_LEGS_STEP = ['....uu..uu...', '...uu....uu..', '..TTu....TTu.']
const SERVER_PALETTE = {
  h: RAMPS.steel[4],
  T: RAMPS.steel[3],
  t: RAMPS.steel[2],
  S: RAMPS.steel[1],
  k: RAMPS.night[2],
  E: RAMPS.teal[3],
  R: RAMPS.ember[2],
  r: RAMPS.ember[1],
  A: RAMPS.rust[3],
  a: RAMPS.rust[2],
  s: RAMPS.rust[1],
  H: RAMPS.cream[3],
  u: RAMPS.steel[1],
}
const server = (arms: string[], legs: string[]) =>
  pixelSprite([...SERVER_TOP, ...arms, ...SERVER_HEM, ...legs], SERVER_PALETTE)
/** The mug-bot behind the counters, facing right (flipped to face the door). */
const SERVER_SPRITES = {
  stand: server(SERVER_ARMS_DOWN, SERVER_LEGS_STAND),
  step: server(SERVER_ARMS_DOWN, SERVER_LEGS_STEP),
  pour: server(SERVER_ARMS_POUR, SERVER_LEGS_STAND),
}

const MUG_PALETTE = {
  c: RAMPS.earth[1],
  C: RAMPS.earth[2],
  F: '#ffffff',
  e: RAMPS.cream[0],
  h: '#ffffff',
  W: RAMPS.cream[3],
  w: RAMPS.cream[2],
  s: RAMPS.cream[1],
  R: RAMPS.ember[2],
  r: RAMPS.ember[1],
  H: RAMPS.cream[2],
  M: RAMPS.teal[3],
  m: RAMPS.teal[2],
  P: RAMPS.pink[4],
  p: RAMPS.pink[3],
}
const MUG_BODY = ['hWWWws..', 'hRRRrsHH', 'hWWWws.H', 'hWWWwsHH', '.ssss...']
const FULL_MUG = pixelSprite(['cCFFCc..', ...MUG_BODY], MUG_PALETTE)
const EMPTY_MUG = pixelSprite(['seeees..', ...MUG_BODY], MUG_PALETTE)
/** Marshmallows heaped over the rim. */
const MARSH_MUG = pixelSprite(
  ['.hP.hp..', 'hPPhPPp.', 'cPpCPpc.', ...MUG_BODY],
  MUG_PALETTE,
)
/** A peppermint swirl: mint and white twisted up out of the cocoa. */
const SWIRL_MUG = pixelSprite(
  ['..hM....', '.MhmM...', 'cMhMmhc.', ...MUG_BODY],
  MUG_PALETTE,
)
const GLASS_PALETTE = {
  h: '#ffffff',
  g: mix(RAMPS.sky[4], RAMPS.cream[4], 0.5),
  s: RAMPS.sky[2],
  t: RAMPS.pink[3],
  T: '#ffffff',
  B: RAMPS.purple[3],
  b: RAMPS.purple[2],
  P: RAMPS.pink[3],
  O: RAMPS.gold[3],
  o: RAMPS.ember[3],
  Y: RAMPS.gold[4],
  L: RAMPS.leaf[3],
}
/** Smoothies come in tall glasses with a striped straw. */
const BERRY_GLASS = pixelSprite(
  ['....tT.', '...tT..', 'gBPBPBs', 'gBbBbBs', 'gBBbBBs', 'gbBBBbs', '.sssss.'],
  GLASS_PALETTE,
)
const MANGO_GLASS = pixelSprite(
  ['....tT.', '..LtT..', 'gYOYOYs', 'gOoOoOs', 'gOOoOOs', 'goOOOos', '.sssss.'],
  GLASS_PALETTE,
)
const DRINK_SPRITES: Record<DrinkId, PixelSprite> = {
  cocoa: FULL_MUG,
  marshmallow: MARSH_MUG,
  peppermint: SWIRL_MUG,
  berry: BERRY_GLASS,
  mango: MANGO_GLASS,
  milk: pixelSprite(['cCFFCc..', ...MUG_BODY], {
    ...MUG_PALETTE,
    R: '#dbeafe',
    r: '#93c5fd',
  }),
  stardust: pixelSprite(['cCFFCc..', ...MUG_BODY], {
    ...MUG_PALETTE,
    R: '#c084fc',
    r: '#7e22ce',
  }),
  tea: pixelSprite(['cCFFCc..', ...MUG_BODY], {
    ...MUG_PALETTE,
    R: '#84cc16',
    r: '#4d7c0f',
  }),
}
/** A mug: painted cocoa, marshmallow cocoa or empty mug (kr-arcade t-192), else its pixel sprite. */
function drawMug(
  g: CanvasRenderingContext2D,
  sprite: PixelSprite,
  x: number,
  y: number,
  options: SpriteDrawOptions,
) {
  const painted =
    sprite === FULL_MUG
      ? PAINTED_MUGS.cocoa
      : sprite === MARSH_MUG
        ? PAINTED_MUGS.marshmallow
        : sprite === EMPTY_MUG
          ? PAINTED_MUGS.empty
          : null
  // The painted mugs face right with the handle on the left, as the pixel mugs do.
  if (painted) drawPaintedSprite(g, painted, sprite, x, y, options)
  else drawSprite(g, sprite, x, y, options)
}

const EMPTY_GLASS = pixelSprite(
  ['....tT.', '...tT..', 'g.....s', 'g.....s', 'gb...bs', 'gbbbbbs', '.sssss.'],
  GLASS_PALETTE,
)

/** A gold crown for a VIP. */
const CROWN_SPRITE = pixelSprite(
  ['h.G.G', 'GGGGG', 'gGgGg'],
  { h: '#ffffff', G: RAMPS.gold[3], g: RAMPS.gold[2] },
  { outline: RAMPS.night[0] },
)
const BOARD_SPRITE = pixelSprite(
  ['.hTTTTTTTTTt..', 'hTRRTTTTTRRTTt', '.tttttttttttt.'],
  { h: '#ffffff', T: RAMPS.teal[3], t: RAMPS.teal[1], R: RAMPS.ember[2] },
  { outline: RAMPS.night[0] },
)
const GULL_SPRITES = [
  pixelSprite(
    ['h.......h', 'WW.....WW', '.WWkWWkW.', '..WWWWO..', '...www...'],
    {
      h: RAMPS.steel[2],
      W: '#ffffff',
      w: RAMPS.steel[3],
      k: RAMPS.night[1],
      O: RAMPS.gold[3],
    },
    { outline: RAMPS.night[0] },
  ),
  pixelSprite(
    ['.........', '.........', 'WWWkWWkWW', 'h.WWWWO.h', '...www...'],
    {
      h: RAMPS.steel[2],
      W: '#ffffff',
      w: RAMPS.steel[3],
      k: RAMPS.night[1],
      O: RAMPS.gold[3],
    },
    { outline: RAMPS.night[0] },
  ),
] as const

/** A music note for the Sing-along. */
const NOTE_SPRITE = pixelSprite(
  ['...hH', '...hH', '...h.', '...h.', '.hhh.', 'hHHh.', '.hh..'],
  { h: RAMPS.gold[3], H: RAMPS.gold[4] },
  { outline: RAMPS.night[0] },
)

const URN_SPRITE = pixelSprite(
  [
    '.......TT.....',
    '......HTTt....',
    '....HTTTTTTt..',
    '...SSSSSSSSSS.',
    '...THTTttSSu..',
    '...CyCcccddD..',
    '...CyCgGgddD..',
    '...CyCgggddD..',
    '...CyCgggddD..',
    '...CyCgggddD..',
    '...THTTttSSu..',
    'TTTCyCcccddD..',
    'u..CyCcccddD..',
    '...CyCcccddD..',
    '...CyCcccddD..',
    '...CyCcccddD..',
    '...THTTttSSu..',
    '..SSSSSSSSSSS.',
    '...u.......u..',
    '...u.......u..',
  ],
  {
    T: RAMPS.steel[3],
    H: RAMPS.steel[4],
    t: RAMPS.steel[2],
    S: RAMPS.steel[1],
    u: RAMPS.steel[0],
    C: RAMPS.rust[3],
    y: RAMPS.rust[4],
    c: RAMPS.rust[2],
    d: RAMPS.rust[1],
    D: RAMPS.rust[0],
    g: RAMPS.earth[1],
    G: RAMPS.cream[3],
  },
)

const LAMP_SPRITE = pixelSprite(
  ['...hGg...', '..hGGGgd.', '.hGGGGGgd', 'dddyYyddd'],
  {
    h: RAMPS.gold[4],
    G: RAMPS.gold[3],
    g: RAMPS.gold[2],
    d: RAMPS.gold[1],
    y: RAMPS.gold[4],
    Y: '#ffffff',
  },
)

const JAR_SPRITE = pixelSprite(
  ['..tTt..', '.tTTTt.', 'hWWWWWs', 'hWoOoWs', 'hWOoOWs', 'hWWWWWs', '.sssss.'],
  {
    t: RAMPS.pink[2],
    T: RAMPS.pink[3],
    h: '#ffffff',
    W: mix(RAMPS.sky[4], RAMPS.sky[3], 0.4),
    s: RAMPS.sky[2],
    o: RAMPS.gold[2],
    O: RAMPS.gold[3],
  },
)

const CUPS_SPRITE = pixelSprite(
  ['.TTTT.', 'hTTTtd', '.tttt.', '.PPPP.', 'hPPPpq', 'hPPPpq', '.qqqq.'],
  {
    T: RAMPS.teal[3],
    t: RAMPS.teal[2],
    d: RAMPS.teal[1],
    h: '#ffffff',
    P: RAMPS.pink[3],
    p: RAMPS.pink[2],
    q: RAMPS.pink[1],
  },
)

const PLANT_SPRITE = pixelSprite(
  ['.L.L.L.', 'LlLlLlL', '.lldll.', '..ddd..', '.RRRRr.', '.rrrrq.', '..rrq..'],
  {
    L: RAMPS.leaf[3],
    l: RAMPS.leaf[2],
    d: RAMPS.leaf[1],
    R: RAMPS.rust[3],
    r: RAMPS.rust[2],
    q: RAMPS.rust[1],
  },
)
const SHELF_ITEMS = [JAR_SPRITE, CUPS_SPRITE, PLANT_SPRITE] as const

const PINE_SPRITE = pixelSprite(
  [
    '...w...',
    '..wLd..',
    '..LLd..',
    '.wLLLd.',
    '.LLLdd.',
    'wwLLLdd',
    'LLLLddd',
    '...t...',
  ],
  { w: '#ffffff', L: RAMPS.leaf[1], d: RAMPS.leaf[0], t: RAMPS.earth[1] },
  { outline: RAMPS.night[0] },
)

const HEART_SPRITE = pixelSprite(['hP.PP', 'PPPPp', '.PPp.', '..p..'], {
  h: '#ffffff',
  P: RAMPS.pink[2],
  p: RAMPS.pink[1],
})

/** A golden mug, one per venue for a no-spill shift. */
const GOLD_MUG = pixelSprite(
  ['cCFFCc..', 'hGGGgs..', 'hYYYgsGG', 'hGGGgs.G', 'hGGGgsGG', '.ssss...'],
  {
    c: RAMPS.earth[1],
    C: RAMPS.earth[2],
    F: '#ffffff',
    h: '#ffffff',
    G: RAMPS.gold[3],
    g: RAMPS.gold[2],
    Y: RAMPS.gold[4],
    s: RAMPS.gold[1],
  },
)

/** The Seaside Smoothie Shack's blender, where the Snowdrop Cafe has its urn. */
const BLENDER_SPRITE = pixelSprite(
  [
    '....hTTTt.....',
    '....TTTTt.....',
    '...gwwwwws....',
    '...gBBwOOs....',
    '...gBBBOOs....',
    '...gBBOOOs....',
    '...gBBBOOs....',
    '...gBOOOOs....',
    '...gwwwwws....',
    '....sssss.....',
    '...RRRRRRRr...',
    '...RhRRRRRr...',
    'TTTRRRkRRRr...',
    'u..RRRRRRRr...',
    '...RRRRRRRr...',
    '...rrrrrrrr...',
    '..SSSSSSSSSS..',
    '...u......u...',
    '...u......u...',
    '...u......u...',
  ],
  {
    h: '#ffffff',
    T: RAMPS.steel[3],
    t: RAMPS.steel[2],
    S: RAMPS.steel[1],
    u: RAMPS.steel[0],
    g: mix(RAMPS.sky[4], RAMPS.cream[4], 0.5),
    w: RAMPS.sky[3],
    s: RAMPS.sky[2],
    B: RAMPS.purple[3],
    O: RAMPS.gold[3],
    R: RAMPS.teal[3],
    r: RAMPS.teal[1],
    k: RAMPS.night[1],
  },
)

const SHELL_SPRITE = pixelSprite(
  ['..hP...', '.hPpP..', 'hPpPpP.', 'PpPpPpq', '.qqqqq.'],
  { h: '#ffffff', P: RAMPS.pink[3], p: RAMPS.pink[2], q: RAMPS.pink[1] },
)
const PINEAPPLE_SPRITE = pixelSprite(
  ['.L.L.', '..L..', '.OoO.', 'OoOoO', 'oOoOo', '.OoO.'],
  { L: RAMPS.leaf[3], O: RAMPS.gold[3], o: RAMPS.gold[2] },
)
const STARFISH_SPRITE = pixelSprite(
  ['...O...', '..OOO..', 'OOOoOOO', '.OOOOO.', '.O...O.'],
  { O: RAMPS.ember[3], o: RAMPS.gold[4] },
)

/** How a venue's room is painted: wallpaper, wood, the menu board, shelf things and the urn. */
type Skin = {
  wall: readonly [string, string, string, string, string]
  wood: Ramp
  woodDark: Ramp
  board: string
  shelf: readonly PixelSprite[]
  urn: PixelSprite
}

const SKINS: Record<VenueId, Skin> = {
  snowdrop: {
    wall: WALL,
    wood: WOOD,
    woodDark: WOOD_DARK,
    board: 'COCOA',
    shelf: SHELF_ITEMS,
    urn: URN_SPRITE,
  },
  seaside: {
    wall: ['#0e3b4a', '#13586b', '#1d7a8c', '#3aa3b0', '#8fd3d6'],
    wood: blendRamp(RAMPS.cream, RAMPS.earth, 0.35),
    woodDark: blendRamp(RAMPS.earth, RAMPS.cream, 0.25),
    board: 'JUICE',
    shelf: [SHELL_SPRITE, PINEAPPLE_SPRITE, STARFISH_SPRITE],
    urn: BLENDER_SPRITE,
  },
  moonbase: {
    wall: ['#101430', '#1c2650', '#34417e', '#4c60a0', '#7c90d4'],
    wood: RAMPS.steel,
    woodDark: RAMPS.night,
    board: 'MILK',
    shelf: [STARFISH_SPRITE, JAR_SPRITE, CUPS_SPRITE],
    urn: BLENDER_SPRITE,
  },
  campfire: {
    wall: ['#151f18', '#273c21', '#4d502c', '#8a6837', '#bb8b49'],
    wood: RAMPS.earth,
    woodDark: RAMPS.rust,
    board: 'SMORES',
    shelf: [PLANT_SPRITE, JAR_SPRITE, CUPS_SPRITE],
    urn: URN_SPRITE,
  },
  rainbow: {
    wall: ['#25113f', '#3f2867', '#7250ad', '#a96bba', '#ef9ed2'],
    wood: blendRamp(RAMPS.purple, RAMPS.teal, 0.45),
    woodDark: RAMPS.night,
    board: 'RAINBOW',
    shelf: [STARFISH_SPRITE, PINEAPPLE_SPRITE, PLANT_SPRITE],
    urn: BLENDER_SPRITE,
  },
  clocktower: {
    wall: ['#24182a', '#412635', '#684035', '#9e6a48', '#d8a36d'],
    wood: RAMPS.earth,
    woodDark: RAMPS.rust,
    board: 'TEA',
    shelf: [JAR_SPRITE, CUPS_SPRITE, PLANT_SPRITE],
    urn: URN_SPRITE,
  },
}

class CocoaCounter implements ArcadeGameInstance {
  score = 0
  level = 1
  lives = START_LIVES
  over = false

  private rng: () => number
  private sound: ArcadeGameOptions['sound']
  private demo: boolean
  private hiScore: number

  private tick = 0
  private row = 0
  private x = TAP_X
  /** The mug filling at the urn, if any. */
  private pouring: Pour | null = null
  private prevUp = false
  private prevDown = false
  private robots: Robot[] = []
  private mugs: Mug[] = []
  private tips: Tip[] = []
  private gulls: Gull[] = []
  private snowballs: Snowball[] = []
  private beamUrn: { row: number; ticks: number } | null = null
  private mops = MOPS
  /** The first robot after a start or a lost mug heads for your counter. */
  private greet = true
  private toSpawn = 0
  private spawnTimer = 40
  private lose = 0
  private clear = 0
  private rules: ShiftRules = shiftRules(1)
  /** The Cozy meter, 0..COZY.max. */
  private cozy = 0
  /** Ticks left in the Sing-along. */
  private singing = 0
  /** Clean serves since the last miss (the Rush combo). */
  private streak = 0
  /** Tips banked for the Cafe Fund. */
  private fund = 0
  /** No wrong drink and no spill yet this round. */
  private cleanRound = true
  /** No spill and no lost mug yet this shift (the venue's golden mug). */
  private shiftClean = true
  private lastPourTick = -999
  private lastCatchTick = -999
  /** Ticks the mug-bot is still seeing stars after a snowball. */
  private bonked = 0
  /** What the attract pilot is pouring, so it holds A (and presses B) for the right order. */
  private pilotOrder: Topping = 'plain'

  // The Cozy Cafe Tour.
  private mode: 'endless' | 'tour' | 'daily' | 'battle' | 'bonusBar' = 'endless'
  private seats = 1
  private partner = secondSeat()
  private activeSeat: 0 | 1 = 0
  private happy: [number, number] = [0, 0]
  private collectedTips: [number, number] = [0, 0]
  private handoffs = 0
  private shiftTips = 0
  private shiftFailed = false
  private medals: Record<string, number> = {}
  private bonusUnlocked = new Set<BonusId>()
  private bonusPlayed = new Set<BonusId>()
  private earnedHandoff = false
  private daily = dailySpecial()
  private dailyBest: CocoaSave['dailyBest']
  private extraCursor = 0
  private resultTitle = ''
  private resultLine = ''
  private stage: Stage = 'play'
  private stageTicks = 0
  private venueIndex = 0
  private doubleShift = false
  private completed = false
  private trueEnding = false
  private rainbowPending = false
  private shift = 1
  private upgrades = new Set<UpgradeId>()
  private golden = new Set<VenueId>()
  private bonus: BonusRound | null = null
  private menu: { items: MenuItem[]; cursor: number } | null = null
  private shopCursor = 0
  /** Where this venue began, to continue from. */
  private checkpoint: TourSave | null = null
  private stored: CocoaSave | null
  private saveData: CocoaSave | null

  private particles: Particle[] = []
  private floaters: Floater[] = []
  private banner: {
    text: string
    sub?: string
    note?: string
    ticks: number
  } | null = null
  // Cosmetic sparkles roll their own dice, so the game's seeded rng is untouched.
  private fx = new Sparkles()
  private fxRng = backdropRng(61)
  /** Where the mug-bot stood before this tick's move, so it can face and walk its heading. */
  private walkFrom = TAP_X

  constructor(options: ArcadeGameOptions) {
    this.rng = options.rng
    this.sound = options.sound
    this.demo = options.demo
    this.hiScore = options.hiScore
    this.seats = !options.demo && (options.players ?? 1) >= 2 ? 2 : 1
    this.stored = this.demo ? null : readCocoaSave(options.resume)
    this.saveData = this.stored
    if (this.stored) {
      this.golden = new Set(this.stored.golden)
      this.completed = this.stored.completed === true
      this.trueEnding = this.stored.trueEnding === true
      this.medals = { ...this.stored.medals }
      this.bonusUnlocked = new Set(this.stored.bonusUnlocked)
      this.bonusPlayed = new Set(this.stored.bonusPlayed)
      this.earnedHandoff = this.stored.handoff === true
      this.dailyBest = this.stored.dailyBest
      // Older saves prove that the preceding cafes' bonuses were reached.
      const passed = this.completed
        ? MAIN_VENUES.length
        : (this.stored.tour?.venue ?? 0)
      for (const venue of MAIN_VENUES.slice(0, passed))
        this.bonusUnlocked.add(venue.bonus)
    }
    this.startRound(1)
    if (options.selectScreen && !this.demo) this.openMenu()
  }

  /** What to keep on this device: golden mugs, and the tour's venue to continue from. */
  get save(): CocoaSave | null | undefined {
    return this.demo ? undefined : this.saveData
  }

  get mastered(): readonly string[] {
    if (this.demo) return []
    const values = Object.values(this.medals)
    return [
      ...(values.some((v) => v & COCOA_MEDALS.noSpill) ? ['first-clean'] : []),
      ...(values.some((v) => v & COCOA_MEDALS.fullHouse) ? ['full-house'] : []),
      ...(values.some((v) => v & COCOA_MEDALS.bigTipper) ? ['big-tipper'] : []),
      ...(this.earnedHandoff ? ['handoff'] : []),
      ...(this.dailyBest ? ['daily-clear'] : []),
      ...(this.bonusPlayed.size === COCOA_BONUSES.length ? ['bonus-bar'] : []),
      ...(this.trueEnding ? ['rainbow-tour'] : []),
      ...(values.length === 24 && values.every((v) => v === 7)
        ? ['medal-master']
        : []),
    ]
  }

  private seatState(): Seat {
    return {
      row: this.row,
      x: this.x,
      walkFrom: this.walkFrom,
      pouring: this.pouring,
      prevUp: this.prevUp,
      prevDown: this.prevDown,
      bonked: this.bonked,
      lastPourTick: this.lastPourTick,
      lastCatchTick: this.lastCatchTick,
    }
  }
  // Swap only per-seat state; both baristas use the same rules and shared floor.
  private withPartner(fn: () => void) {
    const first = this.seatState()
    Object.assign(this, this.partner)
    this.activeSeat = 1
    try {
      fn()
    } finally {
      this.partner = this.seatState()
      Object.assign(this, first)
      this.activeSeat = 0
    }
  }
  setPlayers(count: number) {
    const next = count >= 2 ? 2 : 1
    if (next !== this.seats) this.partner = secondSeat()
    this.seats = next
    if (this.stage === 'menu') this.openMenu()
    if (this.mode === 'battle' && next === 1 && this.stage === 'play')
      this.finishMode('BATTLE ENDED', 'SECOND BARISTA LEFT')
  }
  private seatAt(row: number, x: number): 0 | 1 | null {
    if (row === this.row && Math.abs(x - this.x) <= CATCH_RANGE) return 0
    if (
      this.seats === 2 &&
      row === this.partner.row &&
      Math.abs(x - this.partner.x) <= CATCH_RANGE
    )
      return 1
    return null
  }

  get scoreBoard(): string | null {
    return this.mode === 'battle' ||
      this.mode === 'bonusBar' ||
      this.mode === 'daily'
      ? null
      : 'cocoa-counter'
  }

  get music(): MusicLoop | null {
    if (
      this.demo ||
      this.over ||
      this.stage === 'menu' ||
      this.stage === 'bonusMenu' ||
      this.stage === 'medals'
    )
      return null
    if (this.stage === 'bonus') return COCOA_MUSIC.bonus
    if (this.mode === 'tour' && this.shift === RUSH_HOUR)
      return COCOA_MUSIC.rush
    return COCOA_MUSIC.venues[this.venue.id]
  }

  private get venue(): VenueDef {
    return this.rules.venue
  }

  private get clockSpeed(): number {
    return this.robots.some(
      (r) => r.boss?.kind === 'clock' && r.state !== 'leave',
    )
      ? this.tick % 360 < 180
        ? 1.2
        : 0.8
      : 1
  }

  private get beltsReversed(): boolean {
    return (
      this.robots.some(
        (r) =>
          r.boss?.kind === 'clock' && r.boss.stage >= 1 && r.state !== 'leave',
      ) && Math.floor(this.tick / 360) % 2 === 1
    )
  }

  private get maxMops(): number {
    return this.upgrades.has('mop') ? MOPS + 1 : MOPS
  }

  private get singTicks(): number {
    return this.upgrades.has('cozy') ? BIG_SING_TICKS : COZY.singTicks
  }

  private drinkFor(topping: Topping, row = this.row): DrinkId {
    if (this.venue.id === 'rainbow') {
      const menus: ReadonlyArray<Record<Topping, DrinkId>> = [
        { plain: 'berry', marshmallow: 'mango', swirl: 'peppermint' },
        { plain: 'milk', marshmallow: 'stardust', swirl: 'peppermint' },
        { plain: 'tea', marshmallow: 'cocoa', swirl: 'peppermint' },
        { plain: 'cocoa', marshmallow: 'marshmallow', swirl: 'peppermint' },
      ]
      return menus[row]![topping]
    }
    return (
      this.venue.menu[topping] ??
      (topping === 'plain'
        ? 'cocoa'
        : topping === 'marshmallow'
          ? 'marshmallow'
          : 'peppermint')
    )
  }

  // --- modes, the tour and the save ---------------------------------------------------------

  private openMenu() {
    this.stage = 'menu'
    const items: MenuItem[] = this.stored?.tour
      ? ['continue', 'tour', 'endless']
      : ['tour', 'endless']
    if (this.completed) items.push('double')
    items.push('daily', 'bonusBar', 'medals')
    if (this.seats === 2) items.push('battle')
    this.menu = { items, cursor: 0 }
    this.banner = null
  }

  private updateMenu(input: InputFrame) {
    const m = this.menu!
    const n = m.items.length
    if (input.pressed.up) m.cursor = (m.cursor + n - 1) % n
    if (input.pressed.down) m.cursor = (m.cursor + 1) % n
    if (input.pressed.up || input.pressed.down) this.sound.play('blip')
    if (!input.pressed.a && !input.pressed.start) return
    const pick = m.items[m.cursor]!
    this.menu = null
    this.sound.play('start')
    if (pick === 'daily') return this.startDaily()
    if (pick === 'battle') return this.startBattle()
    if (pick === 'bonusBar' || pick === 'medals') {
      this.stage = pick === 'bonusBar' ? 'bonusMenu' : 'medals'
      this.extraCursor = 0
      return
    }
    if (pick === 'endless') {
      this.mode = 'endless'
      this.stage = 'play'
      this.startRound(1)
    } else
      this.beginTour(
        pick === 'continue' ? this.stored!.tour : null,
        pick === 'double',
      )
  }

  private startDaily() {
    this.mode = 'daily'
    this.doubleShift = false
    this.rng = mulberry32(this.daily.seed)
    this.venueIndex = this.daily.venue
    this.startShift(this.daily.shift)
    this.banner = {
      text: 'DAILY SPECIAL',
      sub: this.daily.day,
      note: this.venue.name,
      ticks: 150,
    }
  }
  private startBattle() {
    this.mode = 'battle'
    this.doubleShift = false
    this.happy = [0, 0]
    this.collectedTips = [0, 0]
    this.venueIndex = 0
    this.startShift(2)
    this.rules.robots = 20
    this.toSpawn = 20
    this.banner = {
      text: 'BARISTA BATTLE',
      sub: 'MOST HAPPY PATRONS WINS',
      note: 'TIP COINS BREAK TIES',
      ticks: 150,
    }
  }
  private finishMode(title: string, line: string) {
    this.resultTitle = title
    this.resultLine = line
    this.stage = 'modeEnd'
    this.stageTicks = 300
    this.banner = null
  }
  private battleResult() {
    const diff =
      this.happy[0] - this.happy[1] ||
      this.collectedTips[0] - this.collectedTips[1]
    this.finishMode(
      diff === 0 ? 'DRAW!' : diff > 0 ? 'TEAL WINS!' : 'PINK WINS!',
      'HAPPY PATRONS ' + this.happy[0] + ' : ' + this.happy[1],
    )
  }
  private updateExtraMenu(input: InputFrame) {
    if (input.pressed.b) return this.openMenu()
    const size = this.stage === 'medals' ? VENUES.length : COCOA_BONUSES.length
    if (input.pressed.up || input.pressed.left)
      this.extraCursor = (this.extraCursor + size - 1) % size
    if (input.pressed.down || input.pressed.right)
      this.extraCursor = (this.extraCursor + 1) % size
    if (this.stage === 'bonusMenu' && input.pressed.a) {
      const id = COCOA_BONUSES[this.extraCursor]!
      if (!this.bonusUnlocked.has(id)) {
        this.sound.play('warn')
        return
      }
      this.mode = 'bonusBar'
      this.bonus = createBonus(id, this.rng, this.extraCursor)
      this.stage = 'bonus'
    }
  }

  /** Start the Cozy Cafe Tour, fresh or from a saved venue. */
  private beginTour(from: TourSave | null, double = false) {
    this.mode = 'tour'
    this.doubleShift = from?.double === true || double
    if (from) {
      this.score = from.score
      this.lives = from.lives
      this.fund = from.fund
      this.upgrades = new Set(from.upgrades)
    }
    this.openVenue(from?.venue ?? 0)
  }

  private openVenue(index: number) {
    this.venueIndex = index
    this.rules = tourRules(index, 1)
    this.stage = 'title'
    this.stageTicks = TITLE_TICKS
    this.level = index * RUSH_HOUR + 1
    this.resetFloor()
    this.toSpawn = 0
    this.banner = null
    this.checkpoint = {
      venue: index,
      score: this.score,
      lives: this.lives,
      fund: this.fund,
      upgrades: [...this.upgrades],
      ...(this.doubleShift ? { double: true } : {}),
    }
    this.writeSave()
  }

  private writeSave() {
    if (this.demo) return
    const tour =
      this.mode === 'tour'
        ? this.over
          ? null
          : this.checkpoint
        : (this.stored?.tour ?? null)
    this.saveData = {
      v: 1,
      golden: [...this.golden],
      tour,
      ...(this.completed ? { completed: true } : {}),
      ...(this.trueEnding ? { trueEnding: true } : {}),
      ...(Object.keys(this.medals).length
        ? { medals: { ...this.medals } }
        : {}),
      ...(this.bonusUnlocked.size
        ? { bonusUnlocked: [...this.bonusUnlocked] }
        : {}),
      ...(this.bonusPlayed.size ? { bonusPlayed: [...this.bonusPlayed] } : {}),
      ...(this.earnedHandoff ? { handoff: true } : {}),
      ...(this.dailyBest ? { dailyBest: this.dailyBest } : {}),
    }
  }

  private startShift(shift: number) {
    this.shift = shift
    this.rules = tourRules(this.venueIndex, shift)
    if (this.doubleShift) {
      this.rules.robots *= 2
      this.rules.empty *= 1.2
      this.rules.topped = Math.min(0.9, this.rules.topped + 0.2)
    }
    this.level = this.venueIndex * RUSH_HOUR + shift
    this.stage = 'play'
    this.resetFloor()
    this.shiftClean = true
    const venue = this.venue
    const rush = shift === RUSH_HOUR
    const boss = BOSSES[venue.boss]
    this.toSpawn = rush ? boss.crowd : this.rules.robots
    if (rush) this.spawnBoss(venue.boss)
    const card = this.upgrades.has('card')
      ? `TODAY: ${this.rules.patrons.map((p) => PATRONS[p].short).join(' ')}`
      : null
    this.banner = rush
      ? { text: 'RUSH HOUR!', sub: boss.name, note: boss.intro, ticks: 170 }
      : {
          text: `SHIFT ${shift}`,
          sub: card ?? `${venue.name}  ${this.toSpawn} THIRSTY`,
          note: this.rules.news ?? undefined,
          ticks: 150,
        }
  }

  private startRound(round: number) {
    this.level = round
    this.rules = shiftRules(round)
    this.resetFloor()
    this.toSpawn = this.rules.robots
    this.banner = {
      text: `ROUND ${round}`,
      sub: `${this.toSpawn} THIRSTY ROBOTS`,
      note: this.rules.news ?? undefined,
      ticks: this.rules.news ? 150 : 100,
    }
  }

  private resetFloor() {
    this.spawnTimer = 30
    this.greet = true
    this.robots = []
    this.mugs = []
    this.tips = []
    this.gulls = []
    this.snowballs = []
    this.beamUrn = null
    this.rainbowPending = false
    this.row = 0
    this.x = TAP_X
    this.pouring = null
    this.singing = 0
    this.bonked = 0
    this.mops = this.maxMops
    this.cleanRound = true
    this.partner = secondSeat()
    this.shiftTips = 0
    this.shiftFailed = false
  }

  /** After a cleared round: the next round, or the tour's next shift, rush, bonus or shop. */
  private nextStep() {
    if (this.mode === 'endless') return this.startRound(this.level + 1)
    if (this.mode === 'battle') return this.battleResult()
    if (this.mode === 'daily') {
      this.dailyBest = {
        day: this.daily.day,
        score: Math.max(
          this.dailyBest?.day === this.daily.day ? this.dailyBest.score : 0,
          this.score,
        ),
      }
      this.writeSave()
      return this.finishMode(
        'DAILY COMPLETE!',
        this.daily.day + '  BEST ' + this.dailyBest.score,
      )
    }
    if (this.shift < RUSH_HOUR) return this.startShift(this.shift + 1)
    if (this.venue.id === 'rainbow') return this.finishTour(true)
    this.stage = 'bonus'
    this.bonusUnlocked.add(this.venue.bonus)
    this.writeSave()
    this.bonus = createBonus(this.venue.bonus, this.rng, this.venueIndex)
    this.banner = null
  }

  private finishBonus() {
    const result = this.bonus!.result!
    const id = this.bonus!.id
    this.bonus = null
    if (this.mode === 'bonusBar') {
      this.bonusPlayed.add(id)
      this.writeSave()
      return this.finishMode('BONUS BAR', result.note + '  +' + result.points)
    }
    this.bonusPlayed.add(id)
    this.writeSave()
    this.addScore(result.points, W / 2, 120)
    if (!this.demo) this.fund += result.coins
    this.banner = {
      text: 'BONUS!',
      sub: `+${result.points}${result.coins ? `  +${result.coins} FUND` : ''}`,
      ticks: 120,
    }
    if (
      this.venueIndex + 1 < MAIN_VENUES.length ||
      (this.venue.id === 'campfire' && rainbowUnlocked(this.golden))
    ) {
      this.stage = 'shop'
      this.stageTicks = SHOP_TICKS
      this.shopCursor = 0
    } else this.finishTour(false)
  }

  private finishTour(trueEnding: boolean) {
    this.completed = true
    this.trueEnding ||= trueEnding
    this.checkpoint = null
    this.writeSave()
    this.stage = 'tourEnd'
    this.stageTicks = 360
    if (trueEnding) this.singing = 360
  }

  private updateShop(input: InputFrame) {
    const n = UPGRADES.length + 1
    if (input.pressed.up) this.shopCursor = (this.shopCursor + n - 1) % n
    if (input.pressed.down) this.shopCursor = (this.shopCursor + 1) % n
    const done = --this.stageTicks <= 0
    if (!input.pressed.a && !done) return
    const item = UPGRADES[this.shopCursor]
    if (item && !done) {
      if (this.upgrades.has(item.id) || this.fund < item.price) {
        this.sound.play('warn')
        return
      }
      this.fund -= item.price
      this.upgrades.add(item.id)
      this.sound.play('extra')
      this.floaters.push({ x: W / 2, y: 200, text: `${item.name}!`, life: 60 })
      return
    }
    // A one-time helper for earning all five Golden Mugs. Award it on the
    // actual shop departure only, not on opening a saved diner checkpoint.
    if (this.venue.id === 'campfire' && rainbowUnlocked(this.golden)) {
      this.lives = Math.min(9, this.lives + 1)
      this.sound.play('extra')
    }
    this.openVenue(this.venueIndex + 1)
  }

  // --- update ------------------------------------------------------------------

  update(input: InputFrame, players?: InputFrame[]) {
    this.tick++
    this.walkFrom = this.x
    this.updateEffects()
    if (this.banner && --this.banner.ticks <= 0) this.banner = null
    if (this.over) return
    const controls = this.demo ? this.demoInput() : input
    if (this.stage === 'menu') return this.updateMenu(controls)
    if (this.stage === 'bonusMenu' || this.stage === 'medals')
      return this.updateExtraMenu(controls)
    if (this.stage === 'modeEnd') {
      if (controls.pressed.a || controls.pressed.b || --this.stageTicks <= 0)
        this.over = true
      return
    }
    if (this.stage === 'title') {
      if (--this.stageTicks <= 0 || controls.pressed.a) this.startShift(1)
      return
    }
    if (this.stage === 'bonus') {
      this.bonus!.update(controls)
      if (this.bonus!.done) this.finishBonus()
      return
    }
    if (this.stage === 'shop') return this.updateShop(controls)
    if (this.stage === 'tourEnd') {
      if (--this.stageTicks <= 0) {
        // The tour so far is done: the shift runs on as an Endless Shift.
        this.mode = 'endless'
        this.checkpoint = null
        this.stored = {
          v: 1,
          golden: [...this.golden],
          tour: null,
          completed: true,
          ...(this.trueEnding ? { trueEnding: true } : {}),
        }
        this.writeSave()
        this.stage = 'play'
        this.startRound(MAIN_VENUES.length * TOUR_SHIFTS + 1)
      }
      return
    }
    if (this.lose > 0) {
      if (--this.lose === 0) {
        if (this.lives <= 0) {
          if (this.mode === 'battle') return this.battleResult()
          this.over = true
          this.banner = { text: 'OUT OF MUGS', sub: 'GAME OVER', ticks: 9999 }
          if (this.mode === 'tour') this.writeSave()
        } else this.resetCounters()
      }
      return
    }
    if (this.clear > 0) {
      if (--this.clear === 0) this.nextStep()
      return
    }
    if (this.singing > 0) this.singing--
    if (this.bonked > 0) this.bonked--
    this.move(controls)
    if (this.seats === 2)
      this.withPartner(() => {
        this.walkFrom = this.x
        if (this.bonked > 0) this.bonked--
        this.move(players?.[1] ?? emptyInput())
      })
    if (this.beamUrn && --this.beamUrn.ticks <= 0) {
      const row = this.beamUrn.row
      this.beamUrn = null
      this.loseMug('THE URN WAS LIFTED', TAP_X, rowY(row))
      return
    }
    this.spawn()
    this.updateRobots()
    this.updateGulls()
    this.updateSnowballs()
    this.updateMugs()
    this.updateTips()
    if (
      this.lose === 0 &&
      this.toSpawn === 0 &&
      this.robots.length === 0 &&
      this.gulls.length === 0 &&
      !this.mugs.some((m) => m.full)
    )
      this.roundClear()
  }

  private move(input: InputFrame) {
    // Hops come from fresh presses of up/down (held edges, so any pad works).
    const up = input.held.up && !this.prevUp
    const down = input.held.down && !this.prevDown
    this.prevUp = input.held.up
    this.prevDown = input.held.down
    if (this.bonked > 0) return
    if (this.pouring) {
      const pour = this.pouring
      const swirled = pour.swirl
      const topping = pourStep(pour, input.held.a, input.pressed.b)
      // B while A is held is the swirl; any other B is a call for the Sing-along.
      if (input.pressed.b && pour.swirl === swirled) this.startSingAlong()
      if (topping) {
        this.pouring = null
        this.sendMug(topping)
      }
      return
    }
    if (input.pressed.b) this.startSingAlong()
    if (up || down) {
      this.row = (this.row + (up ? ROWS - 1 : 1)) % ROWS
      this.x = TAP_X
      this.sound.play('blip')
      return
    }
    if (input.held.left) this.x = Math.max(DOOR_X + 14, this.x - WALK_SPEED)
    if (input.held.right) this.x = Math.min(TAP_X, this.x + WALK_SPEED)
    if (input.pressed.a) {
      if (this.x >= TAP_X - 1)
        this.pouring = newPour(
          this.upgrades.has('pour') ? FAST_POUR_TICKS : undefined,
        )
      else {
        // Away from the urn, A runs straight back to it.
        this.x = TAP_X
      }
    }
  }

  private sendMug(topping: Topping) {
    if (this.beamUrn?.row === this.row) this.beamUrn = null
    this.mugs.push({
      row: this.row,
      x: TAP_X - 8,
      full: true,
      topping,
      back: false,
      from: TAP_X - 8,
      ...(this.seats === 2 ? { owner: this.activeSeat } : {}),
    })
    this.sound.play('shoot')
    this.lastPourTick = this.tick
    if (isJuggle(this.lastPourTick, this.lastCatchTick)) this.juggle()
  }

  private makeRobot(
    row: number,
    x: number,
    patron: PatronId,
    color: string,
  ): Robot {
    const def = PATRONS[patron]
    return {
      row,
      x,
      state: 'walk',
      timer: 0,
      phase: Math.floor(this.rng() * 60),
      color,
      thirsty: false,
      patron,
      order:
        patron === 'gear' ? 'plain' : pickOrder(this.rng, this.rules, def.vip),
      stealsTips: def.stealsTips,
      refills: def.refills,
      surfTo: def.surfs ? 80 + Math.floor(this.rng() * 120) : null,
      boss: null,
      special: patron === 'cuckoo' ? 900 : patron === 'teleporter' ? 210 : 0,
    }
  }

  private spawn() {
    if (this.toSpawn <= 0 || this.singing > 0 || --this.spawnTimer > 0) return
    // Pick a counter whose doorway is clear.
    const open = [0, 1, 2, 3].filter(
      (r) => !this.robots.some((b) => b.row === r && b.x < DOOR_X + 26),
    )
    if (open.length === 0) {
      this.spawnTimer = 10
      return
    }
    const row =
      this.greet && open.includes(this.row)
        ? this.row
        : open[Math.floor(this.rng() * open.length)]!
    this.greet = false
    const patron = pickPatron(this.rng, this.rules)
    const def = PATRONS[patron]
    if (def.flies) {
      this.gulls.push({
        row,
        x: DOOR_X,
        target: 90 + Math.floor(this.rng() * 150),
        timer: GULL_TELL,
        state: 'glide',
        carrying: false,
        y: 0,
      })
      this.toSpawn--
      this.sound.play('warn')
    } else {
      const color = def.vip
        ? ROBOT_COLORS[3]!
        : ROBOT_COLORS[Math.floor(this.rng() * ROBOT_COLORS.length)]!
      const n = Math.min(
        def.group * (this.doubleShift && this.mode === 'tour' ? 2 : 1),
        this.toSpawn,
      )
      for (let i = 0; i < n; i++)
        this.robots.push(
          this.makeRobot(row, DOOR_X - 2 - i * 11, patron, color),
        )
      this.toSpawn -= n
    }
    this.spawnTimer = Math.round(this.rules.gap * (0.7 + this.rng() * 0.6))
  }

  private updateRobots() {
    for (const robot of this.robots) {
      if (robot.boss) {
        if (this.updateBoss(robot)) return
        continue
      }
      const def = PATRONS[robot.patron]
      if (robot.state === 'walk') {
        if (this.singing === 0) {
          if (robot.beam !== undefined && --robot.beam <= 0) {
            robot.x = REACH_X - 1
            robot.beam = undefined
          }
          if (
            robot.patron === 'teleporter' &&
            robot.special !== undefined &&
            --robot.special <= 0
          ) {
            robot.x += 32
            robot.special = 240
            this.sound.play('blip')
          }
          if (
            robot.patron === 'cuckoo' &&
            robot.special !== undefined &&
            --robot.special <= 0
          ) {
            robot.special = 900
            this.mugs.push({
              row: robot.row,
              x: 160,
              full: false,
              topping: 'plain',
              back: false,
              from: 160,
            })
            this.sound.play('warn')
          }
          if (robot.surfTo !== null) {
            // Riding in on a wave, then slowing to a shuffle where it breaks.
            robot.x += SURF_SPEED
            if (robot.x >= robot.surfTo) robot.surfTo = null
          } else if ((this.tick + robot.phase) % 60 < 40)
            // Shuffle: step for two thirds of every second, pause for the rest.
            robot.x += this.rules.walk * def.walk * this.clockSpeed
        }
        if (robot.x >= REACH_X) {
          this.loseMug('A ROBOT REACHED THE URN', robot.x, rowY(robot.row))
          return
        }
      } else if (robot.state === 'refuse') {
        if (--robot.timer <= 0) robot.state = 'walk'
      } else if (robot.state === 'pushed') {
        robot.x -= PUSH_SPEED
        robot.timer -= PUSH_SPEED
        if (robot.x < DOOR_X) {
          robot.timer = -1
          this.happy[robot.servedBy ?? 0]++
          this.addScore(
            DOOR_POINTS * this.multiplier(),
            DOOR_X + 12,
            rowY(robot.row) - 26,
          )
          this.burst(DOOR_X + 4, rowY(robot.row) - 10, 8, robot.color)
          this.fx.burst(DOOR_X + 4, rowY(robot.row) - 14, this.fxRng, {
            count: 10,
          })
          this.sound.play('pickup')
        } else if (robot.timer <= 0) {
          robot.state = 'drink'
          robot.timer = def.drinkTicks
        }
      } else if (robot.state === 'leave') {
        robot.x -= LEAVE_SPEED
      } else if (--robot.timer <= 0) {
        // Done drinking: the empty slides back. A robot that is still thirsty
        // orders again and shuffles on; a cosy one strolls home.
        this.mugs.push({
          row: robot.row,
          x: robot.x + 6,
          full: false,
          topping: robot.order,
          back: false,
          from: robot.x + 6,
          ...(robot.servedBy !== undefined ? { owner: robot.servedBy } : {}),
        })
        if (robot.refills > 0) {
          robot.refills--
          robot.thirsty = true
        }
        robot.state = robot.thirsty ? 'walk' : 'leave'
        if (!robot.thirsty) this.happy[robot.servedBy ?? 0]++
        if (robot.thirsty)
          robot.order =
            robot.patron === 'gear'
              ? 'plain'
              : pickOrder(this.rng, this.rules, def.vip)
        else
          this.fx.burst(robot.x, rowY(robot.row) - 24, this.fxRng, {
            count: 6,
            speed: 1,
            colours: [RAMPS.pink[3], RAMPS.pink[4], RAMPS.gold[4]],
          })
      }
    }
    const before = this.robots.some((r) => r.boss)
    this.robots = this.robots.filter(
      (r) =>
        !(
          (r.state === 'pushed' || r.state === 'leave') &&
          r.x < DOOR_X &&
          !(r.boss && r.state === 'pushed')
        ) && !(r.state === 'melt' && r.timer <= 0),
    )
    if (
      this.rainbowPending &&
      this.robots.filter((r) => r.boss).length < ROWS
    ) {
      const row = [0, 1, 2, 3].find(
        (r) => !this.robots.some((p) => p.boss && p.row === r),
      )
      if (row !== undefined) {
        this.rainbowPending = false
        this.spawnBoss('picnic', row)
      }
    }
    if (before && !this.robots.some((r) => r.boss)) this.bossServed()
  }

  // --- the rush-hour regulars ---------------------------------------------------------------

  private spawnBoss(kind: BossId, fixedRow?: number) {
    if (kind === 'rainbow') {
      this.rainbowPending = true
      const regulars = ['golem', 'crab', 'mothership', 'clock'] as const
      regulars.forEach((regular, row) => this.spawnBoss(regular, row))
      return
    }
    const row = fixedRow ?? Math.floor(this.rng() * ROWS)
    const robot = this.makeRobot(row, DOOR_X + 6, kind, ROBOT_COLORS[0]!)
    robot.order =
      kind === 'crab'
        ? 'plain'
        : kind === 'picnic'
          ? 'marshmallow'
          : pickOrder(this.rng, this.rules)
    robot.boss = {
      kind,
      part: 'whole',
      hp: BOSSES[kind].hp[0]!,
      stage: 0,
      cool: this.venue.id === 'rainbow' ? 210 + row * 95 : 150,
      tell: 0,
      onRow: 0,
      toRow: row,
    }
    this.robots.push(robot)
  }

  /** One tick of a regular. Returns true if it reached the urn (a lost mug). */
  private updateBoss(robot: Robot): boolean {
    const boss = robot.boss!
    if (robot.state === 'melt') {
      robot.timer--
      return false
    }
    if (robot.state === 'leave') {
      // Captain Crab dances back out of the door, happy.
      robot.x -= LEAVE_SPEED * 1.5
      if (robot.x < DOOR_X) robot.state = 'melt'
      robot.timer = 0
      return false
    }
    if (robot.state === 'refuse') {
      if (--robot.timer <= 0) robot.state = 'walk'
      return false
    }
    if (robot.state === 'pushed') {
      robot.x = Math.max(DOOR_X + 4, robot.x - PUSH_SPEED)
      robot.timer -= PUSH_SPEED
      if (robot.timer <= 0) robot.state = 'walk'
      return false
    }
    if (this.singing > 0) return false
    // Keep all five regulars' original phases, but give the combined encounter
    // a fair shared attack rhythm rather than five independent opening volleys.
    const pace = this.venue.id === 'rainbow' ? 0.7 : 1
    if (boss.kind === 'picnic') {
      robot.x += (0.11 + boss.stage * 0.025) * pace
      if (robot.x >= REACH_X - 8) {
        this.loseMug('THE PICNIC REACHED THE URN', robot.x, rowY(robot.row))
        return true
      }
      if (--boss.cool <= 0) {
        boss.cool = 360
        if (!this.robots.some((r) => r.patron === 'raccoon'))
          this.robots.push(
            this.makeRobot(
              (robot.row + 1) % ROWS,
              DOOR_X + 6,
              'raccoon',
              ROBOT_COLORS[4]!,
            ),
          )
      }
      return false
    }
    if (boss.kind === 'mothership' || boss.kind === 'clock') {
      robot.x +=
        (boss.kind === 'clock' && this.tick % 360 < 180 ? 0.26 : 0.09) * pace
      if (robot.x >= REACH_X - 8) {
        this.loseMug('THE REGULAR REACHED THE URN', robot.x, rowY(robot.row))
        return true
      }
      if (boss.tell > 0) {
        if (--boss.tell === 0) {
          if (boss.kind === 'mothership') {
            if (boss.stage >= 2) this.beamUrn = { row: boss.toRow, ticks: 240 }
            else {
              const guest = this.makeRobot(
                boss.toRow,
                60,
                'thirsty',
                ROBOT_COLORS[2]!,
              )
              guest.beam = 480
              this.robots.push(guest)
            }
          } else if (boss.stage >= 2) {
            for (let row = 0; row < ROWS; row++)
              this.mugs.push({
                row,
                x: 90 + row * 35,
                full: false,
                topping: 'plain',
                back: false,
                from: 90 + row * 35,
              })
          }
          boss.cool = 420 - boss.stage * 60
        }
      } else if (--boss.cool <= 0 && this.regularCanWarn(robot)) {
        boss.tell = 75
        boss.toRow = Math.floor(this.rng() * ROWS)
        this.sound.play('warn')
      }
      return false
    }
    robot.x +=
      (boss.kind === 'golem'
        ? 0.16 + boss.stage * 0.04
        : 0.13 + boss.stage * 0.03) * pace
    if (robot.x >= REACH_X - 8) {
      this.loseMug('THE REGULAR REACHED THE URN', robot.x, rowY(robot.row))
      return true
    }
    if (boss.tell > 0) {
      // A moving crab visibly holds the last beat of its warning while a
      // drink is already on this counter. It can still reject that drink,
      // but cannot strand it by teleporting away mid-flight.
      if (
        this.venue.id === 'rainbow' &&
        boss.kind === 'crab' &&
        boss.tell === 1 &&
        this.comingTo(robot.row) > 0
      )
        return false
      if (--boss.tell === 0) {
        if (boss.kind === 'golem') {
          this.snowballs.push({ row: robot.row, x: robot.x + 14 })
          this.sound.play('boom')
        } else {
          robot.row = boss.toRow
          boss.onRow = 0
          this.sound.play('pop')
        }
        boss.cool =
          boss.kind === 'golem' ? 160 - boss.stage * 30 : 210 - boss.stage * 40
      } else if (boss.kind === 'crab' && boss.tell % 8 === 0)
        this.sound.play('blip')
    } else if (
      boss.part !== 'body' &&
      --boss.cool <= 0 &&
      this.regularCanWarn(robot)
    ) {
      if (boss.kind === 'golem') boss.tell = 45
      else {
        boss.tell = 54 - boss.stage * 12
        const step = this.rng() < 0.5 ? -1 : 1
        boss.toRow =
          robot.row + step < 0 || robot.row + step >= ROWS
            ? robot.row - step
            : robot.row + step
      }
    }
    return false
  }

  /** One readable warning at a time in the combined finale; all phases still run. */
  private regularCanWarn(robot: Robot): boolean {
    return (
      this.venue.id !== 'rainbow' ||
      !this.robots.some((r) => r !== robot && !!r.boss && r.boss.tell > 0)
    )
  }

  /** A full mug reaches a regular. */
  private bossCatch(robot: Robot, mug: Mug) {
    const boss = robot.boss!
    const def = BOSSES[boss.kind]
    if (boss.kind === 'crab' && boss.tell > 0) {
      // Mid click-clack, his claws catch anything and slide it straight back.
      this.handBack(robot, mug, 'CLACK! CLACK!')
      return
    }
    if (boss.kind === 'clock' && this.tick % 360 < 180) {
      this.handBack(robot, mug, 'WAIT FOR THE SLOW SWING')
      return
    }
    if (mug.topping !== robot.order) {
      this.handBack(robot, mug)
      return
    }
    mug.x = -999
    this.streak++
    this.addScore(150 * this.multiplier(), robot.x, rowY(robot.row) - 40)
    this.addCozy(TOPPINGS[mug.topping].cozy)
    this.sound.play('pop')
    this.fx.burst(robot.x, rowY(robot.row) - 20, this.fxRng, { count: 8 })
    robot.state = 'pushed'
    if (boss.kind === 'picnic') {
      robot.timer = 12
      if (--boss.hp <= 0) {
        boss.stage++
        if (boss.stage >= def.hp.length) {
          robot.state = 'leave'
          return
        }
        boss.hp = def.hp[boss.stage]!
      }
      const ladder: Topping[] = ['marshmallow', 'plain', 'marshmallow', 'swirl']
      robot.order =
        boss.stage === 2 && boss.hp === 1
          ? 'swirl'
          : ladder[(boss.stage + boss.hp) % 3]!
      this.banner = {
        text: 'PICNIC ORDER ' + (boss.stage + 1),
        sub: 'READ THE NEXT DRINK!',
        ticks: 80,
      }
      return
    }
    if (boss.kind === 'mothership' || boss.kind === 'clock') {
      robot.timer = 12
      if (--boss.hp > 0) return
      boss.stage++
      if (boss.stage >= def.hp.length) {
        robot.state = 'leave'
        this.beamUrn = null
        return
      }
      boss.hp = def.hp[boss.stage]!
      boss.cool = 90
      robot.order = pickOrder(this.rng, this.rules)
      this.banner = {
        text: 'PHASE ' + (boss.stage + 1),
        sub: boss.kind === 'clock' ? 'WATCH THE CLOCK!' : 'BEAM INTENSIFIES!',
        ticks: 100,
      }
      return
    }
    if (boss.kind === 'golem') {
      robot.timer = 10
      boss.hp--
      // He changes his mind every other mug: the bubble shows the new order.
      if (boss.hp % 2 === 0) robot.order = pickOrder(this.rng, this.rules)
      if (boss.hp > 0) return
      if (boss.part === 'whole') {
        // Phase 2: his head hops off onto the next counter.
        boss.part = 'body'
        boss.stage = 1
        boss.hp = def.hp[1]!
        const row = robot.row === 0 ? 1 : robot.row - 1
        const head = this.makeRobot(row, robot.x, 'golem', ROBOT_COLORS[0]!)
        head.order = pickOrder(this.rng, this.rules)
        head.boss = { ...boss, part: 'head', cool: 60, tell: 0, toRow: row }
        this.robots.push(head)
        this.banner = {
          text: 'HE SPLIT IN TWO!',
          sub: 'SERVE THE HEAD AND THE BODY',
          ticks: 90,
        }
        this.sound.play('boom')
      } else {
        // Phase 3: this half melts, smiling, into a puddle for the mop-bot.
        robot.state = 'melt'
        robot.timer = 120
        this.sound.play('pickup')
      }
      return
    }
    robot.timer = 6
    boss.onRow++
    this.floaters.push({
      x: robot.x,
      y: rowY(robot.row) - 50,
      text: `${boss.onRow}/${def.hp[boss.stage]}`,
      life: 40,
    })
    if (boss.onRow < def.hp[boss.stage]!) return
    boss.onRow = 0
    robot.timer = 40
    boss.stage++
    this.sound.play('extra')
    if (boss.stage >= def.hp.length) {
      robot.state = 'leave'
      this.banner = {
        text: 'HE DANCES HOME!',
        sub: 'CAPTAIN CRAB IS COSY',
        ticks: 90,
      }
    } else
      this.banner = {
        text: 'THREE IN A ROW!',
        sub: `${def.hp.length - boss.stage} MORE TO GO`,
        ticks: 70,
      }
  }

  private bossServed() {
    const def = BOSSES[this.venue.boss]
    this.addScore(def.bonus, W / 2, 140)
    this.sound.play('level')
    this.banner = { text: 'REGULAR SERVED!', sub: `+${def.bonus}`, ticks: 120 }
  }

  private updateSnowballs() {
    for (const ball of this.snowballs) {
      ball.x += SNOWBALL_SPEED
      const mug = this.mugs.find(
        (m) =>
          m.row === ball.row &&
          m.full &&
          !m.back &&
          Math.abs(m.x - ball.x) <= 6,
      )
      if (mug) {
        // Knocked off the counter: a miss, but nothing the mop-bot must clean.
        this.burst(mug.x, rowY(ball.row) - 6, 10, '#ffffff')
        mug.x = -999
        this.miss()
        this.floaters.push({
          x: ball.x,
          y: rowY(ball.row) - 30,
          text: 'WHUMP!',
          life: 40,
        })
        ball.x = 999
        this.sound.play('pop')
        continue
      }
      if (
        this.seats === 2 &&
        ball.x < 900 &&
        ball.row === this.partner.row &&
        ball.x >= this.partner.x - 4 &&
        !(ball.row === this.row && ball.x >= this.x - 4)
      ) {
        this.partner.bonked = BONK_TICKS
        this.partner.pouring = null
        ball.x = 999
        this.sound.play('boom')
      }
      if (ball.x >= this.x - 4 && ball.row === this.row && ball.x < 900) {
        ball.x = 999
        this.bonked = BONK_TICKS
        this.pouring = null
        this.floaters.push({
          x: this.x - 10,
          y: rowY(this.row) - 36,
          text: 'BONK!',
          life: 50,
        })
        this.burst(this.x, rowY(this.row) - 16, 10, '#ffffff')
        this.sound.play('boom')
      }
    }
    this.snowballs = this.snowballs.filter((b) => b.x < TAP_X + 12)
  }

  // --- seagull-bots -------------------------------------------------------------------------

  private updateGulls() {
    for (const gull of this.gulls) {
      if (gull.state === 'glide') {
        if (this.singing > 0) continue
        gull.timer--
        gull.x = gull.target - (gull.target - DOOR_X) * (gull.timer / GULL_TELL)
        if (gull.timer <= 0) {
          gull.state = 'swoop'
          gull.timer = GULL_SWOOP
        }
      } else if (gull.state === 'swoop') {
        gull.timer--
        if (gull.timer === Math.floor(GULL_SWOOP / 2)) {
          const mug = this.mugs.find(
            (m) =>
              m.row === gull.row &&
              m.full &&
              !m.back &&
              Math.abs(m.x - gull.target) <= GULL_RANGE,
          )
          if (mug) {
            mug.x = -999
            gull.carrying = true
            this.miss()
            this.floaters.push({
              x: gull.target,
              y: rowY(gull.row) - 34,
              text: 'SQUAWK! MY MUG!',
              life: 50,
            })
            this.sound.play('warn')
          }
        }
        if (gull.timer <= 0) {
          gull.state = 'away'
          gull.timer = 50
          // Nothing to snatch: it leaves a shell by way of thanks.
          if (!gull.carrying && this.rng() < PATRONS.seagull.tipChance)
            this.tips.push({
              row: gull.row,
              x: gull.target,
              life: TIP_LIFE,
              points: PATRONS.seagull.tipPoints,
              coins: PATRONS.seagull.tipCoins,
            })
        }
      } else {
        gull.timer--
        gull.x += 2.5
        gull.y -= 1.2
      }
    }
    this.gulls = this.gulls.filter((g) => g.state !== 'away' || g.timer > 0)
  }

  private updateMugs() {
    const empty = this.rules.empty
    for (const mug of this.mugs) {
      const counter = this.venue.counters[mug.row]!
      const reverse = this.beltsReversed
      const feature =
        COUNTER_FEATURES[
          reverse && counter.feature === 'beltFast'
            ? 'beltSlow'
            : reverse && counter.feature === 'beltSlow'
              ? 'beltFast'
              : counter.feature
        ]
      if (mug.full && !mug.back) {
        const pace = mugPace(counter, mug.from - mug.x)
        const previous = mug.x
        mug.x -= MUG_SPEED * feature.mugSpeed * pace * this.clockSpeed
        if (counter.feature === 'bumper' && previous >= 160 && mug.x < 160) {
          mug.x -= 8
          this.sound.play('blip')
        }
        const robot = this.robots.find(
          (r) =>
            r.row === mug.row &&
            (r.state === 'walk' ||
              r.state === 'refuse' ||
              (!!r.boss && r.state === 'pushed')) &&
            Math.abs(r.x - mug.x) <= (r.boss ? CATCH_RANGE + 6 : CATCH_RANGE),
        )
        if (robot) {
          if (robot.boss) this.bossCatch(robot, mug)
          else if (robot.order === mug.topping) this.serve(robot, mug)
          else this.handBack(robot, mug)
        } else if (sinksAt(counter, mug.x, pace)) {
          if (this.mops > 0) {
            this.mopUp(mug, 'SPLOOSH! INTO THE SAND')
            continue
          }
          this.loseMug('A MUG SANK IN THE SAND', mug.x, rowY(mug.row))
          return
        } else if (mug.x < DOOR_X - 4) {
          if (this.mops > 0) {
            this.mopUp(mug, 'SPLASH!')
            continue
          }
          this.loseMug('A MUG SLID OFF THE END', DOOR_X, rowY(mug.row))
          return
        }
      } else {
        mug.x +=
          empty *
          feature.emptySpeed *
          (mug.back ? HANDBACK_SPEED : 1) *
          this.clockSpeed
        if (
          !mug.back &&
          !mug.turned &&
          counter.feature === 'turntable' &&
          mug.x >= TAP_X - 26
        ) {
          mug.row = (mug.row + 1) % ROWS
          mug.x = TAP_X - 44
          mug.from = mug.x
          mug.turned = true
          this.sound.play('blip')
        }
        const seat = this.seatAt(mug.row, mug.x)
        if (seat !== null) {
          const catchMug = () => {
            if (mug.back) this.catchHandBack(mug)
            else {
              this.catchEmpty(mug)
              if (
                this.seats === 2 &&
                this.mode !== 'battle' &&
                mug.owner !== undefined &&
                mug.owner !== seat
              ) {
                this.handoffs++
                this.earnedHandoff = true
                this.addScore(HANDOFF_POINTS, this.x, rowY(this.row) - 22)
                this.floaters.push({
                  x: this.x - 20,
                  y: rowY(this.row) - 24,
                  text: 'HAND-OFF!',
                  life: 60,
                })
                this.writeSave()
              }
            }
          }
          if (seat === 1) this.withPartner(catchMug)
          else catchMug()
        } else if (mug.x >= TAP_X + 10) {
          this.loseMug(
            mug.back ? 'THE HANDED-BACK MUG FELL' : 'AN EMPTY MUG FELL',
            TAP_X + 10,
            rowY(mug.row),
          )
          return
        }
      }
    }
    this.mugs = this.mugs.filter((m) => m.x > -999)
  }

  /** The right drink: the robot catches it, is nudged back, and maybe leaves a tip. */
  private serve(robot: Robot, mug: Mug) {
    const def = PATRONS[robot.patron]
    const topping = TOPPINGS[mug.topping]
    if (mug.owner !== undefined) robot.servedBy = mug.owner
    mug.x = -999
    robot.state = 'pushed'
    robot.timer =
      this.rules.push *
      def.push *
      (this.upgrades.has('sticky') ? STICKY_PUSH : 1)
    robot.thirsty = this.rng() < this.rules.thirst
    robot.beam = undefined
    if (robot.patron === 'blob' && !robot.split) {
      const twin = this.makeRobot(
        robot.row,
        Math.max(DOOR_X + 8, robot.x - 19),
        'blob',
        robot.color,
      )
      twin.split = true
      robot.split = true
      robot.thirsty = true
      this.robots.push(twin)
    }
    const before = this.multiplier()
    this.streak++
    const after = this.multiplier()
    this.addScore(
      topping.points * after * (def.vip ? 2 : 1),
      robot.x,
      rowY(robot.row) - 28,
    )
    this.addCozy(def.vip ? COZY.max / 4 : topping.cozy)
    if (def.vip)
      this.floaters.push({
        x: robot.x,
        y: rowY(robot.row) - 46,
        text: 'PERFECT!',
        life: 60,
      })
    if (after > before) {
      this.floaters.push({
        x: robot.x,
        y: rowY(robot.row) - 38,
        text: `RUSH X${after}`,
        life: 60,
      })
      this.sound.play('extra')
    }
    const rim = DRINKS[this.drinkFor(mug.topping, mug.row)].rim
    this.fx.burst(
      robot.x + 6,
      rowY(robot.row) - 10,
      this.fxRng,
      mug.topping === 'plain' && !def.vip
        ? { count: 4, speed: 1 }
        : { count: 8, speed: 1, colours: [rim, '#ffffff'] },
    )
    this.sound.play('pop')
    if (this.rng() < def.tipChance)
      this.tips.push({
        row: robot.row,
        x: robot.x,
        life: TIP_LIFE,
        points: def.tipPoints,
        coins: def.tipCoins,
      })
  }

  /** The wrong drink: politely handed back, still full, for the mug-bot to catch. */
  private handBack(robot: Robot, mug: Mug, why = 'NO THANKS!') {
    mug.back = true
    mug.x = robot.x + (robot.boss ? 16 : 8)
    robot.state = 'refuse'
    robot.timer = robot.boss ? 24 : REFUSE_TICKS
    this.cleanRound = false
    this.breakCombo()
    if (robot.patron === 'critic') this.cozy = Math.max(0, this.cozy - 25)
    this.floaters.push({
      x: robot.x,
      y: rowY(robot.row) - 38,
      text: why,
      life: 50,
    })
    this.sound.play('warn')
  }

  private catchEmpty(mug: Mug) {
    mug.x = -999
    this.addScore(EMPTY_POINTS, this.x, rowY(this.row) + 4)
    this.addCozy(COZY.empty)
    this.fx.burst(this.x, rowY(this.row) - 6, this.fxRng, {
      count: 4,
      speed: 0.9,
      colours: [RAMPS.teal[3], RAMPS.cream[4]],
    })
    this.sound.play('blip')
    this.lastCatchTick = this.tick
    if (isJuggle(this.lastPourTick, this.lastCatchTick)) this.juggle()
  }

  private catchHandBack(mug: Mug) {
    mug.x = -999
    this.addScore(HANDBACK_CATCH_POINTS, this.x, rowY(this.row) + 4)
    this.sound.play('blip')
  }

  /** An empty caught just as a pour goes out (or a pour sent just as one lands). */
  private juggle() {
    this.lastPourTick = -999
    this.lastCatchTick = -999
    this.addScore(
      JUGGLE_POINTS * this.multiplier(),
      this.x - 10,
      rowY(this.row) - 34,
    )
    this.addCozy(COZY.juggle)
    this.floaters.push({
      x: this.x - 16,
      y: rowY(this.row) - 44,
      text: 'JUGGLE!',
      life: 50,
    })
    this.fx.burst(this.x, rowY(this.row) - 16, this.fxRng, {
      count: 10,
      colours: [RAMPS.gold[4], RAMPS.teal[3], '#ffffff'],
    })
  }

  private updateTips() {
    for (const tip of this.tips) {
      tip.life--
      const seat = this.seatAt(tip.row, tip.x)
      if (seat !== null) {
        this.shiftTips += tip.coins
        this.collectedTips[seat] += tip.coins
        tip.life = 0
        this.addScore(tip.points, tip.x, rowY(tip.row) - 14)
        this.addCozy(COZY.tip)
        if (!this.demo) this.fund += tip.coins
        this.burst(tip.x, rowY(tip.row) - 2, 8, '#fde047')
        this.fx.burst(tip.x, rowY(tip.row) - 4, this.fxRng, {
          count: 12,
          colours: [RAMPS.gold[4], RAMPS.gold[3], '#ffffff'],
        })
        this.sound.play('extra')
        continue
      }
      // The tip-stealing hook: a patron that steals tips pockets one it walks over.
      const thief = this.robots.find(
        (r) =>
          r.stealsTips &&
          r.row === tip.row &&
          (r.state === 'walk' || r.state === 'refuse') &&
          Math.abs(r.x - tip.x) <= CATCH_RANGE,
      )
      if (thief) {
        tip.life = 0
        this.floaters.push({
          x: tip.x,
          y: rowY(tip.row) - 30,
          text: 'SNATCHED!',
          life: 50,
        })
        this.sound.play('warn')
      }
    }
    this.tips = this.tips.filter((t) => t.life > 0)
  }

  /** A mug lost without a spill to mop (a snowball, a seagull): the combo and the golden mug go. */
  private miss() {
    this.cleanRound = false
    this.shiftClean = false
    this.breakCombo()
  }

  /** A free spill: the mop-bot by the door cleans it up. */
  private mopUp(mug: Mug, text: string) {
    this.mops--
    this.miss()
    this.burst(
      Math.max(DOOR_X, mug.x),
      rowY(mug.row) - 4,
      10,
      this.venue.id === 'seaside' ? '#fcd34d' : '#7c2d12',
    )
    mug.x = -999
    this.sound.play('warn')
    this.banner = {
      text,
      sub:
        this.mops > 0
          ? `THE MOP-BOT CAN MOP ${this.mops} MORE`
          : 'NO MORE MOPS!',
      ticks: 60,
    }
  }

  // --- the Cozy meter, the Sing-along and the Rush combo ----------------------

  private multiplier(): number {
    return comboMultiplier(this.streak)
  }

  private breakCombo() {
    this.streak = 0
  }

  private addCozy(amount: number) {
    if (this.cozy >= COZY.max) return
    this.cozy = Math.min(COZY.max, this.cozy + amount)
    if (this.cozy >= COZY.max) {
      this.floaters.push({
        x: W / 2,
        y: HUD_H + 10,
        text: 'COZY! PRESS B TO SING',
        life: 90,
      })
      this.sound.play('start')
    }
  }

  /** B on a full Cozy meter: everyone stops to sway for five seconds. */
  private startSingAlong() {
    if (this.cozy < COZY.max || this.singing > 0) return
    this.cozy = 0
    this.singing = this.singTicks
    this.banner = {
      text: 'SING-ALONG!',
      sub: 'EVERYONE STOPS TO SWAY',
      ticks: 90,
    }
    if (this.sound.playNotes)
      this.sound.playNotes(
        [523, 659, 784, 659, 698, 880, 784].map((freq, i) => ({
          freq,
          dur: 0.16,
          type: 'triangle' as const,
          vol: 0.07,
          at: i * 0.18,
        })),
      )
    else this.sound.play('level')
  }

  private roundClear() {
    const bonus = ROUND_BONUS * this.level
    this.addScore(bonus, W / 2, 110)
    for (let r = 0; r < ROWS; r++)
      this.fx.burst(W / 2 + (r - 1.5) * 60, rowY(r) - 16, this.fxRng, {
        count: 12,
        speed: 2,
      })
    this.clear = CLEAR_TICKS
    this.mugs = []
    this.pouring = null
    this.partner.pouring = null
    if (!this.demo && this.mode === 'tour' && this.shift <= TOUR_SHIFTS) {
      const key = medalKey(this.venueIndex, this.shift)
      const mask =
        (this.medals[key] ?? 0) |
        cocoaMedalMask(this.shiftClean, !this.shiftFailed, this.shiftTips)
      if (mask) this.medals[key] = mask
      this.writeSave()
    }
    this.sound.play('level')
    // A clean round of right drinks fills the Cozy meter for the next one.
    const clean = this.cleanRound
    if (clean && this.cozy < COZY.max) this.addCozy(COZY.max)
    let note = clean ? 'A CLEAN ROUND! THE COZY METER IS FULL' : undefined
    // A tour shift with no spill wins the venue's golden mug.
    if (
      this.mode === 'tour' &&
      this.shift <= TOUR_SHIFTS &&
      this.shiftClean &&
      !this.golden.has(this.venue.id)
    ) {
      this.golden.add(this.venue.id)
      this.writeSave()
      note = `NO SPILLS! GOLDEN MUG: ${this.venue.golden}`
      this.sound.play('extra')
    }
    this.banner = {
      text: this.mode === 'tour' ? 'SHIFT CLEAR!' : 'ROUND CLEAR!',
      sub: `EVERYONE IS COSY  +${bonus}`,
      note,
      ticks: CLEAR_TICKS,
    }
  }

  private loseMug(why: string, x: number, y: number) {
    if (this.lose > 0) return
    this.lives--
    this.shiftFailed = true
    this.lose = LOSE_TICKS
    this.miss()
    this.burst(x, y - 6, 18, '#92400e')
    this.burst(x, y - 6, 8, '#fef3c7')
    this.sound.play('die')
    this.banner = {
      text: 'OOPS!',
      sub: this.lives > 0 ? `${why}  ${this.lives} LEFT` : why,
      ticks: LOSE_TICKS,
    }
  }

  /** After a lost mug, everyone still waiting walks back in from the door (a regular steps back). */
  private resetCounters() {
    const regulars = this.robots.filter((r) => r.boss)
    this.toSpawn += this.robots.length - regulars.length
    for (const r of regulars) {
      if (r.state === 'melt' || r.state === 'leave') continue
      r.x = DOOR_X + 6
      r.state = 'walk'
      r.boss!.tell = 0
      r.boss!.cool = 120
    }
    this.robots = regulars
    this.mugs = []
    this.tips = []
    this.gulls = []
    this.snowballs = []
    this.beamUrn = null
    this.row = 0
    this.x = TAP_X
    this.pouring = null
    this.singing = 0
    this.bonked = 0
    this.mops = this.maxMops
    this.greet = true
    this.spawnTimer = 30
    this.cleanRound = false
    this.partner = secondSeat()
  }

  // --- scoring and effects ----------------------------------------------------

  private addScore(points: number, x: number, y: number) {
    if (this.demo || points <= 0) return
    const before = this.score
    this.score += points
    this.floaters.push({ x, y, text: String(points), life: 50 })
    const extra = extraMugBotsBetween(before, this.score)
    if (extra > 0) {
      this.lives += extra
      this.sound.play('extra')
      this.banner = {
        text: 'EXTRA MUG-BOT!',
        sub: 'A NEW HELPER JOINS THE COUNTER',
        ticks: 90,
      }
    }
  }

  private burst(x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2
      const s = 0.4 + this.rng() * 1.4
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.5,
        life: 22 + Math.floor(this.rng() * 16),
        color,
      })
    }
  }

  private updateEffects() {
    this.fx.update()
    for (const p of this.particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.04
      p.life--
    }
    this.particles = this.particles.filter((p) => p.life > 0)
    for (const f of this.floaters) {
      f.y -= 0.3
      f.life--
    }
    this.floaters = this.floaters.filter((f) => f.life > 0)
  }

  // --- attract-mode pilot -----------------------------------------------------

  /**
   * Catches the empty mug that will land soonest, otherwise pours for the
   * counter whose robot is closest to the urn and can be reached, reading its
   * bubble. Between shifts it plays the bonus round, shops and moves on.
   */
  private demoInput(): InputFrame {
    const held = {
      up: false,
      down: false,
      left: false,
      right: false,
      a: false,
      b: false,
      start: false,
    }
    const frame: InputFrame = { held, pressed: { ...held } }
    const press = (k: 'a' | 'up' | 'down') => {
      if (this.tick % 2) return
      held[k] = true
      frame.pressed[k] = true
    }
    if (this.stage === 'menu') {
      press('a')
      return frame
    }
    if (this.stage === 'title') {
      if (this.stageTicks < TITLE_TICKS - 60) press('a')
      return frame
    }
    if (this.stage === 'bonus') return this.bonus!.pilot()
    if (this.stage === 'shop') {
      // Buy the cheapest thing it can afford, then leave.
      const want = UPGRADES.map((u, i) => ({ u, i }))
        .filter(({ u }) => !this.upgrades.has(u.id) && u.price <= this.fund)
        .sort((a, b) => a.u.price - b.u.price)[0]
      const target = want ? want.i : UPGRADES.length
      if (this.shopCursor !== target) press('down')
      else press('a')
      return frame
    }
    if (this.stage !== 'play' || this.bonked > 0) return frame
    if (this.pouring) {
      // Hold A through the topping for marshmallows; hold it and tap B for a swirl.
      held.a = this.pilotOrder !== 'plain'
      if (
        this.pilotOrder === 'swirl' &&
        this.pouring.ticks >= 2 &&
        !this.pouring.swirl
      ) {
        held.b = true
        frame.pressed.b = true
      }
      return frame
    }
    if (
      this.cozy >= COZY.max &&
      this.robots.some((r) => r.state === 'walk' && r.x > REACH_X - 70)
    ) {
      // A robot is getting close: spend the Cozy meter on a Sing-along.
      held.b = true
      frame.pressed.b = true
      return frame
    }
    const empty = this.rules.empty * this.clockSpeed
    let target = -1
    let soonest = Infinity
    for (const mug of this.mugs) {
      if (mug.full && !mug.back) continue
      const counter = this.venue.counters[mug.row]!
      const turn = !mug.back && !mug.turned && counter.feature === 'turntable'
      const row = turn ? (mug.row + 1) % ROWS : mug.row
      const feature =
        COUNTER_FEATURES[
          this.beltsReversed && counter.feature === 'beltFast'
            ? 'beltSlow'
            : this.beltsReversed && counter.feature === 'beltSlow'
              ? 'beltFast'
              : counter.feature
        ]
      const eta =
        (TAP_X - mug.x + (turn ? 18 : 0)) /
        (empty * feature.emptySpeed * (mug.back ? HANDBACK_SPEED : 1))
      const hop = this.hopsTo(row) * 2 + 8
      if (eta < hop + 12 && eta < soonest) {
        soonest = eta
        target = row
      }
    }
    const dodge = this.snowballs.some(
      (b) => b.row === this.row && b.x > this.x - 70,
    )
    if (target < 0 && this.beamUrn) target = this.beamUrn.row
    if (target < 0) {
      let urgent = -Infinity
      for (let r = 0; r < ROWS; r++) {
        const next = this.nextToServe(r)
        if (!next || (dodge && r === this.row)) continue
        if (next.x > urgent) {
          urgent = next.x
          target = r
        }
      }
    }
    if (target < 0 && dodge) target = (this.row + 1) % ROWS
    if (target < 0) {
      // Nothing to do: pick up a tip on this counter if one is handy.
      const tip = this.tips.find((t) => t.row === this.row)
      if (tip && !this.mugs.some((m) => !m.full || m.back)) {
        held.left = tip.x < this.x
        held.right = tip.x > this.x
      } else held.right = true
      return frame
    }
    if (target !== this.row) {
      // Hop on alternate ticks so each one is a fresh press.
      if (!this.prevUp && !this.prevDown) {
        const downHops = (target - this.row + ROWS) % ROWS
        if (downHops <= ROWS / 2) held.down = true
        else held.up = true
      }
      return frame
    }
    if (this.x < TAP_X - 1) {
      held.right = true
      return frame
    }
    const waitingEmpty = this.mugs.some(
      (m) => (!m.full || m.back) && m.row === this.row && TAP_X - m.x < 40,
    )
    if (!waitingEmpty && this.beamUrn?.row === this.row) {
      this.pilotOrder = this.nextToServe(this.row)?.order ?? 'plain'
      held.a = frame.pressed.a = true
      return frame
    }
    if (!waitingEmpty) {
      // Pour what the next robot down this counter is asking for.
      const next = this.nextToServe(this.row)
      if (next) {
        this.pilotOrder = next.order
        held.a = true
        frame.pressed.a = true
      }
    }
    return frame
  }

  /**
   * The robot the next mug down this counter would reach, if pouring for it now makes sense: not
   * past a boardwalk gap the mug would sink in, not under a seagull, not mid click-clack.
   */
  private nextToServe(row: number): Robot | null {
    const coming = this.comingTo(row)
    // In the combined rush, bosses may split, leave or switch counters before
    // the second mug arrives. Resolve each delivery before queuing another.
    const rainbowRush = this.venue.id === 'rainbow' && this.shift === RUSH_HOUR
    if (rainbowRush && coming > 0) return null
    const next = this.waitingOn(row)[coming]
    if (!next) return null
    if (sinksBefore(this.venue.counters[row]!, TAP_X - 8, next.x)) return null
    if (this.gulls.some((g) => g.row === row && g.state !== 'away')) return null
    // Do not deliberately pour into an approaching snowball. Its knock-off
    // is a miss even with a mop available.
    if (
      this.venue.id === 'rainbow' &&
      this.snowballs.some(
        (ball) => ball.row === row && ball.x < TAP_X - 4 && ball.x > next.x,
      )
    )
      return null
    if (next.boss?.kind === 'crab') {
      if (next.boss.tell > 0) return null
      if (rainbowRush) {
        // Don't begin a pour if the crab will have time to change rows before
        // it reaches him. The lower speed bound includes the clock's slow swing.
        const counter = this.venue.counters[row]!
        const speed =
          MUG_SPEED *
          COUNTER_FEATURES[counter.feature].mugSpeed *
          0.8 *
          mugPace(counter, TAP_X - next.x)
        const flight = 30 + (TAP_X - next.x) / Math.max(0.5, speed)
        if (next.boss.cool + this.singing < flight) return null
      }
    }
    if (next.boss?.kind === 'clock') {
      if (this.venue.id !== 'rainbow') {
        // Keep the previously verified Clocktower pilot unchanged.
        const arrival =
          (this.tick +
            26 +
            (TAP_X - next.x) /
              (MUG_SPEED *
                COUNTER_FEATURES[this.venue.counters[row]!.feature].mugSpeed)) %
          360
        return arrival < 195 || arrival > 340 ? null : next
      }
      // Estimate against the real changing clock rather than assuming that
      // the fast/slow interval and conveyor direction stay constant in flight.
      const counter = this.venue.counters[row]!
      const pour =
        (this.upgrades.has('pour') ? FAST_POUR_TICKS : POUR_TICKS) +
        (next.order === 'plain' ? 0 : TOPPING_TICKS)
      let tick = this.tick + pour + 1
      let x = TAP_X - 8
      for (; tick < this.tick + 480 && x > next.x + CATCH_RANGE; tick++) {
        const reverse = next.boss.stage >= 1 && Math.floor(tick / 360) % 2 === 1
        const feature =
          COUNTER_FEATURES[
            reverse && counter.feature === 'beltFast'
              ? 'beltSlow'
              : reverse && counter.feature === 'beltSlow'
                ? 'beltFast'
                : counter.feature
          ]
        const speed = tick % 360 < 180 ? 1.2 : 0.8
        x -=
          MUG_SPEED * feature.mugSpeed * mugPace(counter, TAP_X - 8 - x) * speed
      }
      const arrival = tick % 360
      if (arrival < 205 || arrival > 325) return null
    }
    return next
  }

  /** Robots on a counter who still want a mug, nearest the urn first. */
  private waitingOn(row: number): Robot[] {
    return this.robots
      .filter(
        (b) =>
          b.row === row &&
          (b.state === 'walk' ||
            b.state === 'refuse' ||
            (!!b.boss && b.state === 'pushed')),
      )
      .sort((a, b) => b.x - a.x)
  }

  /** Full mugs already sliding down a counter. */
  private comingTo(row: number): number {
    return this.mugs.filter((m) => m.row === row && m.full && !m.back).length
  }

  private hopsTo(row: number): number {
    const d = Math.abs(row - this.row)
    return Math.min(d, ROWS - d)
  }

  // --- render -------------------------------------------------------------------

  render(g: CanvasRenderingContext2D) {
    // The lost-mug crash: a short jolt of the whole cafe (the HUD stays put).
    const shake =
      this.lose > LOSE_TICKS - 14 ? (Math.floor(this.tick / 2) % 2 ? 2 : -2) : 0
    g.fillStyle = INK
    g.fillRect(0, 0, W, H)
    g.save()
    g.translate(shake, 0)
    this.renderCafe(g)
    if (this.stage === 'play') {
      if (this.singing > 0) this.renderSingAlong(g)
      for (const tip of this.tips) {
        if (tip.life < 90 && Math.floor(tip.life / 6) % 2) continue
        this.renderTip(g, tip)
      }
      for (const gull of this.gulls) this.renderGullShadow(g, gull)
      for (const robot of this.robots) this.renderRobot(g, robot)
      for (const mug of this.mugs) this.renderSlidingMug(g, mug)
      for (const ball of this.snowballs) {
        shadedOrb(g, ball.x, rowY(ball.row) - 8, 4, RAMPS.steel)
        g.fillStyle = '#ffffff'
        g.fillRect(Math.round(ball.x) - 2, rowY(ball.row) - 11, 2, 2)
      }
      for (const robot of this.robots) this.renderOrder(g, robot)
      if (this.lose === 0 || Math.floor(this.lose / 6) % 2)
        this.renderBartender(g)
      if (
        this.seats === 2 &&
        (this.lose === 0 || Math.floor(this.lose / 6) % 2)
      )
        this.withPartner(() => this.renderBartender(g))
      for (const gull of this.gulls) this.renderGull(g, gull)
    }
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, p.life / 30)
      g.fillStyle = INK
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3)
      g.fillStyle = p.color
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2)
    }
    g.globalAlpha = 1
    this.fx.render(g)
    g.restore()
    vignette(g, W, H, 0.3)
    if (this.stage === 'bonus') this.bonus!.render(g, this.tick)
    if (this.stage === 'menu') this.renderMenu(g)
    if (this.stage === 'title') this.renderTitle(g)
    if (this.stage === 'shop') this.renderShop(g)
    if (this.stage === 'tourEnd') this.renderTourEnd(g)
    if (
      this.stage === 'bonusMenu' ||
      this.stage === 'medals' ||
      this.stage === 'modeEnd'
    )
      this.renderExtraMenu(g)
    for (const f of this.floaters)
      drawText(g, f.text, f.x, f.y, {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      })
    this.renderHud(g)
  }

  /** The venue: what's through the windows, then the wall, counters and urns over it. */
  private renderCafe(g: CanvasRenderingContext2D) {
    const seaside = this.venue.id === 'seaside'
    const wall = PAINTED_BACKDROPS[this.venue.id]
    if (wall && paintedPlate(wall)) {
      // The painted back wall (kr-arcade t-192) behind the code-drawn counters and their features.
      const venue = this.venue
      drawPainted(g, wall, 0, 0, W, H, () => {}, { fit: 'cover' })
      cachedLayer(g, 'cocoa-counter-counters-' + venue.id, W, H, (k) =>
        paintCafe(k, venue, false),
      )
      this.renderCounterFeatures(g)
    } else if (seaside) {
      cachedLayer(g, 'cocoa-counter-seaside-sky', W, H, (k) => {
        for (let r = 0; r < ROWS; r++) paintBeach(k, r)
      })
      for (let r = 0; r < ROWS; r++) {
        const y = rowY(r)
        // Waves roll in and glint.
        for (let i = 0; i < 12; i++) {
          const wx = (i * 29 + this.tick * 0.4 + r * 11) % W
          g.fillStyle = rgba('#ffffff', 0.55)
          g.fillRect(Math.round(wx), y - 23 + (i % 2), 4, 1)
        }
      }
      cachedLayer(g, 'cocoa-counter-seaside-shack', W, H, (k) =>
        paintCafe(k, VENUES[1]!),
      )
    } else if (this.venue.id !== 'snowdrop') {
      const venue = this.venue
      cachedLayer(g, 'cocoa-counter-outside-' + venue.id, W, H, (k) => {
        k.fillStyle =
          venue.id === 'moonbase'
            ? '#11152d'
            : venue.id === 'campfire'
              ? '#10271e'
              : venue.id === 'rainbow'
                ? '#28124b'
                : '#473529'
        k.fillRect(0, 0, W, H)
        for (let row = 0; row < ROWS; row++) {
          const y = rowY(row)
          if (venue.id !== 'clocktower')
            drawStars(k, ROW_STARS[row]!, row * 11, RAMPS.sky)
          for (const x of WINDOWS_X) {
            if (venue.id === 'moonbase')
              shadedOrb(k, x + 16, y - 25, 7, RAMPS.purple)
            else if (venue.id === 'campfire') {
              drawSprite(k, PINE_SPRITE, x + 14, y - 18, { anchor: 'feet' })
              glow(k, x + 6, y - 20, 10, RAMPS.ember[3], 0.4)
            } else if (venue.id === 'rainbow') {
              for (let i = 0; i < 4; i++) {
                k.fillStyle = ROBOT_COLORS[(row + i) % ROBOT_COLORS.length]!
                k.fillRect(x + i * 5, y - 32 + i * 2, 4, 12)
              }
            } else {
              shadedOrb(k, x + 14, y - 26, 8, RAMPS.gold)
              k.fillStyle = INK
              k.fillRect(x + 14, y - 32, 1, 7)
              k.fillRect(x + 14, y - 26, 5, 1)
            }
          }
        }
      })
      cachedLayer(g, 'cocoa-counter-room-' + venue.id, W, H, (k) =>
        paintCafe(k, venue),
      )
      this.renderCounterFeatures(g)
    } else {
      cachedLayer(g, 'cocoa-counter-night', W, H, (k) => {
        for (let r = 0; r < ROWS; r++) paintNight(k, r)
      })
      for (let r = 0; r < ROWS; r++) {
        const y = rowY(r)
        drawStars(g, ROW_STARS[r]!, this.tick + r * 17, RAMPS.sky)
        // Two depths of snow: small slow flakes far off, bigger quick ones close by.
        for (const f of FLAKES) {
          const fall = f.near ? 2.2 : 1
          const fy = ((f.y + this.tick * f.speed * fall + r * 13) % 46) - 2
          const fx =
            f.x + Math.sin(this.tick / 40 + f.sway + r) * (f.near ? 2 : 1)
          g.fillStyle = f.near ? '#ffffff' : SNOW
          g.fillRect(
            Math.round(fx),
            Math.round(y - 40 + fy),
            f.near ? 2 : 1,
            f.near ? 2 : 1,
          )
        }
      }
      cachedLayer(g, 'cocoa-counter-cafe', W, H, (k) =>
        paintCafe(k, VENUES[0]!),
      )
    }
    if (this.beamUrn)
      glow(g, TAP_X, rowY(this.beamUrn.row) - 14, 22, RAMPS.purple[3], 0.7)
    // Lamps glow; the urns (or the blenders) steam or whirr.
    for (let r = 0; r < ROWS; r++) {
      const y = rowY(r)
      GAPS.forEach((x, i) => {
        const flicker = 0.04 * Math.sin(this.tick / 9 + r * 2 + i * 3)
        glow(
          g,
          x,
          y - 32,
          16,
          seaside ? RAMPS.cream[3] : RAMPS.gold[3],
          (seaside ? 0.2 : 0.42) + flicker,
        )
      })
      glow(
        g,
        URN_X - 2,
        y - 14,
        12,
        seaside ? RAMPS.pink[3] : RAMPS.rust[3],
        0.22,
      )
      for (let i = 0; i < 3; i++) {
        const t = (this.tick / 2 + i * 9 + r * 5) % 27
        const sx =
          URN_X - 1 + Math.round(Math.sin((this.tick + i * 20) / 11) * 2)
        g.fillStyle = seaside
          ? rgba(i % 2 ? RAMPS.purple[3] : RAMPS.gold[3], 0.7 * (1 - t / 27))
          : rgba('#ffffff', 0.5 * (1 - t / 27))
        g.fillRect(sx + i - 1, Math.round(y - 25 - t / 2), 2, 2)
      }
    }
  }

  /** Each counter's feature dressing: the campfire's embers, turntables and belt arrows. */
  private renderCounterFeatures(g: CanvasRenderingContext2D) {
    for (let row = 0; row < ROWS; row++) {
      const feature = this.venue.counters[row]!.feature
      const y = rowY(row)
      if (this.venue.id === 'campfire') {
        glow(g, URN_X, y - 8, 13, RAMPS.ember[3], 0.55)
        for (let i = 0; i < 3; i++)
          shadedOrb(
            g,
            URN_X - 5 + i * 5,
            y - 6 - ((this.tick + i * 3) % 8),
            3,
            RAMPS.ember,
          )
      }
      if (feature === 'turntable') {
        shadedOrb(g, TAP_X - 26, y + 3, 7, RAMPS.gold)
        drawText(g, 'V', TAP_X - 26, y + 1, { align: 'center', color: INK })
      } else if (feature === 'beltFast' || feature === 'beltSlow') {
        for (let x = 22 + (this.tick % 20); x < TAP_X; x += 20)
          drawText(
            g,
            (feature === 'beltFast') !== this.beltsReversed ? '<' : '>',
            x,
            y + 3,
            { color: RAMPS.gold[4] },
          )
      }
    }
  }

  private renderTip(g: CanvasRenderingContext2D, tip: Tip) {
    const y = rowY(tip.row) - 4
    glow(g, tip.x, y, 10, RAMPS.gold[3], 0.4 + 0.15 * Math.sin(this.tick / 5))
    shadedOrb(g, tip.x, y, 3, RAMPS.gold)
    g.fillStyle = RAMPS.gold[1]
    g.fillRect(Math.round(tip.x), Math.round(y) - 1, 1, 3)
    if ((this.tick + Math.round(tip.x)) % 40 < 8) {
      g.fillStyle = '#ffffff'
      g.fillRect(Math.round(tip.x) + 2, Math.round(y) - 6, 1, 3)
      g.fillRect(Math.round(tip.x) + 1, Math.round(y) - 5, 3, 1)
    }
  }

  /** How far a robot leans this tick: swaying in the Sing-along, shaking its head at a wrong drink. */
  private lean(robot: Robot): number {
    if (robot.state === 'refuse') return Math.floor(this.tick / 4) % 2 ? 1 : -1
    if (this.singing > 0 && robot.state === 'walk')
      return Math.round(Math.sin((this.tick + robot.phase) / 10) * 2)
    return 0
  }

  private renderRobot(g: CanvasRenderingContext2D, robot: Robot) {
    if (robot.boss) return this.renderBoss(g, robot)
    const y = rowY(robot.row)
    const def = PATRONS[robot.patron]
    const look =
      ROBOT_LOOKS.get(robot.color) ?? ROBOT_LOOKS.get(ROBOT_COLORS[0]!)!
    const stepping =
      (robot.state === 'walk' &&
        this.singing === 0 &&
        (robot.surfTo !== null || (this.tick + robot.phase) % 60 < 40)) ||
      robot.state === 'leave'
    const frame = stepping ? Math.floor((this.tick + robot.phase) / 8) % 2 : 0
    const x = Math.round(robot.x) + this.lean(robot)
    dropShadow(g, x, y + 1, def.small ? 5 : 7, 1.5, 0.4)
    if (robot.surfTo !== null) {
      // Riding the wave in: foam curls ahead of the board.
      drawSprite(g, BOARD_SPRITE, x, y - 1, { anchor: 'feet' })
      for (let i = 0; i < 4; i++) {
        g.fillStyle = rgba('#ffffff', 0.7 - i * 0.15)
        g.fillRect(x - 10 - i * 4, y - 3 - ((this.tick + i * 3) % 4), 3, 2)
      }
    }
    const lift = robot.surfTo !== null ? 3 : 0
    const sprite = def.small
      ? look.small[frame]!
      : robot.state === 'drink'
        ? look.drink
        : robot.state === 'pushed'
          ? look.hold
          : robot.state === 'leave' || this.singing > 0
            ? look.happy[frame]!
            : look.walk[frame]!
    const top = y - frame - lift
    if (robot.patron === 'blob') {
      const radius = robot.split ? 6 : 10
      shadedOrb(g, x, y - radius, radius, RAMPS.teal)
      g.fillStyle = INK
      g.fillRect(x - 3, y - radius - 2, 2, 2)
      g.fillRect(x + 2, y - radius - 2, 2, 2)
      return
    }
    if (robot.patron === 'bear' || robot.patron === 'raccoon') {
      const bear = robot.patron === 'bear'
      shadedOrb(g, x, y - 14, bear ? 11 : 8, bear ? RAMPS.earth : RAMPS.steel, {
        outline: INK,
      })
      for (const side of [-1, 1])
        shadedOrb(g, x + side * 7, y - 23, 4, bear ? RAMPS.rust : RAMPS.steel, {
          outline: INK,
        })
      g.fillStyle = INK
      g.fillRect(x - 6, y - 17, 12, bear ? 1 : 4)
      g.fillStyle = RAMPS.cream[4]
      g.fillRect(x - 4, y - 16, 2, 1)
      g.fillRect(x + 2, y - 16, 2, 1)
      if (!bear && this.tick % 60 < 15)
        glow(g, x, y - 15, 7, RAMPS.gold[4], 0.55)
      return
    }
    if (robot.patron === 'teleporter' && (robot.special ?? 240) < 60)
      glow(g, x, y - 12, 16, RAMPS.purple[4], 0.7)
    if (robot.beam !== undefined) glow(g, x, y - 18, 17, RAMPS.sky[3], 0.6)
    if (robot.patron === 'thirsty' && !def.small)
      drawPaintedSprite(
        g,
        PAINTED_PATRONS[Math.max(0, ROBOT_COLORS.indexOf(robot.color)) % 2]!,
        sprite,
        x,
        top,
        { anchor: 'feet', flipX: robot.state === 'leave' },
      )
    else
      drawSprite(g, sprite, x, top, {
        anchor: 'feet',
        flipX: robot.state === 'leave',
      })
    if (
      robot.patron === 'gear' ||
      robot.patron === 'cuckoo' ||
      robot.patron === 'critic'
    ) {
      const symbol =
        robot.patron === 'gear' ? 'G' : robot.patron === 'cuckoo' ? 'C' : '!'
      drawText(g, symbol, x, top - 12, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
    }
    const head = def.small ? 13 : 24
    if (def.vip)
      drawSprite(g, CROWN_SPRITE, x, top - head + 1, { anchor: 'feet' })
    else {
      // The antenna bulb: red while thirsty, gold while it is being served.
      const lit = robot.state === 'pushed' || robot.state === 'drink'
      const bulb = lit ? RAMPS.gold[3] : RAMPS.ember[2]
      const bx = robot.state === 'leave' ? x - 1 : x
      g.fillStyle = INK
      g.fillRect(bx - 2, top - head, 5, 4)
      g.fillStyle = bulb
      g.fillRect(bx - 1, top - head + 1, 3, 2)
      g.fillStyle = '#ffffff'
      g.fillRect(bx - 1, top - head + 1, 1, 1)
      if (lit || Math.floor((this.tick + robot.phase) / 20) % 2)
        glow(g, bx, top - head + 2, 6, bulb, 0.5)
    }
    const mug = DRINK_SPRITES[this.drinkFor(robot.order, robot.row)]
    const emptyMug = this.venue.id === 'seaside' ? EMPTY_GLASS : EMPTY_MUG
    const hand = def.small ? 7 : 10
    if (robot.state === 'drink') {
      // Mug up to the visor and down again, sipping until it is empty.
      const sip = Math.floor(robot.timer / 14) % 2
      const full = robot.timer > def.drinkTicks / 3
      drawMug(g, full ? mug : emptyMug, x + hand, y - 9 - sip * 3, {
        anchor: 'feet',
        flipX: true,
      })
      if (full) this.steam(g, x + hand, y - 16 - sip * 3, robot.phase)
    } else if (robot.state === 'pushed') {
      drawMug(g, mug, x + hand + 1, y - 5, { anchor: 'feet', flipX: true })
      this.steam(g, x + hand + 1, y - 12, robot.phase)
    } else if (robot.state === 'leave') {
      const t = (this.tick + robot.phase) % 36
      if (t < 28)
        drawSprite(g, HEART_SPRITE, x + 4, y - 26 - Math.floor(t / 3), {
          anchor: 'feet',
          alpha: 1 - t / 28,
        })
    }
  }

  /** The rush-hour regulars, drawn big in code. */
  private renderBoss(g: CanvasRenderingContext2D, robot: Robot) {
    const boss = robot.boss!
    const y = rowY(robot.row)
    const x = Math.round(robot.x) + this.lean(robot)
    if (boss.kind === 'picnic') {
      for (let i = 0; i <= boss.stage; i++) {
        const px = x - i * 13
        shadedOrb(g, px, y - 16, 13, RAMPS.earth, { outline: INK })
        shadedOrb(g, px - 8, y - 28, 5, RAMPS.rust, { outline: INK })
        shadedOrb(g, px + 8, y - 28, 5, RAMPS.rust, { outline: INK })
        g.fillStyle = INK
        g.fillRect(px - 5, y - 19, 3, 2)
        g.fillRect(px + 2, y - 19, 3, 2)
      }
      drawText(g, 'ORDER ' + (boss.stage + 1) + ':' + boss.hp, x, y - 42, {
        align: 'center',
        color: RAMPS.gold[4],
      })
      return
    }
    if (boss.kind === 'mothership' || boss.kind === 'clock') {
      if (robot.state === 'melt') return
      const mothership = boss.kind === 'mothership'
      dropShadow(g, x, y + 1, 17, 2, 0.5)
      if (mothership) {
        shadedOrb(g, x, y - 24, 11, RAMPS.purple)
        bevel(g, x - 19, y - 15, 38, 8, RAMPS.steel)
        for (let i = -2; i <= 2; i++)
          glow(g, x + i * 7, y - 11, 5, RAMPS.teal[3], 0.6)
        if (boss.tell)
          glow(g, TAP_X - 65, rowY(boss.toRow) - 10, 22, RAMPS.purple[4], 0.8)
      } else {
        bevel(g, x - 11, y - 40, 22, 38, RAMPS.earth)
        shadedOrb(g, x, y - 30, 8, RAMPS.gold)
        g.fillStyle = INK
        g.fillRect(x, y - 35, 1, 6)
        g.fillRect(x, y - 30, 4, 1)
        const pendulum = x + Math.round(Math.sin(this.tick / 12) * 6)
        shadedOrb(g, pendulum, y - 9, 4, RAMPS.gold)
        drawText(g, this.tick % 360 < 180 ? 'FAST' : 'SLOW', x, y - 52, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      }
      drawText(g, 'HP ' + boss.hp, x, y - 42, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      })
      return
    }
    if (boss.kind === 'golem') {
      if (robot.state === 'melt') {
        // A smiling puddle, and the mop-bot happily cleaning it up.
        const t = 1 - robot.timer / 120
        const w = Math.round(10 + t * 14)
        g.fillStyle = rgba('#ffffff', 0.85 - t * 0.5)
        g.fillRect(x - w, y - 3, w * 2, 3)
        g.fillStyle = INK
        g.fillRect(x - 3, y - 2, 1, 1)
        g.fillRect(x + 2, y - 2, 1, 1)
        drawSprite(
          g,
          SERVER_SPRITES.step,
          Math.round(DOOR_X + (x - DOOR_X) * Math.min(1, t * 2)),
          y,
          { anchor: 'feet', flipX: false },
        )
        return
      }
      dropShadow(g, x, y + 1, 14, 2, 0.45)
      const parts =
        boss.part === 'whole'
          ? [10, 8, 6]
          : boss.part === 'body'
            ? [10, 8]
            : [7]
      let base = y
      parts.forEach((r, i) => {
        shadedOrb(g, x, base - r, r, RAMPS.steel)
        if (i === parts.length - 1 && boss.part !== 'body') {
          // The face: coal eyes, a carrot nose, a smile.
          g.fillStyle = INK
          g.fillRect(x - 3, base - r - 2, 2, 2)
          g.fillRect(x + 2, base - r - 2, 2, 2)
          g.fillRect(x - 2, base - r + 3, 5, 1)
          g.fillStyle = RAMPS.ember[3]
          g.fillRect(x + 4, base - r, 4, 2)
        }
        if (i === 1) {
          g.fillStyle = RAMPS.ember[2]
          g.fillRect(x - r, base - 2 * r + 1, r * 2, 3)
        }
        base -= r * 2 - 2
      })
      if (boss.part !== 'body') {
        // The throwing arm: raised with a snowball while it winds up.
        g.fillStyle = RAMPS.earth[1]
        const shoulder = y - (boss.part === 'head' ? 8 : 26)
        if (boss.tell > 0) {
          g.fillRect(x + 6, shoulder - 10, 2, 12)
          shadedOrb(g, x + 7, shoulder - 13, 4, RAMPS.steel)
          if (Math.floor(this.tick / 6) % 2)
            drawText(g, '!', x + 14, shoulder - 22, {
              color: RAMPS.ember[3],
              outline: INK,
            })
        } else g.fillRect(x + 6, shoulder, 10, 2)
      }
    } else {
      if (robot.state === 'melt') return
      dropShadow(g, x, y + 1, 16, 2, 0.45)
      const snap = boss.tell > 0 && Math.floor(this.tick / 4) % 2 === 0
      // Legs, the shell, two eye stalks and the big claws.
      g.fillStyle = RAMPS.ember[1]
      for (let i = -2; i <= 2; i++) g.fillRect(x + i * 5 - 1, y - 5, 2, 5)
      shadedOrb(g, x, y - 11, 11, RAMPS.ember)
      g.fillStyle = RAMPS.ember[2]
      g.fillRect(x - 4, y - 26, 2, 6)
      g.fillRect(x + 3, y - 26, 2, 6)
      shadedOrb(g, x - 3, y - 27, 2, RAMPS.cream)
      shadedOrb(g, x + 4, y - 27, 2, RAMPS.cream)
      g.fillStyle = INK
      g.fillRect(x - 3, y - 27, 1, 1)
      g.fillRect(x + 4, y - 27, 1, 1)
      g.fillRect(x - 3, y - 9, 7, 1)
      for (const side of [-1, 1]) {
        const cx = x + side * 15
        shadedOrb(g, cx, y - 16, 5, RAMPS.ember)
        g.fillStyle = INK
        g.fillRect(cx - 4, y - 16, 9, snap ? 1 : 3)
      }
      // The admiral's hat.
      g.fillStyle = RAMPS.night[2]
      g.fillRect(x - 7, y - 23, 14, 3)
      g.fillStyle = RAMPS.gold[3]
      g.fillRect(x - 1, y - 23, 2, 2)
      if (boss.tell > 0) {
        drawText(g, 'CLICK-CLACK', Math.max(36, x), y - 48, {
          align: 'center',
          color: RAMPS.ember[3],
          outline: INK,
        })
        drawText(g, boss.toRow < robot.row ? '↑' : '↓', x + 22, y - 34, {
          color: RAMPS.gold[3],
          outline: INK,
        })
      }
      // Berries so far on this row.
      for (let i = 0; i < 3; i++) {
        g.fillStyle = INK
        g.fillRect(x - 8 + i * 6, y - 3, 5, 4)
        g.fillStyle = i < boss.onRow ? DRINKS.berry.rim : RAMPS.night[2]
        g.fillRect(x - 7 + i * 6, y - 2, 3, 2)
      }
    }
    // Health pips over the regular.
    const left =
      boss.kind === 'golem' ? boss.hp : BOSSES.crab.hp.length - boss.stage
    for (let i = 0; i < left; i++) {
      g.fillStyle = INK
      g.fillRect(x - 14 + i * 5, y - 52, 4, 4)
      g.fillStyle = RAMPS.pink[3]
      g.fillRect(x - 13 + i * 5, y - 51, 2, 2)
    }
  }

  private renderGullShadow(g: CanvasRenderingContext2D, gull: Gull) {
    if (gull.state === 'away') return
    const y = rowY(gull.row)
    const x = gull.state === 'glide' ? gull.x : gull.target
    g.fillStyle = rgba(INK, gull.state === 'swoop' ? 0.6 : 0.4)
    g.fillRect(Math.round(x) - 8, y - 2, 16, 2)
    g.fillRect(Math.round(x) - 5, y - 3, 10, 1)
  }

  private renderGull(g: CanvasRenderingContext2D, gull: Gull) {
    const y = rowY(gull.row)
    const frame = Math.floor(this.tick / 6) % 2
    let x = gull.state === 'glide' ? gull.x : gull.target
    let gy = y - 46
    if (gull.state === 'swoop') {
      const t = 1 - gull.timer / GULL_SWOOP
      gy = y - 46 + Math.sin(t * Math.PI) * 40
    } else if (gull.state === 'away') {
      x = gull.x
      gy = y - 46 + gull.y
    }
    drawSprite(g, GULL_SPRITES[frame]!, Math.round(x), Math.round(gy), {
      anchor: 'feet',
    })
    if (gull.carrying)
      drawSprite(
        g,
        DRINK_SPRITES[this.drinkFor('plain')],
        Math.round(x),
        Math.round(gy) + 8,
        {
          anchor: 'feet',
        },
      )
  }

  /** The order bubble over a robot that still wants a mug: big, colour-coded, the drink drawn in it. */
  private renderOrder(g: CanvasRenderingContext2D, robot: Robot) {
    if (robot.state !== 'walk' && robot.state !== 'refuse') return
    const vip = PATRONS[robot.patron].vip
    const drink = this.drinkFor(robot.order, robot.row)
    const small = PATRONS[robot.patron].small
    const x = Math.round(robot.x) + this.lean(robot) + (robot.boss ? 22 : 0)
    const y = rowY(robot.row) + (small ? 9 : 0) - (robot.boss ? 4 : 0)
    const w = 16
    const h = 14
    const left = x - w / 2
    const top = y - 43
    // Close to the urn, the rim blinks red as a warning.
    const urgent =
      robot.state === 'walk' &&
      robot.x > REACH_X - 60 &&
      Math.floor(this.tick / 8) % 2 === 0
    g.fillStyle = INK
    g.fillRect(left - 1, top - 1, w + 2, h + 2)
    g.fillRect(x - 2, top + h, 4, 3)
    g.fillStyle = urgent
      ? RAMPS.ember[3]
      : vip
        ? RAMPS.gold[3]
        : DRINKS[drink].rim
    g.fillRect(left, top, w, h)
    g.fillRect(x - 1, top + h, 2, 2)
    g.fillStyle = vip ? RAMPS.gold[4] : RAMPS.cream[4]
    g.fillRect(left + 2, top + 2, w - 4, h - 4)
    drawSprite(g, DRINK_SPRITES[drink], x + 1, top + h - 2, { anchor: 'feet' })
    if (robot.state === 'refuse') {
      // A wrong drink: a red cross over the bubble while it shakes its head.
      g.fillStyle = RAMPS.ember[2]
      for (let i = 0; i < 6; i++) {
        g.fillRect(left + 5 + i, top + 4 + i, 1, 1)
        g.fillRect(left + 10 - i, top + 4 + i, 1, 1)
      }
    }
  }

  /** Warm stage light and floating notes while everyone sways. */
  private renderSingAlong(g: CanvasRenderingContext2D) {
    const fade = Math.min(1, this.singing / 30)
    for (let r = 0; r < ROWS; r++)
      glow(g, W / 2, rowY(r) - 20, 150, RAMPS.gold[3], 0.12 * fade)
    for (const robot of this.robots) {
      if (robot.state !== 'walk' && robot.state !== 'refuse') continue
      const t = (this.tick + robot.phase * 3) % 50
      drawSprite(
        g,
        NOTE_SPRITE,
        Math.round(robot.x) + 8 + Math.round(Math.sin(t / 6) * 2),
        rowY(robot.row) - 22 - Math.floor(t / 4),
        { anchor: 'feet', alpha: fade * (1 - t / 50) },
      )
    }
  }

  private renderSlidingMug(g: CanvasRenderingContext2D, mug: Mug) {
    const counter = this.venue.counters[mug.row]!
    const y =
      rowY(mug.row) -
      (counter.feature === 'gravity' ? mugLift(Math.abs(mug.from - mug.x)) : 0)
    const x = Math.round(mug.x)
    const toDoor = mug.full && !mug.back
    if (mug.back)
      // A handed-back mug glows on its way home: catch it.
      glow(
        g,
        x + 1,
        y - 4,
        9,
        RAMPS.ember[3],
        0.35 + 0.15 * Math.sin(this.tick / 3),
      )
    // Speed streaks trail behind a sliding mug (shorter as a boardwalk slows it).
    const pace = toDoor
      ? mugPace(this.venue.counters[mug.row]!, mug.from - mug.x)
      : 1
    g.fillStyle = rgba(RAMPS.cream[4], 0.45 * pace)
    const behind = toDoor ? x + 6 : x - 10
    g.fillRect(behind, y - 5, Math.round(5 * pace), 1)
    g.fillRect(behind + (toDoor ? 2 : -1), y - 3, Math.round(4 * pace), 1)
    const emptyMug = this.venue.id === 'seaside' ? EMPTY_GLASS : EMPTY_MUG
    drawMug(
      g,
      mug.full ? DRINK_SPRITES[this.drinkFor(mug.topping, mug.row)] : emptyMug,
      x + 1,
      y,
      { anchor: 'feet' },
    )
    if (this.seats === 2 && mug.owner !== undefined) {
      g.fillStyle = mug.owner === 0 ? '#38bdf8' : '#f472b6'
      g.fillRect(x - 3, y - 3, 7, 2)
    }
    if (mug.full && this.venue.id !== 'seaside')
      this.steam(g, x, y - 7, mug.row * 31)
  }

  /** Two wisps of steam rising off a hot mug whose rim is at `top`. */
  private steam(
    g: CanvasRenderingContext2D,
    x: number,
    top: number,
    seed: number,
  ) {
    if (this.venue.id === 'seaside') return
    for (let i = 0; i < 2; i++) {
      const t = (this.tick + seed * 7 + i * 11) % 20
      const sx = Math.round(
        x - 1 + i * 2 + Math.sin((this.tick + i * 9 + seed) / 5),
      )
      g.fillStyle = rgba('#ffffff', 0.6 * (1 - t / 20))
      g.fillRect(sx, Math.round(top - 2 - t / 3), 1, 2)
    }
  }

  private renderBartender(g: CanvasRenderingContext2D) {
    const y = rowY(this.row)
    const x = Math.round(this.x)
    const moved = this.x - this.walkFrom
    const pour = this.pouring
    // Faces the door while it waits, its heading while it walks, the urn while it pours.
    const facingRight = !!pour || moved > 0
    const sprite = pour
      ? SERVER_SPRITES.pour
      : moved !== 0 && Math.floor(this.tick / 6) % 2
        ? SERVER_SPRITES.step
        : SERVER_SPRITES.stand
    dropShadow(g, x, y + 1, 7, 1.5, 0.4)
    drawPaintedSprite(
      g,
      PAINTED_MUG_BOT,
      sprite,
      x,
      y - (sprite === SERVER_SPRITES.step ? 1 : 0),
      { anchor: 'feet', flipX: !facingRight },
    )
    if (this.seats === 2) {
      const color = this.activeSeat === 0 ? '#38bdf8' : '#f472b6'
      g.fillStyle = color
      g.fillRect(x - 6, y - 15, 12, 4)
      drawText(g, String(this.activeSeat + 1), x, y - 29, {
        align: 'center',
        color,
        outline: INK,
      })
    }
    if (this.bonked > 0) {
      // Seeing stars after a snowball.
      for (let i = 0; i < 3; i++) {
        const a = this.tick / 6 + (i * Math.PI * 2) / 3
        g.fillStyle = RAMPS.gold[4]
        g.fillRect(
          Math.round(x + Math.cos(a) * 7),
          Math.round(y - 24 + Math.sin(a) * 2),
          2,
          2,
        )
      }
    }
    if (!pour) return
    // The drink runs from the urn's spout into the mug beneath it.
    const seaside = this.venue.id === 'seaside'
    g.fillStyle = seaside ? DRINKS[this.drinkFor('plain')].rim : RAMPS.earth[2]
    g.fillRect(URN_X - 7, y - 8, 1, 2)
    const holding = !pour.released && pour.ticks >= pour.base
    const mug = pour.swirl
      ? DRINK_SPRITES[this.drinkFor('swirl')]
      : pour.ticks < pour.base / 2
        ? seaside
          ? EMPTY_GLASS
          : EMPTY_MUG
        : DRINK_SPRITES[this.drinkFor('plain')]
    drawSprite(g, mug, URN_X - 5, y, { anchor: 'feet' })
    glow(g, URN_X - 7, y - 6, 6, RAMPS.gold[3], 0.35)
    if (holding && !pour.swirl) {
      // Holding A tops the drink: a gauge fills over the mug.
      const fill = Math.min(1, (pour.ticks - pour.base) / TOPPING_TICKS)
      g.fillStyle = INK
      g.fillRect(URN_X - 12, y - 20, 14, 4)
      g.fillStyle = RAMPS.cream[1]
      g.fillRect(URN_X - 11, y - 19, 12, 2)
      g.fillStyle = DRINKS[this.drinkFor('marshmallow')].rim
      g.fillRect(URN_X - 11, y - 19, Math.round(12 * fill), 2)
      for (let i = 0; i < Math.floor(fill * 3); i++) {
        g.fillStyle = '#ffffff'
        g.fillRect(URN_X - 8 + i * 3, y - 9, 2, 2)
      }
    }
  }

  private renderMenu(g: CanvasRenderingContext2D) {
    const m = this.menu!
    g.fillStyle = rgba(INK, 0.78)
    g.fillRect(0, 26, W, H - 26)
    drawText(g, 'COCOA COUNTER', W / 2, 44, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[3],
      outline: INK,
      shadow: RAMPS.ember[1],
    })
    const step = m.items.length > 5 ? 13 : 17
    m.items.forEach((item, i) => {
      const label =
        item === 'continue'
          ? `CONTINUE: ${VENUES[this.stored!.tour!.venue]!.name}`
          : item === 'tour'
            ? 'THE COZY CAFE TOUR'
            : item === 'double'
              ? 'DOUBLE SHIFT'
              : item === 'daily'
                ? 'DAILY SPECIAL'
                : item === 'bonusBar'
                  ? 'BONUS BAR'
                  : item === 'medals'
                    ? 'MEDAL BOARD'
                    : item === 'battle'
                      ? 'BARISTA BATTLE'
                      : 'ENDLESS SHIFT'
      const on = i === m.cursor
      if (on) hudPanel(g, 30, 65 + i * step, W - 60, step - 1, RAMPS.earth)
      drawText(g, label, W / 2, 67 + i * step, {
        align: 'center',
        color: on ? '#ffffff' : RAMPS.cream[2],
        outline: INK,
      })
    })
    const hint =
      m.items[m.cursor] === 'endless'
        ? 'A NEW PATRON EVERY ROUND. NO END.'
        : m.items[m.cursor] === 'double'
          ? 'TWO PATRONS, FASTER EMPTIES, MORE ORDERS'
          : 'FIVE CAFES. FIVE GOLDEN MUGS UNLOCK THE DINER.'
    drawText(
      g,
      m.items[m.cursor] === 'daily'
        ? this.daily.day
        : m.items[m.cursor] === 'bonusBar'
          ? 'REPLAY UNLOCKED BONUSES'
          : m.items[m.cursor] === 'medals'
            ? 'CHECK YOUR SHIFT MEDALS'
            : m.items[m.cursor] === 'battle'
              ? 'MOST HAPPY PATRONS WINS'
              : hint,
      W / 2,
      178,
      {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      },
    )
    this.renderGoldenRow(g, 190)
    drawText(g, 'UP/DOWN, THEN A', W / 2, 220, {
      align: 'center',
      color: RAMPS.cream[2],
      outline: INK,
    })
  }

  private renderExtraMenu(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(INK, 0.88)
    g.fillRect(0, 26, W, H - 26)
    const title =
      this.stage === 'medals'
        ? 'MEDAL BOARD'
        : this.stage === 'bonusMenu'
          ? 'BONUS BAR'
          : this.resultTitle
    drawText(g, title, W / 2, 44, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    if (this.stage === 'bonusMenu') {
      COCOA_BONUSES.forEach((id, i) => {
        const y = 72 + i * 24
        if (i === this.extraCursor)
          hudPanel(g, 22, y - 4, W - 44, 20, RAMPS.earth)
        drawText(
          g,
          this.bonusUnlocked.has(id)
            ? BONUSES[id].name
            : 'LOCKED - ' + BONUSES[id].name,
          W / 2,
          y,
          {
            align: 'center',
            color: this.bonusUnlocked.has(id) ? RAMPS.cream[4] : RAMPS.cream[2],
          },
        )
      })
    } else if (this.stage === 'medals') {
      const venue = VENUES[this.extraCursor]!
      drawText(g, '< ' + venue.name + ' >', W / 2, 76, {
        align: 'center',
        color: RAMPS.gold[3],
      })
      drawText(g, 'SHIFT    NO SPILL    FULL HOUSE    BIG TIPPER', W / 2, 100, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      for (let shift = 1; shift <= TOUR_SHIFTS; shift++) {
        const mask = this.medals[medalKey(this.extraCursor, shift)] ?? 0
        const y = 110 + shift * 19
        drawText(g, String(shift), 32, y, { color: RAMPS.cream[4] })
        ;[1, 2, 4].forEach((bit, i) =>
          shadedOrb(
            g,
            104 + 88 * i,
            y + 3,
            5,
            mask & bit ? RAMPS.gold : RAMPS.steel,
          ),
        )
      }
      drawText(g, 'BIG TIPPER: ' + TIP_MEDAL + ' TIP COINS', W / 2, 206, {
        align: 'center',
        color: RAMPS.gold[3],
      })
    } else {
      drawText(g, this.resultLine, W / 2, 94, {
        align: 'center',
        color: RAMPS.cream[4],
      })
      if (this.mode === 'battle')
        drawText(
          g,
          'TIP COINS ' + this.collectedTips[0] + ' : ' + this.collectedTips[1],
          W / 2,
          122,
          { align: 'center', color: RAMPS.gold[4] },
        )
    }
    drawText(
      g,
      this.stage === 'modeEnd' ? 'A TO FINISH' : 'DIRECTIONS  A SELECT  B BACK',
      W / 2,
      225,
      { align: 'center', color: RAMPS.cream[4] },
    )
  }

  /** The golden mugs won so far, one slot per venue. */
  private renderGoldenRow(g: CanvasRenderingContext2D, y: number) {
    drawText(
      g,
      `GOLDEN MUGS ${MAIN_VENUES.filter((v) => this.golden.has(v.id)).length}/${MAIN_VENUES.length}`,
      W / 2,
      y,
      {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      },
    )
    MAIN_VENUES.forEach((v, i) => {
      const x = W / 2 - (MAIN_VENUES.length - 1) * 10 + i * 20
      const won = this.golden.has(v.id)
      if (won) glow(g, x, y + 16, 9, RAMPS.gold[3], 0.5)
      drawSprite(g, won ? GOLD_MUG : EMPTY_MUG, x, y + 21, {
        anchor: 'feet',
        alpha: won ? 1 : 0.5,
      })
    })
  }

  private renderTitle(g: CanvasRenderingContext2D) {
    const v = this.venue
    g.fillStyle = rgba(INK, 0.62)
    g.fillRect(0, 60, W, 120)
    drawText(g, `VENUE ${this.venueIndex + 1}`, W / 2, 70, {
      align: 'center',
      color: RAMPS.cream[3],
      outline: INK,
    })
    drawText(g, v.name, W / 2, 84, {
      scale: 2,
      align: 'center',
      color: '#ffffff',
      outline: INK,
      shadow: RAMPS.ember[1],
    })
    drawText(g, v.tagline, W / 2, 106, {
      align: 'center',
      color: RAMPS.gold[3],
      outline: INK,
    })
    const menu = TOPPING_ORDER.filter((t) => v.menu[t]).map(
      (t) => `${DRINKS[v.menu[t]!].name}: ${TOPPINGS[t].pour}`,
    )
    menu.forEach((line, i) =>
      drawText(g, line, W / 2, 122 + i * 10, {
        align: 'center',
        color: RAMPS.cream[4],
        outline: INK,
      }),
    )
    const won = this.golden.has(v.id)
    drawText(
      g,
      v.id === 'rainbow'
        ? 'FIVE GOLDEN MUGS: EXTRA MUG-BOT!'
        : won
          ? `${v.golden}: WON!`
          : `NO SPILLS IN A SHIFT: ${v.golden}`,
      W / 2,
      160,
      { align: 'center', color: RAMPS.gold[4], outline: INK },
    )
  }

  private renderShop(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(INK, 0.8)
    g.fillRect(0, 26, W, H - 26)
    drawText(g, 'THE CAFE FUND', W / 2, 34, {
      scale: 2,
      align: 'center',
      color: RAMPS.gold[3],
      outline: INK,
    })
    shadedOrb(g, W / 2 - 30, 58, 4, RAMPS.gold)
    drawText(g, `${this.fund} IN TIPS`, W / 2 - 22, 55, {
      color: RAMPS.gold[4],
      outline: INK,
    })
    const rows = [...UPGRADES.map((u) => u.id), 'done' as const]
    rows.forEach((id, i) => {
      const y = 70 + i * 24
      const on = i === this.shopCursor
      if (on) hudPanel(g, 14, y - 3, W - 28, 22, RAMPS.earth)
      if (id === 'done') {
        drawText(
          g,
          `ON TO ${VENUES[this.venueIndex + 1]?.name ?? 'THE ROAD'}`,
          W / 2,
          y + 4,
          {
            align: 'center',
            color: on ? '#ffffff' : RAMPS.cream[2],
            outline: INK,
          },
        )
        return
      }
      const u = UPGRADES[i]!
      const owned = this.upgrades.has(u.id)
      drawText(g, u.name, 20, y, {
        color: owned ? RAMPS.leaf[3] : on ? '#ffffff' : RAMPS.cream[3],
        outline: INK,
      })
      drawText(g, owned ? 'OWNED' : `${u.price}`, W - 20, y, {
        align: 'right',
        color: owned
          ? RAMPS.leaf[3]
          : u.price <= this.fund
            ? RAMPS.gold[4]
            : RAMPS.ember[3],
        outline: INK,
      })
      drawText(g, u.does, 20, y + 9, { color: RAMPS.cream[1], outline: INK })
    })
    drawText(g, 'UP/DOWN, A TO BUY', W / 2, 228, {
      align: 'center',
      color: RAMPS.cream[2],
      outline: INK,
    })
  }

  private renderTourEnd(g: CanvasRenderingContext2D) {
    g.fillStyle = rgba(INK, 0.7)
    g.fillRect(0, 60, W, 130)
    drawText(
      g,
      this.venue.id === 'rainbow'
        ? 'THE RAINBOW PHOTO!'
        : 'THE TOUR IS COMPLETE!',
      W / 2,
      74,
      {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.ember[1],
      },
    )
    drawText(
      g,
      this.venue.id === 'rainbow'
        ? 'ALL THE REGULARS SING TOGETHER'
        : 'FIVE GOLDEN MUGS OPEN THE DINER',
      W / 2,
      98,
      {
        align: 'center',
        color: RAMPS.gold[3],
        outline: INK,
      },
    )
    drawText(g, 'DOUBLE SHIFT UNLOCKED!', W / 2, 110, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    this.renderGoldenRow(g, 140)
    if (this.venue.id === 'rainbow') {
      for (let i = 0; i < ROBOT_COLORS.length; i++) {
        const look = ROBOT_LOOKS.get(ROBOT_COLORS[i]!)!
        drawSprite(
          g,
          look.happy[Math.floor(this.tick / 12) % 2]!,
          105 + i * 28,
          186,
          { anchor: 'feet' },
        )
      }
    }
  }

  private renderHud(g: CanvasRenderingContext2D) {
    hudPanel(g, 3, 3, 84, 20, RAMPS.earth)
    drawText(g, String(this.score).padStart(6, '0'), 9, 5, {
      scale: 2,
      color: RAMPS.gold[3],
      shadow: INK,
    })
    const waiting = this.toSpawn + this.robots.length + this.gulls.length
    hudPanel(g, 90, 3, 70, 20, RAMPS.earth)
    drawText(g, `THIRSTY ${waiting}`, 95, 5, {
      color: RAMPS.cream[3],
      outline: INK,
    })
    drawText(g, `MOPS ${this.mops}`, 95, 14, {
      color: this.mops > 0 ? RAMPS.teal[3] : RAMPS.ember[3],
      outline: INK,
    })
    // Spare mug-bots.
    const spares = this.lives - 1
    if (spares > 0) {
      drawSprite(g, FULL_MUG, 138, 21, { anchor: 'feet' })
      drawText(g, `X${spares}`, 145, 14, {
        color: RAMPS.cream[3],
        outline: INK,
      })
    }
    this.renderCozyPanel(g, 163, 3)
    if (this.seats === 2 && this.stage === 'play') {
      drawText(
        g,
        this.mode === 'battle'
          ? 'P1 ' + this.happy[0] + '  P2 ' + this.happy[1]
          : 'HAND-OFFS ' + this.handoffs,
        W / 2,
        H - 8,
        { align: 'center', color: RAMPS.gold[4], outline: INK },
      )
    }
    hudPanel(g, W - 86, 3, 83, 20, RAMPS.earth)
    drawText(g, `HI ${Math.max(this.hiScore, this.score)}`, W - 8, 5, {
      align: 'right',
      color: RAMPS.pink[3],
      outline: INK,
    })
    const where =
      this.mode === 'endless'
        ? `ROUND ${this.level}`
        : this.stage === 'bonus'
          ? 'BONUS'
          : this.stage === 'shop'
            ? 'CAFE FUND'
            : this.shift === RUSH_HOUR
              ? 'RUSH HOUR'
              : `SHIFT ${this.shift}/${TOUR_SHIFTS}`
    drawText(g, where, W - 8, 14, {
      align: 'right',
      color: RAMPS.rust[4],
      outline: INK,
    })
    if (this.banner && this.stage === 'play') {
      drawText(g, this.banner.text, W / 2, 96, {
        scale: 2,
        align: 'center',
        color: '#ffffff',
        outline: INK,
        shadow: RAMPS.ember[1],
      })
      if (this.banner.sub)
        drawText(g, this.banner.sub, W / 2, 116, {
          align: 'center',
          color: RAMPS.gold[3],
          outline: INK,
        })
      if (this.banner.note)
        drawText(g, this.banner.note, W / 2, 128, {
          align: 'center',
          color: RAMPS.cream[4],
          outline: INK,
        })
    }
  }

  /** The Cozy meter, the Rush combo and the Cafe Fund. */
  private renderCozyPanel(g: CanvasRenderingContext2D, px: number, py: number) {
    hudPanel(g, px, py, 68, 20, RAMPS.earth)
    const full = this.cozy >= COZY.max
    const blink = Math.floor(this.tick / 10) % 2 === 0
    drawText(g, 'COZY', px + 5, py + 2, {
      color: full && blink ? '#ffffff' : RAMPS.pink[3],
      outline: INK,
    })
    const barX = px + 31
    const barW = 32
    const fill =
      this.singing > 0 ? this.singing / this.singTicks : this.cozy / COZY.max
    g.fillStyle = INK
    g.fillRect(barX - 1, py + 2, barW + 2, 7)
    g.fillStyle = RAMPS.night[2]
    g.fillRect(barX, py + 3, barW, 5)
    g.fillStyle =
      this.singing > 0
        ? RAMPS.gold[3]
        : full && blink
          ? '#ffffff'
          : RAMPS.pink[3]
    g.fillRect(barX, py + 3, Math.round(barW * fill), 5)
    g.fillStyle = rgba('#ffffff', 0.35)
    g.fillRect(barX, py + 3, Math.round(barW * fill), 1)
    if (full && this.singing === 0) {
      if (blink)
        drawText(g, 'B: SING!', px + 34, py + 11, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      return
    }
    const mult = this.multiplier()
    drawText(g, `X${mult}`, px + 5, py + 11, {
      color: mult > 1 ? RAMPS.gold[3] : RAMPS.cream[2],
      outline: INK,
    })
    // Pips toward the next Rush step.
    const pips =
      mult >= RUSH_COMBO.max ? RUSH_COMBO.step : this.streak % RUSH_COMBO.step
    for (let i = 0; i < RUSH_COMBO.step; i++) {
      g.fillStyle = INK
      g.fillRect(px + 19 + i * 4, py + 12, 3, 5)
      g.fillStyle = i < pips ? RAMPS.gold[3] : RAMPS.night[2]
      g.fillRect(px + 19 + i * 4, py + 13, 2, 3)
    }
    shadedOrb(g, px + 41, py + 14, 3, RAMPS.gold)
    drawText(g, String(Math.min(this.fund, 999)), px + 46, py + 11, {
      color: RAMPS.gold[4],
      outline: INK,
    })
  }
}

// --- static layers -------------------------------------------------------------

/** One counter's slice of the night outside: banded sky, a moonlit ridge, snow and pines. */
function paintNight(k: CanvasRenderingContext2D, r: number) {
  const y = rowY(r)
  const top = y - 40
  bandedGradient(
    k,
    0,
    top,
    W,
    44,
    [
      RAMPS.night[0],
      RAMPS.night[1],
      RAMPS.night[2],
      RAMPS.purple[1],
      RAMPS.sky[1],
    ],
    2,
  )
  if (r === 0) {
    glow(k, 140, y - 29, 12, RAMPS.cream[3], 0.35)
    shadedOrb(k, 140, y - 29, 4, RAMPS.cream, { outline: null })
  }
  drawRidge(k, ridge(90 + r, W, 6, 3), {
    base: y - 21,
    bottom: y + 4,
    width: W,
    step: 3,
    fill: mix(RAMPS.night[3], RAMPS.steel[1], 0.4),
    rim: mix(RAMPS.steel[3], RAMPS.purple[3], 0.5),
  })
  drawRidge(k, ridge(140 + r, W, 3, 4), {
    base: y - 18,
    bottom: y + 4,
    width: W,
    fill: SNOW,
    rim: '#ffffff',
  })
  // The snowfield falls away into the dark below the horizon.
  bandedGradient(
    k,
    0,
    y - 15,
    W,
    19,
    [SNOW, mix(SNOW, RAMPS.night[2], 0.5), RAMPS.night[2]],
    2,
  )
  const rand = backdropRng(170 + r)
  for (const o of OPENINGS) {
    const pines = o.w > DOOR_W ? 2 : 1
    for (let i = 0; i < pines; i++) {
      const px = o.x + 3 + Math.floor(rand() * (o.w - 6))
      drawSprite(k, PINE_SPRITE, px, y - 18 + Math.floor(rand() * 2), {
        anchor: 'feet',
      })
    }
  }
}

/** One counter's slice of the summer day outside: blue sky, a sun, the sea and the sand. */
function paintBeach(k: CanvasRenderingContext2D, r: number) {
  const y = rowY(r)
  const top = y - 40
  bandedGradient(
    k,
    0,
    top,
    W,
    20,
    [RAMPS.sky[2], RAMPS.sky[3], RAMPS.sky[4]],
    2,
  )
  if (r === 0) {
    glow(k, 140, y - 31, 14, RAMPS.gold[4], 0.5)
    shadedOrb(k, 140, y - 31, 5, RAMPS.gold, { outline: null })
  }
  const rand = backdropRng(300 + r)
  for (let i = 0; i < 4; i++) {
    const cx = Math.floor(rand() * W)
    k.fillStyle = rgba('#ffffff', 0.8)
    k.fillRect(cx, top + 4 + Math.floor(rand() * 6), 10, 2)
    k.fillRect(cx + 2, top + 3 + Math.floor(rand() * 6), 6, 1)
  }
  // The sea, then the beach running down to the boardwalk.
  bandedGradient(
    k,
    0,
    top + 20,
    W,
    8,
    [RAMPS.teal[2], RAMPS.teal[3], RAMPS.teal[2]],
    2,
  )
  bandedGradient(
    k,
    0,
    top + 28,
    W,
    16,
    [RAMPS.gold[4], RAMPS.gold[3], RAMPS.gold[2]],
    2,
  )
  for (const o of OPENINGS) {
    if (o.w <= DOOR_W) continue
    // A beach umbrella in each window.
    const ux = o.x + 4 + Math.floor(rand() * (o.w - 8))
    k.fillStyle = RAMPS.earth[1]
    k.fillRect(ux, y - 28, 1, 10)
    k.fillStyle = rand() < 0.5 ? RAMPS.pink[3] : RAMPS.ember[3]
    k.fillRect(ux - 5, y - 30, 11, 2)
    k.fillRect(ux - 3, y - 31, 7, 1)
  }
}

/** A gap in the boardwalk: missing planks and the sand showing through. */
function paintGap(
  k: CanvasRenderingContext2D,
  y: number,
  gap: { x: number; w: number },
) {
  k.fillStyle = INK
  k.fillRect(gap.x - 1, y - 1, gap.w + 2, 14)
  bandedGradient(
    k,
    gap.x,
    y,
    gap.w,
    12,
    [RAMPS.gold[2], RAMPS.gold[3], RAMPS.gold[2], RAMPS.earth[2]],
    3,
  )
  k.fillStyle = RAMPS.gold[4]
  k.fillRect(gap.x + 2, y + 3, 2, 1)
  k.fillRect(gap.x + gap.w - 5, y + 7, 2, 1)
}

/** The cafe itself, painted once with the windows and doors left open onto the night. */
function paintCafe(
  k: CanvasRenderingContext2D,
  venue: VenueDef,
  /** False over a painted back wall: only the beam, counters and floor. */
  walls = true,
) {
  const skin = SKINS[venue.id]
  // The ceiling beam behind the HUD.
  bandedGradient(
    k,
    0,
    0,
    W,
    HUD_H,
    [skin.woodDark[2], skin.woodDark[1], skin.woodDark[0]],
    3,
  )
  k.fillStyle = skin.woodDark[3]
  k.fillRect(0, 0, W, 1)
  if (walls) for (let r = 0; r < ROWS; r++) paintWall(k, r, skin)
  for (let r = 0; r < ROWS; r++) paintCounter(k, r, skin, venue.counters[r]!)
  // A strip of checked floor under the last counter.
  const floor = rowY(ROWS - 1) + 13
  for (let x = 0; x < W; x += 8) {
    for (let y = floor; y < H; y += 4) {
      k.fillStyle = ((x + y) / 4) % 2 ? skin.woodDark[1] : skin.woodDark[2]
      k.fillRect(x, y, 8, 4)
    }
  }
  for (let r = 0; r < ROWS; r++) {
    k.fillStyle = rgba(INK, 0.55)
    k.fillRect(0, rowY(r) + 13, W, 2)
  }
}

function paintWall(k: CanvasRenderingContext2D, r: number, skin: Skin) {
  const y = rowY(r)
  const top = y - 40
  const rand = backdropRng(200 + r)
  // Striped wallpaper in HDMA bands: shadowed under the counter above, lamplit in the middle.
  for (let x = 0; x < W; x += 8) {
    const lit = (x / 8) % 2 === 0
    bandedGradient(
      k,
      x,
      top,
      8,
      40,
      lit
        ? [skin.wall[0], skin.wall[2], skin.wall[3], skin.wall[2], skin.wall[1]]
        : [
            skin.wall[0],
            skin.wall[1],
            skin.wall[2],
            skin.wall[1],
            skin.wall[0],
          ],
      2,
    )
    if (lit) {
      k.fillStyle = rgba(RAMPS.gold[3], 0.22)
      for (let dy = 6; dy < 28; dy += 9) {
        k.fillRect(x + 3, top + dy, 2, 1)
        k.fillRect(x + 2, top + dy + 1, 4, 1)
        k.fillRect(x + 3, top + dy + 2, 2, 1)
      }
    }
  }
  // Warm pools of lamplight on the wall under each lamp.
  for (const lx of GAPS) glow(k, lx, y - 26, 24, RAMPS.gold[2], 0.22)
  // Wainscot planks and a chair rail.
  bandedGradient(k, 0, y - 11, W, 11, [skin.woodDark[1], skin.woodDark[2]], 2)
  for (let x = 4; x < W; x += 10) {
    k.fillStyle = skin.woodDark[0]
    k.fillRect(x, y - 11, 1, 11)
    k.fillStyle = rgba(skin.woodDark[3], 0.5)
    k.fillRect(x + 1, y - 11, 1, 11)
  }
  k.fillStyle = INK
  k.fillRect(0, y - 14, W, 1)
  k.fillStyle = skin.wood[3]
  k.fillRect(0, y - 13, W, 1)
  k.fillStyle = skin.wood[1]
  k.fillRect(0, y - 12, W, 1)
  // Windows onto the snow: a bevelled frame, a cleared pane, muntins, frost and a sill.
  for (const wx of WINDOWS_X) {
    const wy = y + WIN_TOP
    glow(k, wx + WIN_W / 2, wy + WIN_H / 2, 26, RAMPS.sky[2], 0.18)
    bevel(k, wx - 3, wy - 3, WIN_W + 6, WIN_H + 6, skin.wood)
    k.clearRect(wx, wy, WIN_W, WIN_H)
    k.fillStyle = skin.wood[2]
    k.fillRect(wx + WIN_W / 2 - 1, wy, 2, WIN_H)
    k.fillRect(wx, wy + 8, WIN_W, 1)
    k.fillStyle = skin.wood[3]
    k.fillRect(wx + WIN_W / 2 - 1, wy, 1, WIN_H)
    k.fillStyle = rgba('#ffffff', 0.55)
    for (const [fx, flip] of [
      [wx, 1],
      [wx + WIN_W - 1, -1],
    ] as const) {
      k.fillRect(fx + (flip < 0 ? -2 : 0), wy + WIN_H - 1, 3, 1)
      k.fillRect(fx + (flip < 0 ? -1 : 0), wy + WIN_H - 2, 2, 1)
      k.fillRect(fx, wy + WIN_H - 3, 1, 1)
    }
    bevel(k, wx - 5, wy + WIN_H + 2, WIN_W + 10, 3, skin.wood, { depth: 1 })
  }
  // The doorway the robots walk in from, warm light catching its post.
  bevel(k, 0, y + DOOR_TOP - 3, DOOR_W + 4, 3, skin.wood, { depth: 1 })
  k.clearRect(0, y + DOOR_TOP, DOOR_W, -DOOR_TOP)
  bevel(k, DOOR_W, y + DOOR_TOP, 3, -DOOR_TOP, skin.wood, { depth: 1 })
  k.fillStyle = RAMPS.gold[3]
  k.fillRect(DOOR_W + 1, y + DOOR_TOP + 1, 1, -DOOR_TOP - 2)
  // Lamps over little shelves of cafe things.
  GAPS.forEach((lx, i) => {
    k.fillStyle = INK
    k.fillRect(lx, top, 1, 3)
    drawSprite(k, LAMP_SPRITE, lx - 5, top + 3, { anchor: 'topleft' })
    if (r === 1 && i === 1) {
      // A chalkboard menu.
      bevel(k, lx - 17, y - 32, 36, 13, skin.wood, { depth: 1 })
      k.fillStyle = mix(RAMPS.leaf[0], RAMPS.night[1], 0.5)
      k.fillRect(lx - 15, y - 30, 32, 9)
      drawText(k, skin.board, lx + 1, y - 29, {
        align: 'center',
        color: RAMPS.cream[3],
      })
      return
    }
    bevel(k, lx - 15, y - 22, 32, 3, skin.wood, { depth: 1 })
    const first = Math.floor(rand() * skin.shelf.length)
    for (let j = 0; j < 3; j++) {
      const item = skin.shelf[(first + j) % skin.shelf.length]!
      drawSprite(k, item, lx - 9 + j * 10, y - 22, { anchor: 'feet' })
    }
  })
}

function paintCounter(
  k: CanvasRenderingContext2D,
  r: number,
  skin: Skin,
  counter: CounterDef,
) {
  const y = rowY(r)
  const left = DOOR_W
  const right = TAP_X + 15
  const w = right - left
  const rand = backdropRng(260 + r)
  // The top: ink edge, a lit back lip, grained boards and a shadowed front edge.
  k.fillStyle = INK
  k.fillRect(left - 1, y - 1, w + 2, 14)
  k.fillStyle = skin.wood[4]
  k.fillRect(left, y, w, 1)
  k.fillStyle = skin.wood[3]
  k.fillRect(left, y + 1, w, 2)
  k.fillStyle = skin.wood[2]
  k.fillRect(left, y + 3, w, 1)
  for (let i = 0; i < 30; i++) {
    k.fillStyle = rand() < 0.5 ? skin.wood[2] : skin.wood[4]
    k.fillRect(
      left + Math.floor(rand() * (w - 8)),
      y + 1 + Math.floor(rand() * 2),
      3 + Math.floor(rand() * 6),
      1,
    )
  }
  // The front: bevelled panels with grain, over a brass foot rail.
  k.fillStyle = skin.woodDark[0]
  k.fillRect(left, y + 5, w, 6)
  for (let x = left; x < right - 4; x += 24) {
    const pw = Math.min(22, right - x - 2)
    bevel(k, x + 1, y + 5, pw, 6, skin.woodDark, { depth: 1, outline: null })
    k.fillStyle = skin.woodDark[1]
    k.fillRect(x + 4 + Math.floor(rand() * 6), y + 7, 8, 1)
  }
  k.fillStyle = RAMPS.gold[1]
  k.fillRect(left, y + 11, w, 1)
  k.fillStyle = RAMPS.gold[3]
  for (let x = left + 6; x < right; x += 24) k.fillRect(x, y + 11, 3, 1)
  // The urn's stand, and the urn.
  bevel(k, right + 2, y, W - right - 2, 12, skin.woodDark, { depth: 1 })
  bevel(k, right + 3, y, W - right - 4, 2, RAMPS.steel, {
    depth: 1,
    outline: null,
  })
  drawSprite(k, skin.urn, URN_X, y, { anchor: 'feet' })
  if (counter.feature === 'bumper') {
    bevel(k, 155, y - 5, 10, 9, RAMPS.gold, { depth: 1 })
  }
  if (counter.gap) paintGap(k, y, counter.gap)
}

/** The table guide: orders, the Cozy meter and the Endless Shift. */
export function cocoaGuide(): ArcadeGuidePage[] {
  return [
    {
      title: 'READ THE BUBBLE',
      scale: 1,
      lines: [
        'EVERY ROBOT SHOWS WHAT IT WANTS IN A BUBBLE.',
        ...TOPPING_ORDER.map((t) => `${TOPPINGS[t].name}: ${TOPPINGS[t].pour}`),
        'THE WRONG DRINK IS HANDED BACK FULL: CATCH IT!',
        'CATCH EVERY EMPTY. NO ROBOT MAY REACH THE URN.',
        'THE MOP-BOT MOPS TWO SPILLS PER MUG-BOT.',
      ],
    },
    {
      title: 'THE COZY METER',
      scale: 1,
      lines: [
        'RIGHT DRINKS, CAUGHT EMPTIES AND TIPS FILL IT.',
        'A CLEAN ROUND OF RIGHT DRINKS FILLS IT RIGHT UP.',
        'FULL? PRESS B FOR THE SING-ALONG: EVERYONE',
        'STOPS TO SWAY FOR 5 SECONDS. PICK YOUR MOMENT.',
        'TIPS ALSO PAY INTO THE CAFE FUND. GRAB THEM FAST.',
      ],
    },
    {
      title: 'RUSH AND JUGGLE',
      scale: 1,
      lines: [
        `EVERY ${RUSH_COMBO.step} CLEAN SERVES RAISE THE RUSH: X1 TO X${RUSH_COMBO.max}.`,
        'IT MULTIPLIES SERVES, DOOR BONUSES AND JUGGLES.',
        'A WRONG DRINK, A SPILL OR A LOST MUG ENDS IT.',
        'CATCH AN EMPTY AS A POUR GOES OUT: JUGGLE!',
        `EXTRA MUG-BOTS AT ${EXTRA_MUG_BOTS.map((s) => `${s / 1000}K`).join(', ')}.`,
      ],
    },
    {
      title: 'ENDLESS SHIFT',
      scale: 1,
      lines: [
        'SOMETHING NEW JOINS THE SHIFT EVERY ROUND:',
        ...ENDLESS_LADDER.map((u, i) => `ROUND ${i + 1}: ${u.banner}`),
        `FROM ROUND ${RUSH_AFTER + 1} THE RUSH NEVER STOPS CLIMBING:`,
        'MORE ROBOTS, QUICKER FEET, FANCIER ORDERS,',
        'CLOSER ARRIVALS AND FASTER EMPTIES, IN TURN.',
      ],
    },
    {
      title: 'THE COZY CAFE TOUR',
      scale: 1,
      lines: [
        'EACH CAFE: 4 SHIFTS, A RUSH HOUR REGULAR,',
        'A BONUS ROUND, THEN THE CAFE FUND SHOP.',
        ...VENUES.flatMap((v) => [
          `${v.name}:`,
          `  RUSH HOUR: ${BOSSES[v.boss].name}`,
          v.id === 'rainbow'
            ? '  SECRET: ALL FIVE GOLDEN MUGS'
            : `  BONUS: ${BONUSES[v.bonus].name}`,
        ]),
        'BOARDWALK GAPS SINK SLOW MUGS: SERVE ROBOTS',
        'PAST A FAR GAP ONCE THEY HAVE CROSSED IT.',
        'MOONBASE MUGS FLOAT AND BOUNCE.',
        'BELTS CHANGE SPEED; TURNTABLES REDIRECT EMPTIES.',
        'NO SPILLS IN A SHIFT WINS THE GOLDEN MUG.',
        'PROGRESS SAVES AT EVERY CAFE.',
        'CAMPFIRE BUMPERS BOOST MUGS.',
        'DOUBLE SHIFT UNLOCKS AFTER A TOUR CLEAR.',
        'FIVE GOLDEN MUGS GRANT ONE EXTRA MUG-BOT.',
      ],
    },
    {
      title: 'WHO COMES IN',
      scale: 1,
      lines: (Object.keys(PATRONS) as PatronId[])
        .filter((p) => !PATRONS[p].boss && p !== 'thirsty')
        .flatMap((p) => [
          `${PATRONS[p].name}`,
          `  ${PATRONS[p].tell}`,
          `  ${PATRONS[p].answer}`,
        ]),
    },
    {
      title: 'TWO BARISTAS AND MODES',
      scale: 1,
      lines: [
        'TWO SEATS: SHARE ALL FOUR COUNTERS.',
        "CATCH YOUR PARTNER'S EMPTY: HAND-OFF BONUS.",
        'BATTLE: MOST HAPPY PATRONS WINS; TIPS BREAK TIES.',
        'DAILY SPECIAL: SAME MENU AND SEED FOR EVERYONE.',
        'BONUS BAR: REPLAY EACH BONUS YOU REACH.',
        'MEDALS: NO SPILL, FULL HOUSE, BIG TIPPER.',
      ],
    },
    {
      title: 'THE CAFE FUND',
      scale: 1,
      lines: [
        'TIPS PAY IN. SPEND THEM BETWEEN CAFES:',
        ...UPGRADES.map((u) => `${u.name} (${u.price}): ${u.does}`),
      ],
    },
  ]
}

const cocoaCounter: ArcadeGameModule = {
  create: (options) => new CocoaCounter(options),
  guide: () => cocoaGuide(),
}

export const create = cocoaCounter.create
export default cocoaCounter
