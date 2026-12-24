import type {
  ArcadeGameInstance,
  ArcadeGameModule,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import { emptyInput } from '../types'
import { emptyQuestState, recordQuestMetric } from '../../quests/engine'
import {
  BONEYARD_ART,
  DRYDOCK_ART,
  drydockRollInterior,
  isDrydockHullCell,
  KELPGLASS_ART,
  CANOPY_ART,
  isCanopyPlankCell,
  MOONPOOL_ART,
  LIGHTHOUSE_ART,
  lighthouseInteriorArt,
  laundryArt,
  laundryBackdropArt,
  laundryLineSlots,
  bazaarArt,
  bazaarLanternFade,
  reservoirArt,
  reservoirDamFade,
  pagodaArt,
  pumpArchivesArt,
  WINDFALL_ART,
  COTTONGEAR_ART,
  COTTONGEAR_CODE,
  cottongearCarArt,
  cottongearCanopyArt,
  cottongearLoopBackdrop,
  cottongearTunnelInterior,
  coverCrop,
  STRONGMAN_CODE,
  strongmanBackdrops,
  strongmanBigTopBackdrop,
  strongmanFunhousePanels,
  strongmanPropArt,
  strongmanTentCanopy,
  STRONGMAN_ART,
  mirrorGalleryBackdrop,
  mirrorHallArt,
  mirrorHallBackdrop,
  isRodRunGirderCell,
  gondolaArt,
  gondolaBackdropArt,
  gondolaBasketSprite,
  gondolaWeathercockSprite,
  gondolaWinchBackdrop,
  gondolaWinchCrop,
  GONDOLA_BLADE_SPAR,
  rodRunArt,
  silicaArt,
  silicaArchSprite,
  glowpipeArt,
  quartzKeepArt,
  quartzCuttingBackdrop,
  longDropArt,
  geodeFilterArt,
  geodeFilterAlcoveSlot,
  longDropArtSlots,
  neonTilesArt,
  neonTilesArtSlots,
  neonRooftopsFade,
  chimneyRooftopsFade,
  teahouseArt,
  teahouseGardenFade,
  teahouseCabinetSlot,
  teahouseKettleSlot,
  TEAHOUSE_SCREEN_HEIGHT,
  chimneyChaseArt,
  skySiphonArt,
  skySiphonInteriorFade,
  curatorsGalleryArt,
  curatorsStudioFade,
  curatorsPlinthSlots,
  CURATORS_FRAME_OPENING,
  spillwayBastionArt,
  spillwayInteriorFade,
  valveheartArt,
  valveheartFade,
  spillwayGatehouseSlot,
  orchardUpdraftArt,
  upperSkyBackdropFade,
  cloudwellArt,
  cloudwellBankSlots,
  cloudwellVentSlots,
  cloudwellRimSlot,
  prismRainArt,
  lanternCometArt,
  HEADWATER_ART,
  headwaterArt,
  headwaterIsletSlots,
  lanternBargeSlots,
  lanternCrateSlots,
  LANTERN_COMET_HEAD,
  orchardBackdropFade,
  orchardCloudSlots,
  skySiphonValveSlot,
  skySiphonWindowSlots,
  chimneyBellSlot,
  chimneyFlueSlot,
  CHIMNEY_SOOT_CREST_HEIGHT,
  CHIMNEY_LANTERN_HEIGHT,
  echoSluiceArt,
  echoAqueductFade,
  echoControlSprite,
  echoGalleryBackdrop,
  echoGalleryCrop,
  echoGatePieces,
  ECHO_GALLERY_WATER_ALPHA,
  ECHO_GATE_BAND,
  ECHO_HUSH_BAND,
  hallOfHumsArt,
  hallOfHumsDoorSprite,
  hallOfHumsGalleryTiles,
  hallOfHumsHauntSprite,
  hallOfHumsOrganBays,
  hallOfHumsRoomBackdrops,
  hallOfHumsWhisperBackdrop,
  hallOfHumsWhisperCrop,
  HALL_OF_HUMS_ROOM_SHADE,
  HALL_OF_HUMS_WHISPER_SHADE,
  glowpipeCavernFade,
  glowpipeLampBackdrop,
  glowpipeLampCrop,
  glowpipeMineBackdrop,
  glowpipePipeBox,
  GLOWPIPE_LAMP_FOCUS,
  GLOWPIPE_MINE_FOCUS,
  GLOWPIPE_MINE_SHADE,
  GLOWPIPE_STONE_HEIGHT,
  silicaCaveFade,
  silicaDripBackdrop,
  silicaDripCrop,
  SILICA_FACE_HEIGHT,
  SILICA_PRISM_HEIGHT,
  rodRunBackdropArt,
  rodRunCoilBackdrop,
  rodRunCoilCrop,
  rodRunGirderDraws,
  rodRunTransformerSprite,
  ROD_RUN_ROD_HEIGHT,
  airshipArt,
  airshipBackdropArt,
  airshipHoldBackdrop,
  airshipHookSprite,
  thunderArt,
  thunderHouseBackdrop,
  thunderHouseCrop,
  thunderMastSprite,
  thunderSkyFade,
  THUNDER_GAUGE_HEIGHT,
  ropewayArt,
  ropewayBackdropArt,
  ropewayCarSprite,
  ropewayRoomBackdrops,
  ropewayStationBooth,
  riggingArt,
  riggingPoleBackdrop,
  innArt,
  innBackdropArt,
  innBackdropBand,
  innFurnitureSprite,
  innTowerBackdrop,
  innWindowSprite,
  INN_VANE_PIVOT,
  INN_VANE_WIDTH,
  riggingTentBackdrop,
  calliopeArt,
  calliopeBackdropArt,
  calliopeOrganSprite,
  calliopePistonSprite,
  calliopeRoomBackdrops,
  clocktopArt,
  clocktopBackdropArt,
  clockSpireBackdropArt,
  clockSpireHandArt,
  clockSpireHandSlot,
  clocktopFaceSprite,
  clocktopGalleryBackdrops,
  clocktopGondolaSprite,
  CLOCKTOP_GALLERY_BAND,
  CALLIOPE_ORGAN_PIPES,
  CALLIOPE_ORGAN_PIPE_BOTTOM,
  windfallBackdropArt,
  windmillArt,
  windmillBackdropArt,
  windmillCloudSprite,
  windmillRoomBackdrops,
  windmillTowerSprite,
  WINDMILL_SAIL_SPAR,
  LAMPLIGHT_ART,
  LAMPLIGHT_CULVERT_TEXTURE,
  PARADE_ART,
  paradeFloatHullArt,
  lamplightBackdropArt,
  lamplightGantrySpans,
  isLamplightCulvertCell,
  keyedSprite,
  PLUMBER_ART,
  drawSprite,
  isBoneyardHullCell,
  isKelpWreckCell,
  kelpBellInterior,
  plumberHeroine,
  plumberStageArt,
  bluebellInteriorArt,
  bluebellSkyArt,
  drawBluebellFarSky,
  gen2VistaArt,
  loopingVideo,
  pauseLoopingVideo,
  stagePlate,
  tilePattern,
} from './savePlumberArt'
import {
  ENEMY_ANIMATIONS,
  bossAnimation,
  bossStillFlipX,
} from './savePlumberAnimations'
import { drawHeroine } from './savePlumberHeroineArt'
import { PAGODA_BELL_LOFT, STEEPWELL_ARENA } from './savePlumberPagoda'
import {
  BASTION_FOOT,
  EWER_BOW,
  EWER_DIZZY,
  EWER_DRIP_REACH,
  EWER_ECHO_BEAT,
  EWER_ECHO_DELAY,
  EWER_ECHO_REACH,
  EWER_GALE,
  EWER_MEDLEY,
  EWER_OPEN,
  EWER_POUR,
  EWER_REST,
  SPILLWAY_BASTION_NODE_ID,
  drawBackflowStep,
  drawEwer,
  drawFlowWarning,
  drawSpillwayCurtain,
} from './savePlumberSpillwayBastion'
import {
  COMET_SCROLL_LIT,
  LANTERN_COMET_NODE_ID,
  cometBehind,
  cometRideAt,
  drawCometNight,
  drawLanternComet,
  lanternCometLetter,
} from './savePlumberLanternComet'
import {
  drawHeadwaterFall,
  drawHeadwaterReach,
  drawHeadwaterSpring,
  HEADWATER_FALLS,
  HEADWATER_NODE_ID,
  HEADWATER_SOURCE,
} from './savePlumberHeadwater'
import {
  DOWNSTREAM_PANEL,
  downstreamFlows,
  downstreamWash,
  drawDownstreamGlints,
  drawDownstreamWash,
  drawTameHeart,
  hiddenValvePanel,
  type DownstreamPanel,
} from './savePlumberDownstream'
import {
  HEART_ESCAPE,
  HEART_GATE,
  SPIGOT_BEAT,
  SPIGOT_FRUIT_SPEED,
  SPIGOT_GALE,
  SPIGOT_OPEN,
  SPIGOT_PHASES,
  SPIGOT_REELING,
  SPIGOT_REST,
  SPIGOT_RING_DELAY,
  SPIGOT_RING_REACH,
  TEO_CELL,
  VALVEHEART_BACK_GATE,
  VALVEHEART_CODE,
  VALVEHEART_NODE_ID,
  VALVE_HALL,
  drawCellBars,
  drawHeartFlood,
  drawHeartGate,
  drawHeartGeyser,
  drawHeartValve,
  drawTeoKnock,
} from './savePlumberValveheart'
import {
  drawPrismDrop,
  prismDropAt,
  prismDropsPerLane,
} from './savePlumberPrismRain'
import {
  PLUMBER_GRAVITY_SCALE,
  PLUMBER_MODS_OFF,
  plumberModsActive,
  type PlumberMods,
} from './savePlumberModifiers'
import { drawHeroineMotion, isMotionHeroine } from './savePlumberPipMotion'
import {
  plumberCinematicClip,
  plumberCinematicPoster,
} from './savePlumberCinematics'
import {
  SOLID_BELT_LEFT,
  SOLID_BELT_RIGHT,
  SOLID_BLOCK,
  SOLID_BRIDGE,
  SOLID_CRATE,
  SOLID_GATE,
  SOLID_GROUND,
  SOLID_LADDER,
  SOLID_LEDGE,
  SOLID_LOCK,
  SOLID_SLOPE_DOWN,
  SOLID_SLOPE_UP,
  SOLID_SLUICE,
  SOLID_PIPE,
  SOLID_WATER,
  SOLID_EMPTY,
  fortTideDepth,
  SOLID_ICE,
  SOLID_SNOWBANK,
  SOLID_FRAGILE_ICE,
  TILE,
  CAMPAIGN,
  PUMP_READING_ROOM,
  PUMP_FINAL_BOOTHS,
  PUMP_TIDE_POOL,
  PUMP_EXHIBITS,
  PUMP_EXHIBIT_WIDTH,
  PUMP_EXHIBIT_ROWS,
  PUMP_FINAL_BOOTH_ROW,
  BULWARK,
  drydockCol,
  BARON_ARENA,
  WHARF_APPROACH_LENGTH,
  WHARF_CARGO_LENGTH,
  GEAR_COURSE_CODES,
  chapelCourse,
  chapelCacheCourse,
  roseRailsPowered,
  COTTAGE_PIPE_COLS,
  COTTAGE_PIPE_TOP,
  cottageRuns,
  type CottageRun,
  TINKERS_COTTAGE,
  BEEKEEPERS_COTTAGE,
  HONEY_CEILING_Y,
  HONEY_FALL_SPEED,
  HONEY_FLOOR_Y,
  HONEY_ROUND_FRAMES,
  HONEY_STRONG,
  HONEY_VENT_X,
  honeyLanterns,
  honeyLives,
  type HoneyLantern,
  KITEMAKERS_LOFT,
  KITE_CEILING_Y,
  KITE_FLOOR_Y,
  KITE_GOOD,
  KITE_HOST_SPEED,
  KITE_LOW_Y,
  KITE_REEL,
  KITE_RING_END_X,
  KITE_RING_RADIUS,
  KITE_RING_SPEED,
  KITE_RING_START_X,
  KITE_RING_Y,
  KITE_ROUND_FRAMES,
  KITE_STRONG,
  KITE_TOP_Y,
  KITE_TRAIL,
  kiteRings,
  type KiteRing,
  optionalCourse,
  optionalCourseAtNode,
  WILDWATER_COURSE_CODES,
  hushRoomWidth,
  hushDoorOffset,
  HUSH_CEILING_ROW,
  HUSH_FLOOR_ROW,
  hushDestination,
  hushDrip,
  BECALMED_INN_NODE_ID,
  INN,
  type InnWindow,
  HALL_OF_HUMS_NODE_ID,
  TEAHOUSE_NODE_ID,
  TEAHOUSE_SCREEN_OFFSET,
  TEAHOUSE_WHISTLE_TICKS,
  HUM,
  HUM_NOTES,
  type HumHall,
  type MazeRoom,
  CIDER_GUIDE_CROSSING,
  CIDER_DECOY_CROSSING,
  CIDER_HATCH_CROSSING,
  CIDER_GALLERY_SPEED,
  CIDER_DECOY_SPEED,
  CIDER_CHASE_CROSSING,
  CIDER_CHASE_LAG,
  LIGHTHOUSE_LENS_OFFSET,
  MIRROR_TICKET_WINDOW,
  MIRROR_CRACK,
  enclosedPipeRooms,
  parseStage,
  isSlope,
  railRowAt,
  slopeHeight,
  stageWorld,
  type CartLine,
  type CartSnag,
  type FruitPress,
  type PipeRoom,
  type Stage,
  type StageDef,
  GEODE_FILTER,
  BAZAAR_DRAIN,
  BAZAAR_ROADS,
  RESERVOIR_INTAKE_GRILLE,
  RESERVOIR_PUMP_GALLERY,
  BAZAAR_FINALES,
  BAZAAR_VENDOR_ROW,
  BAZAAR_ROAD_FLOOR,
  BAZAAR_ROAD_RETURN,
  type BazaarRoad,
  type WildwaterDef,
  NEON_ROOF_START,
  LAUNDRY,
  LAUNDRY_DRAGON,
  LAUNDRY_LINE_LEAP,
  neonSignLetter,
} from './savePlumberLevels'
import {
  PLUMBER_ROSTER,
  type PlumberSpecial,
  actionPoses,
  rosterFor,
  rosterHeroine,
  rosterIndex,
  rosterPortrait,
  seedForRoster,
  type RosterHeroine,
} from './savePlumberRoster'
import {
  PLUMBER_ENDING_COPY,
  archivePlumberRun,
  plumberRunId,
  PLUMBER_NAME_ALPHABET,
  PLUMBER_NAME_MAX,
  SLOT_COUNT,
  TOOL_ROLL_CAPACITY,
  plumberName,
  plumberFinaleEnding,
  readPlumberFile,
  mergePlumberAlbum,
  readPlumberSave,
  type PlumberFile,
  type PlumberPower,
  type PlumberRunMemory,
  type PlumberSave,
  type PlumberSlot,
  type PlumberTool,
} from './savePlumberSave'
import { exactCos, exactHypot, exactSin } from '../exactMath'
import { formatMakerTime } from './savePlumberMakerTrial'
import {
  betterPlumberTime,
  bestPlumberTime,
  plumberTimedCourse,
} from './savePlumberTimes'
import {
  completionPercent,
  secretExitCount,
  mapNode,
  newlyOpened,
  nodeReachable,
  nodeBuilt,
  nodeGearCode,
  SECRET_EXITS_READY,
  startId,
  stageNode,
  warpHeading,
  stepFrom,
  worldCompletion,
  worldMap,
  openPaths,
  type MapDirection,
  type MapNode,
  type MapPath,
  type MapProgress,
  type NodeKind,
} from './savePlumberOverworld'
import { drawSheetFrame, keyedSheet } from './savePlumberSheets'
import { PLUMBER_WORLDS, type PlumberWorld } from './savePlumberWorlds'
import { ENDLESS_PAD, buildEndlessZone } from './savePlumberEndless'
import type { MusicLoop } from '../sound'
import {
  beginChimes,
  CHIME_FREQUENCIES,
  CHIME_KEYS,
  CHIME_ROUNDS,
  chimePrizes,
  PROSPECTORS_CABIN_NODE,
  type ChimeRound,
} from './savePlumberChimes'
import {
  PLUMBER_ACTION_CUES,
  PLUMBER_BOSS_MUSIC,
  PLUMBER_JUMP_NOTES,
  PLUMBER_LAND_NOTES,
  PLUMBER_WORLD_MUSIC,
  PLUMBER_WILDWATER_MUSIC,
  playPlumberCue,
} from './savePlumberMusic'
import {
  PLUMBER_BOSS_FEATS,
  PLUMBER_ENDLESS_GOAL,
  plumberProgressFeats,
  rosterComplete,
  type PlumberFeat,
} from './savePlumberAchievements'

const W = 480
const H = 270

/** Faster burrows on each hit; final phase splits the light into four
 * telegraphed shockwave lanes. Recovery stays generous for the shared jump.
 */
export function prismMoleTiming(hp: number) {
  return {
    dig: hp >= 3 ? 130 : hp === 2 ? 90 : 55,
    tell: hp >= 3 ? 60 : hp === 2 ? 45 : 30,
    offsets: hp <= 1 ? [-72, -24, 24, 72] : [-24, 24],
  }
}
const GRAVITY = 0.43
/** Upward speed of a Spillway Opens water sheet, in pixels per tick. */
const ESCALATOR_RISE = 2.4
/** Bubbling Over: her feet float this far below the cider's surface. */
const CIDER_FLOAT = 10
/** Paint Runs: her feet float this far below the paint's surface. */
const PAINT_FLOAT = 8
/** Steeping: a floating cup's rim stands this many pixels above the tea. */
const TEA_CUP_RIM = 4
/** How far from her floating line a jump still counts as from the surface. */
const CIDER_BAND = 6
const CIDER_BUOY = 0.9
const CIDER_DRAG = 0.8
const CIDER_RISE = 2.4
const CIDER_LAUNCH = -12.6
const ESCALATOR_DRAG = 0.7
const AIR_JET_IMPULSE = 1.04
const AIR_JET_COOLDOWN = 7
const AIR_JET_TOP_SPEED = 5.2
const AIR_JET_DRAG = 0.998
const AIR_PRESSURE_CAPACITY = 100
const AIR_PRESSURE_COST = 9
const AIR_PRESSURE_RECOVERY = 0.14
const AIR_CANISTER_REFILL = 65
const AIR_DOCK_RECHARGE = 2.5
const JUMP = -8.6
/** Parade Street stilt-walker: head bob in pixels, stride length in pixels. */
const STILT_BOB = 4
const STILT_STRIDE = 24
/** Springstep power: a higher jump, and a float while A is held on the way down. */
const SPRING_JUMP = -10.2
const FLOAT = 0.6
const SAIL_FALL = 1.8
const SAIL_DRAG = 0.99
/** Ballast Boots: a fall at least this fast with Down held lands hard. */
const BALLAST_SLAM = 5
/** Big Top Gravity (4-2 Wildwater) multiplies her gravity by this. */
const BIG_TOP_GRAVITY = 3
const TIDE_KICK_SPEED = 5.4
const TIDE_KICK_TICKS = 8
const TIDE_KICK_COOLDOWN = 36
const SPRING = -12.2
/** A seesaw flipped under her throws her this hard (about 13 tiles high). */
const SEESAW_LAUNCH = -13.6
/** A seesaw flipped under a gasket golem tosses it straight up this hard. */
const SEESAW_TOSS = -9
/** Low Tide drains its basin in two seconds at 60 Hz. */
const LOW_TIDE_TICKS = 120
const RUN = 2.85
/** A pumpbug's patrol pace. */
const PUMPBUG_WALK = 0.6
/** 1-1 downhill rushers: per-tick gain on a ramp, top speed and flat drag. */
const RUSH_ACCEL = 0.07
const RUSH_MAX = 3.4
const RUSH_DRAG = 0.025
/** Ticks between successive rushers leaving the crest. */
const RUSH_STAGGER = 34
/** Campaign top speed while B is held with a direction. */
const RUN_FAST = 4.2
/** The pilot sprints a blinking sign at least this many tiles long. */
const PILOT_DASH_SPAN = 24
/** How many tiles ahead of a long sign the pilot settles on its bank. */
const PILOT_DASH_BANK = 8
/** Crawling speed while ducked in the campaign. */
const CRAWL = 1.2
/** Rope ladders: climb speed, sideways shuffle, and the hop when A lets go. */
const CLIMB = 1.7
const CLIMB_SIDE = 0.9
const CLIMB_HOP = -6.2
/** Runner pace for each world: she runs on her own, faster as the campaign goes. */
const RUNNER_SPEED = [2.9, 3.0, 3.1, 3.2, 3.35, 3.5, 3.65, 3.8]
/** The Endless run's top pace, reached in its fifteenth zone. */
const ENDLESS_TOP = 4.6
/** Ducking lowers her head by this much; a slide fits under a one-tile beam. */
const DUCK = 6
/** Pinned against a wall this long, a runner loses a life instead of soft-locking. */
const PINNED = 45
/**
 * The heroine's hitbox: about a tile and a quarter tall, so a leg can stack
 * routes two tiles apart. Her sprite stands a little over two tiles.
 */
const HALF = 9
const TALL = 20
/** The honey jar she holds over her head in the Beekeeper's Cottage. */
const HONEY_JAR_TALL = 14
/** How far off the jar's centre a falling honey lantern still drops in. */
const HONEY_CATCH = 14
/** Her sprite's height in pixels (before her roster scale). */
const HERO_SPRITE = 36
/** Big Head (t-107): the share of her drawn height below the neck, and how much larger the head draws. */
const BIG_HEAD_NECK = 0.62
const BIG_HEAD_SCALE = 1.6
const START_LIVES = 3
const HEARTS = 3
const CHANDLER_STOCK = [
  { item: 'tidecoat', label: 'Tidecoat vial', price: 20 },
  { item: 'springstep', label: 'Springstep vial', price: 20 },
  { item: 'gurgle-whistle', label: 'Gurgle Whistle', price: 15 },
  { item: 'spare-heart', label: 'Spare Heart', price: 15 },
] as const satisfies readonly {
  item: PlumberTool
  label: string
  price: number
}[]
type PlumbBobFind = 'valve' | 'gear' | 'pearl'
const PLUMB_BOB_GLYPH: Record<PlumbBobFind, string> = {
  valve: 'V',
  gear: '⚙',
  pearl: '●',
}
/** 4-s Prize Booth (GEN2-WORLDS.md World 4): tickets are her tokens. */
const PRIZE_BOOTH_NODE = '4-s'
const PRIZE_BOOTH_STOCK = [
  { item: 'ballast', label: 'Ballast vial', price: 20 },
  { item: 'plumb-bob', label: 'Plumb Bob', price: 15 },
  { item: 'spare-heart', label: 'Spare Heart', price: 15 },
] as const satisfies readonly {
  item: PlumberTool
  label: string
  price: number
}[]
/** 7-s Lantern Stall (GEN2-WORLDS.md World 7): barter a tool-roll item, or pay tokens. */
const LANTERN_STALL_NODE = '7-s'
const LANTERN_STALL_STOCK = [
  { item: 'bellows', label: 'Bellows vial', price: 20 },
  { item: 'sailwing', label: 'Sailwing vial', price: 20 },
  { item: 'spare-heart', label: 'Spare Heart', price: 15 },
] as const satisfies readonly {
  item: PlumberTool
  label: string
  price: number
}[]
/** 8-s The Last Tap Room (GEN2-WORLDS.md World 8): Teo's notes line its walls. */
const TAP_ROOM_NODE = '8-s'
const TAP_ROOM_STOCK = [
  { item: 'bottled-storm', label: 'Bottled Storm vial', price: 20 },
  { item: 'plumb-bob', label: 'Plumb Bob', price: 15 },
  { item: 'spare-heart', label: 'Spare Heart', price: 15 },
] as const satisfies readonly {
  item: PlumberTool
  label: string
  price: number
}[]
const TEO_FIRST_NOTE = 'If you can read this, the last tap still runs. Come up!'
/** One more of Teo's notes for each Bypass Valve she has found, by node. */
const TEO_VALVE_NOTES: Readonly<Record<string, string>> = {
  '1-3': 'Behind the waterfall! I fitted that valve on my first job.',
  '1-h': 'You found my back stair. Mind the third step.',
  '2-h': 'I aimed that lamp up. Rivers like a light to follow.',
  '3-2': 'Roots hide a valve well. A lantern finds it better.',
  '3-3': 'The blue firefly knew the way. She always did.',
  '4-h': 'That mirror had a draught. Mirrors should not have draughts.',
  '5-2': 'Above the top sail! I lost a good hat up there.',
  '6-2': 'Nobody else thought to relight the dead pipe.',
  '6-h': 'One wall kept quiet. Quiet walls are hiding something.',
  '7-3': 'You paid no one and took the drain. I am so proud.',
  '8-h': 'Her service lift! I left that frame a bit loose for you.',
  'sky-2': 'Under the lowest cloud, where no curator would stoop.',
  'sky-4': 'Three crystals, one gust. Best shot in the whole sky.',
}
const toolLabel = (tool: PlumberTool): string =>
  [
    ...CHANDLER_STOCK,
    ...PRIZE_BOOTH_STOCK,
    ...LANTERN_STALL_STOCK,
    ...TAP_ROOM_STOCK,
  ].find((offer) => offer.item === tool)?.label ?? tool.replaceAll('-', ' ')
const LADY_SPIGOT_LINES = [
  'A tidy bar is a wet one, darling. I was wrong.',
  'I pour now. The rivers may go where they like.',
  'Teo left his notes up. I dust around them.',
] as const
const UMBRELLA_DRAGON_LINES = [
  'I keep the rain off the lanterns now.',
  'Every rib is mended. Trade you a dry night.',
  'I only dive for bargains these days.',
] as const
const DUCHESS_JOKES = [
  'I used to count down to the swing. Now I count change.',
  'Every ticket is a second chance. I should know.',
  'Prizes on the hour, every hour. I am never late now.',
  'My chimes are mended. So are my prices.',
] as const
const LAST_WORLD = stageWorld(CAMPAIGN[CAMPAIGN.length - 1]!.code)

/** The opening: painted cutscene, then two caption lines; `{name}` is the heroine. */
const STORY: { art: string; lines: [string, string] }[] = [
  {
    art: 'intro-discovery',
    lines: [
      'Dawn in the Bluebell Pipeworks. Teo, plumber and tinkerer,',
      'looks up from his bench: every river is flowing into the sky.',
    ],
  },
  {
    art: 'intro-capture',
    lines: [
      'Brass claws from a floating waterworks snatch him off the roof.',
      'Teo jams his wrench in the gears and scatters brass tokens as a trail.',
    ],
  },
  {
    art: 'intro-capture',
    lines: [
      '{name} catches the first token and picks up her own wrench.',
      'Follow the trail. Bring the rivers, and Teo, home.',
    ],
  },
]
const STORY_PANEL = 330
/** Reading options (Settings): large text scales story and speech text; slow reading holds it longer. */
export const PLUMBER_LARGE_TEXT = 1.25
export const PLUMBER_SLOW_READING = 1.6
const BOSS_LINE_TICKS = 150
/** The rescue credits roll after the finale (t-012): about 24 seconds, skippable. */
const CREDITS_TICKS = 1440
/** Ticks before A/Start may skip the roll, so the press that left the finale does not. */
export const CREDITS_SKIP_GRACE = 30

export type PlumberCreditLine = {
  words: string
  size: number
  color: string
}

/**
 * The rescue/ending credits (conductor save-the-plumber t-012): the heroine,
 * Teo, every boss who let a river go, and what the game is made of. `{name}`
 * is never left in; the caller passes the heroine's display name.
 */
export function plumberCredits(name: string): PlumberCreditLine[] {
  const head = (words: string): PlumberCreditLine => ({
    words,
    size: 11,
    color: '#f2c6a0',
  })
  const line = (words: string, color = '#fff4dc'): PlumberCreditLine => ({
    words,
    size: 15,
    color,
  })
  const gap: PlumberCreditLine = { words: '', size: 10, color: '#fff4dc' }
  return [
    { words: 'SAVE THE PLUMBER', size: 28, color: '#ffd98a' },
    gap,
    head('STARRING'),
    line(name, '#ffd98a'),
    gap,
    head('RESCUED'),
    line('Teo, plumber and tinkerer'),
    gap,
    head('THE BOSSES WHO LET THE RIVERS GO'),
    ...PLUMBER_WORLDS.slice(0, LAST_WORLD).map((world) =>
      line(`${world.boss.name} · ${world.name}`, '#d6f2ee'),
    ),
    gap,
    head('MADE AT KIND ROBOTS'),
    line('Original painted worlds and characters'),
    line('Original chiptune score and sound'),
    gap,
    {
      words: 'The rivers are home. Thanks for playing!',
      size: 15,
      color: '#ffd98a',
    },
  ]
}
/** Ticks to walk one world-map path, and to draw a newly opened one. */
const MAP_WALK = 26
const MAP_REVEAL = 50
/** How long a tame Downstream enemy hops when she plays with it. */
const TAME_HOP = 36
/** Where a warp leaves the map, by heading. */
const MAP_EDGE: Record<
  MapDirection,
  (n: { x: number; y: number }) => { x: number; y: number }
> = {
  right: (n) => ({ x: W + 20, y: n.y }),
  left: (n) => ({ x: -20, y: n.y }),
  up: (n) => ({ x: n.x, y: -20 }),
  down: (n) => ({ x: n.x, y: H + 20 }),
}
/** The letter on a map node: its course number, or what kind of place it is. */
const NODE_GLYPH: Record<NodeKind, (n: MapNode) => string> = {
  start: () => '',
  level: (n) => n.id.split('-')[1] ?? '',
  castle: () => '♜',
  fortress: () => 'F',
  house: () => 'H',
  bonus: () => 'B',
  shop: () => '$',
  chapel: () => 'V',
  special: (n) => n.id.split('-')[1] ?? '★',
}

type Mode =
  | 'title'
  | 'files'
  | 'select'
  | 'name'
  | 'map'
  | 'shop'
  | 'chimes'
  | 'story'
  | 'intro'
  | 'play'
  | 'dying'
  | 'clear'
  | 'victory'
  | 'credits'
  | 'coda'
  | 'over'

type Body = { x: number; y: number; vx: number; vy: number }

type RaftRideState = {
  raft: Platform
  endX: number
  speed: number
  launched: boolean
  cartEndY?: number
}

type Platform = {
  kind:
    | 'piston'
    | 'lift'
    | 'raft'
    | 'lantern'
    | 'cargo'
    | 'assembly'
    | 'pier'
    | 'drift'
    | 'spout'
    | 'planter'
    | 'gondola'
    | 'mill'
    | 'trapeze'
    | 'frozen'
    | 'furniture'
    | 'ghost'
    | 'cart'
    | 'float'
    | 'cable'
    | 'crate'
    | 'echo'
    | 'cup'
    | 'clock-hand'
    | 'stair'
    | 'raindrop'
    | 'comet'
  x: number
  y: number
  w: number
  baseX: number
  baseY: number
  sign: number
  phase?: number
  dx: number
  dy: number
  /** A Ropeway Home cable car's run between its lower and upper stations. */
  cable?: CableCarRun
  /** An Airship Sorting Yard deck crate (StageDef.sortingCrates). */
  sorting?: SortingCrate
  trapeze?: { radius: number; period: number }
  clockHand?: { radius: number; period: number; phase: number; started: number }
  /** Sound Made Solid: a ring-wave's footstep (its centre, base and birth). */
  echo?: { x: number; y: number; born: number }
  /** Storm Indoors: a piece of the Becalmed Inn's furniture in flight. */
  innFlight?: InnFlight
  /** Backflow: a water step riding up the spillway (StageDef backflow). */
  stair?: { index: number; started: number }
  /** Rain Splits Light: a coloured raindrop sinking down its lane (sky-4). */
  drop?: { lane: number; index: number; started: number }
  /** Tail Catches: how far (px) the comet has flown, once boarded (sky-5). */
  comet?: { gone: number; launched: boolean }
  /** A Windmill Platform sail or gear tooth riding its wheel's circle. */
  mill?: { radius: number; period: number; count: number }
  finaleOrbit?: {
    started: number
    radiusX: number
    radiusY: number
    period: number
  }
}

/**
 * A piece of Becalmed Inn furniture flying in Storm Indoors, in pixels: it
 * flies to and fro between two rests on a cable-car schedule.
 */
type InnFlight = {
  kind: 'chair' | 'table' | 'dresser'
  fromX: number
  fromY: number
  toX: number
  toY: number
  travel: number
  dwell: number
  phase: number
}

/**
 * The Becalmed Inn (5-h): a gliding Sailwing in an open window's draught
 * sinks this slowly (px a tick) and is carried this hard along the draught.
 */
export const INN_DRAUGHT_SINK = 0.2
export const INN_DRAUGHT_PUSH = 1.3

/**
 * Hall of Hums (6-h) timing, in ticks: a room's chipped haunt first sings
 * HUM_SING_DELAY after she comes in, then every HUM_SING_PERIOD, and the plain
 * haunt answers HUM_DECOY_OFFSET after it. The Score Room's haunt sings the
 * Test phrase a note every HUM_PHRASE_GAP, again every HUM_PHRASE_PERIOD. A
 * door hums each HUM_DOOR_PERIOD while she stands by it. Shades drift at these
 * speeds (px a tick); the Test's stalker waits HUM_STALK_DELAY first.
 */
export const HUM_SING_DELAY = 30
export const HUM_SING_PERIOD = 150
export const HUM_DECOY_OFFSET = 50
export const HUM_PHRASE_GAP = 30
export const HUM_PHRASE_PERIOD = 240
export const HUM_DOOR_PERIOD = 90
export const HUM_SHADE_SPEED = 1.5
export const HUM_CHASE_SPEED = 1.7
export const HUM_STALK_SPEED = 1.3
export const HUM_STALK_DELAY = 40
const HUM_STALK_ROW = 11
const HUM_DOOR_EAR = 40
const HUM_STEP_LOUD = 0.3
const HUM_LANDING_LOUD = 2
const HUSH_BREAKS_PERIOD = 60
const HUM_DOOR_CUES = [
  'humDoor0',
  'humDoor1',
  'humDoor2',
  'humDoor3',
  'humDoor4',
] as const
const HUM_SING_CUES = [
  'humSing0',
  'humSing1',
  'humSing2',
  'humSing3',
  'humSing4',
] as const

/** A cable car's run, in pixels: it shuttles between two docks. */
type CableCarRun = {
  fromX: number
  fromY: number
  toX: number
  toY: number
  travel: number
  dwell: number
  phase: number
  /** Cables Snap Loose: this car stops while Wildwater lasts. */
  snaps?: boolean
}

/** Cables Snap Loose: ticks per turn of a skipping rope. */
export const SKIP_ROPE_PERIOD = 88
/** Ropeway Home's station bell: ticks of warning before a car leaves a dock. */
const CABLE_BELL_LEAD = 24
/** Pixels: a car this close to her rings its bell. */
const CABLE_BELL_RANGE = 12 * TILE
/** Ticks either side of a rope's low point in which it trips a standing heroine. */
export const SKIP_ROPE_SWEEP = 6

/**
 * Where a cable car is along its run at tick `t`, from 0 (lower dock) to 1
 * (upper dock). It waits `dwell` ticks at each dock and eases between them,
 * so a rider always sees it slow before it stops.
 */
export function cableCarFraction(
  t: number,
  travel: number,
  dwell: number,
): number {
  const cycle = 2 * (travel + dwell)
  const at = ((t % cycle) + cycle) % cycle
  const ease = (k: number) => k * k * (3 - 2 * k)
  if (at < dwell) return 0
  if (at < dwell + travel) return ease((at - dwell) / travel)
  if (at < 2 * dwell + travel) return 1
  return 1 - ease((at - 2 * dwell - travel) / travel)
}

/** A Windfall Ridge orchard cart and the state of its ride. */
type OrchardCart = {
  line: CartLine
  deck: Platform
  /** The deck's x when it stops at the end station. */
  endX: number
  launched: boolean
  /** The switch to the lower track is thrown. */
  switched: boolean
  /** Ticks before the lever can be bonked again. */
  leverRest: number
  /** The route taken past the fork: null until the cart reaches it. */
  lower: boolean | null
  /** The route taken past each of the line's `forks`, null until reached. */
  forkRoutes: (boolean | null)[]
  /** Seed sails are up (Orchard Takes Flight). */
  flying: boolean
  /** Lever bonks this ride, for the HUD and tests. */
  bonks: number
}

type FoeKind =
  | 'pumpbug'
  | 'rivet-roller'
  | 'minnow'
  | 'cork-crab'
  | 'glass-gull'
  | 'moss-lantern'
  | 'spring-hare'
  | 'gasket-golem'
  | 'paper-kite'
  | 'umbrella-mite'
  | 'puddle-mimic'
  | 'siphon-sprite'
  | 'chimney-spirit'
  | 'tea-kettle-knight'

type Foe = Body & {
  kind: FoeKind
  giant?: boolean
  giantHits?: number
  dir: number
  state: 'idle' | 'walk' | 'stunned' | 'kicked' | 'flat' | 'swoop' | 'gone'
  timer: number
  fade: number
  flipped: boolean
  homeX: number
  homeY: number
  carry: number
  pad: Platform | null
  /** A cork crab tending a sea vent: it stays at the vent instead of walking. */
  tending?: boolean
  /** A runner glider: flies straight at her at head height; duck, swing or stomp. */
  glide?: boolean
  wallpaperShade?: boolean
  /**
   * A Hall of Hums shade (StageDef.humHall): asleep on the wallpaper until a
   * noise on its quiet floor wakes it, then it drifts straight at her through
   * anything. A Hush Breaks `chaser` or the Test's `stalker` is always awake
   * (the stalker hidden, `parked`, outside the Test, and still for `wait`).
   */
  humShade?: {
    awake: boolean
    chaser?: true
    stalker?: true
    parked?: boolean
    wait?: number
  }
  /**
   * A teacup haunt (World 1): floats without gravity and keeps this offset
   * from its formation's centre while the formation drifts toward the nearest
   * open tap. `homeX`/`homeY` hold its drift anchor; `y` adds the bob.
   */
  teacup?: { dx: number; dy: number; phase: number }
  /** Downstream: ticks left of a tame enemy's happy hop, and its one gift. */
  glad?: number
  gifted?: boolean
  /** A gasket golem a seesaw tossed: it holds still in the air, then lands heavy. */
  tossed?: boolean
  /** An umbrella mite of Ropeway Home's rain, floated down from the sky. */
  rain?: boolean
  paradeGolem?: { float: number; offset: number }
  /**
   * A downhill rusher (StageDef.slopeRush): waits `delay` ticks after she
   * reaches the hill, then walks at `speed`, which builds on a ramp.
   */
  rush?: { delay: number; speed: number }
}

type BossKind =
  | 'pressure'
  | 'anchor'
  | 'slam'
  | 'chime'
  | 'gale'
  | 'burrow'
  | 'dive'
  | 'spigot'
  | 'flange'

/** Toys that already play back when stomped or struck keep their own tricks. */
const TAME_KEEPS: ReadonlySet<FoeKind> = new Set([
  'rivet-roller',
  'moss-lantern',
  'gasket-golem',
  'spring-hare',
])

/** The toy-box animation each in-game family plays (savePlumberAnimations). */
export const FOE_ANIMATION: Record<FoeKind, string> = {
  pumpbug: 'pumpbug',
  'rivet-roller': 'rivet-roller',
  minnow: 'clockwork-minnow',
  'cork-crab': 'cork-crab',
  'glass-gull': 'glass-gull',
  'moss-lantern': 'moss-lantern',
  'spring-hare': 'spring-hare',
  'gasket-golem': 'gasket-golem',
  'paper-kite': 'paper-kite',
  'umbrella-mite': 'umbrella-mite',
  'puddle-mimic': 'puddle-mimic',
  'siphon-sprite': 'siphon-sprite',
  'chimney-spirit': 'chimney-spirit',
  'tea-kettle-knight': 'tea-kettle-knight',
}

/** Each world's head-height glider, drawn from its own flyers. */
const GLIDERS: FoeKind[] = [
  'glass-gull',
  'glass-gull',
  'paper-kite',
  'paper-kite',
  'paper-kite',
  'siphon-sprite',
  'paper-kite',
  'siphon-sprite',
]

/** Steps a boss takes in each world (the world's index into this list). */
const BOSS_KINDS: BossKind[] = [
  'pressure',
  'anchor',
  'slam',
  'chime',
  'gale',
  'burrow',
  'dive',
  'spigot',
]

/** Lady Spigot's pipe rail over the valve hall floor, in pixels. */
const SPIGOT_RAIL = 100
/** How far Lady Spigot's water jet reaches from her side. */
const JET = 140
/** A hanging planter's chain, from its anchor down to its deck. */
const PLANTER_CHAIN = 48
/** How long Greenhouse Spin takes to turn its room a quarter turn. */
export const GREENHOUSE_TURN_TICKS = 48
/** The Overripe Baron's seeds: flight time and the ticks a sprout takes to grow. */
const BARON_SEED_FLIGHT = 40
const BARON_SEED_GRAVITY = 0.3
export const BARON_SPROUT_TICKS = 30

/** Conveyor belt speed, and the push of a headwind gust in a wind corridor. */
const BELT = 1.1
/** Fruit press cycle (ticks): drips gather, then the plate slams, holds and lifts. */
export const PRESS_TELL = 48
export const PRESS_SLAM = 10
export const PRESS_HOLD = 30
export const PRESS_LIFT = 36
export const PRESS_CYCLE = PRESS_TELL + PRESS_SLAM + PRESS_HOLD + PRESS_LIFT
/** How long a pressed springfruit keeps its rebound (ticks). */
export const PRESS_CHARGE = 420
/** A pressed springfruit's rebound launch: far above a plain bounce (SPRING). */
export const PRESS_REBOUND = -15.6
/** Juice Flood: her top walking speed while wading, and her slide while clinging. */
export const JUICE_WALK = 1.4
const JUICE_SLIDE = 0.45
/** Old Pulpjaw: drip tell, floor hold, lift speed and slam fall (ticks, px). */
export const PULPJAW_TELL = 64
export const PULPJAW_HOLD = 50
const PULPJAW_LIFT = 4
const PULPJAW_FALL = 1.1
/** How tall his press head stands above his plate; the valve tops it. */
export const PULPJAW_HEAD = 40

export type PressState = 'up' | 'tell' | 'slam' | 'hold' | 'lift'

/** Where a fruit press's plate is at `tick`: its phase and its underside (px). */
export function pressPlate(
  press: FruitPress,
  tick: number,
): { state: PressState; bottom: number } {
  const rest = press.top * TILE
  const floor = press.bed * TILE
  const t =
    (((tick + (press.phase ?? 0)) % press.period) + press.period) % press.period
  let k = t - (press.period - PRESS_CYCLE)
  if (k < 0) return { state: 'up', bottom: rest }
  if (k < PRESS_TELL) return { state: 'tell', bottom: rest }
  k -= PRESS_TELL
  if (k < PRESS_SLAM) {
    const fall = (k + 1) / PRESS_SLAM
    return { state: 'slam', bottom: rest + (floor - rest) * fall * fall }
  }
  k -= PRESS_SLAM
  if (k < PRESS_HOLD) return { state: 'hold', bottom: floor }
  k -= PRESS_HOLD
  return {
    state: 'lift',
    bottom: floor - ((floor - rest) * (k + 1)) / PRESS_LIFT,
  }
}
/** How fast a sinking pier settles under her, and how fast it bobs back up. */
const PIER_SINK = 0.2
const PIER_RISE = 0.5
/** A sinking pier stands this far above the water and sinks at most this deep. */
const PIER_FREEBOARD = 4
const PIER_DEPTH = 22
/** A drifting ride raft's deck stands this far above the water it floats on. */
const RAFT_FREEBOARD = 4
/** Windfall Ridge's orchard cart is three tiles wide. */
const CART_WIDTH = TILE * 3
/** Orchard Takes Flight: lift-off, sail drift and duck-sink rates (px/tick). */
const SAIL_LIFTOFF = 0.9
const SAIL_RISE = 0.6
/** A deck that sinks faster than 0.6 px/tick drops its rider; sails stay under. */
const SAIL_SINK = 0.5
const SAIL_GLIDE = 0.55
/** How far a wall moss lantern lights the tunnel around it. */
const SCONCE_GLOW = 76
type GhostFleet = NonNullable<NonNullable<StageDef['wildwater']>['fleet']>
/** Ghost Fleet Sails: how fast a ship sinks, and how far before it is gone. */
const GHOST_SINK = 0.8
const GHOST_SINK_DEPTH = 40
/** Waterspout log deck: rise and sink speeds (px/tick) and hold at the top. */
const SPOUT_RISE = 1.5
const SPOUT_SINK = 1
const SPOUT_HOLD = 240

type DriftLogState = 'rest' | 'carried' | 'flying' | 'spout'
type Waterspout = {
  left: number
  right: number
  surface: number
  top: number
  restX: number
  restY: number
  nest: { left: number; right: number; y: number }
  log: { state: DriftLogState; x: number; y: number }
  deck: Platform | null
  phase: 'wait' | 'rise' | 'hold' | 'sink'
  timer: number
}
const GUST = 0.9
/** Fruit Becomes Moons (sky-2): the moons' orbit and the bounce off one. */
const MOON_PERIOD = 96
const MOON_RX = 22
const MOON_RY = 24
const MOON_CENTER = 14
const MOON_REACH = 12
const MOON_BOUNCE = -8
const MOON_EASE = 4
/**
 * The Weathercock (5-f Gondola Keep mid-boss): its tail rattles for
 * WEATHERCOCK_RATTLE ticks (a rattle every WEATHERCOCK_RATTLE_STEP), then it
 * spins for WEATHERCOCK_SPIN ticks, blowing a WEATHERCOCK_GALE gale that is
 * faster than she can run; it idles WEATHERCOCK_IDLE ticks between spins. A
 * Bottled Storm gust in the rattle jams its pivot for WEATHERCOCK_JAM ticks.
 */
export const WEATHERCOCK_RATTLE = 60
export const WEATHERCOCK_RATTLE_STEP = 15
export const WEATHERCOCK_SPIN = 90
export const WEATHERCOCK_GALE = 4.6
export const WEATHERCOCK_IDLE = 110
export const WEATHERCOCK_JAM = 240
/** The brass rooster's height over its pivot, for stomps and contact. */
const WEATHERCOCK_TALL = 40
/** Tailwind (5-2 Wildwater): the steady push of a reversed wind corridor. */
export const TAILWIND = 2.4
/** An updraft's lift on a gliding heroine, and the fastest it raises her. */
const UPDRAFT_LIFT = 0.8
export const UPDRAFT_RISE = 2.2
/**
 * Lightning Rod Run (5-4): a rod hums for ROD_HUM ticks, its telegraph, then
 * a strike lasts ROD_BOLT ticks at the end of every period. The strike fills
 * ROD_HEIGHT rows of air above the rod's floor within ROD_REACH pixels of the
 * rod, or within ROD_PULL of it for a heroine in Ballast Boots.
 */
export const ROD_HUM = 60
export const ROD_BOLT = 16
export const ROD_HEIGHT = 4
export const ROD_REACH = 2 * TILE
export const ROD_PULL = 5 * TILE
/**
 * Echo bells (6-f Quartz Keep's echo corridor Test): a bell tilts for
 * ECHO_BELL_TILT ticks (half a second), its telegraph, then rings at the
 * start of its next period. Each ring sends a shockwave both ways along its
 * floor at ECHO_BELL_SPEED pixels a tick, ECHO_BELL_HIGH pixels up (ducked)
 * or ECHO_BELL_LOW pixels up (jumped), until it reaches its chamber's walls.
 */
export const ECHO_BELL_TILT = 30
export const ECHO_BELL_SPEED = 3
export const ECHO_BELL_HIGH = 18
export const ECHO_BELL_LOW = 5

export type EchoBell = NonNullable<StageDef['echoBells']>[number]
export type EchoBellWave = { x: number; y: number; dir: 1 | -1 }

/** Ticks since a bell last rang, on tick `tick`. */
export function echoBellPhase(bell: EchoBell, tick: number): number {
  return (((tick + bell.phase) % bell.period) + bell.period) % bell.period
}

/** The height of the ring `ahead` rings from the last one (0: the last). */
export function echoBellPeal(
  bell: EchoBell,
  tick: number,
  ahead = 0,
): 'high' | 'low' {
  const ring = Math.floor((tick + bell.phase) / bell.period) + ahead
  const n = bell.peal.length
  return bell.peal[((ring % n) + n) % n]!
}

/** Whether a bell is tilting, its telegraph, on tick `tick`. */
export function echoBellTilting(bell: EchoBell, tick: number): boolean {
  return echoBellPhase(bell, tick) >= bell.period - ECHO_BELL_TILT
}

/** The last ring's shockwaves still inside the bell's chamber. */
export function echoBellWaves(bell: EchoBell, tick: number): EchoBellWave[] {
  if (tick + bell.phase < bell.period) return []
  const age = echoBellPhase(bell, tick)
  const x = (bell.col + 0.5) * TILE
  const y =
    bell.row * TILE -
    (echoBellPeal(bell, tick) === 'high' ? ECHO_BELL_HIGH : ECHO_BELL_LOW)
  const waves: EchoBellWave[] = []
  for (const dir of [-1, 1] as const) {
    const at = x + dir * ECHO_BELL_SPEED * age
    if (at >= bell.from * TILE && at <= (bell.to + 1) * TILE)
      waves.push({ x: at, y, dir })
  }
  return waves
}

/** Charged (5-4's Wildwater): how fast she walks up a wall. */
export const CHARGED_CLIMB = 1.6

export type LightningRod = NonNullable<StageDef['lightningRods']>[number]

/** Ticks into a rod's cycle on tick `tick`. */
export function lightningRodPhase(rod: LightningRod, tick: number): number {
  return (((tick + rod.phase) % rod.period) + rod.period) % rod.period
}

/** What a rod is doing on tick `tick`: resting, humming or taking a strike. */
export function lightningRodState(
  rod: LightningRod,
  tick: number,
): 'idle' | 'hum' | 'strike' {
  const at = lightningRodPhase(rod, tick)
  if (at >= rod.period - ROD_BOLT) return 'strike'
  return at >= rod.period - ROD_BOLT - ROD_HUM ? 'hum' : 'idle'
}

/**
 * The Bellows Glider (GEN2-WORLDS.md 5-2): a tap of jump while gliding pumps
 * a short lift and drains BELLOWS_PUMP_COST of a full gauge (so three pumps
 * from full); the gauge refills BELLOWS_REFILL a tick on the ground or inside
 * an updraft. Mite rain soaks the canvas for BELLOWS_SOAK ticks (3 s).
 */
export const BELLOWS_PUMP = -3.4
export const BELLOWS_PUMP_COST = 0.3
export const BELLOWS_REFILL = 0.05
export const BELLOWS_SOAK = 180
/** An umbrella mite floating down rains on a column this deep below it. */
export const MITE_RAIN_DEPTH = 5 * TILE
/** Crystal bridges glow for BRIDGE_LIT ticks of every BRIDGE_CYCLE. */
const BRIDGE_CYCLE = 270
const BRIDGE_LIT = 180
/** Ticks per beat of the Wildwater score (60 ticks a second). */
export const BLACKOUT_BEAT_TICKS = Math.round(
  3600 / PLUMBER_WILDWATER_MUSIC.bpm,
)
/** Blackout Beat pulses once every two beats, lit for BLACKOUT_LIT ticks. */
export const BLACKOUT_PERIOD = 2 * BLACKOUT_BEAT_TICKS
export const BLACKOUT_LIT = 32
/** Neon Rush: the marquee bands run east at her full sprint pace... */
export const NEON_RUSH_SPEED = 4.2
/** ...one band every two beats of the Wildwater score... */
export const NEON_RUSH_SPACING = NEON_RUSH_SPEED * 2 * BLACKOUT_BEAT_TICKS
/** ...each band this many pixels long, its front leading. */
export const NEON_RUSH_LIT = 48
/** The first band starts this far ahead of the tap, so a sprint from the tap
 * rides it once she is up to speed. */
export const NEON_RUSH_LEAD = 24
/** How near a glowstone must come to the dead glowpipe to light it. */
export const DEAD_GLOWPIPE_REACH = 40
/** Echo Sluice: a loud noise lifts gates and wakes mimics this far away. */
export const ECHO_REACH = 7 * TILE
/** How far a dropped crate's soft thud carries (the hush gate's reach). */
export const ECHO_HUSH_REACH = 4 * TILE
/** Ticks a noise gate stays lifted after a noise reaches it. */
export const ECHO_OPEN = 240
/** Sound Made Solid: a ring-wave rises this far, at this speed (px a tick). */
export const ECHO_RING_RISE = 2.5 * TILE
export const ECHO_RING_SPEED = 1.2
/** A ring-wave's solid width, centred on her footstep. */
export const ECHO_RING_WIDTH = 5 * TILE
/** Crystal Growth: how many rows a planted crystal grows. */
export const CRYSTAL_GROWTH_ROWS = 2
/** No ring-wave rises above this height (px from the top of the stage). */
const ECHO_RING_CEILING = 2 * TILE
/** A ring-wave lasts this many ticks from her footstep, then fades away. */
export const ECHO_RING_LIFE = 120
/** Zipline slide: starting speed, top speed and downhill pull per tick. */
const ZIP_START = 2.4
const ZIP_TOP = 5.6
const ZIP_PULL = 0.18
/** Ticks before a released zipline handle can hook her again. */
const ZIP_REGRAB = 30

/**
 * A steam vent. An underwater vent with a cork crab beside it is a sea vent:
 * the crab keeps it corked and pulls the cork in bursts, and a defeated crab
 * leaves it corked for good.
 */
type Vent = { x: number; y: number; offset: number; crab?: Foe }
export type Icicle = {
  x: number
  y: number
  top: number
  vy: number
  state: 'idle' | 'warning' | 'falling' | 'gone'
  timer: number
}
export type Snowball = {
  x: number
  y: number
  vx: number
  vy: number
  gone: boolean
}
/** A fixed anchor and phase for a rotating 2-tile-radius asteroid fragment. */
export type OrbitingDebris = { x: number; y: number; offset: number }
export type SolarGust = { x: number; y: number; offset: number }
const SOLAR_CYCLE = 210
const SOLAR_WARNING = 145
const SOLAR_BLAST = 185
const SOLAR_RADIUS = 142

/** Pure, seeded motion used for drawing and collisions in the same frame. */
export function orbitingDebrisPosition(debris: OrbitingDebris, tick: number) {
  const angle = tick * 0.032 + debris.offset
  return {
    x: debris.x + exactCos(angle) * 34,
    y: debris.y + exactSin(angle) * 34,
  }
}

/** A Washday Wind sail's resting top edge, bobbing two pixels each way. */
export function washdaySailY(
  sail: { baseY: number; phase: number },
  tick: number,
): number {
  return sail.baseY + Math.round(exactSin((tick + sail.phase) * 0.06) * 2)
}

export function solarGustPhase(gust: SolarGust, tick: number) {
  return (tick + gust.offset) % SOLAR_CYCLE
}

/** A spring pad; `fish` marks a Low Tide fish flopping on the dry bed. */
type Spring = {
  x: number
  y: number
  squash: number
  fish?: boolean
  harvest?: number
  sugar?: boolean
  /** A Washday Wind sail: it bobs about `baseY`, offset by `phase` ticks. */
  sail?: { baseY: number; phase: number }
  canvasWidth?: number
  ballastSensitive?: boolean
}
type Token = { x: number; y: number; taken: boolean }
type Checkpoint = { x: number; y: number; reached: boolean }
type Wave = { x: number; y: number; dir: number }
type EchoAction = 'jump' | 'duck' | 'tool'
const ECHO_WARDEN_LISTEN = 240
const ECHO_WARDEN_TELL = 90
const ECHO_WARDEN_BEAT = 22
type Soot = { x: number; y: number; vx: number; vy: number; log?: true }
export type { PlumberPower } from './savePlumberSave'
type Pickup = {
  x: number
  y: number
  kind: PlumberPower | 'heart'
  taken: boolean
  /**
   * Frames left for a reserve power still drifting down to her after a hit
   * (absent for a pickup placed in the stage). It sinks and steers toward
   * her, and is gone when the time runs out uncaught.
   */
  falling?: number
  /** A refilling power booth (`restockingBooths`) and the ticks until it refills. */
  booth?: true
  restock?: number
}
/** Ticks before a refilling power booth stocks again after she takes it. */
export const BOOTH_RESTOCK_TICKS = 60
/** How long a dropped reserve power drifts before it is lost (frames). */
export const RESERVE_DROP_FRAMES = 300
/** Harvest Wind: how many fruit avalanche, and its timing (frames). */
export const HARVEST_FRUIT = 7
export const HARVEST_DROP_FRAMES = 30
export const HARVEST_PERIOD_FRAMES = 420
/** How far above the chute's top the canopy hangs its fruit (rows). */
export const HARVEST_CANOPY_ROWS = 3
type Gust = {
  x: number
  y: number
  dir: number
  life: number
  /** Silica Steps: -1 rising or 1 falling after a crystal face turned it. */
  rise?: number
  /** The last tile cell it was checked in, so a face turns it only once. */
  cell?: number
}
/** Silica Steps: how long a ricocheted gust carries on from each face. */
export const GUST_LIFE = 48
/** A prism lock while a course runs: when each prism was lit (-1 dark). */
export type PrismLockState = {
  def: NonNullable<StageDef['prismLocks']>[number]
  lit: number[]
  open: boolean
  vial: Pickup
}
/** A brass key: carried one at a time, it opens one padlocked bolt. */
export type BrassKey = {
  wheel?: boolean
  x: number
  y: number
  homeX: number
  homeY: number
  state: 'waiting' | 'held' | 'used'
}
/**
 * Springfruit: a ripe orchard fruit. Dropping onto one from above bounces her
 * high (walking past does not); with free hands X lifts it overhead, X tosses
 * it and Down+X sets it at her feet. One at rest weighs a scale plate, and one
 * lost down a pit grows back where it started.
 */
export type Springfruit = {
  x: number
  /** The surface it rests on (its bottom). */
  y: number
  vx: number
  vy: number
  homeX: number
  homeY: number
  state: 'resting' | 'held' | 'flying'
  squash: number
  /** Ticks left on a press's charge: landing on it rebounds her (3-f). */
  pressed?: number
  /** 1 + the index of the press that pressed it, until it squirts out. */
  squirt?: number
  /**
   * A carryable moss lantern (GEN2-WORLDS.md 3-2 Rootcellar: "combine
   * carrying with light"). It is lifted, tossed, set down, weighs a plate and
   * regrows like springfruit, but it casts light and she never bounces on it.
   */
  lantern?: true
  /**
   * The Airship Sorting Yard's Gear parcel (StageDef.gearParcel): carried
   * like springfruit, but she never bounces on it, and it opens on the bay.
   */
  parcel?: true
  /** Ticks a lantern has burned in damp air (StageDef.lanternFlicker). */
  burn?: number
}

/** Light radius, in pixels, of a carried moss lantern; wider than her own glow. */
export const CARRY_LANTERN_GLOW = 132
/** Light radius of a moss lantern set down or in flight. */
export const RESTING_LANTERN_GLOW = 64
/** Ticks a crumbling root (StageDef.crumblingRoots) holds her before it gives way. */
export const ROOT_CRUMBLE_TICKS = 22
/** Ticks before a crumbled root grows back. */
export const ROOT_REGROW_TICKS = 150
/** Unlit ticks before a withdrawn root curtain creeps back. */
export const ROOT_CURTAIN_CREEP = 18
/** Ticks between the alcove hare's thumps. */
export const HARE_THUMP_PERIOD = 70
/** How far, in pixels, the alcove hare's thump carries. */
export const HARE_HEARING = 20 * TILE
type Cargo = {
  x: number
  /** Where its crates start falling from. */
  top: number
  y: number
  vy: number
  offset: number
  state: 'wait' | 'fall' | 'landed'
  pad: Platform | null
  timer: number
}

/**
 * An Airship Sorting Yard deck crate. It rests in its slot until she stands
 * on it, creaks, then falls away (or, while Cargo Rains Up lasts, rises to
 * `ceilingY` and lodges in the rigging), and is restocked later.
 */
type SortingCrate = {
  state: 'rest' | 'creak' | 'fall' | 'lodged' | 'gone'
  timer: number
  vy: number
  /** Falling upward (Cargo Rains Up). */
  up: boolean
  /** Where a crate falling upward stops: its top, in pixels. */
  ceilingY: number
}

/** Ticks a sorting crate holds her before it gives way. */
export const SORTING_CRATE_REST = 36
/** Ticks before the crane restocks an empty crate slot. */
export const SORTING_CRATE_RESTOCK = 150
/** Ticks a crate that fell upward stays lodged in the rigging. */
export const SORTING_CRATE_LODGE = 420
/** Pull on a falling crate per tick, and its top speeds down and up. */
const SORTING_CRATE_PULL = 0.3
const SORTING_CRATE_DROP = 6
const SORTING_CRATE_RISE = 2.2

/** A seed the Overripe Baron spits in phase two, flying to its sprout spot. */
type BaronSeed = { x: number; y: number; vx: number; vy: number; spot: number }

type Boss = {
  kind: BossKind
  name: string
  taunts: PlumberWorld['boss']['taunts']
  x: number
  y: number
  vy: number
  dir: number
  hp: number
  state: 'wait' | 'walk' | 'tell' | 'burst' | 'recover' | 'hurt' | 'defeat'
  timer: number
  speed: number
  vx: number
  floor: number
  home: number
}

/** Options for tests: start on a stage, and let the autopilot play it. */
/** The heroine's hitbox height and half-width, for tests and tools. */
export const HERO_TALL = TALL
export const HERO_HALF = HALF

export const CAPTAIN_ARENA = {
  ramp: drydockCol(417),
  downRamp: drydockCol(423),
  floodFrom: drydockCol(427),
  floodTo: drydockCol(438),
  refill: drydockCol(413),
  floorRow: 21,
  push: -0.65,
} as const

export const BOSUN_DRAIN = {
  from: BULWARK.boss - 3,
  to: BULWARK.cols - 3,
  bottom: 20,
  rows: 3,
  supply: BULWARK.boss - 6,
  retreat: BULWARK.boss - 14,
  launch: BULWARK.boss - 4,
} as const

export type PlumberRunOptions = {
  stage?: number
  autopilot?: boolean
  /** Start straight into an Endless run (with autopilot: the Endless pilot). */
  endless?: boolean
  /** The Endless run's zone seed (default: drawn from the rng). */
  endlessSeed?: number
  /** A Maker playtest: run this actual course without touching campaign save slots. */
  customLevel?: StageDef
  /** Who plays `customLevel` (a roster seed), so a recorded clear replays anywhere. */
  heroine?: number
  /** A time trial (t-108): this course from a standing start, with nothing carried in and nothing kept. */
  trial?: { def: StageDef; heroine?: number; best?: number }
}

const isWall = (s: number) =>
  s === SOLID_GROUND ||
  s === SOLID_ICE ||
  s === SOLID_SNOWBANK ||
  s === SOLID_FRAGILE_ICE ||
  s === SOLID_BLOCK ||
  s === SOLID_GATE ||
  s === SOLID_LOCK ||
  s === SOLID_SLUICE ||
  s === SOLID_PIPE ||
  s === SOLID_CRATE ||
  s === SOLID_BELT_LEFT ||
  s === SOLID_BELT_RIGHT

/** A moss lantern resting on (x, y): a hooped iron cage around a glowing moss ball. */
function drawCarryLantern(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
  light = 1,
) {
  const flicker = (0.85 + 0.15 * Math.sin(tick / 6)) * light
  g.save()
  g.fillStyle = `rgba(190, 255, 150, ${0.35 * flicker})`
  g.beginPath()
  g.arc(x, y - 9, 11, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = light > 0 ? '#9fe36a' : '#4d5b45'
  g.beginPath()
  g.arc(x, y - 9, Math.max(2.5, 5 * flicker), 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#4a3b2a'
  g.lineWidth = 2
  g.strokeRect(x - 6, y - 16, 12, 14)
  g.beginPath()
  g.moveTo(x - 6, y - 9)
  g.lineTo(x + 6, y - 9)
  g.moveTo(x, y - 16)
  g.lineTo(x, y - 20)
  g.stroke()
  g.fillStyle = '#4a3b2a'
  g.fillRect(x - 7, y - 2, 14, 2)
  g.restore()
}

/** A crumbling root span tile at (x, y): twisted bark strands over a gap. */
function drawCrumblingRoot(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
) {
  const wobble = (col * 7) % 3
  g.fillStyle = '#5a3f27'
  g.fillRect(x, y + 2, TILE, 7)
  g.fillStyle = '#7b5a37'
  g.fillRect(x, y + 3 + wobble, TILE, 2)
  g.fillStyle = '#3f2a19'
  g.fillRect(x + 2, y + 9, 2, 4 + wobble)
  g.fillRect(x + 10, y + 9, 2, 3)
  g.fillStyle = '#a3c97a'
  g.fillRect(x + 5 + wobble, y + 1, 3, 1)
}

/** Cracks spreading through a root span as it gives way (share 0 to 1). */
function drawRootCracks(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  share: number,
) {
  g.strokeStyle = `rgba(255, 226, 170, ${0.4 + 0.5 * share})`
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(x + 4, y + 2)
  g.lineTo(x + 7, y + 6)
  if (share > 0.4) g.lineTo(x + 12, y + 4)
  if (share > 0.7) g.lineTo(x + 14, y + 9)
  g.stroke()
}

/** One cell of a hanging root curtain: knotted strands, thick at the top. */
function drawRootCurtainCell(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number,
  tick: number,
) {
  g.fillStyle = 'rgba(46, 30, 18, 0.9)'
  g.fillRect(x + 1, y, TILE - 2, TILE)
  for (let k = 0; k < 4; k++) {
    const sway = Math.sin(tick / 30 + seed + k) * 1.2
    g.fillStyle = k % 2 ? '#6e4c2c' : '#8a6238'
    g.fillRect(x + 2 + k * 3.5 + sway, y, 2, TILE)
  }
  g.fillStyle = '#9bc46d'
  g.fillRect(x + 3 + (seed % 9), y + 5, 2, 2)
}

/** A cider barrel two tiles square, its top-left at (x, y). */
function drawCiderBarrel(g: CanvasRenderingContext2D, x: number, y: number) {
  const w = TILE * 2
  g.fillStyle = '#7a4a26'
  g.beginPath()
  g.ellipse(x + w / 2, y + w / 2, w / 2 - 1, w / 2, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#94603a'
  g.fillRect(x + 4, y + 3, w - 8, w - 6)
  g.fillStyle = '#3b3533'
  g.fillRect(x + 3, y + 7, w - 6, 3)
  g.fillRect(x + 3, y + w - 10, w - 6, 3)
  g.fillStyle = '#c99a5a'
  g.beginPath()
  g.arc(x + w / 2, y + w / 2, 3, 0, Math.PI * 2)
  g.fill()
}

/** A root grown as a bridge in Roots Wake, at the tile (x, y). */
function drawWakeRoot(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
) {
  g.fillStyle = '#6f8f3a'
  g.fillRect(x, y, TILE, 5)
  g.fillStyle = '#b8e07a'
  g.fillRect(x, y, TILE, 2)
  g.fillStyle = '#4c6427'
  g.fillRect(x + ((col * 5) % 12), y + 5, 2, 4)
}

/** A ripe springfruit resting on (x, y): a blushed apricot with a leaf. */
function drawSpringfruit(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  squash: number,
) {
  const ry = 7 * squash
  const rx = 7 * (2 - squash)
  g.fillStyle = '#f39a3d'
  g.beginPath()
  g.ellipse(x, y - ry, rx, ry, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#e4573d'
  g.beginPath()
  g.ellipse(x + rx * 0.3, y - ry * 0.8, rx * 0.45, ry * 0.55, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = 'rgba(255, 240, 200, 0.7)'
  g.beginPath()
  g.ellipse(x - rx * 0.4, y - ry * 1.35, rx * 0.2, ry * 0.18, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#4e9a3f'
  g.beginPath()
  g.ellipse(x + 3, y - ry * 2 - 1, 4, 2, -0.5, 0, Math.PI * 2)
  g.fill()
}

/** A small brass key: a ring bow, a shaft and two bits, centred on (x, y). */
function drawBrassKey(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = 'rgba(255, 236, 170, 0.3)'
  g.beginPath()
  g.arc(x, y, 9, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#e8b84a'
  g.lineWidth = 2
  g.beginPath()
  g.arc(x - 4, y, 3, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#e8b84a'
  g.fillRect(x - 1, y - 1, 8, 2)
  g.fillRect(x + 3, y + 1, 2, 3)
  g.fillRect(x + 6, y + 1, 1, 2)
}

/** A Hollow Cider House haunt's room while it is in the attic still. */
export const CIDER_IN_ATTIC = -1
/** ...and once the chipped guide has left the house by the normal exit. */
export const CIDER_OUTSIDE = -2

/**
 * A teacup haunt travelling the Hollow Cider House (StageDef.fermentDoors):
 * it drifts from (fromX, fromY) to (toX, toY) between ticks `start` and
 * `end`, then passes through `goal` (a door, the attic hatch, or the Gear it
 * circles). With no goal it hovers where it is, in maze room `room`.
 */
export type CiderHaunt = {
  room: number
  x: number
  y: number
  fromX: number
  fromY: number
  toX: number
  toY: number
  goal: 'left' | 'right' | 'hatch' | 'gear' | null
  start: number
  end: number
  /** The decoy is chasing the guide's trail through the Test rooms. */
  trail: boolean
}

type CiderDoors = { left: number | 'normal'; right: number | 'normal' }

/** How close (px) an open tap must be before a teacup formation drifts to it. */
const TEACUP_RANGE = 16 * TILE
/** Teacups drift slowly: a formation crosses a tile in about 45 ticks. */
const TEACUP_SPEED = 0.35
/** A formation's centre settles this high above the tap's base. */
const TEACUP_HOVER = 36
const TEACUP_BOB = 2
/** Cups spawned within this distance of a neighbour share a formation. */
const TEACUP_LINK = 4 * TILE

/** Group teacups into formations and record each cup's offset from its centre. */
function formTeacups(cups: readonly Foe[]) {
  const sorted = [...cups].sort((a, b) => a.homeX - b.homeX)
  const formations: Foe[][] = []
  for (const cup of sorted) {
    const formation = formations.find((group) =>
      group.some(
        (other) =>
          exactHypot(other.homeX - cup.homeX, other.homeY - cup.homeY) <=
          TEACUP_LINK,
      ),
    )
    if (formation) formation.push(cup)
    else formations.push([cup])
  }
  for (const group of formations) {
    const cx = group.reduce((sum, cup) => sum + cup.homeX, 0) / group.length
    const cy = group.reduce((sum, cup) => sum + cup.homeY, 0) / group.length
    for (const cup of group) {
      cup.teacup!.dx = cup.homeX - cx
      cup.teacup!.dy = cup.homeY - cy
    }
  }
}

/** A haunted bluebell teacup on its saucer, its base at (x, y). */
function drawTeacup(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  tick: number,
  alpha: number,
) {
  g.save()
  g.globalAlpha = alpha
  g.fillStyle = 'rgba(214, 232, 255, 0.35)'
  g.beginPath()
  g.ellipse(x, y - 8, 12, 10, 0, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#e9e4f2'
  g.beginPath()
  g.ellipse(x, y - 2, 10, 2.5, 0, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#f7f3ea'
  g.lineWidth = 2
  g.beginPath()
  g.arc(x - dir * 8, y - 10, 3.5, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#f7f3ea'
  g.beginPath()
  g.moveTo(x - 8, y - 15)
  g.lineTo(x + 8, y - 15)
  g.quadraticCurveTo(x + 7, y - 4, x, y - 4)
  g.quadraticCurveTo(x - 7, y - 4, x - 8, y - 15)
  g.fill()
  g.fillStyle = '#5b7fc4'
  g.fillRect(x - 8, y - 15, 16, 2)
  g.fillStyle = '#3d3354'
  g.fillRect(x + dir * 2 - 3, y - 11, 2, 3)
  g.fillRect(x + dir * 2 + 1, y - 11, 2, 3)
  g.strokeStyle = 'rgba(235, 243, 255, 0.6)'
  g.lineWidth = 1.5
  g.beginPath()
  const sway = Math.sin(tick / 10) * 2
  g.moveTo(x, y - 17)
  g.quadraticCurveTo(x + 3 + sway, y - 21, x + sway, y - 25)
  g.stroke()
  g.restore()
}

export class PlumberRun implements ArcadeGameInstance {
  score = 0
  lives = START_LIVES
  over = false
  mode: Mode = 'title'
  /** Downstream's coda pages still to show, and where they lead. */
  private coda: DownstreamPanel[] = []
  private codaEndsGame = false
  stageIndex = 0
  stage!: Stage
  /** Stages cleared this game, for tests and the demo loop. */
  cleared: string[] = []
  heroineSeed: number
  /** The name typed at heroine select for this file; undefined keeps her roster name. */
  heroName: string | undefined
  /** Name entry: the letters so far and the wheel position being edited. */
  nameDraft: string[] = []
  nameCursor = 0
  tokens = 0
  hearts = HEARTS
  tick = 0
  modeTimer = 0
  menu = 0
  storyPanel = 0
  /** Maker runs use the normal physics but never alter campaign progress. */
  readonly customLevel: StageDef | null
  /** A time trial's best to beat (0 with none yet), or null outside trials. */
  readonly trialBest: number | null
  /** An Endless run: zone after zone, faster each time, scored in metres. */
  endless = false
  /** The Endless zone she is running (0 is the first). */
  zone = 0
  /** Metres run in this Endless run (a metre is a tile). */
  distance = 0
  endlessBest = 0
  private zoneSeed = 0
  /** Metres run before this zone began. */
  private zoneStart = 0
  /** Heroine select leads into an Endless run rather than the campaign. */
  private pickEndless = false
  cursor: number
  readonly demo: boolean
  readonly autopilot: boolean
  private sound: ArcadeGameOptions['sound']
  private rng: () => number
  /** The cabinet's three save slots (Gen-2, conductor save-the-plumber t-011). */
  private file: PlumberFile
  private resume: PlumberSave | null
  /** Golden Gear modifiers, frozen for this whole game (t-107); off in the demo, autopilot and Maker. */
  readonly mods: Readonly<PlumberMods>
  private readonly heroGravity: number
  /** File select: the highlighted slot, and whether Y has armed an erase. */
  slotCursor = 0
  private fileIntent: 'new' | 'continue' | undefined
  eraseArmed = false
  /** World map: the node she stands on, a walk in progress, and paths being drawn in. */
  mapNodeId = startId(1)
  mapWalk: { from: string; to: string; path: MapPath; t: number } | null = null
  mapReveal: MapPath[] = []
  mapRevealTimer = 0
  /** Ticks left on the map's "coming soon" note. */
  mapToast = 0
  /** This slot's memory: stages cleared by normal and secret exits, deaths, play time. */
  done = new Set<string>()
  chapelCaches = new Set<string>()
  toolRoll: PlumberTool[] = []
  spareHeart = false
  private heartCapacity = HEARTS
  shopCursor = 0
  shopNotice = ''
  /** The note of Teo's she is reading in the Last Tap Room. */
  tapNote = 0
  get shopkeeper() {
    if (this.prizeBooth)
      return this.prizeHost ? 'The Tick-Tock Duchess' : 'Ticket Barker'
    if (this.lanternStall)
      return this.stallHost ? 'The Umbrella Dragon' : 'Lantern Keeper'
    if (this.tapRoom) return this.tapHost ? 'Lady Spigot' : 'Tapkeeper'
    return this.done.has('2-castle') ? 'Captain Barnaclejack' : 'Chandler'
  }
  /** She stands at the Prize Booth rather than the Chandler's Shop. */
  get prizeBooth(): boolean {
    return this.mapNodeId === PRIZE_BOOTH_NODE
  }
  get lanternStall(): boolean {
    return this.mapNodeId === LANTERN_STALL_NODE
  }
  get shopStock() {
    if (this.prizeBooth) return PRIZE_BOOTH_STOCK
    if (this.tapRoom) return TAP_ROOM_STOCK
    return this.lanternStall ? LANTERN_STALL_STOCK : CHANDLER_STOCK
  }
  /** After 7-castle the repaired Umbrella Dragon keeps the Lantern Stall. */
  get stallHost(): boolean {
    return this.lanternStall && this.done.has('7-castle')
  }
  get stallHostLine(): string {
    if (!this.stallHost) return ''
    const market = worldMap(7).nodes.filter((node) => this.done.has(node.id))
    return UMBRELLA_DRAGON_LINES[market.length % UMBRELLA_DRAGON_LINES.length]!
  }
  get tapRoom(): boolean {
    return this.mapNodeId === TAP_ROOM_NODE
  }
  /** After 8-castle Lady Spigot pours at the Last Tap Room. */
  get tapHost(): boolean {
    return this.tapRoom && this.done.has('8-castle')
  }
  get tapHostLine(): string {
    if (!this.tapHost) return ''
    const citadel = worldMap(8).nodes.filter((node) => this.done.has(node.id))
    return LADY_SPIGOT_LINES[citadel.length % LADY_SPIGOT_LINES.length]!
  }
  /** Teo's notes on the Tap Room walls: his first, then one per Bypass Valve. */
  get teoNotes(): string[] {
    const found = Object.keys(TEO_VALVE_NOTES).filter((id) =>
      this.secrets.has(id),
    )
    return [TEO_FIRST_NOTE, ...found.map((id) => TEO_VALVE_NOTES[id]!)]
  }
  /** After 4-castle the repaired Tick-Tock Duchess keeps the Prize Booth. */
  get prizeHost(): boolean {
    return this.prizeBooth && this.done.has('4-castle')
  }
  get prizeHostLine(): string {
    if (!this.prizeHost) return ''
    const fair = worldMap(4).nodes.filter((node) => this.done.has(node.id))
    return DUCHESS_JOKES[fair.length % DUCHESS_JOKES.length]!
  }
  /** A used Plumb Bob: until her next map walk ends, nodes show what they still hide. */
  plumbBob = false
  /** What each reachable node of this world still hides, while a Plumb Bob is out. */
  get plumbBobHints(): { node: string; hides: PlumbBobFind[] }[] {
    if (!this.plumbBob) return []
    const progress = this.progress
    const world = mapNode(this.mapNodeId)?.world ?? 1
    return worldMap(world).nodes.flatMap((node) => {
      if (!nodeReachable(node.id, progress)) return []
      const code = node.stage ?? optionalCourseAtNode(node.id)?.code
      const gear = nodeGearCode(node)
      const hides: PlumbBobFind[] = []
      if (SECRET_EXITS_READY.has(node.id) && !this.secrets.has(node.id))
        hides.push('valve')
      if (gear && !this.gears.has(gear)) hides.push('gear')
      if (
        code &&
        WILDWATER_COURSE_CODES.includes(code) &&
        !this.pearls.has(code)
      )
        hides.push('pearl')
      return hides.length ? [{ node: node.id, hides }] : []
    })
  }
  private chapelCacheRun = false
  /** World 1 courses cleared when she last picked a Tinker's Cottage pipe. */
  cottage = 0
  cottageRun = false
  /** What her last cottage pick did, for the banner that follows it. */
  cottageOutcome: 'won' | 'missed' | 'quiet' | 'full' | 'repressurized' | null =
    null
  /** The stock on which Madame Pressure last re-pressurized a missed pick. */
  cottageRetry = 0
  private cottageNoticeUntil = 0
  /** World 3 courses cleared when a Beekeeper's Cottage round last paid out. */
  beekeeper = 0
  honeyRun = false
  /** The honey round under way in the Beekeeper's Cottage. */
  honeyRound: {
    frame: number
    schedule: readonly HoneyLantern[]
    next: number
    falling: { x: number; y: number }[]
    splats: { x: number; until: number }[]
    caught: number
    missed: number
    /** Whether this round can pay: stocked, and room in the Tool Roll. */
    paying: boolean
  } | null = null
  /** World 5 courses cleared when a Kitemaker's Loft round last paid out. */
  kitemaker = 0
  prospector = 0
  chimeRound: ChimeRound | null = null
  kiteRun = false
  /** The kite round under way in the Kitemaker's Loft. */
  kiteRound: {
    frame: number
    schedule: readonly KiteRing[]
    next: number
    /** The kite's height (its centre, pixels); Up and Down reel it. */
    kiteY: number
    rings: { x: number; y: number }[]
    threaded: number
    missed: number
    /** Each threaded ring's flash, where it was threaded. */
    sparks: { x: number; y: number; until: number }[]
    /** The breeze the rings ride: Admiral Gust's is gentler. */
    speed: number
    /** Whether this round can pay: stocked, and room in the Tool Roll. */
    paying: boolean
  } | null = null
  /** What the last kite round paid, for the results banner. */
  kiteOutcome: {
    threaded: number
    items: PlumberTool[]
    result: 'paid' | 'quiet' | 'full'
  } | null = null
  /** What the last honey round paid, for the results banner. */
  honeyOutcome: {
    caught: number
    lives: number
    item: PlumberTool | null
    result: 'paid' | 'quiet' | 'full'
  } | null = null
  secrets = new Set<string>()
  deaths = 0
  private playFrames = 0
  private timeBase = 0
  /** Achievement keys earned since the cabinet last drained them (main-game standard). */
  private feats: string[] = []
  /** Keys and roster parts earned this game, reported as mastery so they backfill and add up. */
  private earnedMastery: string[] = []
  private masteryHeld: ReadonlySet<string>
  /** Hits taken on the stage under way, and the deaths when this world's first stage began. */
  private stageHits = 0
  private worldWatch: { world: number; deaths: number } | null = null

  hero: Body = { x: 0, y: 0, vx: 0, vy: 0 }
  ground = false
  /** On a rope ladder: no gravity, up/down climbs, A hops off. */
  climbing = false
  private climbStride = 0
  /** True only while the heroine moves on a ladder, so she can pass its top rung. */
  private ladderPass = false
  /** Space is momentum-led; the directional input aims the nozzle but cannot propel alone. */
  airAim = { x: 1, y: 0 }
  airPlume = 0
  /** Feedback on jet-operated valve sequences; no impact on campaign controls. */
  airlockFlash = 0
  airCooldown = 0
  tideKick = 0
  tideKickCooldown = 0
  private travelWithGurgle = false
  bazaarRoad: BazaarRoad | null = null
  /** Where a traveling Gurgle sits out a course he will not enter. */
  gurgleWaiting: { x: number; y: number } | null = null
  /** The rain barrel Gurgle hatches from; it stays behind, empty, once hatched. */
  rainBarrel: { x: number; y: number; hatched: boolean } | null = null
  /** Glassboat Boneyard's lagoon waterspout and its driftwood log. */
  waterspout: Waterspout | null = null
  gurgle: {
    x: number
    y: number
    state: 'parked' | 'mounted' | 'puddle'
    water: boolean
    hopped: boolean
    timer: number
    recovery: number
    /** A puddle that dried up before she came back for him. */
    strayed?: boolean
  } | null = null
  /** Compressed propellant is a pacing resource, never an oxygen/death timer. */
  airPressure = AIR_PRESSURE_CAPACITY
  airCanisters: { x: number; y: number; taken: boolean }[] = []
  airDocks: { x: number; y: number }[] = []
  airDockActive = false
  gravityWells: { x: number; y: number }[] = []
  orbitingDebris: OrbitingDebris[] = []
  solarGusts: SolarGust[] = []
  solarBurst = 0
  grace = 0
  jumpBuffer = 0
  jumpHeld = false
  facing: 1 | -1 = 1
  stride = 0
  landed = 0
  immune = 0
  // Pip's reviewed atlas clips: ticks since a brake or a hit began, -1 when idle.
  skidAge = -1
  hurtAge = -1
  cooldown = 0
  swing = 0
  riding: Platform | null = null
  sprung = false
  checkpoint = { x: 0, y: 0 }
  camera = 0
  /** Smoothed anticipation: positive velocity exposes more of the route to the right. */
  cameraLead = 0
  private stillCamera = false
  private highContrast = false
  readonly largeText: boolean
  readonly slowReading: boolean
  /** Vertical scroll: 0 shows the top of the stage; the lowest view frames the ground. */
  cameraY = 0
  private pipeRooms: PipeRoom[] = []
  private mazeRooms: StageDef['mazeRooms']
  /** 8-h: the world painted over each maze room's doors (StageDef.galleryWorlds). */
  galleryWorlds: readonly number[] | undefined
  private paintStartedAt = 0
  /** The tick Well Fills' tap was turned. */
  private wellFilledAt = 0
  private beatPlatforms: StageDef['beatPlatforms']
  private musicBoxPausedTicks = 0
  private clockStoppedTicks = 0
  clockStopLandings = 0

  get clockStopped(): boolean {
    return this.wildwaterActive && this.wildwater?.clockStops === true
  }

  get beatClock(): number {
    return this.tick - this.musicBoxPausedTicks
  }

  /** Eye of the Storm's calm, while she is inside the eye's columns. */
  get eyeCalm(): boolean {
    const eye = this.wildwater?.eyeOfStorm
    if (!eye || !this.wildwaterActive) return false
    const col = this.hero.x / TILE
    return col >= eye.from && col < eye.to + 1
  }

  /** Admiral Gust's Thunder Station arena, from his first gale to his fall. */
  get galeStation(): boolean {
    return (
      !!this.galeStationDeck &&
      this.locked &&
      !this.autopilot &&
      this.boss?.kind === 'gale'
    )
  }

  /** Zero gravity: a space stage, the eye's calm, or the Admiral's eye. */
  get weightless(): boolean {
    return (
      this.stage.space ||
      this.eyeCalm ||
      (this.galeStation && this.boss!.hp === 1)
    )
  }

  private galeStationDeck: NonNullable<StageDef['galeStation']>['deck'] | null =
    null
  /** Creaks of the Admiral's filling sails before each gale. */
  galeCreaks = 0
  /** Quarter turns of the station deck. */
  stationTurns = 0
  private clockWheel: StageDef['clockWheel']
  private millWheels: NonNullable<StageDef['millWheels']> = []
  lightningRods: LightningRod[] = []
  /** Strikes that hit her on this course (Lightning Rod Run). */
  rodStrikes = 0
  /** Quartz Keep's echo bells, and the shockwaves that hit her. */
  echoBells: EchoBell[] = []
  bellHits = 0
  /** Charged: walking up a wall this tick, or stuck to a ceiling. */
  wallWalking = false
  ceilingWalking = false
  private updrafts: NonNullable<StageDef['updrafts']> = []
  /** Whether she glided inside an updraft last tick (for its whoosh). */
  private inUpdraft = false
  /** The Bellows Glider's pressure gauge, from 0 (empty) to 1 (full). */
  bellowsPressure = 1
  /** Ticks left until mite rain dries off the glider's canvas. */
  bellowsSoaked = 0
  /** A paper kite has tangled the fins: no glide until she lands. */
  bellowsTangled = false
  /** Counted warnings, followed by the fourth-chime swing. */
  duchessChimes = 0
  duchessRewinds = 0
  private duchessClockwork: Foe[] = []
  private mirrorHall: StageDef['mirrorHall']
  mirrorTurns = 0
  mirrorTestTurns = 0
  mirrorPairTicks = 0
  mirrorCracked = false
  private mirrorFacing = 0
  fireflies: NonNullable<StageDef['fireflies']> = []
  /** Trail cells each swarm has flitted on to (0 while it hovers at home). */
  fireflySteps: number[] = []
  private fireflyGlide: { x: number; y: number }[] = []
  ziplines: NonNullable<StageDef['ziplines']> = []
  /** The zipline she hangs from: its index, distance along it and speed. */
  zip: { line: number; along: number; speed: number } | null = null
  private zipRegrab = 0
  private wokenHares: Foe[] = []
  private autoScroll: StageDef['autoScroll']
  private cometTails: NonNullable<StageDef['cometTails']> = []
  private cometScroll: StageDef['cometScroll']
  laundryDive: { x: number; ticks: number } | null = null
  laundryDives = 0
  laundryDodges = 0
  laundryTestDodges = 0
  private laundryTesting = false
  /** The dragon has cut Laundry Line Leap's Gear line this attempt. */
  laundryLineCut = false
  private laundryRest = 0
  private reservoir: StageDef['reservoir']
  reservoirTicks = -1
  scrollRail: number | null = null
  private scrollFinished = false
  private scrollWarned = false
  locked = false

  platforms: Platform[] = []
  foes: Foe[] = []
  vents: Vent[] = []
  icicles: Icicle[] = []
  snowballs: Snowball[] = []
  fragileIce = new Map<number, number>()
  springs: Spring[] = []
  private harvestStartedAt = 0
  private ciderStartedAt = 0
  harvestBounces = 0
  /** Fruit Becomes Moons: the orbit's height, its target and the bounces. */
  private moonAnchor = 0
  private moonTarget = 0
  private moonSquash = 0
  moonBounces = 0
  tokensOnMap: Token[] = []
  checkpoints: Checkpoint[] = []
  goal: { x: number; y: number } | null = null
  secretGoal: { x: number; y: number } | null = null
  private secretWheelRequired = false
  /** The secret exit waits in the dark until a moss lantern lights it. */
  private lanternValve = false
  private prismValve = false
  /** Glowpipe Caverns: the glowpipes, the still pools, and glowstones. */
  glowpipes: NonNullable<StageDef['glowpipes']> = []
  glowPools: NonNullable<StageDef['glowPools']> = []
  private glowstones = false
  /** The tick Blackout Beat's first pulse began. */
  private blackoutStart = 0
  /** Tick and pixel origin of Neon Rush's first marquee band. */
  private neonRushStart = 0
  private neonRushOrigin = 0
  /**
   * Echo Sluice: the noise gates, each with the ticks it stays lifted, and
   * the rings each noise sends out (drawn only).
   */
  echoGates: (NonNullable<StageDef['echoGates']>[number] & { open: number })[] =
    []
  echoPings: { x: number; y: number; age: number; loud: boolean }[] = []
  /** Sound Made Solid: the ring-wave her last footstep left, if any. */
  echoRing: Platform | null = null
  /** Whether a lantern's light has revealed this visit's Bypass Valve. */
  bypassValveSeen = false
  /** Light-shy root curtains (StageDef.rootCurtains) and their state. */
  rootCurtains: {
    col: number
    top: number
    bottom: number
    open: boolean
    unlit: number
  }[] = []
  private plateLocks: { from: number; to: number }[] = []
  /** Whether each StageDef.plateLocks lock is open. */
  plateLockOpen: boolean[] = []
  private crumblingRoots = false
  /** Crumbled root cells and the ticks until each grows back. */
  regrowingRoots = new Map<number, number>()
  private lanternFlicker: StageDef['lanternFlicker']
  private hareAlcove: StageDef['hareAlcove']
  private ciderBarrels: { col: number; row: number }[] = []
  private hareThumpTick = -HARE_THUMP_PERIOD
  /** Hare thumps loud enough for her to hear this visit. */
  hareThumpsHeard = 0
  /** Loudness (0 to 1) of the last hare thump she heard; 0 out of earshot. */
  hareThumpVolume = 0
  private clearExit: 'normal' | 'secret' = 'normal'
  private stageFrames = 0
  /** This attempt can still set a personal best: no life lost, no head start. */
  private timedAttempt = false
  /** Which exit ended the stage now clearing. */
  get clearedExit(): 'normal' | 'secret' {
    return this.clearExit
  }
  valves: { x: number; y: number; open: boolean }[] = []
  /** Fairground high-strikers; `rang` is the tick the bell rang (0: not yet). */
  strikers: {
    pad: { from: number; to: number; row: number }
    bell: { col: number; row: number }
    reveal?: { from: number; to: number; row: number }
    rang: number
  }[] = []
  /** Fairground seesaws; `flips` counts how often each plank has flipped. */
  seesaws: {
    pivot: number
    arm: number
    row: number
    lift: number
    down: 'left' | 'right'
    flips: number
    flipped: number
  }[] = []
  /** Times a seesaw launched the heroine this visit. */
  seesawLaunches = 0
  /** Scale plates: each is down while Ballast Boots, a parked Gurgle, a set-down crate or a resting springfruit weighs it. */
  plates: { x: number; y: number; down: boolean }[] = []
  /** Sluice gates lift while every scale plate is down (and stay up over the heroine). */
  sluiceOpen = false
  /** The pilot finds this stage's sluices lifted (StageDef.pilotSluiceOpen). */
  private pilotSluice = false
  boss: Boss | null = null
  /** Ordered relief valves in Madame Pressure's final phase. */
  pressureRelief = 0
  private pressureRefill: Pickup | null = null
  captainPhase = 0
  private captainRefill: Pickup | null = null
  /** The Overripe Baron's phase in the 3-4 arena (1 slam, 2 seeds, 3 soft). */
  baronPhase = 0
  baronSeeds: BaronSeed[] = []
  /** Ticks each seed spot has grown; a full-grown spot stands as leaves. */
  baronSprouts: number[] = []
  /** Ticks left of phase two's juice flood over the arena floor. */
  baronJuice = 0
  /** Ticks of wobble-and-drip tell before each of the Baron's belly-slams. */
  baronTells: number[] = []
  private baronTellTicks = 0
  private baronLeafCells = new Set<number>()
  /** Greenhouse Spin has turned its room: the planters inside hang as stairs. */
  greenhouseTurned = false
  /** A quarter turn in progress: +1 to the stair side, -1 back again. */
  greenhouseTurn: {
    dir: 1 | -1
    ticks: number
    /** The square turning, when it is not Greenhouse Spin's room. */
    spin?: { left: number; top: number; size: number }
  } | null = null
  private turnedPlanters = new Map<Platform, { x: number; y: number }>()
  waves: Wave[] = []
  cargo: Cargo[] = []
  /** Airship Sorting Yard: every deck crate, in its slot or not. */
  sortingCrates: Platform[] = []
  /** Crates that have given way under her, falling down or (Wildwater) up. */
  cratesFallen = 0
  cratesRisen = 0
  private gearParcel: StageDef['gearParcel'] | null = null
  /** The Gear parcel has been opened on the next ship's sorting bay. */
  parcelDelivered = false
  private sortingYard: StageDef['sortingYard'] | null = null
  soot: Soot[] = []
  pickups: Pickup[] = []
  /** Brass keys on this stage, and the one she holds (if any). */
  keys: BrassKey[] = []
  heldKey: BrassKey | null = null
  /** Springfruit on this stage, and the one held overhead (if any). */
  fruits: Springfruit[] = []
  heldFruit: Springfruit | null = null
  /** Padlocked bolts opened on this stage. */
  boltsOpened = 0
  /** Fruit presses on this stage and each plate's underside this tick (px). */
  presses: FruitPress[] = []
  pressBottoms: number[] = []
  private pressPropped: boolean[] = []
  /** Pressed-fruit rebounds, slams a held fruit propped, and fruit pressed this visit. */
  pressRebounds = 0
  pressProps = 0
  fruitsPressed = 0
  /** She is riding a pressed fruit's rebound (cleared when she lands). */
  rebounding = false
  /** Juice Flood: when it began, and whether she clings to a wall in it. */
  private juiceStartedAt = 0
  /** Steeping: the tick the tea began to rise in Pagoda Keep. */
  private teaStartedAt = 0
  clinging = false
  /** Old Pulpjaw's arena, if this stage holds it. */
  private pulpjawDef: StageDef['pulpjaw']
  private calliopeArena: StageDef['calliope']
  /** A mid-boss arena's east wall, which opens on the rest of the course. */
  private get midArenaEnd(): number | null {
    return (
      this.calliopeArena?.end ??
      this.weathercockDef?.end ??
      this.echoWardenDef?.end ??
      this.ewerDef?.end ??
      this.spigotDef?.end ??
      (this.stage?.code === '7-f' ? STEEPWELL_ARENA.end : null)
    )
  }
  private weathercockDef: StageDef['weathercock']
  private echoWardenDef: StageDef['echoWarden']
  echoActions: EchoAction[] = []
  private echoQueue: EchoAction[] = []
  echoWaves: Wave[] = []
  echoBackfires = 0
  echoRings = 0
  echoWardenOpen = false
  /** Which way the Weathercock last swung the wind (east 1, west -1). */
  weathercockDir: 1 | -1 = -1
  weathercockRattles = 0
  weathercockSpins = 0
  weathercockJams = 0
  weathercockOpen = false
  private windRooms: NonNullable<StageDef['windRooms']> = []
  private descent = false
  private sootChaseDef: StageDef['sootChase']
  sootTideY: number | null = null
  sootTidePause = 0
  sootBellReached = false
  private brittleFloors: NonNullable<StageDef['crystalFloors']> = []
  crystalFloorBreaks = 0
  calliopePipes = 0
  calliopeReturns = 0
  calliopeNotes: { x: number; y: number; returning: boolean }[] = []
  /** The beaten Calliope has opened its east wall onto the Test corridor. */
  calliopeOpen = false
  /** The beaten Sir Steepwell has opened his east wall onto the steam Test. */
  steepwellOpen = false
  private ewerDef: StageDef['ewer']
  private spigotDef: StageDef['spigot']
  /** Lady Spigot has fallen: Teo's Tap runs and the way out is open. */
  heartFreed = false
  /** Which act of her phase Lady Spigot is on. */
  spigotAct = 0
  /** The valves that hiss now, and Teo's quiet one in her last act. */
  spigotValves: number[] = []
  spigotQuiet: number | null = null
  spigotCues = 0
  private spigotFruits: { x: number; y: number }[] = []
  private spigotMarks: number[] = []
  /** The map node she last walked to Valveheart from. */
  private heartApproach: string | null = null
  private spillwayFlowDef: StageDef['spillwayFlow']
  /** The reversing spillway runs against its authored belts. */
  spillwayReversed = false
  spillwayReversals = 0
  private spillwayStart = 0
  /** Undercurator Ewer: -1 in phase one, else the medley trick under way. */
  ewerTrick = -1
  /** The medley tricks he has played and the pours of phase one, in order. */
  ewerPlayed: string[] = []
  ewerPours = 0
  /** Old Pulpjaw's drip target, or the Echo Warden's three echoed spots. */
  ewerMarks: number[] = []
  ewerNotes: { x: number; y: number; dir: number }[] = []
  ewerSlam = 0
  ewerRings = 0
  gusts: Gust[] = []
  /** Crates in flight from the Pocket Lift. */
  thrown: Soot[] = []
  /** This stage's Golden Gear, and the stages whose gear has ever been found. */
  gear: {
    x: number
    y: number
    taken: boolean
    buoy?: true
    trapeze?: true
    /** Laundry Line Leap: out of reach on its washing line until a dive cuts it. */
    hanging?: true
    /** Falling speed once the line is cut; null at rest. */
    drop?: number | null
  } | null = null
  gears = new Set<string>()
  gearFlash = 0
  pearls = new Set<string>()
  wildwaterActive = false
  /** Big Top Gravity: crate columns the boots have smashed side-on. */
  bigTopSmashes = 0
  /** Cables Snap Loose: the cars whose cables whip free, parked meanwhile. */
  private snappedCars: Platform[] = []
  /** The tick the skipping ropes' shared beat started. */
  private ropeBeatAt = 0
  /** Times a sweeping rope has tripped her. */
  ropeTrips = 0
  /** Ropeway Home's Test: umbrella mites that have floated down. */
  rainMites = 0
  private rainIndex = 0
  private miteRain: StageDef['miteRain'] | null = null
  private cableWalks: NonNullable<StageDef['cableWalks']> = []
  private piersSink = false
  /** Underwater river currents that carry a Tidecoat swimmer. */
  seaCurrents: NonNullable<StageDef['currents']> = []
  /** Cells drawn as glass kelp rather than blocks. */
  private kelpCells = new Set<number>()
  /** Floating Wharves' cross-currents, live only where piers really sink. */
  private pierCurrents: {
    from: number
    to: number
    push: number
    row: number
  }[] = []
  /**
   * Glassboat Boneyard's ride raft: where it docks, and whether it has cast
   * off. On a course with later raft legs this is the ride she is aboard, or
   * else the next one whose far dock is still ahead of her.
   */
  raftRide: RaftRideState | null = null
  /** Every drifting raft on the course: the `raftRide`, then any `raftLegs`. */
  private raftRides: RaftRideState[] = []
  /** Windfall Ridge's orchard carts, one per rail line. */
  orchardCarts: OrchardCart[] = []
  /**
   * Parade Street's conveyor floats (GEN2-WORLDS.md 4-1) and how far the
   * parade has rolled, in pixels; it starts rolling with the forced scroll.
   */
  paradeFloats: Platform[] = []
  paradeBrass: Platform[] = []
  /** The stilt-walker's head: a bobbing perch that strides with the parade. */
  paradeStilt: Platform | null = null
  paradeRolled = 0
  paradeRolling = false
  paradeCheckpoint: number | null = null
  paradeInterior: { index: number; offset: number } | null = null
  private paradeInteriorLoot = new Set<number>()
  private paradeDef: StageDef['paradeFloats']
  private snags: CartSnag[] = []
  private mossSconces: NonNullable<StageDef['mossSconces']> = []
  private darkZones: NonNullable<StageDef['darkZones']> = []
  private storm = false
  private cartLines: CartLine[] = []
  private cartStations: NonNullable<StageDef['cartStations']> = []
  private wildwaterSpent = false
  private wildwater: StageDef['wildwater']
  /**
   * Ghost Fleet Sails: ticks since the tap was turned (-1 when no fleet
   * sails), and whether the camera is still riding along with the fleet.
   */
  fleetTick = -1
  fleetRail = false
  private gearPress: StageDef['gearPress']
  private offbeatDoor: StageDef['offbeatDoor']

  get offbeatDoorOpen(): boolean {
    const door = this.offbeatDoor
    if (!door) return true
    const phase = this.beatClock % door.period
    return phase >= door.period / 4 && phase < (door.period * 3) / 4
  }
  private slopeRush: StageDef['slopeRush']
  /** The rusted valve only a kicked rivet roller turns (null if none). */
  rustValve: {
    x: number
    y: number
    open: boolean
    ledges: { row: number; from: number; to: number }[]
  } | null = null
  /**
   * The flooded valve lock (null if none): wheels turned in order drain the
   * basin a row at a time (`drain` counts ticks, -1 until all are turned),
   * then the gate opens.
   */
  valveLock: {
    valves: { x: number; y: number; turned: boolean }[]
    next: number
    drain: number
    open: boolean
    basin: { from: number; to: number; top: number; bottom: number }
    gate: { col: number; from: number; to: number }
  } | null = null
  /**
   * A sea fort's tide (null if none, and always for the autopilot): `clock`
   * counts ticks since the stage loaded; `depth` is each basin's current
   * water depth in rows.
   */
  private bosunDrainTicks = 0
  bulwarkShaft: { clock: number; depth: number; done: boolean } | null = null
  fortTide: {
    period: number
    clock: number
    basins: { from: number; to: number; bed: number; high: number }[]
    depth: number[]
  } | null = null
  /** Pixel bounds of the stage's hare hutch (null if none). */
  hareHutch: { left: number; right: number } | null = null
  /**
   * The tide-lock flight (null if none, and always for the autopilot): each
   * wheel opens its own gate; `clock` counts ticks since she crossed `start`
   * (-1 before), and stops once every gate is open (`done`).
   */
  tideLocks: {
    start: number
    ticks: number
    clock: number
    done: boolean
    locks: {
      x: number
      y: number
      open: boolean
      gate: { col: number; from: number; to: number }
    }[]
  } | null = null
  private stormPanel: StageDef['stormPanel']
  /** Silica Steps: reflecting pools, crystal faces and prism locks. */
  silicaPools: NonNullable<StageDef['silicaPools']> = []
  private silicaHidden = new Set<number>()
  private crystalFaces = new Map<number, '/' | '\\'>()
  prismLocks: PrismLockState[] = []
  /** Gusts turned by a crystal face on this course. */
  ricochets = 0
  private hushCellar: StageDef['hushCellar']
  stormPanelOpen = false
  private wildwaterCells = new Set<number>()
  /** Crystal Growth: the grown crystal cells (a subset of wildwaterCells). */
  crystalCells = new Set<number>()
  /** Crystal Growth: crystals planted under her that have not grown yet. */
  crystalSeeds: { col: number; row: number }[] = []
  /** Low Tide: sea cells drained dry, flooded back when Wildwater ends. */
  private drainedCells = new Set<number>()
  /** Ticks since a Low Tide tap was turned; -1 while the sea is in. */
  private drainTicks = -1
  private assemblyFoes: Foe[] | null = null
  private assemblyFloor = new Map<number, number>()
  private tiltRoller: Foe | null = null
  private ceilingLoopComplete = false
  /** The Hush House room she is in and the flip lines crossed this visit. */
  private hushRoom = -1
  private teaScreenUntil = 0
  private fermentDoors = false
  private lighthouseLens = false
  private lensTurns = 0
  private lighthouseHatch: StageDef['lighthouseHatch'] = undefined
  private lighthouseStair: StageDef['lighthouseStair'] = undefined
  lensStairUntil = 0
  /** The lighthouse roof hatch stays open once the beam has turned enough. */
  lighthouseHatchOpen = false
  /** The Becalmed Inn's windows, each with the tick it stays open until. */
  innWindows: { def: InnWindow; openUntil: number }[] = []
  /** Latch cords pulled this life, for the HUD and tests. */
  innPulls = 0
  /** Storm Indoors: the furniture flying while Wildwater lasts. */
  private innFurniture: Platform[] = []
  /** Hall of Hums (6-h): its haunts, humming doors, quiet floors and shades. */
  humHall: HumHall | undefined = undefined
  /** The hall room she was last seen in (-1 outside), and when she came in. */
  humRoom = -1
  private humEnteredAt = 0
  /** Notes the chipped haunt has sung since she came into this room. */
  humHeard: number[] = []
  /** When a chipped haunt last sang (and which note), and the plain haunt. */
  private humSang = { at: -999, note: 0 }
  private humDecoySang = { at: -999, note: 0 }
  /** When she last heard a door hum, and which door. */
  humDoorHum = { at: -999, room: -1, side: 'left' as 'left' | 'right' }
  /** Times a quiet floor woke its shades, and the Test's stalker. */
  humNoises = 0
  humStalker: Foe | null = null
  private humWasGround = false
  private humFallSpeed = 0
  private hushBrokeAt = 0
  private ciderEnteredAt = 0
  /** Hollow Cider House: where each room's two doors lead right now. */
  private ciderDoors: CiderDoors[] = []
  /** The chipped guide and the scrambling decoy as they travel the house. */
  ciderHaunts: { chipped: CiderHaunt; decoy: CiderHaunt } | null = null
  private ciderDetour: StageDef['ciderDetour'] = undefined
  /** The attic hatch carries her only while the guide's detour is fresh. */
  ciderHatchOpen = false
  /** The guide has made its one detour this life. */
  ciderDetourDone = false
  /** She followed the guide down the hatch into the attic this life. */
  ciderFollowedDetour = false
  private ciderAtticSince = 0
  private ciderScrambledAt = new Map<number, number>()
  private hushCrossed = new Set<number>()
  private hushLastX = 0
  private liftReverseAt: number | null = null
  private liftPhaseOffset = 0
  /** The boss's latest line, shown under the HUD bar until its timer runs out. */
  bossLine: { words: string; timer: number } | null = null
  dragonRainX: number | null = null
  /** The power the heroine carries; a hit costs it instead of a heart. */
  power: PlumberPower | null = null
  /**
   * The banked spare power (the reserve box). A power picked up while she
   * already carries one banks the old one here; when a hit costs her power,
   * the reserve drops from the top of the screen and drifts down to her.
   */
  reserve: PlumberPower | null = null
  carrying = false
  heldRoller: Foe | null = null
  /** The heroine's special on Y: ticks left in it, its cooldown, and one use per airtime. */
  specialTimer = 0
  specialCooldown = 0
  airSpecial = false
  running = false
  floating = false
  /** Down (or B in Endless) held on the ground: a slide under beams and gliders. */
  ducking = false
  /** This frame's duck input, so a landing can drop straight into a slide. */
  private duckHeld = false
  pinned = 0
  /** One flag per column: 1 where a wind corridor blows. */
  windy: Uint8Array = new Uint8Array(0)
  private solid!: Uint8Array
  private inactiveSwitchBlocks = new Map<number, string>()
  private poweredRoseBlocks = new Set<number>()
  /** The tick tile lookups answer for; the jump predictor sets it ahead. */
  private clock: number | null = null
  private pilotStuck = 0
  private pilotBest = 0
  private pilotHold = 0
  private pilotRight = true
  private pilotSeek: number | null = null
  private pilotDash = false
  private pilotPressureEscape: -1 | 0 | 1 = 0

  constructor(options: ArcadeGameOptions, run: PlumberRunOptions = {}) {
    this.demo = options.demo
    this.customLevel = run.customLevel ?? null
    this.trialBest = run.trial ? (run.trial.best ?? 0) : null
    this.masteryHeld = new Set(options.mastery ?? [])
    this.autopilot = options.demo || run.autopilot === true
    this.sound = options.sound
    this.stillCamera = options.stillCamera === true
    this.highContrast = options.highContrast === true
    this.largeText = options.largeText === true
    this.slowReading = options.slowReading === true
    this.rng = options.rng
    this.file = readPlumberFile(this.demo || run.trial ? null : options.resume)
    this.mods = Object.freeze({
      ...PLUMBER_MODS_OFF,
      ...(this.autopilot || this.customLevel ? {} : this.file.mods),
    })
    this.heroGravity = PLUMBER_GRAVITY_SCALE[this.mods.gravity]
    this.resume = readPlumberSave(this.file)
    this.slotCursor = this.file.active
    this.heroineSeed =
      run.trial?.heroine ??
      run.heroine ??
      this.resume?.heroine ??
      plumberHeroine().seed
    this.cursor = rosterIndex(this.heroineSeed)
    this.endlessBest = this.file.endlessBest
    this.loadSlotMemory(this.resume)
    if (
      !this.demo &&
      !this.customLevel &&
      !this.autopilot &&
      !run.endless &&
      !run.trial
    ) {
      const intent = options.plumberLaunch
      if (intent === 'new' || intent === 'continue') {
        const eligible = (slot: PlumberSlot | null) =>
          intent === 'new' ? !slot : !!slot
        const index = eligible(this.file.slots[this.file.active] ?? null)
          ? this.file.active
          : this.file.slots.findIndex(eligible)
        if (index >= 0) {
          this.fileIntent = intent
          this.slotCursor = index
          this.setMode('files')
        }
      }
    }
    const standalone = run.trial?.def ?? this.customLevel
    if (standalone) {
      this.loadDef(standalone)
      this.stageIndex = 0
      this.mode = 'play'
    } else if (run.endless) {
      this.beginEndless(run.endlessSeed)
      if (this.autopilot) this.mode = 'play'
    } else if (this.autopilot) {
      this.stageIndex = Math.max(
        0,
        Math.min(CAMPAIGN.length - 1, run.stage ?? 0),
      )
      this.loadStage(this.stageIndex)
      this.mode = 'play'
    }
  }

  get level() {
    return this.stageIndex + 1
  }

  /** Original scores follow world changes and turn urgent in boss arenas. */
  get music(): MusicLoop | null {
    if (
      this.demo ||
      this.over ||
      !['map', 'intro', 'play', 'clear'].includes(this.mode)
    )
      return null
    if (this.musicScene === 'boss') return PLUMBER_BOSS_MUSIC
    if (this.wildwaterActive && this.mode === 'play')
      return PLUMBER_WILDWATER_MUSIC
    const world = this.stage ? this.world : 1
    return PLUMBER_WORLD_MUSIC[world - 1] ?? PLUMBER_WORLD_MUSIC[0]!
  }

  /** The cabinet owns gesture-unlock, crossfades, mute and volume. */
  get musicScene(): 'level' | 'boss' {
    return this.mode === 'play' &&
      this.locked &&
      this.boss !== null &&
      this.boss.state !== 'defeat'
      ? 'boss'
      : 'level'
  }

  /** What the cabinet keeps: the three-slot file, or null before anything is worth keeping. */
  get save(): PlumberFile | null | undefined {
    if (this.demo || this.customLevel || this.unranked) return undefined
    const empty = this.file.slots.every((slot) => !slot)
    const hasSouvenirs =
      this.file.album.done.length > 0 ||
      this.file.album.secrets.length > 0 ||
      this.file.album.gears.length > 0 ||
      (this.file.album.pearls?.length ?? 0) > 0 ||
      this.file.album.heroines.length > 0 ||
      this.file.album.endings.length > 0 ||
      (this.file.album.runs?.length ?? 0) > 0 ||
      !!this.file.times
    return empty && !this.file.endlessBest && !hasSouvenirs && !this.file.quests
      ? null
      : this.file
  }

  private get slot(): PlumberSlot | null {
    return this.file.slots[this.file.active] ?? null
  }

  /**
   * A modified game is unranked sandbox play: it never writes the file and
   * earns no clears, Gears, records, quests, achievements or board entries.
   * Frozen with the modifiers, so it holds for the entire attempt. A time
   * trial leaves the file alone too: its time is kept by whoever ran it.
   */
  get unranked(): boolean {
    return this.trialBest !== null || plumberModsActive(this.mods)
  }

  /** Ticks played on this course since she set off, whatever the menus did. */
  get courseTicks(): number {
    return this.stageFrames
  }

  /**
   * A campaign clear's personal best (t-108): only an unmodified run of the
   * whole course on one life, never one that began at a back gate.
   */
  private recordTime(exit: 'normal' | 'secret' | 'cache') {
    if (
      this.autopilot ||
      this.customLevel ||
      this.endless ||
      this.unranked ||
      !this.timedAttempt
    )
      return
    const course = plumberTimedCourse(stageNode(this.stage.code)?.id, exit)
    if (!course) return
    const times = betterPlumberTime(
      this.file.times,
      course,
      'run',
      this.stageFrames,
    )
    if (times !== this.file.times) this.file = { ...this.file, times }
  }

  /** The cabinet offers no high-score entry for an unranked game. */
  get scoreBoard(): string | null | undefined {
    return this.unranked ? null : undefined
  }

  /** The map's view of this slot's progress. */
  get progress(): MapProgress {
    return {
      done: [...this.done],
      secrets: [...this.secrets],
      gears: [...this.gears],
    }
  }

  /** Rose Chapel is cleared on this file: its pink rails stand solid. */
  get roseRailsPowered(): boolean {
    return roseRailsPowered(this.done)
  }

  /** Load a slot's memory into the run (or clear it for a new slot). */
  private loadSlotMemory(slot: PlumberSlot | null) {
    this.heroName = slot?.name
    this.travelWithGurgle =
      !this.customLevel && !this.autopilot && slot?.gurgle === true
    this.power =
      this.customLevel || this.autopilot ? null : (slot?.power ?? null)
    this.reserve =
      this.customLevel || this.autopilot ? null : (slot?.reserve ?? null)
    this.gears = new Set(slot?.gears ?? [])
    this.pearls = new Set(slot?.pearls ?? [])
    this.done = new Set(slot?.done ?? [])
    this.chapelCaches = new Set(slot?.chapelCaches ?? [])
    this.toolRoll = [...(slot?.toolRoll ?? [])]
    this.spareHeart = slot?.spareHeart === true
    this.cottage = slot?.cottage ?? 0
    this.cottageRetry = slot?.cottageRetry ?? 0
    this.beekeeper = slot?.beekeeper ?? 0
    this.kitemaker = slot?.kitemaker ?? 0
    this.prospector = slot?.prospector ?? 0
    this.chimeRound = null
    this.secrets = new Set(slot?.secrets ?? [])
    this.deaths = slot?.deaths ?? 0
    this.worldWatch = null
    this.timeBase = slot?.time ?? 0
    this.playFrames = 0
    const node = mapNode(slot?.node)
    this.mapNodeId = node ? node.id : startId(1)
  }

  get world(): number {
    return this.stage.hostWorld ?? stageWorld(this.stage.code)
  }

  get worldDef(): PlumberWorld {
    return PLUMBER_WORLDS[this.world - 1]!
  }

  get member(): RosterHeroine {
    return rosterFor(rosterHeroine(this.heroineSeed))
  }

  /** What the story, HUD and finale call her: the typed name, else her roster name. */
  get displayName(): string {
    return (!this.endless && this.heroName) || this.member.name
  }

  private get menuItems(): ('play' | 'endless')[] {
    return ['play', 'endless']
  }

  /** Credit only human campaign play, never the attract pilot or Maker. */
  private recordQuest(metric: string, amount = 1) {
    if (this.autopilot || this.customLevel || this.endless || this.unranked)
      return
    const now = new Date()
    this.file = {
      ...this.file,
      quests: recordQuestMetric(
        this.file.quests ?? emptyQuestState(now),
        metric,
        amount,
        now,
      ),
    }
  }

  /** Write the run into the active slot. */
  private remember(extra: Partial<PlumberSlot> = {}) {
    if (this.unranked) return
    const slots = this.file.slots.slice()
    slots[this.file.active] = {
      heroine: this.heroineSeed,
      stage: this.stageIndex,
      node: this.mapNodeId,
      done: [...this.done],
      secrets: [...this.secrets],
      score: this.score,
      lives: Math.max(1, this.lives),
      tokens: this.tokens,
      cleared: this.slot?.cleared === true,
      gears: [...this.gears],
      ...(this.pearls.size ? { pearls: [...this.pearls] } : {}),
      deaths: this.deaths,
      time: this.timeBase + Math.floor(this.playFrames / 60),
      ...(this.heroName ? { name: this.heroName } : {}),
      ...(this.power ? { power: this.power } : {}),
      ...(this.reserve ? { reserve: this.reserve } : {}),
      ...(this.chapelCaches.size
        ? { chapelCaches: [...this.chapelCaches] }
        : {}),
      ...(this.toolRoll.length ? { toolRoll: [...this.toolRoll] } : {}),
      ...(this.spareHeart ? { spareHeart: true as const } : {}),
      ...(this.cottage ? { cottage: this.cottage } : {}),
      ...(this.cottageRetry ? { cottageRetry: this.cottageRetry } : {}),
      ...(this.beekeeper ? { beekeeper: this.beekeeper } : {}),
      ...(this.kitemaker ? { kitemaker: this.kitemaker } : {}),
      ...(this.prospector ? { prospector: this.prospector } : {}),
      ...(this.travelWithGurgle ? { gurgle: true as const } : {}),
      ...extra,
    }
    this.file = {
      ...this.file,
      slots,
      album: mergePlumberAlbum(this.file.album, slots),
    }
  }

  private archiveOutcome(outcome: PlumberRunMemory['outcome']) {
    const slot = this.slot
    if (!slot || this.demo || this.customLevel || this.endless || this.unranked)
      return
    this.file = {
      ...this.file,
      album: archivePlumberRun(
        this.file.album,
        slot,
        outcome,
        plumberRunId(),
        Date.now(),
      ),
    }
  }

  /** Keep a new Endless best beside (never inside) the save slots. */
  private rememberEndless() {
    if (this.unranked || this.distance <= this.endlessBest) return
    this.endlessBest = this.distance
    this.file = { ...this.file, endlessBest: this.endlessBest }
  }

  /** Achievement keys earned since the cabinet last asked. */
  drainFeats(): string[] {
    return this.feats.splice(0)
  }

  /** What this game earned for good: achievement keys and roster parts. */
  get mastered(): string[] {
    return this.demo || this.customLevel || this.unranked
      ? []
      : this.earnedMastery
  }

  /** Keep a mastery id (never in the demo or a Maker course). */
  private master(id: string) {
    if (this.demo || this.customLevel || this.unranked) return
    if (!this.earnedMastery.includes(id)) this.earnedMastery.push(id)
  }

  /** Queue an achievement at its deed (never in the demo or a Maker course). */
  private feat(id: PlumberFeat) {
    if (
      this.demo ||
      this.customLevel ||
      this.unranked ||
      this.earnedMastery.includes(id)
    )
      return
    this.master(id)
    this.feats.push(id)
  }

  /** The completion achievements the slot's progress now proves. */
  private progressFeats() {
    for (const id of plumberProgressFeats(this.progress, this.world))
      this.feat(id)
  }

  private setMode(mode: Mode, timer = 0) {
    this.mode = mode
    this.modeTimer = timer
  }

  update(input: InputFrame) {
    if (this.over) return
    this.tick++
    if (this.modeTimer > 0) this.modeTimer--
    const keys = this.autopilot ? this.pilotInput() : input
    if (!this.endless && (this.mode === 'play' || this.mode === 'map'))
      this.playFrames++
    if (this.mode === 'play') this.stageFrames++
    switch (this.mode) {
      case 'title':
        return this.updateTitle(keys)
      case 'files':
        return this.updateFiles(keys)
      case 'map':
        return this.updateMap(keys)
      case 'shop':
        return this.updateShop(keys)
      case 'chimes':
        return this.updateChimes(keys)
      case 'select':
        return this.updateSelect(keys)
      case 'name':
        return this.updateName(keys)
      case 'story':
        return this.updateStory(keys)
      case 'intro':
        if (!this.modeTimer || keys.pressed.start || keys.pressed.a)
          this.setMode('play')
        return
      case 'play':
        return this.updatePlay(keys)
      case 'dying':
        if (!this.modeTimer) this.afterDeath()
        return
      case 'clear':
        if (!this.modeTimer) {
          if (this.customLevel) this.over = true
          else this.nextStage(this.clearExit)
        }
        return
      case 'victory':
        if (
          !this.modeTimer ||
          (this.modeTimer < 420 && (keys.pressed.start || keys.pressed.a))
        ) {
          if (this.stageIndex + 1 < CAMPAIGN.length)
            this.enterMap(this.mapReveal)
          else this.setMode('credits', this.creditsTicks)
        }
        return
      case 'credits':
        if (
          !this.modeTimer ||
          (this.creditsTicks - this.modeTimer >= CREDITS_SKIP_GRACE &&
            (keys.pressed.start || keys.pressed.a))
        ) {
          if (this.downstream) this.startCoda([this.valvePanel()], true)
          else this.over = true
        }
        return
      case 'coda':
        if (
          !this.modeTimer ||
          (this.storyPanelTicks - this.modeTimer >= CREDITS_SKIP_GRACE &&
            (keys.pressed.start || keys.pressed.a))
        )
          this.turnCodaPage()
        return
      case 'over':
        if (!this.modeTimer) this.over = true
    }
  }

  private updateTitle(keys: InputFrame) {
    const items = this.menuItems
    if (keys.pressed.up || keys.pressed.down) {
      const step = keys.pressed.up ? items.length - 1 : 1
      this.menu = (this.menu + step) % items.length
      this.sound.play('blip')
    }
    if (!(keys.pressed.a || keys.pressed.start)) return
    this.sound.play('pickup')
    if (items[this.menu] === 'play') {
      this.slotCursor = this.file.active
      this.fileIntent = undefined
      this.eraseArmed = false
      this.setMode('files')
    } else {
      this.pickEndless = true
      this.setMode('select')
    }
  }

  /** File select: three slots; A plays one (or starts a new one), Y twice erases, B goes back. */
  private updateFiles(keys: InputFrame) {
    if (keys.pressed.up || keys.pressed.down) {
      const step = keys.pressed.up ? SLOT_COUNT - 1 : 1
      this.slotCursor = (this.slotCursor + step) % SLOT_COUNT
      this.eraseArmed = false
      this.sound.play('blip')
    }
    const chosen = this.file.slots[this.slotCursor] ?? null
    if (keys.pressed.b) {
      if (this.eraseArmed) this.eraseArmed = false
      else {
        this.fileIntent = undefined
        this.setMode('title')
      }
      return
    }
    if (!this.fileIntent && keys.pressed.y && chosen) {
      if (this.unranked) {
        this.sound.play('warn')
        return
      }
      if (!this.eraseArmed) {
        this.eraseArmed = true
        this.sound.play('blip')
        return
      }
      const slots = this.file.slots.slice()
      slots[this.slotCursor] = null
      this.file = { ...this.file, slots }
      this.eraseArmed = false
      this.sound.play('warn')
      return
    }
    if (!(keys.pressed.a || keys.pressed.start)) return
    if (
      (this.fileIntent === 'new' && chosen) ||
      (this.fileIntent === 'continue' && !chosen)
    ) {
      this.sound.play('warn')
      return
    }
    this.fileIntent = undefined
    this.eraseArmed = false
    this.file = { ...this.file, active: this.slotCursor }
    this.sound.play('pickup')
    if (!chosen) {
      this.pickEndless = false
      this.setMode('select')
      return
    }
    this.resume = readPlumberSave(this.file)
    this.loadSlotMemory(chosen)
    this.heroineSeed = chosen.heroine
    this.cursor = rosterIndex(this.heroineSeed)
    this.score = chosen.score
    this.lives = chosen.lives
    this.tokens = chosen.tokens
    this.enterMap()
  }

  /** Stand on the world map at the current node, drawing in any paths just opened. */
  private enterMap(reveal: MapPath[] = []) {
    const node = mapNode(this.mapNodeId) ?? mapNode(startId(1))!
    this.mapNodeId = node.id
    if (node.stage)
      this.stageIndex = CAMPAIGN.findIndex((s) => s.code === node.stage)
    else {
      // A trailhead or a node not built yet: the world's first stage (the
      // Upstream Sky has none, so she keeps the stage she came from).
      const first = CAMPAIGN.findIndex((s) => stageWorld(s.code) === node.world)
      if (first >= 0) this.stageIndex = first
    }
    this.loadStage(this.stageIndex)
    this.mapWalk = null
    this.mapToast = 0
    this.plumbBob = false
    this.mapReveal = reveal
    this.mapRevealTimer = reveal.length ? MAP_REVEAL : 0
    this.hero.vx = 0
    this.ground = true
    this.remember()
    this.setMode('map')
  }

  private updateMap(keys: InputFrame) {
    if (this.mapToast > 0) this.mapToast--
    if (this.mapRevealTimer > 0) {
      this.mapRevealTimer--
      if (!this.mapRevealTimer) this.mapReveal = []
      return
    }
    const walk = this.mapWalk
    if (walk) {
      walk.t++
      this.stride++
      this.hero.vx = 1
      if (walk.t >= MAP_WALK) {
        this.mapNodeId = walk.to
        if (walk.to === VALVEHEART_NODE_ID) this.heartApproach = walk.from
        this.mapWalk = null
        this.hero.vx = 0
        this.enterMap()
      }
      return
    }
    if (keys.pressed.x && this.toolRoll.length) {
      const item = this.toolRoll[0]!
      if (
        (item === 'spare-heart' && this.spareHeart) ||
        (item === 'gurgle-whistle' && this.travelWithGurgle) ||
        (item === 'plumb-bob' && this.plumbBob)
      ) {
        this.sound.play('warn')
        return
      }
      this.toolRoll.shift()
      if (item === 'spare-heart') this.spareHeart = true
      else if (item === 'gurgle-whistle') this.travelWithGurgle = true
      else if (item === 'plumb-bob') this.plumbBob = true
      else {
        if (this.power && this.power !== item && !this.reserve)
          this.reserve = this.power
        this.power = item
      }
      this.remember()
      playPlumberCue(this.sound, 'power')
      return
    }
    if (keys.pressed.y) {
      if (!this.reserve) {
        this.sound.play('warn')
        return
      }
      const previous = this.power
      this.power = this.reserve
      this.reserve = previous
      this.remember()
      playPlumberCue(this.sound, 'power')
      return
    }
    const dirs: MapDirection[] = ['up', 'down', 'left', 'right']
    const dir = dirs.find((d) => keys.pressed[d] || keys.held[d])
    if (dir) {
      const step = stepFrom(this.mapNodeId, dir, this.progress)
      if (step) {
        const here = mapNode(this.mapNodeId)!
        const heading = warpHeading(step.path, here.id)
        const dx = heading
          ? heading === 'right'
            ? 1
            : heading === 'left'
              ? -1
              : 0
          : step.to.x - here.x
        if (dx) this.facing = dx > 0 ? 1 : -1
        this.mapWalk = { from: here.id, to: step.to.id, path: step.path, t: 0 }
        this.sound.play('blip')
      }
      return
    }
    if (!(keys.pressed.a || keys.pressed.start)) return
    const node = mapNode(this.mapNodeId)
    if (!node || node.kind === 'start') return
    if (
      node.id === '2-s' ||
      node.id === PRIZE_BOOTH_NODE ||
      node.id === LANTERN_STALL_NODE ||
      node.id === TAP_ROOM_NODE
    ) {
      this.shopCursor = 0
      this.tapNote = this.teoNotes.length - 1
      this.shopNotice = ''
      this.sound.play('level')
      this.setMode('shop')
      return
    }
    if (node.id === TINKERS_COTTAGE.code) {
      this.sound.play('level')
      this.loadDef(TINKERS_COTTAGE)
      this.setMode('intro', 150)
      return
    }
    if (node.id === BEEKEEPERS_COTTAGE.code) {
      this.sound.play('level')
      this.loadDef(BEEKEEPERS_COTTAGE)
      this.setMode('intro', 150)
      return
    }
    if (node.id === PROSPECTORS_CABIN_NODE) {
      this.chimeRound = beginChimes(this.worldSixClears)
      this.setMode('chimes')
      return
    }
    if (node.id === KITEMAKERS_LOFT.code) {
      this.sound.play('level')
      this.loadDef(KITEMAKERS_LOFT)
      this.setMode('intro', 150)
      return
    }
    const optional = optionalCourseAtNode(node.id)
    if (optional) {
      this.sound.play('level')
      const cache =
        this.done.has(node.id) && !this.chapelCaches.has(node.id)
          ? chapelCacheCourse(node.id)
          : undefined
      this.loadDef(cache ?? optional)
      this.applySpareHeart()
      this.watchStage()
      this.remember()
      this.setMode('intro', 150)
      return
    }
    if (!node.stage) {
      // Designed (GEN2-WORLDS.md) but not built yet: say so, never block.
      this.mapToast = 90
      this.sound.play('warn')
      return
    }
    this.sound.play('level')
    this.beginStage(CAMPAIGN.findIndex((s) => s.code === node.stage))
  }

  private updateShop(keys: InputFrame) {
    if (keys.pressed.b) {
      this.enterMap()
      return
    }
    if (keys.pressed.up || keys.pressed.down) {
      const count = this.shopStock.length
      const delta = keys.pressed.up ? count - 1 : 1
      this.shopCursor = (this.shopCursor + delta) % count
      this.shopNotice = ''
      this.sound.play('blip')
      return
    }
    if (this.tapRoom && (keys.pressed.left || keys.pressed.right)) {
      const count = this.teoNotes.length
      const delta = keys.pressed.left ? count - 1 : 1
      this.tapNote = (this.tapNote + delta) % count
      this.sound.play('blip')
      return
    }
    if (keys.pressed.x && this.lanternStall) {
      this.barter(this.shopStock[this.shopCursor]!)
      return
    }
    if (!(keys.pressed.a || keys.pressed.start)) return
    const offer = this.shopStock[this.shopCursor]!
    if (this.toolRoll.length >= TOOL_ROLL_CAPACITY) {
      this.shopNotice = 'Tool roll full. Use an item on the map.'
      this.sound.play('warn')
      return
    }
    if (this.tokens < offer.price) {
      this.shopNotice = this.prizeBooth
        ? 'Not enough tickets.'
        : 'Not enough tokens.'
      this.sound.play('warn')
      return
    }
    this.tokens -= offer.price
    this.toolRoll.push(offer.item)
    this.shopNotice = offer.label + ' added to the tool roll.'
    this.remember()
    this.sound.play('pickup')
  }

  /** The Lantern Stall swaps the next tool-roll item for the offer, no tokens. */
  private barter(offer: { item: PlumberTool; label: string }) {
    const traded = this.toolRoll[0]
    if (!traded) {
      this.shopNotice = 'Nothing on the tool roll to trade.'
      this.sound.play('warn')
      return
    }
    if (traded === offer.item) {
      this.shopNotice = 'That is the same item.'
      this.sound.play('warn')
      return
    }
    this.toolRoll[0] = offer.item
    this.shopNotice = `Traded ${toolLabel(traded)} for ${offer.label}.`
    this.remember()
    this.sound.play('pickup')
  }

  get worldSixClears(): number {
    return this.worldClears(6)
  }

  get chimeStocked(): boolean {
    return this.worldSixClears > this.prospector
  }

  get chimeHost(): boolean {
    return this.done.has('6-castle')
  }

  get chimeBeat(): number {
    return this.chimeHost ? 48 : 36
  }

  get chimeHostLine(): string {
    const lines = [
      'The crystals remember every tune.',
      'I used to tunnel. Now I tune.',
      'Even a mole can learn to listen.',
    ]
    return lines[this.worldSixClears % lines.length]!
  }

  private ringChime(round: ChimeRound, note: number) {
    round.highlight = note
    round.highlightUntil = this.tick + 20
    if (this.sound.playNotes)
      this.sound.playNotes([
        {
          freq: CHIME_FREQUENCIES[note]!,
          dur: 0.28,
          type: 'sine',
          vol: 0.14,
        },
      ])
    else this.sound.play('blip')
  }

  private finishChimes(round: ChimeRound, solved: number) {
    round.solved = solved
    round.phase = 'result'
    round.highlight = null
    const room = TOOL_ROLL_CAPACITY - this.toolRoll.length
    if (!this.chimeStocked || room <= 0) {
      round.result = this.chimeStocked ? 'full' : 'quiet'
      return
    }
    round.items = chimePrizes(solved).slice(0, room)
    this.toolRoll.push(...round.items)
    this.prospector = this.worldSixClears
    round.result = 'paid'
    this.remember()
    this.sound.play(round.items.length ? 'extra' : 'warn')
  }

  private updateChimes(keys: InputFrame) {
    const round = this.chimeRound
    if (!round) return this.enterMap()
    if (
      keys.pressed.b ||
      (round.phase === 'result' && (keys.pressed.a || keys.pressed.start))
    ) {
      this.chimeRound = null
      return this.enterMap()
    }
    if (round.phase === 'listen') {
      round.frame++
      if (round.frame >= round.pattern.length * this.chimeBeat) {
        round.phase = 'echo'
        round.highlight = null
      } else if (round.frame >= 0 && round.frame % this.chimeBeat === 0)
        this.ringChime(
          round,
          round.pattern[Math.floor(round.frame / this.chimeBeat)]!,
        )
      return
    }
    if (round.phase !== 'echo') return
    if (keys.pressed.a || keys.pressed.start) {
      this.chimeRound = beginChimes(this.worldSixClears, round.round)
      return
    }
    const note = CHIME_KEYS.findIndex((button) => keys.pressed[button])
    if (note < 0) return
    this.ringChime(round, note)
    if (note !== round.pattern[round.matched]) {
      this.finishChimes(round, round.round)
      return
    }
    round.matched++
    if (round.matched < round.pattern.length) return
    const solved = round.round + 1
    if (solved === CHIME_ROUNDS) this.finishChimes(round, solved)
    else this.chimeRound = beginChimes(this.worldSixClears, solved)
  }

  private applySpareHeart() {
    if (!this.spareHeart) return
    this.spareHeart = false
    this.heartCapacity = HEARTS + 1
    this.hearts = this.heartCapacity
  }

  private updateSelect(keys: InputFrame) {
    const n = PLUMBER_ROSTER.length
    const before = this.cursor
    if (keys.pressed.left) this.cursor = (this.cursor + n - 1) % n
    if (keys.pressed.right) this.cursor = (this.cursor + 1) % n
    if (keys.pressed.up || keys.pressed.down)
      this.cursor = (this.cursor + 4) % n
    if (keys.pressed.b)
      this.cursor = (this.cursor + 1 + Math.floor(this.rng() * (n - 1))) % n
    if (this.cursor !== before) this.sound.play('blip')
    if (!(keys.pressed.a || keys.pressed.start)) return
    this.heroineSeed = seedForRoster(this.cursor, this.rng)
    if (this.pickEndless) {
      this.sound.play('level')
      return this.beginEndless()
    }
    this.sound.play('pickup')
    this.nameDraft = [...this.member.name.toUpperCase()]
    this.nameCursor = Math.min(this.nameDraft.length, PLUMBER_NAME_MAX - 1)
    this.setMode('name')
  }

  /**
   * Name entry: ▲▼ turn the letter wheel, ◀▶ move along the name, B rubs out
   * a letter (on an empty name it goes back to the roster), Y restores her
   * roster name, and A or Start begins the adventure.
   */
  private updateName(keys: InputFrame) {
    const wheel = PLUMBER_NAME_ALPHABET
    const draft = this.nameDraft
    const before = draft.join('') + this.nameCursor
    if (keys.pressed.up || keys.pressed.down) {
      const at = this.nameCursor
      const step = keys.pressed.up ? 1 : wheel.length - 1
      const current = draft[at]
      const index =
        current === undefined
          ? keys.pressed.up
            ? -1
            : 0
          : wheel.indexOf(current)
      draft[at] = wheel[(index + step) % wheel.length]!
    }
    if (keys.pressed.right)
      this.nameCursor = Math.min(
        this.nameCursor + 1,
        draft.length,
        PLUMBER_NAME_MAX - 1,
      )
    if (keys.pressed.left) this.nameCursor = Math.max(0, this.nameCursor - 1)
    if (keys.pressed.y) {
      this.nameDraft = [...this.member.name.toUpperCase()]
      this.nameCursor = Math.min(this.nameDraft.length, PLUMBER_NAME_MAX - 1)
    }
    if (keys.pressed.b) {
      if (!draft.length) {
        this.sound.play('blip')
        this.setMode('select')
        return
      }
      const at =
        this.nameCursor < draft.length ? this.nameCursor : draft.length - 1
      draft.splice(at, 1)
      this.nameCursor = Math.min(at, draft.length)
    }
    if (this.nameDraft.join('') + this.nameCursor !== before)
      this.sound.play('blip')
    if (!(keys.pressed.a || keys.pressed.start)) return
    const typed = this.nameDraft.join('')
    const name = typed ? plumberName(typed) : this.member.name
    if (!name) {
      this.sound.play('warn')
      return
    }
    this.heroName =
      name.toLowerCase() === this.member.name.toLowerCase() ? undefined : name
    this.beginCampaign()
  }

  /** A brand-new file: the chosen heroine, World 1, the opening story. */
  private beginCampaign() {
    const heroName = this.heroName
    this.sound.play('level')
    this.score = 0
    this.lives = START_LIVES
    this.tokens = 0
    this.reserve = null
    this.loadSlotMemory(null)
    this.heroName = heroName
    this.stageIndex = 0
    this.loadStage(0)
    this.remember()
    this.storyPanel = 0
    this.setMode('story', this.storyPanelTicks)
  }

  private updateStory(keys: InputFrame) {
    if (keys.pressed.start) return this.enterMap()
    if (this.modeTimer && !keys.pressed.a) return
    this.storyPanel++
    this.sound.play('blip')
    if (this.storyPanel >= STORY.length) this.enterMap()
    else this.modeTimer = this.storyPanelTicks
  }

  /** An Endless run: one life, the first zone, the pace of World 1. */
  private beginEndless(seed?: number) {
    this.endless = true
    this.zoneSeed = seed ?? Math.floor(this.rng() * 1e6)
    this.zone = 0
    this.zoneStart = 0
    this.distance = 0
    this.score = 0
    this.lives = 1
    this.tokens = 0
    this.power = null
    this.reserve = null
    this.loadDef(buildEndlessZone(this.zoneSeed, 0))
    this.setMode('intro', 90)
  }

  /** Hand her to the next zone on the shared flat strip, mid-stride. */
  private nextZone() {
    const shift = (this.stage.cols - ENDLESS_PAD) * TILE
    const keep = {
      hero: { ...this.hero, x: this.hero.x - shift },
      ground: this.ground,
      hearts: this.hearts,
      immune: this.immune,
      camera: this.camera - shift,
      cameraY: this.cameraY,
    }
    this.zoneStart += this.stage.cols - ENDLESS_PAD
    this.zone++
    this.loadDef(buildEndlessZone(this.zoneSeed, this.zone))
    Object.assign(this, keep)
    this.sound.play('level')
  }

  private beginStage(index: number) {
    this.stageIndex = index
    this.loadStage(index)
    if (this.entersHeartGate) this.arriveAtHeartGate()
    this.applySpareHeart()
    this.watchStage()
    const node = stageNode(this.stage.code)
    if (node) this.mapNodeId = node.id
    this.remember()
    this.setMode('intro', 150)
  }

  /**
   * A stage cleared by `exit`: remember it, and hand back to the world map with
   * the paths it opened (a boss stage plays its world-clear scene first).
   */
  private nextStage(exit: 'normal' | 'secret' = 'normal') {
    const last = this.stageIndex + 1 >= CAMPAIGN.length
    if (this.autopilot)
      return this.beginDemoStage(last ? 0 : this.stageIndex + 1)
    if (this.unranked) return this.leaveSandboxCourse()
    if (this.cottageRun || this.honeyRun) {
      this.mapNodeId = (
        this.honeyRun ? BEEKEEPERS_COTTAGE : TINKERS_COTTAGE
      ).code
      return this.enterMap()
    }
    if (this.kiteRun) {
      this.mapNodeId = KITEMAKERS_LOFT.code
      return this.enterMap()
    }
    const node = stageNode(this.stage.code)
    if (node) this.mapNodeId = node.id
    if (!this.stage.space && !this.gurgleWaiting)
      this.travelWithGurgle = this.mounted
    const before = this.progress
    const wasDownstream = this.downstream
    ;(exit === 'secret' ? this.secrets : this.done).add(
      node?.id ?? this.stage.code,
    )
    const opened = newlyOpened(before, this.progress)
    const worldBoss =
      this.heartFreed || (this.boss && !this.stage.code.endsWith('-f'))
    if (worldBoss) {
      const world = this.world
      const bossFeat = PLUMBER_BOSS_FEATS[world]
      if (bossFeat) this.feat(bossFeat)
      if (last) this.feat('teo-freed')
      if (
        this.worldWatch?.world === world &&
        this.deaths === this.worldWatch.deaths
      )
        this.feat('deathless-world')
    }
    this.progressFeats()
    if (worldBoss) {
      this.mapReveal = opened
      const firstFinale = last && this.slot?.cleared !== true
      this.remember({ cleared: this.slot?.cleared === true || last })
      if (firstFinale) this.archiveOutcome(plumberFinaleEnding(this.progress))
      this.setMode('victory', last ? 900 : 600)
      return
    }
    if (this.downstream && !wasDownstream) {
      this.mapReveal = opened
      this.remember()
      // The hidden valves' page belongs after the credits: straight away only
      // for a heroine who has already seen them.
      return this.startCoda(
        this.slot?.cleared
          ? [DOWNSTREAM_PANEL, this.valvePanel()]
          : [DOWNSTREAM_PANEL],
      )
    }
    this.enterMap(opened)
  }

  /** Downstream mode: on for good once The Headwater is cleared. */
  get downstream(): boolean {
    return (
      !this.customLevel &&
      !this.endless &&
      !this.autopilot &&
      downstreamFlows(this.done)
    )
  }

  /** Whether any file has ever turned the rivers: the title remembers. */
  get titleDownstream(): boolean {
    return downstreamFlows(this.file.album.done)
  }

  private startCoda(pages: DownstreamPanel[], endsGame = false) {
    this.coda = pages
    this.codaEndsGame = endsGame
    this.setMode('coda', this.storyPanelTicks)
    playPlumberCue(this.sound, 'portal')
  }

  private turnCodaPage() {
    this.coda.shift()
    if (this.coda.length) this.setMode('coda', this.storyPanelTicks)
    else if (this.codaEndsGame) this.over = true
    else this.enterMap(this.mapReveal)
  }

  private valvePanel(): DownstreamPanel {
    const { found, total } = secretExitCount(this.progress)
    return hiddenValvePanel(this.displayName, found, total)
  }

  /** A Downstream enemy: friendly everywhere but a locked arena. */
  private tame(foe: Foe): boolean {
    return this.downstream && !this.locked && !foe.humShade
  }

  /** Playing with a tame enemy: it hops for joy, with a token the first time. */
  private greetTame(foe: Foe) {
    if (foe.glad) return
    if (!foe.gifted) {
      foe.gifted = true
      this.score += 50
      this.gainTokens(1)
      this.sound.play('pickup')
    } else this.sound.play('blip')
    foe.glad = TAME_HOP
  }

  /** A modified clear leaves no trace: the file's own memory returns on the map node she came from. */
  private leaveSandboxCourse() {
    const node = this.mapNodeId
    const slot = this.slot
    this.loadSlotMemory(slot)
    this.score = slot?.score ?? 0
    this.lives = slot?.lives ?? START_LIVES
    this.tokens = slot?.tokens ?? 0
    this.mapNodeId = node
    this.enterMap()
  }

  private beginDemoStage(index: number) {
    this.stageIndex = index
    this.loadStage(index)
    this.watchStage()
    this.setMode('play')
  }

  /** A fresh stage: no hits yet, and a world's first stage starts its no-lives-lost watch. */
  private watchStage() {
    this.stageHits = 0
    this.stageFrames = 0
    this.timedAttempt = !this.entersHeartGate
    const world = this.world
    if (this.stage.code === `${world}-1`)
      this.worldWatch = { world, deaths: this.deaths }
    else if (this.worldWatch?.world !== world) this.worldWatch = null
  }

  loadStage(index: number) {
    this.stageIndex = index
    this.loadDef(CAMPAIGN[index]!)
  }

  private loadDef(def: StageDef) {
    const stage = parseStage(def)
    if (def === TINKERS_COTTAGE)
      for (const col of COTTAGE_PIPE_COLS)
        for (let row = COTTAGE_PIPE_TOP; row < COTTAGE_PIPE_TOP + 2; row++)
          stage.solid[row * stage.cols + col] = SOLID_PIPE
    this.stage = stage
    this.bazaarRoad = null
    this.descent = def.descent === true
    this.sootChaseDef = def.sootChase
    this.sootTideY = null
    this.sootTidePause = 0
    this.sootBellReached = false
    this.brittleFloors = def.crystalFloors ?? []
    this.crystalFloorBreaks = 0
    this.chapelCacheRun = def.chapelCache === true
    this.cottageRun = def === TINKERS_COTTAGE
    this.cottageOutcome = null
    this.honeyRun = def === BEEKEEPERS_COTTAGE
    this.honeyOutcome = null
    this.kiteRun = def === KITEMAKERS_LOFT
    this.kiteOutcome = null
    this.kiteRound = this.kiteRun
      ? {
          frame: 0,
          schedule: kiteRings(this.worldFiveClears),
          next: 0,
          kiteY: KITE_RING_Y[2]!,
          rings: [],
          threaded: 0,
          missed: 0,
          sparks: [],
          speed: this.kiteHost ? KITE_HOST_SPEED : KITE_RING_SPEED,
          paying: this.kiteStocked && this.toolRoll.length < TOOL_ROLL_CAPACITY,
        }
      : null
    this.honeyRound = this.honeyRun
      ? {
          frame: 0,
          schedule: honeyLanterns(this.worldThreeClears),
          next: 0,
          falling: [],
          splats: [],
          caught: 0,
          missed: 0,
          paying:
            this.honeyStocked && this.toolRoll.length < TOOL_ROLL_CAPACITY,
        }
      : null
    this.pipeRooms = enclosedPipeRooms(stage)
    this.mazeRooms = def.mazeRooms
    this.galleryWorlds = def.galleryWorlds
    this.beatPlatforms = def.beatPlatforms
    this.musicBoxPausedTicks = 0
    this.clockStoppedTicks = 0
    this.clockStopLandings = 0
    this.mirrorHall = this.autopilot ? undefined : def.mirrorHall
    this.mirrorCracked = false
    this.mirrorTurns = 0
    this.mirrorTestTurns = 0
    this.mirrorPairTicks = 0
    this.mirrorFacing = 0
    this.fermentDoors = def.fermentDoors === true
    this.lighthouseLens = def.lighthouseLens === true
    this.lensTurns = 0
    this.lighthouseHatch = def.lighthouseHatch
    this.lighthouseStair = def.lighthouseStair
    this.lensStairUntil = 0
    this.lighthouseHatchOpen = false
    this.innWindows = (def.innWindows ?? []).map((window) => ({
      def: window,
      openUntil: 0,
    }))
    this.innPulls = 0
    this.innFurniture = []
    this.ciderEnteredAt = this.tick
    this.loadCiderHaunts(def)
    this.fireflies = def.fireflies ?? []
    this.fireflySteps = this.fireflies.map(() => 0)
    this.fireflyGlide = this.fireflies.map((swarm) => ({
      x: (swarm.col + 0.5) * TILE,
      y: swarm.row * TILE + 4,
    }))
    this.ziplines = def.ziplines ?? []
    this.zip = null
    this.zipRegrab = 0
    this.wokenHares = []
    this.hushRoom = -1
    this.teaScreenUntil = 0
    this.hushCrossed.clear()
    for (const room of this.mazeRooms ?? []) {
      this.pipeRooms.push({
        left: room.col * TILE,
        right: (room.col + hushRoomWidth(room)) * TILE,
        top: 7 * TILE,
        bottom: (HUSH_FLOOR_ROW + 1) * TILE,
      })
    }
    this.autoScroll = def.autoScroll
    this.cometTails = def.cometTails ?? []
    this.cometScroll = def.cometScroll
    this.laundryDive = null
    this.laundryDives = 0
    this.laundryDodges = 0
    this.laundryTestDodges = 0
    this.laundryTesting = false
    this.laundryLineCut = false
    this.laundryRest = 0
    this.reservoir = def.reservoir
    this.reservoirTicks = -1
    this.seaCurrents =
      def.code === '4-c' && this.done.has(def.code)
        ? []
        : (def.currents ?? []).filter(
            (river) =>
              !river.blockedByChapel || !this.done.has(river.blockedByChapel),
          )
    this.kelpCells = new Set(
      (def.glassKelp ?? []).flatMap((kelp) =>
        Array.from(
          { length: kelp.bottom - kelp.top + 1 },
          (_, i) => (kelp.top + i) * stage.cols + kelp.col,
        ),
      ),
    )
    this.solid = stage.solid.slice()
    this.wildwater =
      this.autopilot || this.demo || this.endless ? undefined : def.wildwater
    this.wildwaterActive = false
    this.wildwaterSpent = false
    this.bigTopSmashes = 0
    this.fleetTick = -1
    this.fleetRail = false
    this.harvestBounces = 0
    this.moonBounces = 0
    this.moonSquash = 0
    this.ceilingLoopComplete = false
    this.wildwaterCells.clear()
    this.drainedCells.clear()
    this.drainTicks = -1
    this.assemblyFoes = null
    this.assemblyFloor.clear()
    this.tiltRoller = null
    this.liftReverseAt = null
    this.liftPhaseOffset = 0
    this.inactiveSwitchBlocks.clear()
    this.poweredRoseBlocks.clear()
    if (!this.customLevel && !this.endless && !this.autopilot) {
      for (const block of def.switchBlocks ?? []) {
        for (let col = block.from; col <= block.to; col++) {
          const cell = block.row * stage.cols + col
          if (
            this.solid[cell] &&
            !(block.chapel === '4-c' && this.solid[cell] === SOLID_WATER) &&
            !(block.chapel === '6-c' && this.solid[cell] === SOLID_BRIDGE)
          )
            continue
          if (this.done.has(block.chapel)) {
            this.solid[cell] = SOLID_BLOCK
            if (block.chapel === '6-c') this.poweredRoseBlocks.add(cell)
          } else this.inactiveSwitchBlocks.set(cell, block.chapel)
        }
      }
    }
    this.platforms = []
    this.clockWheel = def.clockWheel
    this.galeStationDeck = def.galeStation?.deck ?? null
    this.galeCreaks = 0
    this.stationTurns = 0
    this.duchessChimes = 0
    this.duchessRewinds = 0
    this.duchessClockwork = []
    if (this.clockWheel) {
      const wheel = this.clockWheel
      for (let index = 0; index < wheel.count; index++) {
        const deck: Platform = {
          kind: 'gondola',
          x: 0,
          y: 0,
          w: 3 * TILE,
          baseX: (wheel.col + 0.5) * TILE,
          baseY: wheel.row * TILE,
          sign: index,
          dx: 0,
          dy: 0,
        }
        const at = this.platformAt(deck, this.tick)
        deck.x = at.x
        deck.y = at.y
        this.platforms.push(deck)
      }
    }
    this.millWheels = def.millWheels ?? []
    this.lightningRods = def.lightningRods ?? []
    this.rodStrikes = 0
    this.echoBells = def.echoBells ?? []
    this.bellHits = 0
    this.wallWalking = false
    this.ceilingWalking = false
    this.updrafts = def.updrafts ?? []
    this.inUpdraft = false
    for (const wheel of this.millWheels)
      for (let index = 0; index < wheel.count; index++) {
        const deck: Platform = {
          kind: 'mill',
          x: 0,
          y: 0,
          w: wheel.deck * TILE,
          baseX: wheel.col * TILE,
          baseY: wheel.row * TILE,
          sign: index,
          dx: 0,
          dy: 0,
          mill: {
            radius: wheel.radius * TILE,
            period: wheel.period,
            count: wheel.count,
          },
        }
        const at = this.platformAt(deck, this.tick)
        deck.x = at.x
        deck.y = at.y
        this.platforms.push(deck)
      }
    if (def.trapeze) {
      const swing = def.trapeze
      const deck: Platform = {
        kind: 'trapeze',
        x: 0,
        y: 0,
        w: TILE * 2,
        baseX: (swing.col + 0.5) * TILE,
        baseY: swing.row * TILE,
        sign: 1,
        dx: 0,
        dy: 0,
        trapeze: { radius: swing.radius * TILE, period: swing.period },
      }
      const at = this.platformAt(deck, this.tick)
      deck.x = at.x
      deck.y = at.y
      this.platforms.push(deck)
    }
    this.greenhouseTurned = false
    this.greenhouseTurn = null
    this.turnedPlanters.clear()
    for (const planter of def.planters ?? []) {
      const x = planter.col * TILE
      const y = planter.row * TILE
      this.platforms.push({
        kind: 'planter',
        x,
        y,
        w: TILE * 4,
        baseX: x,
        baseY: y,
        sign: planter.direction,
        dx: 0,
        dy: 0,
      })
    }
    // The autopilot and attract demo ride the piers as fixed decks.
    const piers = def.sinkingPiers
    this.piersSink = !!piers && !this.autopilot
    const pierRooms = piers ? [piers, ...(piers.rooms ?? [])] : []
    this.pierCurrents = this.piersSink
      ? pierRooms.map((room) => ({ ...room.current, row: room.row }))
      : []
    for (const room of pierRooms) {
      for (const col of room.cols) {
        const x = col * TILE
        const y = room.row * TILE - PIER_FREEBOARD
        this.platforms.push({
          kind: 'pier',
          x,
          y,
          w: TILE * 2,
          baseX: x,
          baseY: y,
          sign: 0,
          dx: 0,
          dy: 0,
        })
      }
    }
    this.raftRide = null
    this.loadOrchardCarts(def)
    this.raftRides = []
    const firstRide = def.cartRide ?? def.raftRide
    const rides = firstRide ? [firstRide, ...(def.raftLegs ?? [])] : []
    rides.forEach((ride, index) => {
      const cart = index === 0 ? def.cartRide : undefined
      if (!this.autopilot) {
        const x = ride.from * TILE
        const y = ride.row * TILE - RAFT_FREEBOARD
        const raft: Platform = {
          kind: 'drift',
          x,
          y,
          w: TILE * 3,
          baseX: x,
          baseY: y,
          sign: 0,
          dx: 0,
          dy: 0,
        }
        this.platforms.push(raft)
        this.raftRides.push({
          raft,
          endX: (ride.to - 2) * TILE,
          speed: ride.speed,
          launched: false,
          cartEndY: cart ? cart.endRow * TILE - RAFT_FREEBOARD : undefined,
        })
        return
      }
      // The autopilot and attract demo hop a line of fixed piers instead,
      // since they never wait aboard a moving deck.
      for (let col = ride.from + 2; col <= ride.to - 3; col += 4) {
        const x = col * TILE
        const progress = (col - ride.from) / (ride.to - 2 - ride.from)
        const row = cart
          ? ride.row + (cart.endRow - ride.row) * progress
          : ride.row
        const y = row * TILE - RAFT_FREEBOARD
        this.platforms.push({
          kind: 'pier',
          x,
          y,
          w: TILE * 2,
          baseX: x,
          baseY: y,
          sign: 0,
          dx: 0,
          dy: 0,
        })
      }
    })
    this.raftRide = this.raftRides[0] ?? null
    this.loadParadeFloats(def)
    this.loadCableCars(def)
    this.foes = []
    this.loadParadeGolems(def)
    this.heldRoller = null
    this.vents = []
    this.icicles = []
    this.snowballs = []
    this.gravityWells = []
    this.orbitingDebris = []
    this.solarGusts = []
    this.solarBurst = 0
    this.airAim = { x: 1, y: 0 }
    this.airPlume = 0
    this.airlockFlash = 0
    this.airCooldown = 0
    this.tideKick = 0
    this.tideKickCooldown = 0
    const traveling =
      this.travelWithGurgle && !this.customLevel && !this.autopilot
    // He waits on the start ledge, asleep, until she clears the course.
    this.gurgleWaiting =
      traveling && def.gurgleWaits && !this.endless && !def.space
        ? {
            x: (stage.start.col + 1) * TILE + TILE / 2,
            y: (stage.start.row + 1) * TILE,
          }
        : null
    const barrel = def.gurgleBarrel
    this.gurgle =
      ((traveling && !def.gurgleWaits) || barrel) &&
      !this.autopilot &&
      !this.endless &&
      !def.space
        ? {
            x: (traveling ? stage.start.col : barrel!.col) * TILE + TILE / 2,
            y: ((traveling ? stage.start.row : barrel!.row) + 1) * TILE,
            state: traveling ? 'mounted' : 'parked',
            water: false,
            hopped: false,
            timer: 0,
            recovery: 0,
          }
        : null
    this.rainBarrel =
      barrel && this.gurgle
        ? {
            x: barrel.col * TILE + TILE / 2,
            y: (barrel.row + 1) * TILE,
            hatched: traveling,
          }
        : null
    this.airPressure = AIR_PRESSURE_CAPACITY
    this.airCanisters = []
    this.airDocks = []
    this.airDockActive = false
    this.fragileIce.clear()
    this.springs = []
    this.tokensOnMap = []
    this.checkpoints = []
    this.valves = []
    this.plates = []
    this.sluiceOpen = false
    this.pilotSluice = this.autopilot && def.pilotSluiceOpen === true
    this.waves = []
    this.cargo = []
    this.soot = []
    this.pickups = []
    this.keys = []
    this.heldKey = null
    this.fruits = []
    this.heldFruit = null
    this.boltsOpened = 0
    this.gear = null
    this.gearPress = def.gearPress
    this.offbeatDoor = def.offbeatDoor
    this.presses = def.presses ?? []
    this.pressBottoms = this.presses.map((press) => press.top * TILE)
    this.pressPropped = this.presses.map(() => false)
    this.pressRebounds = 0
    this.pressProps = 0
    this.fruitsPressed = 0
    this.rebounding = false
    this.clinging = false
    this.pulpjawDef = def.pulpjaw
    this.calliopeArena = def.calliope
    this.weathercockDef = def.weathercock
    this.echoWardenDef = def.echoWarden
    this.echoActions = []
    this.echoQueue = []
    this.echoWaves = []
    this.echoBackfires = 0
    this.echoRings = 0
    this.echoWardenOpen = false
    this.weathercockDir = -1
    this.weathercockRattles = 0
    this.weathercockSpins = 0
    this.weathercockJams = 0
    this.weathercockOpen = false
    this.calliopePipes = 0
    this.calliopeReturns = 0
    this.calliopeNotes = []
    this.calliopeOpen = false
    this.steepwellOpen = false
    this.ewerDef = def.ewer
    this.spigotDef = def.spigot
    this.heartFreed = false
    this.spigotAct = 0
    this.spigotValves = []
    this.spigotQuiet = null
    this.spigotCues = 0
    this.spigotFruits = []
    this.spigotMarks = []
    this.spillwayFlowDef = def.spillwayFlow
    this.spillwayReversed = false
    this.spillwayReversals = 0
    this.spillwayStart = this.tick
    this.ewerTrick = -1
    this.ewerPlayed = []
    this.ewerPours = 0
    this.ewerMarks = []
    this.ewerNotes = []
    this.ewerSlam = 0
    this.ewerRings = 0
    this.slopeRush = def.slopeRush
    let rushers = 0
    this.rustValve = def.rustValve
      ? {
          x: def.rustValve.col * TILE + TILE / 2,
          y: (def.rustValve.row + 1) * TILE,
          open: false,
          ledges: def.rustValve.ledges,
        }
      : null
    this.valveLock = def.valveLock
      ? {
          valves: def.valveLock.valves.map((v) => ({
            x: v.col * TILE + TILE / 2,
            y: (v.row + 1) * TILE,
            turned: false,
          })),
          next: 0,
          drain: -1,
          open: false,
          basin: def.valveLock.basin,
          gate: def.valveLock.gate,
        }
      : null
    this.tideLocks =
      def.tideLocks && !this.autopilot
        ? {
            start: def.tideLocks.start * TILE,
            ticks: def.tideLocks.ticks,
            clock: -1,
            done: false,
            locks: def.tideLocks.locks.map((lock) => ({
              x: lock.col * TILE + TILE / 2,
              y: (lock.row + 1) * TILE,
              open: false,
              gate: lock.gate,
            })),
          }
        : null
    this.bosunDrainTicks = 0
    this.bulwarkShaft =
      def.code === '2-f' && def.fortTide && !this.autopilot
        ? { clock: -1, depth: 0, done: false }
        : null
    if (this.bulwarkShaft)
      for (let row = 1; row <= BULWARK.shaft.bottom; row++)
        this.setSolid(BULWARK.shaft.gate, row, SOLID_GATE)
    this.fortTide =
      def.fortTide && !this.autopilot
        ? {
            period: def.fortTide.period,
            clock: 0,
            basins: def.fortTide.basins.map((basin) => ({ ...basin })),
            depth: def.fortTide.basins.map(() => 0),
          }
        : null
    for (const lock of this.tideLocks?.locks ?? [])
      for (let row = lock.gate.from; row <= lock.gate.to; row++)
        this.setSolid(lock.gate.col, row, SOLID_GATE)
    this.strikers = (def.strikers ?? []).map((striker) => ({
      pad: { ...striker.pad },
      bell: { ...striker.bell },
      reveal: striker.reveal && { ...striker.reveal },
      rang: 0,
    }))
    this.seesaws = (def.seesaws ?? []).map((seesaw) => ({
      ...seesaw,
      flips: 0,
      flipped: 0,
    }))
    for (const seesaw of this.seesaws) this.layPlank(seesaw)
    this.hareHutch = def.hareHutch
      ? {
          left: def.hareHutch.from * TILE,
          right: (def.hareHutch.to + 1) * TILE,
        }
      : null
    if (this.autopilot)
      for (const ledge of def.pilotLedges ?? [])
        for (let col = ledge.from; col <= ledge.to; col++)
          this.setSolid(col, ledge.row, SOLID_LEDGE)
    this.stormPanel = def.stormPanel
    this.stormPanelOpen = !this.stormPanel
    this.loadSilica(def, stage.cols)
    this.hushCellar = def.hushCellar
    this.gusts = []
    this.thrown = []
    this.carrying = false
    const spout = def.waterspout
    this.waterspout = spout
      ? {
          left: spout.from * TILE,
          right: (spout.to + 1) * TILE,
          surface: spout.surface * TILE,
          top: spout.top * TILE,
          restX: spout.log.col * TILE + TILE / 2,
          restY: (spout.log.row + 1) * TILE - 4,
          nest: {
            left: spout.nest.from * TILE,
            right: (spout.nest.to + 1) * TILE,
            y: spout.nest.row * TILE,
          },
          log: {
            state: 'rest',
            x: spout.log.col * TILE + TILE / 2,
            y: (spout.log.row + 1) * TILE - 4,
          },
          deck: null,
          phase: 'wait',
          timer: 0,
        }
      : null
    this.windy = new Uint8Array(stage.cols)
    this.windRooms = def.windRooms ?? []
    for (const room of this.windRooms)
      this.windy.fill(1, room.from, Math.min(stage.cols, room.to + 1))
    this.goal = null
    this.secretWheelRequired = !!def.secretWheel
    this.lanternValve = def.lanternValve === true
    this.prismValve = def.prismValve === true
    this.bypassValveSeen = false
    this.glowpipes = def.glowpipes ?? []
    this.glowPools = def.glowPools ?? []
    this.glowstones = def.glowstones === true
    this.echoGates = (def.echoGates ?? []).map((gate) => ({ ...gate, open: 0 }))
    this.echoPings = []
    this.echoRing = null
    this.crystalCells.clear()
    this.crystalSeeds = []
    this.rootCurtains = (def.rootCurtains ?? []).map((curtain) => ({
      ...curtain,
      open: false,
      unlit: 0,
    }))
    this.plateLocks = def.plateLocks ?? []
    this.plateLockOpen = this.plateLocks.map(() => this.autopilot)
    this.crumblingRoots = def.crumblingRoots === true
    this.regrowingRoots.clear()
    this.lanternFlicker = def.lanternFlicker
    this.hareAlcove = def.hareAlcove
    this.ciderBarrels = def.ciderBarrels ?? []
    this.hareThumpsHeard = 0
    this.hareThumpVolume = 0
    this.hareThumpTick = -HARE_THUMP_PERIOD
    this.secretGoal = def.secretExit
      ? {
          x: def.secretExit.col * TILE + TILE / 2,
          y: (def.secretExit.row + 1) * TILE,
        }
      : null
    this.clearExit = 'normal'
    this.boss = null
    this.pressureRelief = 0
    this.pressureRefill = null
    this.captainPhase = 0
    this.captainRefill = null
    this.baronPhase = 0
    this.baronSeeds = []
    this.baronSprouts = BARON_ARENA.sprouts.map(() => 0)
    this.baronJuice = 0
    this.baronTells = []
    this.baronTellTicks = 0
    this.baronLeafCells.clear()
    this.bossLine = null
    this.dragonRainX = null
    this.locked = false
    let lift = 0
    const teacups: Foe[] = []
    for (const spawn of stage.spawns) {
      const cx = spawn.col * TILE + TILE / 2
      const bottom = (spawn.row + 1) * TILE
      switch (spawn.kind) {
        case 'teacup-haunt': {
          // Teacup haunts reuse the floating siphon-sprite contact rules (a
          // stomp pops one, side contact hurts) with their own drift and look.
          const cup: Foe = {
            kind: 'siphon-sprite',
            teacup: { dx: 0, dy: 0, phase: spawn.col * 0.7 },
            x: cx,
            y: bottom,
            vx: 0,
            vy: 0,
            dir: -1,
            state: 'walk',
            timer: 0,
            fade: 0,
            flipped: false,
            homeX: cx,
            homeY: bottom,
            carry: 0,
            pad: null,
          }
          teacups.push(cup)
          this.foes.push(cup)
          break
        }
        case 'token':
          this.tokensOnMap.push({
            x: cx,
            y: spawn.row * TILE + 8,
            taken: false,
          })
          break
        case 'pumpbug':
        case 'rivet-roller':
        case 'minnow':
        case 'cork-crab':
        case 'glass-gull':
        case 'moss-lantern':
        case 'spring-hare':
        case 'gasket-golem':
        case 'paper-kite':
        case 'umbrella-mite':
        case 'puddle-mimic':
        case 'siphon-sprite':
        case 'chimney-spirit':
        case 'tea-kettle-knight': {
          const rusher =
            spawn.kind === 'pumpbug' &&
            !!this.slopeRush &&
            spawn.col >= this.slopeRush.from &&
            spawn.col <= this.slopeRush.to
          // Preserve the authored leap rhythm when the wharf channel moves.
          const phaseCol =
            spawn.kind === 'minnow' &&
            def.code === '2-1' &&
            piers &&
            spawn.col >= piers.current.from &&
            spawn.col <= piers.current.to
              ? spawn.col - WHARF_APPROACH_LENGTH - WHARF_CARGO_LENGTH
              : spawn.col
          this.foes.push({
            kind: spawn.kind,
            giant: spawn.giant === true,
            giantHits: 0,
            wallpaperShade:
              spawn.kind === 'siphon-sprite' &&
              this.hushCellar?.shades.includes(spawn.col) === true,
            x: cx,
            y: bottom,
            vx: 0,
            vy: 0,
            dir: -1,
            rush: rusher
              ? { delay: rushers++ * RUSH_STAGGER, speed: PUMPBUG_WALK }
              : undefined,
            state:
              rusher ||
              spawn.kind === 'rivet-roller' ||
              spawn.kind === 'puddle-mimic'
                ? 'idle'
                : 'walk',
            timer:
              spawn.kind === 'minnow' || spawn.kind === 'chimney-spirit'
                ? phaseCol * 13
                : 0,
            fade: 0,
            flipped: false,
            homeX: cx,
            homeY: bottom,
            carry: 0,
            pad: null,
          })
          break
        }
        case 'raft': {
          const x = spawn.col * TILE - TILE
          const y = spawn.row * TILE + 4
          this.platforms.push({
            kind: 'raft',
            x,
            y,
            w: TILE * 3,
            baseX: x,
            baseY: y,
            sign: spawn.col % 2 ? 1 : -1,
            dx: 0,
            dy: 0,
          })
          break
        }
        case 'wind':
          this.windy[spawn.col] = 1
          break
        case 'glider':
          this.foes.push({
            kind: GLIDERS[stageWorld(stage.code) - 1] ?? 'glass-gull',
            x: cx,
            y: bottom - 16,
            vx: 0,
            vy: 0,
            dir: -1,
            state: 'walk',
            timer: 0,
            fade: 0,
            flipped: false,
            homeX: cx,
            homeY: bottom - 16,
            carry: 0,
            pad: null,
            glide: true,
          })
          break
        case 'gear':
          this.gear = {
            x: cx,
            y: bottom - 8,
            taken: this.gears.has(stage.code),
            ...(def.buoyGear ? { buoy: true as const } : {}),
            ...(def.trapezeGear ? { trapeze: true as const } : {}),
            ...(stage.code === LAUNDRY_LINE_LEAP.code &&
            !this.gears.has(stage.code)
              ? { hanging: true as const }
              : {}),
          }
          break
        case 'power-springstep':
        case 'power-storm':
        case 'power-lift':
        case 'power-sailwing':
        case 'power-ballast':
        case 'power-tidecoat':
        case 'power-bellows':
        case 'heart':
          this.pickups.push({
            x: cx,
            y: bottom - 8,
            kind:
              spawn.kind === 'heart'
                ? 'heart'
                : spawn.kind === 'power-springstep'
                  ? 'springstep'
                  : spawn.kind === 'power-storm'
                    ? 'bottled-storm'
                    : spawn.kind === 'power-lift'
                      ? 'pocket-lift'
                      : spawn.kind === 'power-sailwing'
                        ? 'sailwing'
                        : spawn.kind === 'power-ballast'
                          ? 'ballast'
                          : spawn.kind === 'power-bellows'
                            ? 'bellows'
                            : 'tidecoat',
            taken: false,
            ...(def.restockingBooths && spawn.kind !== 'heart'
              ? { booth: true as const }
              : {}),
          })
          break
        case 'cargo':
          this.cargo.push({
            x: cx,
            top: spawn.row * TILE,
            y: 0,
            vy: 0,
            offset: spawn.col * 23,
            state: 'wait',
            pad: null,
            timer: 0,
          })
          break
        case 'steam-vent':
          this.vents.push({ x: cx, y: bottom, offset: spawn.col * 7 })
          break
        case 'air-canister':
          this.airCanisters.push({ x: cx, y: bottom - TILE / 2, taken: false })
          break
        case 'air-dock':
          this.airDocks.push({ x: cx, y: bottom - TILE / 2 })
          break
        case 'gravity-well':
          this.gravityWells.push({ x: cx, y: bottom - TILE / 2 })
          break
        case 'orbital-debris':
          if (stage.space)
            this.orbitingDebris.push({
              x: cx,
              y: bottom - TILE / 2,
              offset: spawn.col * 0.71 + spawn.row * 0.37,
            })
          break
        case 'key':
          this.keys.push({
            wheel:
              def.secretWheel?.col === spawn.col &&
              def.secretWheel.row === spawn.row,
            x: cx,
            y: bottom - 8,
            homeX: cx,
            homeY: bottom - 8,
            state: 'waiting',
          })
          break
        case 'solar-gust':
          if (stage.space)
            this.solarGusts.push({
              x: cx,
              y: bottom - TILE / 2,
              offset: (spawn.col * 7 + spawn.row * 11) % SOLAR_CYCLE,
            })
          break
        case 'icicle':
          this.icicles.push({
            x: cx,
            y: bottom,
            top: bottom,
            vy: 0,
            state: 'idle',
            timer: 0,
          })
          break
        case 'snowball':
          this.snowballs.push({
            x: cx,
            y: bottom,
            vx: spawn.col % 2 ? 1.7 : -1.7,
            vy: 0,
            gone: false,
          })
          break
        case 'springstep':
          this.springs.push({
            x: cx,
            y: bottom,
            squash: 0,
            ballastSensitive: def.ballastSprings,
          })
          break
        case 'piston':
        case 'lift': {
          const x = spawn.col * TILE - TILE
          const y = spawn.row * TILE
          this.platforms.push({
            kind: spawn.kind,
            x,
            y,
            w: TILE * 3,
            baseX: x,
            baseY: y,
            sign: spawn.kind === 'lift' ? (lift++ % 2 ? -1 : 1) : 1,
            phase: def.pistonPhases?.[spawn.col],
            dx: 0,
            dy: 0,
          })
          break
        }
        case 'checkpoint':
          this.checkpoints.push({ x: cx, y: bottom, reached: false })
          break
        case 'goal':
          this.goal = { x: cx, y: bottom }
          break
        case 'valve':
          this.valves.push({ x: cx, y: bottom, open: false })
          break
        case 'scale-plate':
          this.plates.push({ x: cx, y: bottom, down: false })
          break
        case 'springfruit':
        case 'carry-lantern':
          this.fruits.push({
            x: cx,
            y: bottom,
            vx: 0,
            vy: 0,
            homeX: cx,
            homeY: bottom,
            state: 'resting',
            squash: 0,
            ...(spawn.kind === 'carry-lantern'
              ? { lantern: true as const }
              : {}),
          })
          break
        case 'boss': {
          const world = stageWorld(stage.code)
          const foreman = stage.code === '1-f'
          const pulpJaw = stage.code === '3-f'
          const bosun = stage.code === '2-f'
          const calliope = !!def.calliope
          const weathercock = !!def.weathercock
          const echoWarden = !!def.echoWarden
          const ewer = stage.code === SPILLWAY_BASTION_NODE_ID
          this.boss = {
            kind: foreman ? 'flange' : (BOSS_KINDS[world - 1] ?? 'pressure'),
            name: ewer
              ? 'Undercurator Ewer'
              : stage.code === '7-f'
                ? 'Sir Steepwell'
                : echoWarden
                  ? 'The Echo Warden'
                  : calliope
                    ? 'The Calliope'
                    : weathercock
                      ? 'The Weathercock'
                      : foreman
                        ? 'Foreman Flange'
                        : pulpJaw
                          ? 'Old Pulpjaw'
                          : bosun
                            ? 'Bosun Brine'
                            : PLUMBER_WORLDS[world - 1]!.boss.name,
            taunts: ewer
              ? {
                  enter:
                    'Welcome, plumber. I bow before each pour; strike when I straighten.',
                  hit: [
                    'Oh my! Then allow me a medley of my colleagues.',
                    'Then allow me a medley of my colleagues!',
                  ],
                  defeat: 'Bravo. The bastion is yours; her ladyship awaits.',
                }
              : stage.code === '7-f'
                ? {
                    enter:
                      'Hear the whistle! Jump the lunge, then strike when the steam stops.',
                    hit: ['The kettle boils over!', 'Mind the boiling floor!'],
                    defeat: 'Tea is served. The keep is yours.',
                  }
                : echoWarden
                  ? {
                      enter:
                        'Three actions! I ring them back. Vary your moves!',
                      hit: ['My echo cracked!', 'Another discord!'],
                      defeat: 'The keep is yours.',
                    }
                  : calliope
                    ? {
                        enter:
                          'Watch my pipes! Stomp a key to play my notes back.',
                        hit: ['A sour note!', 'Mind the tempo!'],
                        defeat: 'The encore is yours!',
                      }
                    : weathercock
                      ? {
                          enter: 'Hear my tail rattle? Then the wind is mine!',
                          hit: [
                            'My pivot! Who bottled that?',
                            'Cock-a-doodle-gale!',
                          ],
                          defeat: 'The wind is yours, little plumber.',
                        }
                      : foreman
                        ? {
                            enter:
                              'Stun a roller with your wrench, then send it back!',
                            hit: [
                              'My axle! You are not on the crew list!',
                              'Time for the big wheel!',
                            ],
                            defeat: 'All right, all right! The dam is yours.',
                          }
                        : pulpJaw
                          ? {
                              enter:
                                'Watch the dripping press! Strike when it lifts.',
                              hit: ['My finest pulp!', 'No more free samples!'],
                              defeat: 'The press is yours.',
                            }
                          : bosun
                            ? {
                                enter:
                                  'Two clacks, then I plug the drain! Throw a crate!',
                                hit: ['Out of my drain!', 'Salt in the wound!'],
                                defeat: 'Belay that! The bulwark is yours.',
                              }
                            : PLUMBER_WORLDS[world - 1]!.boss.taunts,
            x: cx,
            y: bottom,
            vy: 0,
            dir: -1,
            hp: ewer ? 2 : 3,
            state: 'wait',
            timer: 0,
            speed: 0.8,
            vx: 0,
            floor: bottom,
            home: cx,
          }
        }
      }
    }
    formTeacups(teacups)
    this.loadHumHall(def)
    this.loadSortingYard(def)
    this.positionPendulumGear()
    this.positionBalloonGear()
    this.tendVents()
    this.checkpoint = {
      x: stage.start.col * TILE + TILE / 2,
      y: (stage.start.row + 1) * TILE - TALL,
    }
    this.placeHero()
  }

  private placeHero() {
    this.hero = { x: this.checkpoint.x, y: this.checkpoint.y, vx: 0, vy: 0 }
    this.ground = false
    this.climbing = false
    this.zip = null
    this.riding = null
    // A jump pressed as she fell (or as the last stage ended) is not replayed here.
    this.jumpBuffer = 0
    this.grace = 0
    this.pilotPressureEscape = 0
    this.heartCapacity = HEARTS
    this.hearts = HEARTS
    this.airPressure = AIR_PRESSURE_CAPACITY
    this.bellowsPressure = 1
    this.bellowsSoaked = 0
    this.bellowsTangled = false
    this.airDockActive = false
    this.immune = 60
    this.facing = 1
    this.scrollRail = null
    this.scrollFinished = false
    this.scrollWarned = false
    this.cameraLead = 0
    this.camera = this.cameraTarget()
    this.cameraY = this.cameraTargetY()
  }

  solidAt(col: number, row: number): number {
    if (col < 0 || col >= this.stage.cols) return SOLID_BLOCK
    if (row < 0 || row >= this.stage.rows) return 0
    const s = this.solid[row * this.stage.cols + col]!
    if (s === SOLID_BRIDGE && !this.bridgeLitAt(col, this.clock ?? this.tick))
      return 0
    if (s === SOLID_SLUICE && this.sluiceOpenAt(col)) return 0
    return s
  }

  /** Whether the sluice cells in a column are lifted (by their own lock). */
  sluiceOpenAt(col: number): boolean {
    const echo = this.echoGateAt(col)
    if (echo) return echo.open > 0
    const lock = this.plateLockAt(col)
    return lock < 0 ? this.sluiceOpen : this.plateLockOpen[lock] === true
  }

  private plateLockAt(col: number): number {
    if (!this.plateLocks.length) return -1
    return this.plateLocks.findIndex(
      (lock) => col >= lock.from && col <= lock.to,
    )
  }

  bridgeLit(t: number): boolean {
    return t % BRIDGE_CYCLE < BRIDGE_LIT
  }

  /** Blackout Beat's pulse is on: the light flares on the score's beat. */
  get blackoutActive(): boolean {
    return this.wildwaterActive && !!this.wildwater?.blackoutBeat
  }

  /** Whether Blackout Beat's light is up at tick `t` (one pulse per two beats). */
  blackoutLit(t: number): boolean {
    const phase =
      (((t - this.blackoutStart) % BLACKOUT_PERIOD) + BLACKOUT_PERIOD) %
      BLACKOUT_PERIOD
    return phase < BLACKOUT_LIT
  }

  /** Neon Rush is running: the 7-1 letter signs slide as marquee bands. */
  get neonRushActive(): boolean {
    return this.wildwaterActive && !!this.wildwater?.neonRush
  }

  /**
   * How far (px) behind the nearest marquee band front column `col` sits at
   * tick `t`, in [0, NEON_RUSH_SPACING). The cell is lit below NEON_RUSH_LIT.
   */
  neonRushBehind(col: number, t: number): number {
    const front =
      this.neonRushOrigin + NEON_RUSH_SPEED * (t - this.neonRushStart)
    const d = front - (col * TILE + TILE / 2)
    return ((d % NEON_RUSH_SPACING) + NEON_RUSH_SPACING) % NEON_RUSH_SPACING
  }

  /** Whether the sign cell in column `col` is under a marquee band at `t`. */
  neonRushLit(col: number, t: number): boolean {
    return this.neonRushBehind(col, t) < NEON_RUSH_LIT
  }

  private inNeonRush(col: number): boolean {
    const rush = this.wildwater?.neonRush
    return !!rush && this.neonRushActive && col >= rush.from && col <= rush.to
  }

  /** The comet tail that lights the signs in column `col`, if any (sky-5). */
  private cometTailAt(col: number) {
    return this.cometTails.find((tail) => col >= tail.from && col <= tail.to)
  }

  /**
   * How far (px) column `col` is from going dark behind the Test's view, or
   * null outside its signs. The signs wait lit until the run starts.
   */
  private cometScrollLeft(col: number): number | null {
    const signs = this.cometScroll
    if (!signs || col < signs.from || col > signs.to) return null
    if (this.scrollRail === null) return COMET_SCROLL_LIT.to
    const at = col * TILE + TILE / 2 - this.scrollRail
    return at > COMET_SCROLL_LIT.to
      ? 0
      : Math.max(0, at - COMET_SCROLL_LIT.from)
  }

  /** Whether the crystal bridge in column `col` stands at tick `t`. */
  bridgeLitAt(col: number, t: number): boolean {
    const tail = this.cometTailAt(col)
    if (tail) return cometBehind(tail, col, t, TILE) < tail.length
    const scroll = this.cometScrollLeft(col)
    if (scroll !== null) return scroll > 0
    if (this.inNeonRush(col)) return this.neonRushLit(col, t)
    const beat = this.wildwater?.blackoutBeat
    if (beat && this.blackoutActive && col >= beat.from && col <= beat.to)
      return this.blackoutLit(t)
    return this.bridgeLit(t)
  }

  /** The row a bridge cell is seen at: its reflection's, over a still pool. */
  private poolRow(col: number, row: number): number {
    const pool = this.glowPools.find(
      (each) => col >= each.from && col <= each.to && row < each.surface,
    )
    return pool ? 2 * pool.surface - row - 1 : row
  }

  /** A crystal bridge cell over a still pool: seen only in its reflection. */
  poolReflects(col: number, row: number): boolean {
    return this.glowPools.some(
      (pool) => col >= pool.from && col <= pool.to && row < pool.surface,
    )
  }

  /** Whether a glowpipe is glowing now (the dead one, only once lit). */
  glowpipeLit(pipe: NonNullable<StageDef['glowpipes']>[number]): boolean {
    if (pipe.dead) return this.bypassValveSeen
    return this.bridgeLitAt(pipe.col, this.tick)
  }

  /** Ticks of light the crystal bridges have left (0 while dark). */
  private bridgeLeft(): number {
    const phase = this.tick % BRIDGE_CYCLE
    return phase < BRIDGE_LIT ? BRIDGE_LIT - phase : 0
  }

  /** Ticks of light left for the bridge in column `col` (Blackout Beat aware). */
  private bridgeLeftAt(col: number): number {
    const tail = this.cometTailAt(col)
    if (tail) {
      const behind = cometBehind(tail, col, this.tick, TILE)
      return Math.max(0, Math.ceil((tail.length - behind) / tail.speed))
    }
    const scroll = this.cometScrollLeft(col)
    if (scroll !== null)
      return Math.ceil(scroll / (this.autoScroll?.speed ?? 1))
    if (this.inNeonRush(col)) {
      const behind = this.neonRushBehind(col, this.tick)
      return behind < NEON_RUSH_LIT
        ? Math.ceil((NEON_RUSH_LIT - behind) / NEON_RUSH_SPEED)
        : 0
    }
    const beat = this.wildwater?.blackoutBeat
    if (!beat || !this.blackoutActive || col < beat.from || col > beat.to)
      return this.bridgeLeft()
    const phase =
      (((this.tick - this.blackoutStart) % BLACKOUT_PERIOD) + BLACKOUT_PERIOD) %
      BLACKOUT_PERIOD
    return phase < BLACKOUT_LIT ? BLACKOUT_LIT - phase : 0
  }

  /** A glowstone (Glowpipe Caverns): a faceted crystal lump, softly lit. */
  private drawGlowstone(g: CanvasRenderingContext2D, x: number, y: number) {
    const pulse = 0.75 + 0.25 * Math.sin(this.tick / 12)
    g.fillStyle = `rgba(255, 214, 122, ${0.35 * pulse})`
    g.beginPath()
    g.arc(x, y - 8, 12, 0, Math.PI * 2)
    g.fill()
    const painted = this.glowpipeProp('stone')
    if (painted) {
      // The painted glowstone on her carry point; the soft glow above and
      // its light radius stay code-drawn.
      const h = GLOWPIPE_STONE_HEIGHT
      const w = (painted.width / painted.height) * h
      g.drawImage(painted.canvas, x - w / 2, y - h, w, h)
      return
    }
    g.fillStyle = '#ffd27a'
    g.beginPath()
    g.moveTo(x, y - 16)
    g.lineTo(x + 7, y - 8)
    g.lineTo(x + 4, y)
    g.lineTo(x - 4, y)
    g.lineTo(x - 7, y - 8)
    g.closePath()
    g.fill()
    g.fillStyle = '#fff4cf'
    g.fillRect(x - 2, y - 12, 3, 5)
  }

  private drawCrystalBridge(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    left: number,
  ) {
    const flicker = left > 0 && left < 45 && this.tick % 10 < 5
    g.fillStyle =
      left && !flicker
        ? 'rgba(201, 182, 255, 0.85)'
        : 'rgba(201, 182, 255, 0.18)'
    g.fillRect(x, y, TILE, 6)
    g.fillStyle = left ? '#f1eaff' : 'rgba(241, 234, 255, 0.3)'
    g.fillRect(x + 2, y + 1, 4, 2)
    g.fillRect(x + 9, y + 2, 3, 1)
  }

  /**
   * Glowpipe Caverns: still pools that show the bridges above them only in
   * reflection, and the glowpipes, pulsing with the bridges (the dead one
   * dark until a glowstone lights it).
   */
  // -------------------------------------------------------------------------
  // Echo Sluice (t-069): noise gates, noise and Sound Made Solid.
  // -------------------------------------------------------------------------

  /** The Echo Sluice noise gate standing in column `col`, if any. */
  private echoGateAt(col: number) {
    if (!this.echoGates.length) return undefined
    return this.echoGates.find((gate) => gate.col === col)
  }

  /** Whether her body overlaps any cell of a noise gate. */
  private heroInEchoGate(gate: { col: number; top: number; bottom: number }) {
    for (let row = gate.top; row <= gate.bottom; row++)
      if (this.heroOverlapsCell(gate.col, row)) return true
    return false
  }

  /** Pixels from (x, y) to a noise gate's nearest cell. */
  echoGateDistance(
    gate: { col: number; top: number; bottom: number },
    x: number,
    y: number,
  ): number {
    const top = gate.top * TILE
    const bottom = (gate.bottom + 1) * TILE
    const dy = y < top ? top - y : y > bottom ? y - bottom : 0
    return exactHypot((gate.col + 0.5) * TILE - x, dy)
  }

  /**
   * A noise at (x, y) (GEN2-WORLDS.md 6-3 Echo Sluice). A loud one (a ground
   * pound, a Ballast Boots landing, a Bottled Storm gust) lifts every noise
   * gate within ECHO_REACH and wakes the sleeping puddle mimics there, but
   * shuts the hush gate. A soft one (a dropped crate's thud) lifts only the
   * hush gate, the quietest, within ECHO_HUSH_REACH, and wakes nothing.
   */
  private makeNoise(x: number, y: number, loud: boolean) {
    if (!this.echoGates.length) return
    this.echoPings.push({ x, y, age: 0, loud })
    let lifted = false
    for (const gate of this.echoGates) {
      const reach = loud ? ECHO_REACH : ECHO_HUSH_REACH
      if (this.echoGateDistance(gate, x, y) > reach) continue
      const hush = gate.hush === true
      if (hush && loud) {
        if (!this.heroInEchoGate(gate)) gate.open = 0
        continue
      }
      if (hush !== !loud) continue
      if (!gate.open) lifted = true
      gate.open = ECHO_OPEN
    }
    if (lifted) this.sound.play('extra')
    if (!loud) return
    for (const foe of this.foes) {
      if (foe.kind !== 'puddle-mimic' || foe.state !== 'idle' || foe.fade)
        continue
      if (exactHypot(foe.x - x, foe.y - 10 - y) > ECHO_REACH) continue
      foe.state = 'walk'
      foe.timer = 110
      foe.dir = this.hero.x < foe.x ? -1 : 1
    }
  }

  /** Lifted noise gates drop again when their time runs out, never onto her. */
  private updateEchoGates() {
    if (!this.echoGates.length) return
    for (const gate of this.echoGates)
      if (gate.open > 1 || (gate.open === 1 && !this.heroInEchoGate(gate)))
        gate.open--
    for (const ping of this.echoPings) ping.age++
    this.echoPings = this.echoPings.filter((ping) => ping.age < 40)
  }

  /** Crystal Growth (6-f Quartz Keep) is on. */
  get crystalGrowing(): boolean {
    return this.wildwaterActive && !!this.wildwater?.crystalGrowth
  }

  /**
   * Crystal Growth: a landing inside the section plants a crystal two tiles
   * wide under her feet, on whatever she landed on (the floor, or a crystal
   * already grown). It waits there until she is off it.
   */
  private plantCrystal() {
    if (!this.crystalGrowing || this.activePipeRoom) return
    const zone = this.wildwater!.crystalGrowth!
    const hero = this.hero
    const row = Math.round((hero.y + TALL) / TILE)
    const col = Math.round(hero.x / TILE) - 1
    if (col < zone.from || col + 1 > zone.to) return
    if (row - CRYSTAL_GROWTH_ROWS < 0) return
    if (
      this.crystalSeeds.some(
        (seed) => seed.row === row && Math.abs(seed.col - col) < 2,
      )
    )
      return
    this.crystalSeeds.push({ col, row })
    this.sound.play('blip')
  }

  /**
   * Crystal Growth: once she is clear of a planted crystal's columns, it grows
   * CRYSTAL_GROWTH_ROWS rows up from where she landed and stays as a ledge
   * for the rest of the Wildwater.
   */
  private growCrystals() {
    if (!this.crystalSeeds.length) return
    if (!this.crystalGrowing) {
      this.crystalSeeds = []
      return
    }
    const left = this.hero.x - HALF
    const right = this.hero.x + HALF
    this.crystalSeeds = this.crystalSeeds.filter((seed) => {
      // While she is over it (standing, or jumping straight up off it) it
      // waits: it grows only once she has stepped clear, so a crystal is a
      // ledge to come back to, never a lift under her.
      if (right > seed.col * TILE && left < (seed.col + 2) * TILE) return true
      let grew = false
      for (let r = seed.row - CRYSTAL_GROWTH_ROWS; r < seed.row; r++)
        for (let c = seed.col; c < seed.col + 2; c++) {
          if (this.solidAt(c, r)) continue
          this.addWildwaterTile(c, r, SOLID_BLOCK)
          this.crystalCells.add(r * this.stage.cols + c)
          grew = true
        }
      if (grew) this.sound.play('pickup')
      return false
    })
  }

  /** Sound Made Solid is on, and column `col` lies in its water. */
  soundSolidAt(col: number): boolean {
    const zone = this.wildwaterActive ? this.wildwater?.soundSolid : undefined
    return !!zone && col >= zone.from && col <= zone.to
  }

  /**
   * Sound Made Solid: her footstep leaves a ring-wave under her feet, as wide
   * as ECHO_RING_WIDTH. It rises ECHO_RING_RISE and carries her while she
   * stands on it; her next footstep replaces it, and it fades after
   * ECHO_RING_LIFE.
   */
  private leaveRingWave() {
    const hero = this.hero
    if (!this.soundSolidAt(Math.floor(hero.x / TILE))) return
    this.clearRingWave()
    const feet = hero.y + TALL
    const ring: Platform = {
      kind: 'echo',
      x: hero.x - ECHO_RING_WIDTH / 2,
      y: feet,
      w: ECHO_RING_WIDTH,
      baseX: hero.x,
      baseY: feet,
      sign: 0,
      dx: 0,
      dy: 0,
      echo: { x: hero.x, y: feet, born: this.tick },
    }
    this.platforms.push(ring)
    this.echoRing = ring
    this.riding = ring
    this.ground = true
    this.sound.play('blip')
  }

  /** The ring-wave's place at tick `t`: risen by its age, never too high. */
  private ringWaveAt(p: Platform, t: number): { x: number; y: number } {
    const echo = p.echo!
    const rise = Math.min(
      ECHO_RING_RISE,
      Math.max(0, t - echo.born) * ECHO_RING_SPEED,
    )
    return {
      x: echo.x - ECHO_RING_WIDTH / 2,
      y: Math.max(Math.min(echo.y, ECHO_RING_CEILING), echo.y - rise),
    }
  }

  /** The ring-wave fades when its time is up. */
  private updateRingWave() {
    const ring = this.echoRing
    if (ring && this.tick - ring.echo!.born >= ECHO_RING_LIFE)
      this.clearRingWave()
  }

  private clearRingWave() {
    const ring = this.echoRing
    if (!ring) return
    this.platforms = this.platforms.filter((p) => p !== ring)
    if (this.riding === ring) {
      this.riding = null
      this.ground = false
    }
    this.echoRing = null
  }

  /**
   * Echo Sluice: the rings each noise sends out, the hush gate's mark, and the
   * ring-wave of Sound Made Solid.
   */
  private renderEcho(g: CanvasRenderingContext2D) {
    if (!this.echoGates.length) return
    for (const ping of this.echoPings) {
      const fade = 1 - ping.age / 40
      g.strokeStyle = ping.loud
        ? `rgba(170, 236, 255, ${0.8 * fade})`
        : `rgba(255, 214, 140, ${0.8 * fade})`
      g.lineWidth = 2
      for (const k of [0, 10]) {
        const radius = (ping.loud ? 3 : 1.6) * ping.age + k
        if (radius <= 0) continue
        g.beginPath()
        g.arc(ping.x, ping.y, radius, 0, Math.PI * 2)
        g.stroke()
      }
    }
    const flooded = this.echoSluicePlate('gallery')
    if (flooded) {
      // The flooded gallery reads through its water: the painted room laid
      // over each water cell, translucent so the water still shows.
      const slot = echoGalleryBackdrop()
      const crop = echoGalleryCrop(
        flooded.naturalWidth || flooded.width,
        flooded.naturalHeight || flooded.height,
      )
      if (crop.sw > 0 && crop.sh > 0) {
        const kx = crop.sw / slot.w
        const ky = crop.sh / slot.h
        g.save()
        g.globalAlpha *= ECHO_GALLERY_WATER_ALPHA
        for (let y = slot.y; y < slot.y + slot.h; y += TILE)
          for (let x = slot.x; x < slot.x + slot.w; x += TILE) {
            if (this.solidAt(x / TILE, y / TILE) !== SOLID_WATER) continue
            g.drawImage(
              flooded,
              crop.sx + (x - slot.x) * kx,
              crop.sy + (y - slot.y) * ky,
              TILE * kx,
              TILE * ky,
              x,
              y,
              TILE,
              TILE,
            )
          }
        g.restore()
      }
    }
    for (const gate of this.echoGates) {
      // Closed gates in their painted plate: resonator and base at the
      // bottom, the ribbed (or padded) body repeated up to the top.
      const sprite = gate.open > 0 ? null : this.echoGateSprite(gate.col)
      if (!sprite) continue
      const pieces = echoGatePieces(
        gate,
        sprite.width / sprite.height,
        gate.hush ? ECHO_HUSH_BAND : ECHO_GATE_BAND,
      )
      for (const piece of pieces) {
        const sy = piece.st * sprite.height
        const sh = (piece.sb - piece.st) * sprite.height
        if (sh <= 0) continue
        g.drawImage(
          sprite.canvas,
          0,
          sy,
          sprite.width,
          sh,
          piece.x,
          piece.y,
          piece.w,
          piece.h,
        )
      }
    }
    for (const gate of this.echoGates) {
      const x = (gate.col + 0.5) * TILE
      const y = ((gate.top + gate.bottom + 1) / 2) * TILE
      if (gate.hush)
        this.text(g, 'HUSH', x, y, 7, gate.open ? '#ffe2a8' : '#c9b48a')
      else if (gate.open > 0 && gate.open < 60 && this.tick % 10 < 5) {
        g.fillStyle = 'rgba(170, 236, 255, 0.45)'
        g.fillRect(gate.col * TILE + 2, gate.top * TILE, TILE - 4, 3)
      }
    }
  }

  /** A ring-wave: bright concentric arcs, the solid one on top. */
  private drawRingWave(g: CanvasRenderingContext2D, p: Platform) {
    const age = this.tick - p.echo!.born
    const fade = age > ECHO_RING_LIFE - 30 ? (ECHO_RING_LIFE - age) / 30 : 1
    const cx = p.x + p.w / 2
    const spread = Math.min(1, age / 20)
    g.save()
    g.globalAlpha = Math.max(0, fade)
    for (const k of [0, 1, 2]) {
      g.strokeStyle =
        k === 0 ? 'rgba(200, 245, 255, 0.95)' : 'rgba(140, 220, 255, 0.4)'
      g.lineWidth = k === 0 ? 3 : 1.5
      g.beginPath()
      g.ellipse(
        cx,
        p.y + 2 + k * 5,
        (p.w / 2) * (0.5 + 0.5 * spread) + k * 6 * spread,
        3 + k * 2,
        0,
        0,
        Math.PI * 2,
      )
      g.stroke()
    }
    g.restore()
  }

  private renderGlowpipes(g: CanvasRenderingContext2D) {
    if (!this.glowpipes.length && !this.glowPools.length) return
    const left = this.camera - TILE * 2
    const right = this.camera + W + TILE
    for (const pool of this.glowPools) {
      if ((pool.to + 1) * TILE < left || pool.from * TILE > right) continue
      const top = pool.surface * TILE
      const width = (pool.to + 1 - pool.from) * TILE
      g.fillStyle = 'rgba(40, 70, 130, 0.55)'
      g.fillRect(pool.from * TILE, top, width, this.stage.rows * TILE - top)
      g.fillStyle = 'rgba(190, 220, 255, 0.5)'
      g.fillRect(pool.from * TILE, top, width, 2)
      for (let col = pool.from; col <= pool.to; col++)
        for (let row = 0; row < pool.surface; row++) {
          if (this.solid[row * this.stage.cols + col] !== SOLID_BRIDGE) continue
          const mirror = 2 * pool.surface - row - 1
          const ripple = Math.sin(this.tick / 16 + col) * 1.2
          g.save()
          g.globalAlpha = 0.75
          this.drawCrystalBridge(
            g,
            col * TILE + ripple,
            mirror * TILE + 10,
            this.bridgeLeftAt(col),
          )
          g.restore()
        }
    }
    const paintedPipe = this.glowpipeProp('pipe')
    const paintedDead = this.glowpipeProp('dead')
    for (const pipe of this.glowpipes) {
      const x = pipe.col * TILE
      if (x < left || x > right) continue
      const lit = this.glowpipeLit(pipe)
      const top = pipe.top * TILE
      const height = (pipe.bottom + 1 - pipe.top) * TILE
      // The painted pipe: a live one is dimmed while dark; the dead one
      // keeps its dark pipe and valve wheel until a glowstone lights it,
      // then shows as a glowing pipe. The pulse core stays code-drawn on
      // top so lit and dark read at a glance.
      const sprite = pipe.dead && !lit ? paintedDead : paintedPipe
      if (sprite) {
        const box = glowpipePipeBox(pipe, sprite.width / sprite.height)
        g.save()
        if (!lit) g.globalAlpha *= pipe.dead ? 1 : 0.55
        g.drawImage(sprite.canvas, box.x, box.y, box.w, box.h)
        g.restore()
        if (lit) {
          g.fillStyle = pipe.dead
            ? 'rgba(255, 210, 122, 0.7)'
            : 'rgba(225, 210, 255, 0.65)'
          g.fillRect(x + 7, top + height * 0.12, 2, height * 0.76)
        }
        continue
      }
      g.fillStyle = '#3b3550'
      g.fillRect(x + 4, top, 8, height)
      g.fillStyle = lit
        ? pipe.dead
          ? '#ffd27a'
          : 'rgba(186, 160, 255, 0.95)'
        : 'rgba(110, 100, 140, 0.6)'
      g.fillRect(x + 6, top + 2, 4, height - 4)
      g.fillStyle = '#6d6688'
      g.fillRect(x + 2, top, 12, 3)
      g.fillRect(x + 2, top + height - 3, 12, 3)
    }
  }

  private setSolid(col: number, row: number, value: number) {
    if (col < 0 || col >= this.stage.cols || row < 0 || row >= this.stage.rows)
      return
    this.solid[row * this.stage.cols + col] = value
  }

  /** Highest walkable surface touched by the feet in a bounded vertical band. */
  private rampFloor(
    x: number,
    half: number,
    minY: number,
    maxY: number,
    includeFlat = false,
  ): number | undefined {
    let floor: number | undefined
    const left = x - half + 0.01
    const right = x + half - 0.01
    for (
      let row = Math.floor(minY / TILE) - 1;
      row <= Math.floor(maxY / TILE);
      row++
    )
      for (
        let col = Math.floor(left / TILE);
        col <= Math.floor(right / TILE);
        col++
      ) {
        const tile = this.solidAt(col, row)
        let y: number
        if (isSlope(tile)) {
          const edge = tile === SOLID_SLOPE_UP ? right : left
          y = row * TILE + slopeHeight(tile, edge - col * TILE)
        } else if (
          includeFlat &&
          (isWall(tile) || tile === SOLID_LEDGE || tile === SOLID_BRIDGE)
        )
          y = row * TILE
        else continue
        if (y >= minY && y <= maxY && (floor === undefined || y < floor))
          floor = y
      }
    return floor
  }

  private rampStep(body: Body, half: number, tall: number, dx: number) {
    const feet = body.y + tall
    const reach = Math.abs(dx) + 1
    const x = body.x + dx
    if (
      this.rampFloor(body.x, half, feet - 0.5, feet + 0.5) === undefined &&
      this.rampFloor(x, half, feet - reach, feet + reach) === undefined
    )
      return
    const floor = this.rampFloor(x, half, feet - reach, feet + reach, true)
    if (floor === undefined) return
    const y = floor - tall
    for (
      let row = Math.floor((y + 1) / TILE);
      row <= Math.floor((floor - 1) / TILE);
      row++
    )
      for (
        let col = Math.floor((x - half + 1) / TILE);
        col <= Math.floor((x + half - 1) / TILE);
        col++
      )
        if (isWall(this.solidAt(col, row))) return
    body.y = y
  }

  /** Move a box horizontally against walls; returns true when it hit one. */
  private moveX(
    body: Body,
    half: number,
    tall: number,
    dx: number,
    followRamp = false,
  ): boolean {
    const oldY = body.y
    if (followRamp && dx) this.rampStep(body, half, tall, dx)
    body.x += dx
    const top = Math.floor((body.y + 1) / TILE)
    const bottom = Math.floor((body.y + tall - 1) / TILE)
    if (dx > 0) {
      const col = Math.floor((body.x + half) / TILE)
      for (let row = top; row <= bottom; row++)
        if (isWall(this.solidAt(col, row))) {
          body.x = col * TILE - half - 0.01
          body.y = oldY
          return true
        }
    } else if (dx < 0) {
      const col = Math.floor((body.x - half) / TILE)
      for (let row = top; row <= bottom; row++)
        if (isWall(this.solidAt(col, row))) {
          body.x = (col + 1) * TILE + half + 0.01
          body.y = oldY
          return true
        }
    }
    return false
  }

  /** Move a box vertically; returns 'land', 'bump' or null. */
  private moveY(body: Body, half: number, tall: number, dy: number) {
    const prevBottom = body.y + tall
    body.y += dy
    const left = Math.floor((body.x - half + 1) / TILE)
    const right = Math.floor((body.x + half - 1) / TILE)
    if (dy > 0) {
      const row = Math.floor((body.y + tall) / TILE)
      const ramp = this.rampFloor(body.x, half, prevBottom - 0.5, body.y + tall)
      if (ramp !== undefined && ramp <= row * TILE) {
        body.y = ramp - tall
        return 'land' as const
      }
      for (let col = left; col <= right; col++) {
        const s = this.solidAt(col, row)
        if (
          isWall(s) ||
          ((s === SOLID_LEDGE ||
            s === SOLID_BRIDGE ||
            (!this.ladderPass && this.ladderTop(col, row))) &&
            prevBottom <= row * TILE + 0.5)
        ) {
          body.y = row * TILE - tall
          return 'land' as const
        }
      }
      if (ramp !== undefined) {
        body.y = ramp - tall
        return 'land' as const
      }
    } else if (dy < 0) {
      const row = Math.floor(body.y / TILE)
      for (let col = left; col <= right; col++)
        if (isWall(this.solidAt(col, row))) {
          body.y = (row + 1) * TILE
          return 'bump' as const
        }
    }
    return null
  }

  /**
   * Windfall Ridge: a cart waits at each line's first rail point. The
   * autopilot and attract demo hop fixed decks along the rails instead,
   * since they never wait aboard a moving cart, and meet no snags.
   */
  private loadOrchardCarts(def: StageDef) {
    this.orchardCarts = []
    this.cartLines = def.cartLines ?? []
    this.snags = this.autopilot ? [] : (def.snags ?? [])
    this.mossSconces = def.mossSconces ?? []
    this.darkZones = def.darkZones ?? []
    this.storm = def.storm === true
    this.cartStations = def.cartStations ?? []
    for (const line of this.cartLines) {
      const first = line.rails[0]!
      const last = line.rails[line.rails.length - 1]!
      if (this.autopilot) {
        for (let col = first.col + 2; col <= last.col - 3; col += 4) {
          const x = col * TILE
          const y = railRowAt(line.rails, col + 1) * TILE
          this.platforms.push({
            kind: 'pier',
            x,
            y,
            w: TILE * 2,
            baseX: x,
            baseY: y,
            sign: 0,
            dx: 0,
            dy: 0,
          })
        }
        continue
      }
      const x = first.col * TILE
      const y = railRowAt(line.rails, first.col + 1.5) * TILE
      const deck: Platform = {
        kind: 'cart',
        x,
        y,
        w: CART_WIDTH,
        baseX: x,
        baseY: y,
        sign: 0,
        dx: 0,
        dy: 0,
      }
      this.platforms.push(deck)
      this.orchardCarts.push({
        line,
        deck,
        endX: last.col * TILE - CART_WIDTH,
        launched: false,
        switched: false,
        leverRest: 0,
        lower: null,
        forkRoutes: (line.forks ?? []).map(() => null),
        flying: false,
        bonks: 0,
      })
    }
  }

  /** The deck's height on its rails (the lower track past a thrown switch). */
  private cartRailY(cart: OrchardCart, x: number): number {
    const col = (x + CART_WIDTH / 2) / TILE
    const branch = cart.line.switch?.rails
    const lower =
      !!branch &&
      cart.lower === true &&
      col >= branch[0]!.col &&
      col <= branch[branch.length - 1]!.col
    if (lower) return railRowAt(branch, col) * TILE
    const fork = (cart.line.forks ?? []).find(
      (f, i) =>
        cart.forkRoutes[i] === true &&
        col >= f.rails[0]!.col &&
        col <= f.rails[f.rails.length - 1]!.col,
    )
    return railRowAt(fork ? fork.rails : cart.line.rails, col) * TILE
  }

  /**
   * She sets a cart rolling by standing on it; from then on it runs to its
   * end station whether or not she stays aboard. Boarded while Orchard
   * Takes Flight runs, it raises seed sails for the whole ride.
   */
  private rollCart(cart: OrchardCart) {
    const p = cart.deck
    if (!cart.launched) {
      if (this.riding !== p) return
      cart.launched = true
      const sails = this.wildwaterActive ? this.wildwater?.seedSails : undefined
      cart.flying = !!sails && this.orchardCarts[sails.line] === cart
      this.sound.play(cart.flying ? 'extra' : 'blip')
    }
    p.x = Math.min(cart.endX, p.x + cart.line.speed)
    const fork = cart.line.switch?.rails[0]
    if (fork && cart.lower === null && p.x + CART_WIDTH / 2 >= fork.col * TILE)
      cart.lower = cart.line.switch!.weighed
        ? this.weighsCart(cart)
        : cart.switched
    cart.line.forks?.forEach((f, i) => {
      if (
        cart.forkRoutes[i] === null &&
        p.x + CART_WIDTH / 2 >= f.rails[0]!.col * TILE
      )
        cart.forkRoutes[i] = this.weighsCart(cart)
    })
    const rail = this.cartRailY(cart, p.x)
    p.y = cart.flying ? this.sailCart(cart, rail) : rail
  }

  /** A weighed fork: the cart rides heavy under a rider in Ballast Boots. */
  private weighsCart(cart: OrchardCart): boolean {
    return this.riding === cart.deck && this.power === 'ballast'
  }

  /**
   * A seed-sailed cart lifts into its band, drifts up on the sails, sinks
   * while its rider ducks, and from the landing column glides down to meet
   * its rails at the end station.
   */
  private sailCart(cart: OrchardCart, rail: number): number {
    const sails = this.wildwater?.seedSails
    const p = cart.deck
    if (!sails || p.x >= cart.endX) return rail
    if (p.x + CART_WIDTH / 2 >= sails.landing * TILE) {
      const ticks = Math.max(1, (cart.endX - p.x) / cart.line.speed)
      return p.y + Math.min(SAIL_GLIDE, (rail - p.y) / ticks)
    }
    const top = sails.top * TILE
    const bottom = sails.bottom * TILE
    if (p.y > bottom) return Math.max(bottom, p.y - SAIL_LIFTOFF)
    const sink = this.riding === p && this.ducking
    return Math.max(
      top,
      Math.min(bottom, p.y + (sink ? SAIL_SINK : -SAIL_RISE)),
    )
  }

  /** A snag's hurt box, by its rails at its column. */
  snagBox(snag: CartSnag): { x0: number; x1: number; y0: number; y1: number } {
    const line = this.cartLines[snag.line]!
    const rails =
      snag.fork !== undefined
        ? line.forks![snag.fork]!.rails
        : snag.lower
          ? line.switch!.rails
          : line.rails
    const deck = railRowAt(rails, snag.col + 0.5) * TILE
    const x0 = snag.col * TILE + 3
    return snag.kind === 'bough'
      ? { x0, x1: x0 + 10, y0: deck - 14, y1: deck - 4 }
      : { x0, x1: x0 + 10, y0: deck - 34, y1: deck - 16 }
  }

  /** This stage's storm snags (none for the autopilot). */
  get cartSnags(): readonly CartSnag[] {
    return this.snags
  }

  /** Storm clouds that hurt while a seed-sailed cart flies. */
  get stormClouds(): { col: number; top: number; bottom: number }[] {
    const sails = this.wildwater?.seedSails
    if (!sails || !this.orchardCarts.some((cart) => cart.flying)) return []
    return sails.clouds
  }

  /**
   * Windfall Ridge each tick: a rising jump that bonks a switch lever's flag
   * throws (or unthrows) the switch before its cart reaches the fork, and a
   * storm snag or flying cloud that touches her hurts.
   */
  private get spunSugarLine(): number | undefined {
    return this.wildwaterActive ? this.wildwater?.spunSugar?.line : undefined
  }

  private updateOrchard() {
    if (!this.cartLines.length) return
    const hero = this.hero
    const top = this.heroTop
    const bottom = hero.y + TALL
    const touches = (x0: number, x1: number, y0: number, y1: number) =>
      hero.x + HALF > x0 && hero.x - HALF < x1 && bottom > y0 && top < y1
    for (const cart of this.orchardCarts) {
      if (cart.leverRest) cart.leverRest--
      const lever = cart.line.switch?.lever
      if (
        !lever ||
        hero.vy >= 0 ||
        cart.leverRest ||
        cart.lower !== null ||
        !touches(
          lever.col * TILE,
          (lever.col + 1) * TILE,
          lever.row * TILE,
          (lever.row + 1) * TILE,
        )
      )
        continue
      cart.switched = !cart.switched
      cart.leverRest = 20
      cart.bonks++
      hero.vy = 0.5
      this.sound.play('pop')
    }
    for (const snag of this.snags) {
      if (snag.line === this.spunSugarLine) continue
      const box = this.snagBox(snag)
      if (touches(box.x0, box.x1, box.y0, box.y1)) return this.hurt(-1)
    }
    for (const cloud of this.stormClouds)
      if (
        touches(
          cloud.col * TILE,
          (cloud.col + 2) * TILE,
          cloud.top * TILE,
          (cloud.bottom + 1) * TILE,
        )
      )
        return this.hurt(-1)
  }

  /** Whether she stands inside one of the stage's dark tunnels. */
  private inDarkZone(): boolean {
    if (!this.darkZones.length) return false
    const col = Math.floor(this.hero.x / TILE)
    const row = Math.floor((this.hero.y + TALL / 2) / TILE)
    return this.darkZones.some(
      (zone) =>
        col >= zone.from &&
        col <= zone.to &&
        row >= zone.top &&
        row <= zone.bottom,
    )
  }

  /**
   * Ropeway Home's cable cars: each deck shuttles on its own schedule between
   * a lower and an upper dock, carrying her up the cliff of hanging homes.
   */
  private loadCableCars(def: StageDef) {
    for (const car of def.cableCars ?? []) {
      const x = car.from.col * TILE
      const y = car.from.row * TILE
      this.platforms.push({
        kind: 'cable',
        x,
        y,
        w: TILE * 3,
        baseX: x,
        baseY: y,
        sign: 0,
        dx: 0,
        dy: 0,
        cable: {
          fromX: x,
          fromY: y,
          toX: car.to.col * TILE,
          toY: car.to.row * TILE,
          travel: car.travel,
          dwell: car.dwell,
          phase: car.phase ?? 0,
          ...(car.snaps ? { snaps: true } : {}),
        },
      })
    }
    this.snappedCars = []
    this.ropeTrips = 0
    this.rainMites = 0
    this.rainIndex = 0
    this.miteRain = def.miteRain ?? null
    this.cableWalks = def.cableWalks ?? []
  }

  /** Whether a tile is part of a Ropeway haul cable (drawn as a cable). */
  private cableWalkAt(col: number, row: number): boolean {
    return this.cableWalks.some(
      (walk) => walk.row === row && col >= walk.from && col <= walk.to,
    )
  }

  /**
   * The point of a skipping rope's beat: 0 when it sweeps along the step
   * (at her feet), 0.5 when it passes overhead.
   */
  skipRopeBeat(rope: { phase: number }): number {
    const t = this.tick - this.ropeBeatAt + rope.phase
    return (
      (((t % SKIP_ROPE_PERIOD) + SKIP_ROPE_PERIOD) % SKIP_ROPE_PERIOD) /
      SKIP_ROPE_PERIOD
    )
  }

  /**
   * Ropeway Home's moving hazards: while Cables Snap Loose lasts, a loose
   * cable sweeping along her step trips her unless she is in the air; and in
   * the Test gorge umbrella mites float down on her from the top of the view.
   */
  private updateRopeway() {
    const hero = this.hero
    const ropes = this.wildwaterActive ? this.wildwater?.skipRopes : undefined
    for (const rope of ropes ?? []) {
      const beat = this.skipRopeBeat(rope)
      const sweeping =
        beat < SKIP_ROPE_SWEEP / SKIP_ROPE_PERIOD ||
        beat > 1 - SKIP_ROPE_SWEEP / SKIP_ROPE_PERIOD
      const near =
        hero.x >= (rope.from - 3) * TILE && hero.x <= (rope.to + 4) * TILE
      if (near && beat * SKIP_ROPE_PERIOD < 1)
        playPlumberCue(this.sound, 'ropeWhip')
      if (
        sweeping &&
        this.ground &&
        !this.riding &&
        Math.abs(hero.y + TALL - rope.row * TILE) <= 3 &&
        hero.x >= rope.from * TILE &&
        hero.x <= (rope.to + 1) * TILE
      ) {
        const middle = ((rope.from + rope.to + 1) * TILE) / 2
        if (!this.immune) this.ropeTrips++
        this.hurt(hero.x < middle ? -1 : 1)
        if (this.mode !== 'play') return
      }
    }
    // The station bell rings as a nearby car is about to leave either dock.
    for (const p of this.platforms) {
      const run = p.cable
      if (!run || Math.abs(p.x - hero.x) > CABLE_BELL_RANGE) continue
      const cycle = 2 * (run.travel + run.dwell)
      const at = (((this.tick + run.phase) % cycle) + cycle) % cycle
      if (
        at === run.dwell - CABLE_BELL_LEAD ||
        at === 2 * run.dwell + run.travel - CABLE_BELL_LEAD
      )
        playPlumberCue(this.sound, 'cableBell')
    }
    const rain = this.miteRain
    if (!rain) return
    const col = Math.floor(hero.x / TILE)
    if (col < rain.from || col > rain.to || this.tick % rain.period) return
    const aloft = this.foes.filter(
      (foe) => foe.rain && foe.state !== 'gone' && !foe.fade,
    ).length
    if (aloft >= rain.max) return
    const offset = rain.offsets[this.rainIndex++ % rain.offsets.length]!
    const x =
      (Math.max(rain.from, Math.min(rain.to, col + offset)) + 0.5) * TILE
    const y = Math.max(0, this.cameraY) - 4
    this.rainMites++
    this.foes.push({
      kind: 'umbrella-mite',
      rain: true,
      x,
      y,
      vx: 0,
      vy: 0,
      dir: rain.drift ?? (offset < 0 ? 1 : -1),
      state: 'walk',
      timer: 0,
      fade: 0,
      flipped: false,
      homeX: x,
      homeY: y,
      carry: 0,
      pad: null,
    })
  }

  /**
   * Airship Sorting Yard: the deck crates in their slots, and the Gear's
   * parcel where it rests in the cargo hold.
   */
  private loadSortingYard(def: StageDef) {
    this.sortingCrates = []
    this.cratesFallen = 0
    this.cratesRisen = 0
    for (const run of def.sortingCrates ?? [])
      for (const col of run.cols) {
        const x = col * TILE
        const y = run.row * TILE
        const pad: Platform = {
          kind: 'crate',
          x,
          y,
          w: TILE * 2,
          baseX: x,
          baseY: y,
          sign: 0,
          dx: 0,
          dy: 0,
          sorting: {
            state: 'rest',
            timer: 0,
            vy: 0,
            up: false,
            ceilingY: run.ceiling * TILE,
          },
        }
        this.sortingCrates.push(pad)
        this.platforms.push(pad)
      }
    this.gearParcel = def.gearParcel ?? null
    this.parcelDelivered = false
    this.sortingYard = def.sortingYard ?? null
    const parcel = def.gearParcel
    if (!parcel) return
    const x = (parcel.col + 0.5) * TILE
    const y = parcel.row * TILE
    this.fruits.push({
      x,
      y,
      vx: 0,
      vy: 0,
      homeX: x,
      homeY: y,
      state: 'resting',
      squash: 0,
      parcel: true,
    })
  }

  /** Cargo Rains Up: crates that give way fall upward. */
  get cargoRainsUp(): boolean {
    return this.wildwaterActive && this.wildwater?.rainsUp === true
  }

  /**
   * The deck crates: a crate she stands on creaks, then falls away through
   * the open hull (or rises and lodges, while Cargo Rains Up lasts), and an
   * empty slot is restocked once she is clear of it. Each crate's own motion
   * is its `dx`/`dy`, so she rides a rising crate up.
   */
  private updateSortingCrates() {
    const hero = this.hero
    for (const p of this.sortingCrates) {
      const crate = p.sorting!
      const oy = p.y
      p.dx = 0
      if (crate.state === 'rest' && this.riding === p) {
        crate.state = 'creak'
        crate.timer = SORTING_CRATE_REST
        playPlumberCue(this.sound, 'crateCreak')
      } else if (crate.state === 'creak') {
        if (--crate.timer <= 0) {
          crate.state = 'fall'
          crate.vy = 0
          crate.up = this.cargoRainsUp
          if (crate.up) this.cratesRisen++
          else this.cratesFallen++
        }
      } else if (crate.state === 'fall' && crate.up) {
        crate.vy = Math.max(-SORTING_CRATE_RISE, crate.vy - SORTING_CRATE_PULL)
        p.y = Math.max(crate.ceilingY, p.y + crate.vy)
        if (p.y <= crate.ceilingY) {
          crate.state = 'lodged'
          crate.timer = SORTING_CRATE_LODGE
          crate.vy = 0
        }
      } else if (crate.state === 'fall') {
        crate.vy = Math.min(SORTING_CRATE_DROP, crate.vy + SORTING_CRATE_PULL)
        p.y += crate.vy
        if (p.y > this.stage.rows * TILE + TILE) this.stowSortingCrate(p)
      } else if (crate.state === 'lodged') {
        if (--crate.timer <= 0) this.stowSortingCrate(p)
      } else if (crate.state === 'gone' && --crate.timer <= 0) {
        const clear =
          hero.x + HALF <= p.baseX ||
          hero.x - HALF >= p.baseX + p.w ||
          hero.y + TALL <= p.baseY - 2 ||
          hero.y >= p.baseY + TILE
        if (clear) {
          crate.state = 'rest'
          p.x = p.baseX
          p.y = p.baseY
          this.platforms.push(p)
        }
      }
      p.dy = crate.state === 'gone' ? 0 : p.y - oy
    }
  }

  /** A crate leaves the deck; the crane restocks its slot later. */
  private stowSortingCrate(p: Platform) {
    const crate = p.sorting!
    crate.state = 'gone'
    crate.timer = SORTING_CRATE_RESTOCK
    crate.vy = 0
    crate.up = false
    this.platforms = this.platforms.filter((deck) => deck !== p)
    if (this.riding === p) this.riding = null
  }

  /**
   * The Gear's parcel came to rest: on the next ship's sorting bay it opens,
   * and the Golden Gear inside drops out where it stood.
   */
  private deliverParcel(fruit: Springfruit) {
    const parcel = this.gearParcel
    if (!parcel || this.parcelDelivered) return
    const { bay } = parcel
    if (
      Math.abs(fruit.y - bay.row * TILE) > 1 ||
      fruit.x < bay.from * TILE ||
      fruit.x > (bay.to + 1) * TILE
    )
      return
    this.parcelDelivered = true
    this.fruits = this.fruits.filter((candidate) => candidate !== fruit)
    this.gear = {
      x: fruit.x,
      y: fruit.y - 8,
      taken: this.gears.has(this.stage.code),
    }
    this.score += 200
    playPlumberCue(this.sound, 'parcelStamp')
  }

  /**
   * Parade Street's floats: a convoy of decks that each start where the
   * course places them. The autopilot and attract demo, which never wait
   * aboard a moving deck, hop a fixed line of floats down the whole street.
   */
  private loadParadeFloats(def: StageDef) {
    const parade = def.paradeFloats
    this.paradeDef = parade
    this.paradeFloats = []
    this.paradeBrass = []
    this.paradeStilt = null
    this.paradeRolled = 0
    this.paradeRolling = false
    this.paradeCheckpoint = null
    this.paradeInterior = null
    this.paradeInteriorLoot = new Set<number>()
    if (!parade || !parade.decks.length) return
    const y = parade.row * TILE
    const add = (col: number, w: number) => {
      const x = col * TILE
      const deck: Platform = {
        kind: 'float',
        x,
        y,
        w: w * TILE,
        baseX: x,
        baseY: y,
        sign: 0,
        dx: 0,
        dy: 0,
      }
      this.platforms.push(deck)
      this.paradeFloats.push(deck)
    }
    if (!this.autopilot) {
      for (const deck of parade.decks) add(deck.col, deck.w)
      const balloon = parade.balloon
      const deck = balloon && this.paradeFloats[balloon.float]
      if (balloon && deck)
        for (const step of balloon.steps) {
          const x = deck.x + step.x
          const y = deck.y - step.rise
          const brass: Platform = {
            kind: 'float',
            x,
            y,
            w: step.w,
            baseX: x,
            baseY: y,
            sign: 0,
            dx: 0,
            dy: 0,
          }
          this.paradeBrass.push(brass)
          this.platforms.push(brass)
        }
      const stilt = parade.stiltWalker
      const beside = stilt && this.paradeFloats[stilt.float]
      if (stilt && beside) {
        const x = beside.x + stilt.x
        const y = beside.y - stilt.rise
        this.paradeStilt = {
          kind: 'float',
          x,
          y,
          w: stilt.w,
          baseX: x,
          baseY: y,
          sign: 0,
          dx: 0,
          dy: 0,
        }
        this.platforms.push(this.paradeStilt)
      }
      return
    }
    const first = parade.decks[0]!
    const stride = parade.decks[1] ? parade.decks[1].col - first.col : first.w
    const last = parade.decks[parade.decks.length - 1]!
    const end = last.col + last.w + parade.travel
    for (let col = first.col; col + first.w <= end; col += stride)
      add(col, first.w)
  }

  /**
   * The parade rolls east with the forced scroll until it has arrived; the
   * platform pass moves each float so she rides along with it.
   */
  private loadParadeGolems(def: StageDef) {
    if (this.autopilot) return
    for (const spot of def.paradeFloats?.golems ?? []) {
      const deck = this.paradeFloats[spot.float]
      if (!deck) continue
      const x = deck.x + spot.offset
      this.foes.push({
        kind: 'gasket-golem',
        paradeGolem: { ...spot },
        x,
        y: deck.y,
        vx: 0,
        vy: 0,
        dir: 1,
        state: 'walk',
        timer: 0,
        fade: 0,
        flipped: false,
        homeX: x,
        homeY: deck.y,
        carry: 0,
        pad: null,
      })
    }
  }

  private positionParadeGolems() {
    for (const foe of this.foes) {
      const rider = foe.paradeGolem
      const deck = rider && this.paradeFloats[rider.float]
      if (!rider || !deck || foe.state === 'gone') continue
      foe.x = deck.x + rider.offset
      foe.y = deck.y
    }
  }

  private get paradeReversing(): boolean {
    return this.wildwaterActive && !!this.wildwater?.paradeReversal
  }

  private rollParade() {
    const parade = this.paradeDef
    if (!parade || !this.paradeFloats.length || this.autopilot) return
    if (
      !this.paradeRolling &&
      (this.scrollRail !== null ||
        (this.riding !== null && this.paradeFloats.includes(this.riding)))
    ) {
      this.paradeRolling = true
      this.sound.play('blip')
    }
    if (!this.paradeRolling) return
    this.paradeRolled = Math.max(
      0,
      Math.min(
        parade.travel * TILE,
        this.paradeRolled + (this.paradeReversing ? -1 : 1) * parade.speed,
      ),
    )
  }

  /** How high the stilt-walker's head rides on its current stride. */
  stiltBob(): number {
    if (!this.paradeRolling) return 0
    return Math.round(
      STILT_BOB *
        Math.abs(exactSin((this.paradeRolled * Math.PI) / STILT_STRIDE)),
    )
  }

  /** The original map Gear is anchored to the balloon for real play.
   * The attract pilot keeps its legacy route and static Gear marker. */
  private positionBalloonGear() {
    const balloon = this.paradeDef?.balloon
    const deck = balloon && this.paradeFloats[balloon.float]
    if (this.autopilot || !balloon || !deck || !this.gear) return
    this.gear.x = deck.x + balloon.gear.x
    this.gear.y = deck.y - balloon.gear.rise
  }

  private positionPendulumGear() {
    if (this.autopilot || !this.gear?.trapeze) return
    const deck = this.platforms.find((platform) => platform.trapeze)
    if (!deck) return
    this.gear.x = deck.x + deck.w / 2
    this.gear.y = deck.y - 10
  }

  private updatePlatforms() {
    if (this.clockStopped) {
      this.clockStoppedTicks++
      for (const deck of this.platforms) deck.dx = deck.dy = 0
      return
    }
    const t = this.tick - this.clockStoppedTicks
    const musicBoxPaused =
      this.wildwaterActive &&
      this.wildwater?.musicBox &&
      Math.abs(this.hero.vx) < 0.05 &&
      (this.ground || Math.abs(this.hero.vy) < 0.05)
    if (musicBoxPaused) this.musicBoxPausedTicks++
    this.rollParade()
    if (this.raftRides.length > 1) this.raftRide = this.nextRaftRide()
    this.updateWaterspout()
    const fleet = this.wildwaterActive ? this.wildwater?.fleet : undefined
    if (fleet && this.fleetTick >= 0) this.fleetTick++
    this.updateSortingCrates()
    for (const p of this.platforms) {
      if (p.sorting) continue
      const ox = p.x
      const oy = p.y
      if (p.kind === 'spout') this.moveSpoutDeck(p)
      if (p.kind === 'ghost' && fleet) this.sailGhostShip(p, fleet)
      if (p.comet) {
        if (!p.comet.launched && this.riding === p) {
          p.comet.launched = true
          playPlumberCue(this.sound, 'tailwind')
        }
        if (p.comet.launched)
          p.comet.gone += this.wildwater?.cometRide?.speed ?? 0
      }
      if (p.kind === 'cup') {
        const surface = this.teaSurface()
        if (surface !== null) p.y = surface - TEA_CUP_RIM
      }
      if (p.kind === 'float' && !this.autopilot)
        p.x = p.baseX + this.paradeRolled
      if (p === this.paradeStilt) p.y = p.baseY - this.stiltBob()
      if (p.kind === 'cart') {
        const cart = this.orchardCarts.find((c) => c.deck === p)
        if (cart) this.rollCart(cart)
      }
      if (p.kind === 'pier')
        p.y =
          this.riding === p && this.piersSink
            ? Math.min(p.baseY + PIER_DEPTH, p.y + PIER_SINK)
            : Math.max(p.baseY, p.y - PIER_RISE)
      const ride =
        p.kind === 'drift' ? this.raftRides.find((r) => r.raft === p) : null
      if (ride) {
        // She casts off by standing on it; from then on it drifts to the
        // far dock whether or not she is still aboard.
        if (!ride.launched && this.riding === p) {
          ride.launched = true
          this.sound.play('blip')
        }
        if (ride.launched) p.x = Math.min(ride.endX, p.x + ride.speed)
      }
      const at = this.platformAt(p, t)
      if (
        p.trapeze &&
        t % (p.trapeze.period / 2) === p.trapeze.period / 4 &&
        Math.abs(this.hero.x - p.baseX) < 12 * TILE
      )
        this.sound.play('blip')
      p.x = at.x
      p.y = at.y
      p.dx = p.x - ox
      p.dy = p.y - oy
      if (
        (p.stair && Math.abs(p.dx) > 2 * TILE) ||
        (p.drop && p.dy < -2 * TILE)
      ) {
        // A Backflow step that reached the crest starts again at the foot;
        // a raindrop that reached the bank falls again from the sky.
        if (this.riding === p) {
          this.riding = null
          this.ground = false
        }
        p.dx = p.dy = 0
      }
    }
    this.positionPendulumGear()
    this.positionBalloonGear()
    this.positionParadeGolems()
    const beat = this.beatPlatforms?.find(
      (zone) =>
        this.hero.x / TILE >= zone.from && this.hero.x / TILE <= zone.to,
    )
    if (beat && !musicBoxPaused && this.beatClock % beat.period === 0)
      this.sound.play('blip')
    if (this.waterspout)
      this.platforms = this.platforms.filter((p) => p.y < 1e8)
    if (fleet && this.fleetTick >= 0) this.updateGhostFleet(fleet)
  }

  /** The raft leg she is aboard, else the first whose far dock is ahead. */
  private nextRaftRide(): RaftRideState {
    const rides = this.raftRides
    return (
      rides.find((ride) => this.riding === ride.raft) ??
      rides.find((ride) => this.hero.x < ride.endX + ride.raft.w + 2 * TILE) ??
      rides[rides.length - 1]!
    )
  }

  /**
   * The waterspout's driftwood: a log dropped from her hands (a hit, a death,
   * a pipe) washes back ashore, and so does one thrown anywhere but the spout.
   */
  private updateWaterspout() {
    const spout = this.waterspout
    if (!spout) return
    const log = spout.log
    if (log.state === 'carried' && !this.carrying) this.washLogAshore()
    if (log.state === 'flying' && !this.thrown.some((c) => c.log))
      this.washLogAshore()
  }

  private washLogAshore() {
    const spout = this.waterspout!
    spout.log.state = 'rest'
    spout.log.x = spout.restX
    spout.log.y = spout.restY
  }

  /**
   * A thrown log splashing into the spout becomes a deck that bobs in the
   * churn until she boards it, then rides the spout up.
   */
  private launchSpoutLog() {
    const spout = this.waterspout!
    const w = TILE * 2
    const deck: Platform = {
      kind: 'spout',
      x: (spout.left + spout.right) / 2 - w / 2,
      y: spout.surface - RAFT_FREEBOARD,
      w,
      baseX: 0,
      baseY: spout.surface - RAFT_FREEBOARD,
      sign: 0,
      dx: 0,
      dy: 0,
    }
    deck.baseX = deck.x
    spout.deck = deck
    spout.phase = 'wait'
    spout.timer = 0
    spout.log.state = 'spout'
    this.platforms.push(deck)
    playPlumberCue(this.sound, 'spring')
  }

  private moveSpoutDeck(p: Platform) {
    const spout = this.waterspout
    if (!spout || spout.deck !== p) return
    if (spout.phase === 'wait') {
      p.y = p.baseY + 1.5 * exactSin((this.tick * Math.PI * 2) / 40)
      if (this.riding === p) spout.phase = 'rise'
    } else if (spout.phase === 'rise') {
      p.y = Math.max(spout.top, p.y - SPOUT_RISE)
      if (p.y === spout.top) {
        spout.phase = 'hold'
        spout.timer = SPOUT_HOLD
      }
    } else if (spout.phase === 'hold') {
      if (--spout.timer <= 0) spout.phase = 'sink'
    } else {
      p.y += SPOUT_SINK
      if (p.y >= p.baseY) {
        p.y = 1e9
        spout.deck = null
        if (this.riding === p) this.riding = null
        this.washLogAshore()
      }
    }
    spout.log.x = p.x + p.w / 2
    spout.log.y = Math.min(p.y, spout.surface) + 4
  }

  /** With free hands, X lifts the resting driftwood log within reach. */
  private liftLog(): boolean {
    const spout = this.waterspout
    if (!spout || spout.log.state !== 'rest') return false
    const hero = this.hero
    const log = spout.log
    if (
      Math.abs(log.x - hero.x) > 24 ||
      log.y < hero.y + 4 ||
      log.y > hero.y + TALL + 6
    )
      return false
    log.state = 'carried'
    this.carrying = true
    this.sound.play('pickup')
    return true
  }

  /**
   * The jet's EXHAUST, not the direction of travel, operates pneumatic valves.
   * Every valve in a space course must be opened before its common gate unlocks.
   * Raycast solid terrain so a switch cannot be activated through an asteroid wall.
   */
  private blowAirlockValves() {
    if (!this.stage.space || !this.valves.length) return
    const hero = this.hero
    const midY = hero.y + TALL / 2
    const aim = this.airAim
    let activated = false
    for (const valve of this.valves) {
      if (valve.open) continue
      const dx = valve.x - hero.x
      const dy = valve.y - 8 - midY
      const behind = -(dx * aim.x + dy * aim.y)
      const side = Math.abs(dx * aim.y - dy * aim.x)
      if (behind < 13 || behind > 96 || side > 13) continue
      let occluded = false
      for (let distance = 12; distance < behind - 8; distance += 8) {
        const col = Math.floor((hero.x - aim.x * distance) / TILE)
        const row = Math.floor((midY - aim.y * distance) / TILE)
        if (isWall(this.solidAt(col, row))) {
          occluded = true
          break
        }
      }
      if (occluded) continue
      valve.open = true
      activated = true
      this.score += 200
      this.sound.play('extra')
    }
    if (!activated) return
    this.airlockFlash = 70
    if (this.valves.every((valve) => valve.open)) {
      for (let index = 0; index < this.solid.length; index++) {
        if (this.solid[index] === SOLID_GATE) this.solid[index] = 0
      }
      this.airlockFlash = 120
      this.sound.play('level')
    }
  }

  /** Aim toward the desired travel direction; air is expelled behind the heroine. */
  private updateAirPropulsion(keys: InputFrame) {
    const hero = this.hero
    const dx = Number(keys.held.right) - Number(keys.held.left)
    const dy = Number(keys.held.down) - Number(keys.held.up)
    if (dx || dy) {
      const norm = exactHypot(dx, dy)
      this.airAim = { x: dx / norm, y: dy / norm }
      if (dx) this.facing = dx > 0 ? 1 : -1
    }
    if (this.airCooldown > 0) this.airCooldown--
    if (this.airPlume > 0) this.airPlume--
    if (this.airlockFlash > 0) this.airlockFlash--
    hero.vx *= AIR_JET_DRAG
    hero.vy *= AIR_JET_DRAG
    if (keys.held.a) {
      hero.vx *= 0.89
      hero.vy *= 0.89
    }
    if (
      (keys.held.x || keys.pressed.x) &&
      this.airCooldown === 0 &&
      this.airPressure >= AIR_PRESSURE_COST
    ) {
      this.airPressure = Math.max(0, this.airPressure - AIR_PRESSURE_COST)
      hero.vx += this.airAim.x * AIR_JET_IMPULSE
      hero.vy += this.airAim.y * AIR_JET_IMPULSE
      const speed = exactHypot(hero.vx, hero.vy)
      if (speed > AIR_JET_TOP_SPEED) {
        hero.vx *= AIR_JET_TOP_SPEED / speed
        hero.vy *= AIR_JET_TOP_SPEED / speed
      }
      this.airCooldown = AIR_JET_COOLDOWN
      this.airPlume = 7
      this.blowAirlockValves()
      this.sound.play('shoot')
    } else {
      // A tiny reserve compressor prevents soft locks when a builder omits canisters.
      this.airPressure = Math.min(
        AIR_PRESSURE_CAPACITY,
        this.airPressure + AIR_PRESSURE_RECOVERY,
      )
    }
    for (const well of this.gravityWells) {
      const xx = well.x - hero.x
      const yy = well.y - hero.y - TALL / 2
      const distance = exactHypot(xx, yy)
      if (distance < 18) {
        this.hurt(xx > 0 ? -1 : 1)
      } else if (distance < 140) {
        const pull = 0.09 * (1 - distance / 140)
        hero.vx += (xx / distance) * pull
        hero.vy += (yy / distance) * pull
      }
    }
  }

  private startBufferedJump() {
    // A jump from a rolling orchard cart keeps the cart's speed.
    if (this.riding?.kind === 'cart') this.hero.vx += this.riding.dx
    this.hero.vy = this.power === 'springstep' ? SPRING_JUMP : JUMP
    this.ground = false
    this.riding = null
    this.grace = 0
    this.jumpBuffer = 0
    this.landed = 0
    if (this.sound.playNotes) this.sound.playNotes(PLUMBER_JUMP_NOTES)
    else this.sound.play('blip')
  }

  /** The wharf cross-current shoves a pier rider or a swimmer back west. */
  private currentPush(): number {
    const col = Math.floor(this.hero.x / TILE)
    const current = this.pierCurrents.find(
      (room) => col >= room.from && col <= room.to,
    )
    if (!current) return 0
    const swimming = this.waterAt(this.hero.y + TALL - 2)
    return this.riding?.kind === 'pier' || swimming ? current.push : 0
  }

  /**
   * A switching current's white water still carries a mounted rider who
   * bobs clear of it for a moment, so its sweep can take her over a falls.
   */
  private switchSprayPush(): number {
    if (!this.mounted || this.ground) return 0
    const river = this.seaCurrentRiver(this.hero.x, this.hero.y + TALL / 2)
    return river?.flip ? this.livePush(river) : 0
  }

  /** The river whose rectangle holds the point (x, y), if any. */
  private seaCurrentRiver(x: number, y: number) {
    const col = Math.floor(x / TILE)
    const row = Math.floor(y / TILE)
    return this.seaCurrents.find(
      (river) =>
        col >= river.from &&
        col <= river.to &&
        row >= river.top &&
        row <= river.bottom,
    )
  }

  /** A river's push right now: a switching current follows the course clock. */
  private livePush(river: NonNullable<StageDef['currents']>[number]): number {
    const flip = river.flip
    if (!flip) return river.push
    return Math.floor(this.tick / flip.every) % 2 ? flip.push : river.push
  }

  /** The river current a swimmer's body is in at (x, y), in pixels per tick. */
  seaCurrentAt(x: number, y: number): number {
    const river = this.seaCurrentRiver(x, y)
    return river ? this.livePush(river) : 0
  }

  /**
   * Ticks until the switching current at (x, y) next changes direction, as
   * its flashing streaks show; Infinity where the water is steady.
   */
  seaCurrentSwitchIn(x: number, y: number): number {
    const flip = this.seaCurrentRiver(x, y)?.flip
    return flip ? flip.every - (this.tick % flip.every) : Infinity
  }

  /** A switching current's warning: a hiss when she is near as it turns. */
  private warnCurrentSwitch() {
    const col = this.hero.x / TILE
    const near = this.seaCurrents.find(
      (river) => river.flip && col >= river.from - 6 && col <= river.to + 6,
    )
    const flip = near?.flip
    if (flip && this.tick % flip.every === flip.every - (flip.warn ?? 50))
      this.sound.play('warn')
  }

  private openValveGate(x: number) {
    const reservoir = this.reservoir
    if (reservoir) {
      const gate = reservoir.gates[Math.floor(x / TILE)]
      if (gate === undefined) return
      for (let row = 0; row < this.stage.rows; row++)
        if (this.solidAt(gate, row) === SOLID_GATE) this.setSolid(gate, row, 0)
      return
    }
    for (let i = 0; i < this.solid.length; i++)
      if (this.solid[i] === SOLID_GATE) this.solid[i] = 0
  }

  private updateReservoir() {
    const reservoir = this.reservoir
    if (!reservoir || this.activePipeRoom) return
    if (this.reservoirTicks < 0) {
      if (this.hero.x < reservoir.from * TILE) return
      this.reservoirTicks = 0
      this.sound.play('warn')
    }
    const row = Math.max(
      reservoir.topRow,
      reservoir.startRow -
        Math.floor(this.reservoirTicks / reservoir.ticksPerRow),
    )
    for (let col = reservoir.from; col <= reservoir.to; col++)
      for (let r = row; r < this.stage.rows; r++)
        if (!this.solidAt(col, r)) this.setSolid(col, r, SOLID_WATER)
    this.reservoirTicks++
  }

  private waterAt(y: number): boolean {
    return (
      this.solidAt(Math.floor(this.hero.x / TILE), Math.floor(y / TILE)) ===
      SOLID_WATER
    )
  }

  /**
   * Scale plates (GEN2-WORLDS.md: Ballast Boots hold them down; Gurgle can be
   * parked on one while she goes on alone). Light feet do nothing. Sluice gates
   * lift while every plate is down and never drop onto the heroine.
   */
  private weighPlates() {
    if (!this.plates.length) return
    if (this.pilotSluice) {
      this.sluiceOpen = true
      return
    }
    const hero = this.hero
    const feet = hero.y + TALL
    const gurgle = this.gurgle
    let all = true
    let stagePlates = 0
    const locks = this.plateLocks.map(() => true)
    for (const plate of this.plates) {
      const was = plate.down
      plate.down =
        (this.ground &&
          this.power === 'ballast' &&
          Math.abs(hero.x - plate.x) < TILE * 0.75 &&
          Math.abs(feet - plate.y) < 4) ||
        (gurgle?.state === 'parked' &&
          Math.abs(gurgle.x - plate.x) < TILE * 0.75 &&
          Math.abs(gurgle.y - plate.y) < 4) ||
        this.plateCrated(plate) ||
        this.fruits.some(
          (fruit) =>
            fruit.state === 'resting' &&
            Math.abs(fruit.x - plate.x) < TILE * 0.75 &&
            Math.abs(fruit.y - plate.y) < 4,
        )
      if (plate.down && !was) this.sound.play('pickup')
      const lock = this.plateLockAt(Math.floor(plate.x / TILE))
      if (lock >= 0) {
        if (!plate.down) locks[lock] = false
        continue
      }
      stagePlates++
      if (!plate.down) all = false
    }
    if (all && stagePlates) {
      if (!this.sluiceOpen) this.sound.play('extra')
      this.sluiceOpen = true
    } else if (this.sluiceOpen && !this.overlapsSluice()) {
      this.sluiceOpen = false
    }
    locks.forEach((weighed, lock) => {
      const open = weighed || this.autopilot
      if (open && !this.plateLockOpen[lock]) {
        this.plateLockOpen[lock] = true
        this.sound.play('extra')
      } else if (
        !open &&
        this.plateLockOpen[lock] &&
        !this.overlapsSluice(lock)
      )
        this.plateLockOpen[lock] = false
    })
  }

  /**
   * A crate set down on the plate's cell (a Pocket Lift throw, or one placed
   * there) weighs it like any carried load (GEN2-WORLDS.md 3-2: scale plates
   * need carried weight or Gurgle). Lifting the crate off releases the plate.
   */
  private plateCrated(plate: { x: number; y: number }): boolean {
    const col = Math.floor(plate.x / TILE)
    const row = Math.floor((plate.y - 1) / TILE)
    return this.solidAt(col, row) === SOLID_CRATE
  }

  private overlapsSluice(lock = -1): boolean {
    const hero = this.hero
    const left = Math.floor((hero.x - HALF) / TILE)
    const right = Math.floor((hero.x + HALF - 1) / TILE)
    const top = Math.floor(hero.y / TILE)
    const bottom = Math.floor((hero.y + TALL - 1) / TILE)
    for (let row = top; row <= bottom; row++)
      for (let col = left; col <= right; col++)
        if (
          col >= 0 &&
          col < this.stage.cols &&
          row >= 0 &&
          row < this.stage.rows &&
          this.solid[row * this.stage.cols + col] === SOLID_SLUICE &&
          !this.echoGateAt(col) &&
          this.plateLockAt(col) === lock
        )
          return true
    return false
  }

  /** Whether her body overlaps the tile at (col, row). */
  private heroOverlapsCell(col: number, row: number): boolean {
    const hero = this.hero
    return (
      hero.x + HALF > col * TILE &&
      hero.x - HALF < (col + 1) * TILE &&
      hero.y + TALL > row * TILE &&
      hero.y < (row + 1) * TILE
    )
  }

  private get mounted(): boolean {
    return this.gurgle?.state === 'mounted'
  }

  private updateGurgle(keys: InputFrame): boolean {
    const gurgle = this.gurgle
    if (!gurgle) return false
    const feet = this.hero.y + TALL
    const nearby =
      Math.abs(gurgle.x - this.hero.x) < 24 && Math.abs(gurgle.y - feet) < 20
    if (gurgle.state === 'puddle') {
      gurgle.timer--
      gurgle.recovery = nearby && this.ground ? gurgle.recovery + 1 : 0
      if (gurgle.recovery >= 60) {
        gurgle.state = 'mounted'
        gurgle.water = false
        gurgle.hopped = false
        this.sound.play('extra')
      } else if (gurgle.timer <= 0) {
        gurgle.state = 'parked'
        gurgle.strayed = true
        gurgle.x = this.checkpoint.x
        gurgle.y = this.checkpoint.y + TALL
      }
      return false
    }
    if (!this.ground || !keys.pressed.x || !keys.held.down) return false
    if (this.mounted) {
      if (this.waterAt(feet + 2)) return false
      if (this.heldRoller) {
        this.sound.play('warn')
        return true
      }
      gurgle.state = 'parked'
      gurgle.x = this.hero.x
      gurgle.y = feet
    } else {
      if (!nearby || this.carrying || this.heldRoller) return false
      gurgle.state = 'mounted'
      gurgle.hopped = false
      gurgle.strayed = false
      if (this.rainBarrel && !this.rainBarrel.hatched) {
        this.rainBarrel.hatched = true
        this.sound.play('extra')
        return true
      }
    }
    this.sound.play('pickup')
    return true
  }

  private get gurgleSurface(): number | null {
    // A floating deck supports Gurgle even when its wake touches his feet.
    // Do not switch to swimming until he actually leaves the deck.
    if (!this.mounted || this.riding) return null
    const col = Math.floor(this.hero.x / TILE)
    const feet = this.hero.y + TALL
    let row = Math.floor((feet + 2) / TILE)
    if (this.solidAt(col, row) !== SOLID_WATER) {
      row = Math.floor((feet - 6) / TILE)
      if (this.solidAt(col, row) !== SOLID_WATER) return null
    }
    while (row > 0 && this.solidAt(col, row - 1) === SOLID_WATER) row--
    return row * TILE
  }

  private get swimming(): boolean {
    return (
      !this.weightless &&
      (this.gurgleSurface !== null ||
        ((this.power === 'tidecoat' || this.inSiphonStalls) &&
          this.waterAt(this.hero.y + TALL - 6)))
    )
  }

  /** The water any heroine swims in: Siphon Stalls' column, or Well Fills'. */
  private get inSiphonStalls(): boolean {
    const column = this.wildwaterActive
      ? (this.wildwater?.siphonStalls ?? this.wildwater?.wellFills)
      : undefined
    if (!column) return false
    const col = Math.floor(this.hero.x / TILE)
    return col >= column.from && col <= column.to
  }

  private swim(keys: InputFrame, move: number) {
    const hero = this.hero
    const up = keys.held.a || keys.held.up
    const down = keys.held.down
    const surface = !this.waterAt(hero.y + 2)
    const mount = this.mounted ? this.gurgle! : null
    const waterline = this.gurgleSurface
    const launch =
      mount &&
      waterline !== null &&
      Math.abs(hero.y + TALL - waterline) <= 3 &&
      (keys.pressed.a || keys.pressed.up)
    const target =
      mount && waterline !== null
        ? launch
          ? -6.5
          : Math.max(-4, Math.min(3, waterline - hero.y - TALL))
        : up && !down
          ? surface
            ? -6.5
            : -2.8
          : down && !up
            ? 2
            : -0.55
    if (mount) {
      mount.water = true
      mount.hopped = false
      this.tideKick = 0
    }
    if (!mount && keys.pressed.b && !surface && !this.tideKickCooldown) {
      const direction = move || this.facing
      hero.vx = direction * TIDE_KICK_SPEED
      this.tideKick = TIDE_KICK_TICKS
      this.tideKickCooldown = TIDE_KICK_COOLDOWN
      this.sound.play('blip')
    }
    if (this.tideKick && move && move * hero.vx < 0) this.tideKick = 0
    if (this.tideKick) this.tideKick--
    else hero.vx += (move * (mount ? 3.2 : 2.8) - hero.vx) * 0.25
    hero.vy =
      mount || (surface && up && !down)
        ? target
        : hero.vy + (target - hero.vy) * 0.3
    if (move) this.facing = move > 0 ? 1 : -1
    this.ground = false
    this.riding = null
    this.climbing = false
    this.grace = 0
    this.jumpBuffer = 0
    this.jumpHeld = !!up
    this.running = false
    this.specialTimer = 0
    this.floating = false
    this.airSpecial = false
    if (this.heroMoveX(hero.vx)) {
      hero.vx = 0
      this.tideKick = 0
    }
    const drift = this.seaCurrentAt(hero.x, hero.y + TALL / 2)
    if (drift) this.heroMoveX(drift)
    const hit = this.heroMoveY(hero.vy)
    if (hit) {
      hero.vy = 0
      this.ground = hit === 'land'
    }
  }

  private get upsideParlour(): boolean {
    return (
      this.wildwaterActive &&
      (this.wildwater?.ceilingLoop === true ||
        this.wildwater?.hullRoll === true ||
        !!this.wildwater?.throughPool)
    )
  }

  private updateCeilingLoop(keys: InputFrame) {
    const hero = this.hero
    const move = Number(keys.held.right) - Number(keys.held.left)
    const top = keys.held.b ? RUN_FAST : RUN
    if (move) {
      const accel = hero.vx * move < -0.1 ? 0.72 : keys.held.b ? 0.6 : 0.44
      hero.vx = Math.max(-top, Math.min(top, hero.vx + move * accel))
      this.facing = move > 0 ? 1 : -1
    } else hero.vx *= this.ground ? 0.77 : 0.96
    if (Math.abs(hero.vx) < 0.05) hero.vx = 0
    if (this.ground) {
      this.grace = 7
      this.stride += Math.abs(hero.vx) * 0.17
    } else if (this.grace) this.grace--
    if (keys.pressed.a || keys.pressed.up) this.jumpBuffer = 7
    else if (this.jumpBuffer) this.jumpBuffer--
    if (this.jumpBuffer && this.grace) {
      hero.vy = -(this.power === 'springstep' ? SPRING_JUMP : JUMP)
      this.ground = false
      this.grace = 0
      this.jumpBuffer = 0
      playPlumberCue(this.sound, 'spring')
    }
    if (!keys.held.a && !keys.held.up && hero.vy > 3.4) hero.vy = 3.4
    if (this.moveX(hero, HALF, TALL, hero.vx)) hero.vx = 0
    hero.vy = Math.max(-9, hero.vy - GRAVITY * this.heroGravity)
    this.ground = false
    const hit = this.moveY(hero, HALF, TALL, hero.vy)
    if (hit) {
      hero.vy = 0
      this.ground = hit === 'bump'
    }
    if (this.wildwater?.ceilingLoop) {
      this.trackHushFlips()
      if (this.ground && keys.pressed.down) this.tryHushDoor()
    }
    this.collectWildPearl()
    this.passThroughPool()
    this.camera = this.cameraTarget()
    this.cameraY = this.cameraTargetY()
  }

  private updatePlay(keys: InputFrame) {
    if (this.greenhouseTurn) {
      // The room turns around her; she hangs on until it settles.
      if (--this.greenhouseTurn.ticks <= 0) this.greenhouseTurn = null
      return
    }
    if (this.upsideParlour) return this.updateCeilingLoop(keys)
    if (this.ceilingWalking) return this.updateCeilingWalk(keys)
    if (this.honeyRun) {
      this.updateHoneyRound()
      if (this.mode !== 'play') return
    }
    if (this.kiteRun) {
      this.updateKiteRound(keys)
      if (this.mode !== 'play') return
    }
    this.updateRingWave()
    this.growCrystals()
    this.updatePlatforms()
    this.updateSpillwayFlow()
    this.fillCloudwell()
    if (this.paradeInterior) return this.updateParadeInterior(keys)
    if (this.seaCurrents.length) this.warnCurrentSwitch()
    this.updateLowTide()
    this.updateReservoir()
    if (this.lensStairUntil && this.tick >= this.lensStairUntil)
      this.clearLensStair()
    this.updateHarvestWind()
    if (this.immune) this.immune--
    this.hurtAge =
      this.hurtAge >= 0 && this.hurtAge < 60 ? this.hurtAge + 1 : -1
    if (this.cooldown) this.cooldown--
    if (this.swing) this.swing--
    if (this.specialCooldown) this.specialCooldown--
    const hero = this.hero
    if (this.riding) {
      // The comet carries her under its beams at her ducking height.
      if (this.riding.comet) this.heroMoveX(this.riding.dx)
      else this.moveX(hero, HALF, TALL, this.riding.dx)
      hero.y += this.riding.dy
    }
    const usedMount = this.updateGurgle(keys)
    this.weighPlates()
    this.updateEchoGates()
    const runner = this.runnerOn
    const move = this.weightless
      ? 0
      : runner
        ? 1
        : Number(keys.held.right) - Number(keys.held.left)
    const swimming = this.swimming
    if (this.tideKickCooldown) this.tideKickCooldown--
    if (!swimming) this.tideKick = 0
    const zipped = !swimming && this.updateZipline(keys)
    const climbed = zipped || (!swimming && this.updateClimb(keys, move))
    if (this.weightless || climbed || swimming) {
      this.duckHeld = false
      this.ducking = false
    } else this.updateDuck(keys, move)
    this.running =
      !this.weightless && (runner || (keys.held.b === true && move !== 0))
    const top = runner ? this.runSpeed : this.running ? RUN_FAST : RUN
    // Her feet before this frame's fall (or climb); foes use it for stomps.
    let prevBottom = this.climbPrevBottom
    const skidAge = this.skidAge
    this.skidAge = -1
    if (swimming) {
      prevBottom = hero.y + TALL
      this.swim(keys, move)
    } else if (!climbed) {
      // Ballast Boots grip ice like ordinary ground.
      const onIce =
        this.power !== 'ballast' &&
        ((this.ground &&
          this.solidAt(
            Math.floor(hero.x / TILE),
            Math.floor((hero.y + TALL + 2) / TILE),
          ) === SOLID_ICE) ||
          (this.ground &&
            this.solidAt(
              Math.floor(hero.x / TILE),
              Math.floor((hero.y + TALL + 2) / TILE),
            ) === SOLID_FRAGILE_ICE))
      if (this.weightless) this.updateAirPropulsion(keys)
      else if (runner) hero.vx += (top - hero.vx) * 0.25
      // A crouch keeps a run's momentum as a slide, then crawls.
      else if (this.ducking && this.ground) {
        if (Math.abs(hero.vx) > CRAWL) hero.vx *= 0.95
        else hero.vx = move * CRAWL
      } else if (move) {
        // A grounded reversal brakes before it turns; Pip's atlas shows it as a skid.
        if (this.ground && hero.vx * move < -0.4) this.skidAge = skidAge + 1
        let next =
          hero.vx +
          move *
            (onIce
              ? this.running
                ? 0.22
                : 0.15
              : hero.vx * move < -0.1
                ? 0.72
                : this.running
                  ? 0.6
                  : 0.44)
        if (Math.abs(next) > top)
          next = Math.sign(next) * Math.max(top, Math.abs(hero.vx) * 0.94)
        hero.vx = next
      } else {
        const gliding =
          !this.ground && hero.vy > 0 && (keys.held.a || keys.held.up)
        const drag =
          gliding &&
          (this.power === 'sailwing' || this.finsOpen) &&
          this.innSailCatches()
            ? SAIL_DRAG
            : gliding && this.power === 'springstep'
              ? 0.985
              : 0.96
        hero.vx *= onIce ? 0.965 : this.ground ? 0.77 : drag
      }
      if (Math.abs(hero.vx) < 0.05) hero.vx = 0
      if (move && !this.specialTimer) this.facing = move > 0 ? 1 : -1
      if (!this.weightless && keys.pressed.y && this.trialBest === null)
        this.useSpecial()
      if (!this.weightless) this.driveSpecial(keys)
      if (this.ground) this.stride += Math.abs(hero.vx) * 0.17
      const juice = this.inJuice()
      if (juice) hero.vx = Math.max(-JUICE_WALK, Math.min(JUICE_WALK, hero.vx))
      const current =
        this.paintUnderHero() !== null ? this.wildwater!.paintRuns!.flow : 0
      const blocked = this.heroMoveX(hero.vx + current)
      if (blocked) hero.vx = 0
      if (blocked && move) this.bigTopSmash(move > 0 ? 1 : -1)
      // Juice Flood: pressing into a wall while wading in juice clings to it.
      this.clinging = juice && !this.ground && move !== 0 && blocked
      // Charged: pressing into an iron wall walks her up it.
      this.wallWalking = this.charged && move !== 0 && blocked
      const push =
        this.heroWindAt(hero.x, this.tick) +
        this.beltUnder(hero) +
        this.currentPush() +
        this.switchSprayPush() +
        this.innDraughtPush() +
        this.sourcePush()
      if (push) this.heroMoveX(push)
      if (runner && blocked && !this.specialTimer) {
        if (++this.pinned > PINNED) {
          this.pinned = 0
          this.sound.play('warn')
          return this.die()
        }
      } else this.pinned = 0
      if (this.ground) this.grace = 7
      else if (this.grace) this.grace--
      if (this.clinging) this.grace = 7
      const jumpDown = !this.weightless && (keys.pressed.a || keys.pressed.up)
      this.jumpHeld = !this.weightless && (keys.held.a || keys.held.up)
      if (this.mounted && this.ground) this.gurgle!.hopped = false
      if (
        jumpDown &&
        this.mounted &&
        !this.grace &&
        !this.ground &&
        this.gurgle!.water &&
        !this.gurgle!.hopped
      ) {
        this.gurgle!.water = false
        this.gurgle!.hopped = true
        hero.vy = -6.5
        this.jumpBuffer = 0
        this.sound.play('shoot')
      } else if (jumpDown && this.pumpBellows()) this.jumpBuffer = 0
      else if (jumpDown) this.jumpBuffer = 7
      else if (this.jumpBuffer) this.jumpBuffer--
      if (this.jumpBuffer && this.grace) this.startBufferedJump()
      if (hero.vy >= 0) this.sprung = false
      if (!this.weightless && !this.jumpHeld && !this.sprung && hero.vy < -3.4)
        hero.vy = -3.4
      const floating =
        this.power === 'springstep' && this.jumpHeld && hero.vy > 0
      const sailing =
        (this.power === 'sailwing' || this.finsOpen) &&
        this.jumpHeld &&
        hero.vy > 0 &&
        !(this.specialKind === 'pound' && this.specialTimer) &&
        this.innSailCatches()
      const draught = sailing && this.innWindows.length > 0
      if (!this.weightless)
        hero.vy = Math.min(
          sailing ? (draught ? INN_DRAUGHT_SINK : SAIL_FALL) : floating ? 4 : 9,
          hero.vy +
            GRAVITY *
              this.heroGravity *
              this.moonGravity *
              (floating || sailing ? FLOAT : 1) *
              (this.bigTopGravity ? BIG_TOP_GRAVITY : 1),
        )
      if (this.clinging) hero.vy = Math.min(hero.vy, JUICE_SLIDE)
      if (this.wallWalking) hero.vy = -CHARGED_CLIMB
      this.updraftLift()
      this.updateBellows()
      const cider = this.ciderUnderHero()
      if (cider !== null) {
        const sink = hero.y + TALL - cider - CIDER_FLOAT
        if (jumpDown && Math.abs(sink) <= CIDER_BAND) {
          hero.vy = CIDER_LAUNCH
          this.sprung = true
          this.jumpBuffer = 0
          playPlumberCue(this.sound, 'spring')
        } else {
          if (sink > 0)
            hero.vy = Math.max(-CIDER_RISE, hero.vy * CIDER_DRAG - CIDER_BUOY)
          if (!move) hero.vx *= CIDER_DRAG
        }
      }
      const paint = this.paintUnderHero()
      if (paint !== null) {
        const sink = hero.y + TALL - paint - PAINT_FLOAT
        if (jumpDown && Math.abs(sink) <= CIDER_BAND) {
          hero.vy = JUMP
          this.jumpBuffer = 0
        } else if (sink > 0)
          hero.vy = Math.max(-CIDER_RISE, hero.vy * CIDER_DRAG - CIDER_BUOY)
      }
      if (this.onEscalator()) {
        hero.vy = Math.min(hero.vy, -ESCALATOR_RISE)
        // The current holds an idle rider; steering still carries her out.
        if (!move) hero.vx *= ESCALATOR_DRAG
      }
      prevBottom = hero.y + TALL
      const wasGround = this.ground
      const landingSpeed = hero.vy
      this.ground = false
      this.riding = null
      const hit = this.heroMoveY(hero.vy)
      if (hit === 'land') {
        hero.vy = 0
        this.ground = true
      } else if (
        hit === 'bump' &&
        this.charged &&
        (this.wallWalking || this.jumpHeld)
      ) {
        // Charged: her head meets the iron and she sticks to the ceiling.
        hero.vy = 0
        this.wallWalking = false
        this.ceilingWalking = true
      } else if (hit === 'bump') hero.vy = 0.5
      if (hero.vy >= 0) {
        for (const p of this.platforms) {
          if (prevBottom > p.y - p.dy + 0.6) continue
          if (
            hero.y + TALL < p.y ||
            hero.x + HALF < p.x ||
            hero.x - HALF > p.x + p.w
          )
            continue
          hero.y = p.y - TALL
          if (this.isBloom(p)) {
            hero.vy = SPRING
            this.sprung = true
            this.jumpBuffer = 0
            playPlumberCue(this.sound, 'spring')
          } else {
            hero.vy = 0
            this.ground = true
            this.riding = p
            if (p.kind === 'frozen' && !wasGround) this.clockStopLandings++
          }
          break
        }
      }
      if (this.ground && !wasGround) {
        if (landingSpeed > 2.4 && !this.jumpBuffer) {
          if (this.sound.playNotes) this.sound.playNotes(PLUMBER_LAND_NOTES)
          else this.sound.play('pop')
        }
        this.landed = 6
        if (this.duckHeld) this.ducking = true
        this.airSpecial = false
        if (this.specialKind === 'pound' && this.specialTimer) this.poundLands()
        else if (
          this.power === 'ballast' &&
          (this.duckHeld || this.bigTopGravity) &&
          landingSpeed >= BALLAST_SLAM
        )
          this.ballastLands()
        if (this.power === 'ballast' && landingSpeed >= BALLAST_SLAM) {
          this.breakCrystalFloor()
          this.ringStriker()
          this.seesawLanding(hero.x, hero.y + TALL)
          // Echo Sluice: a Ballast Boots landing is a noise.
          this.makeNoise(hero.x, hero.y + TALL, true)
        }
        this.leaveRingWave()
        this.plantCrystal()
      } else if (this.landed) this.landed--
      if (this.ground) this.rebounding = false
      this.updateSprings(prevBottom)
      this.updateFruitMoons(prevBottom)
      if (this.ground && !wasGround && this.jumpBuffer) this.startBufferedJump()
    }
    if (this.weightless) {
      // A vacuum stage still has a playable hull. No endless off-screen drift.
      if (hero.x < HALF) {
        hero.x = HALF
        hero.vx = 0
      } else if (hero.x > this.stage.cols * TILE - HALF) {
        hero.x = this.stage.cols * TILE - HALF
        hero.vx = 0
      }
      if (hero.y < 0) {
        hero.y = 0
        hero.vy = 0
      } else if (hero.y > this.stage.rows * TILE - TALL) {
        hero.y = this.stage.rows * TILE - TALL
        hero.vy = 0
      }
    }
    this.crackIce()
    this.trackMirrorTurns(keys)
    this.trackHushFlips()
    this.driftCiderHaunts()
    this.updateInnWindows()
    this.updateHumHall()
    if (keys.pressed.down && this.ground && !climbed) {
      this.tryDoor()
      if (this.mode !== 'play' || this.paradeInterior) return
    }
    const usedTap =
      keys.pressed.x &&
      (this.cueTeo() ||
        this.turnWildTap() ||
        this.slideTeaScreen() ||
        this.openInnWindow() ||
        this.lockAssemblyCrate() ||
        this.turnLockValve() ||
        this.turnTideLock())
    this.drainValveLock()
    if (this.runTideClock()) return
    if (
      !usedMount &&
      !usedTap &&
      !this.clockStopped &&
      !this.weightless &&
      keys.pressed.x &&
      !this.cooldown
    )
      this.useTool(keys.held.down)
    this.collectWildPearl()
    this.passEye()
    this.collectTokens()
    this.collectPickups()
    this.updateOrchard()
    this.updateKeys()
    this.updateFruits()
    this.updatePresses()
    if (this.mode !== 'play') return
    this.updateRootcellar()
    this.revealBypassValve()
    this.collectAirCanisters()
    if (!this.clockStopped) this.updateFoes(prevBottom)
    this.updateRopeway()
    if (this.mode !== 'play') return
    this.updateLightningRods()
    if (this.mode !== 'play') return
    this.updateEchoBells()
    if (this.mode !== 'play') return
    if (!this.clockStopped) this.updateWinterHazards(prevBottom)
    if (this.stage.space) this.updateSpaceHazards()
    if (!this.clockStopped) {
      this.updateVents()
      this.updateCargo()
      this.updateSoot()
      this.updateGusts()
      this.updateThrown()
    }
    this.updatePrismLocks()
    this.updateFortTide()
    if (this.updateBulwarkShaft()) return
    if (this.echoWardenDef) this.recordEchoActions(keys)
    if (this.boss && !this.clockStopped) this.updateBoss(prevBottom)
    this.updateBosunDrain()
    this.updateCaptainArena()
    this.updateBaronArena()
    this.updateCheckpoints()
    if (this.updateSootTide()) return
    this.updateLaundryDragon()
    if (this.fireflies.length) this.leadFireflies()
    if (hero.y > this.stage.rows * TILE + 40) return this.die()
    if (
      this.waterAt(hero.y + TALL - 6) &&
      this.power !== 'tidecoat' &&
      !this.mounted &&
      !this.inSiphonStalls
    ) {
      this.sound.play('pop')
      return this.die()
    }
    if (this.endless) {
      this.distance = Math.max(
        this.distance,
        this.zoneStart + Math.floor(hero.x / TILE),
      )
      if (this.distance >= PLUMBER_ENDLESS_GOAL) this.feat('endless-500')
      if (hero.x > (this.stage.cols - ENDLESS_PAD / 2) * TILE)
        return this.nextZone()
    }
    if (
      !this.autopilot &&
      this.secretGoal &&
      this.stormPanelOpen &&
      this.secretExitShown &&
      keys.pressed.down &&
      this.ground &&
      Math.abs(this.secretGoal.x - hero.x) < 12 &&
      Math.abs(hero.y + TALL - this.secretGoal.y) < 4
    ) {
      if (!this.secretWheelRequired || this.heldKey?.wheel) {
        if (this.secretWheelRequired && this.heldKey) {
          this.heldKey.state = 'used'
          this.heldKey = null
        }
        return this.stageClear('secret')
      }
      this.sound.play('blip')
    }
    if (
      this.goal &&
      (this.stage.code !== LAUNDRY_LINE_LEAP.code ||
        this.laundryTestDodges >= 3) &&
      !this.mirrorHall &&
      Math.abs(this.goal.x - hero.x) < 16 &&
      hero.y + TALL > this.goal.y - 48 &&
      (!this.stage.space ||
        Math.abs(hero.y + TALL / 2 - (this.goal.y - 24)) < 36)
    )
      return this.stageClear()
    if (
      this.stage.gate !== null &&
      !this.locked &&
      !this.heartFreed &&
      (this.midArenaEnd === null ||
        (!this.activePipeRoom && hero.x < this.midArenaEnd * TILE))
    ) {
      const gateX = (this.stage.gate + 1) * TILE + HALF
      if (hero.x > gateX + TILE) {
        if (
          this.assemblyFoes ||
          this.tiltRoller ||
          this.midArenaEnd !== null ||
          this.clockStopped
        )
          this.stopWildwater()
        this.locked = true
        for (let row = 1; row < this.arenaFloor; row++)
          this.setSolid(this.stage.gate, row, SOLID_BLOCK)
        // The arena is the boss's: strays that rolled or wandered in are cleared,
        // dropping any lantern step or stolen tokens they held.
        for (const foe of this.foes)
          if (foe.x > gateX) {
            this.release(foe)
            foe.state = 'gone'
          }
        if (this.boss) {
          this.boss.state = 'walk'
          this.updateCaptainArena()
          this.taunt(this.boss.taunts.enter)
        }
        this.sound.play('extra')
      }
    }
    if (this.mode !== 'play') return
    this.updateAutoScroll()
    if (this.mode !== 'play') return
    const desiredLead =
      this.locked ||
      this.stillCamera ||
      this.activePipeRoom ||
      this.scrollRail !== null
        ? 0
        : Math.max(-42, Math.min(42, hero.vx * 10))
    this.cameraLead += (desiredLead - this.cameraLead) * 0.12
    if (Math.abs(this.cameraLead) < 0.05) this.cameraLead = 0
    const target = this.cameraTarget()
    if (this.scrollRail !== null) this.camera = this.scrollRail
    else this.camera += (target - this.camera) * 0.2
    this.cameraY += (this.cameraTargetY() - this.cameraY) * 0.14
  }

  /** A closing canopy warns of a dive at a fixed, dodgeable location. */
  private updateLaundryDragon() {
    const chase = LAUNDRY_DRAGON
    this.dropLaundryGear()
    const col = this.hero.x / TILE
    if (this.stage.code !== LAUNDRY_LINE_LEAP.code || this.activePipeRoom) {
      this.laundryDive = null
      return
    }
    const test = LAUNDRY.testLine
    const onLine =
      this.ground &&
      col >= test.from + 0.5 &&
      col <= test.to + 0.5 &&
      Math.abs(this.hero.y + TALL - test.row * TILE) < 2
    const testing = onLine && this.laundryTestDodges < 3
    if (testing !== this.laundryTesting) {
      this.laundryDive = null
      this.laundryRest = 0
      if (!testing && this.laundryTestDodges < 3) this.laundryTestDodges = 0
      this.laundryTesting = testing
    }
    if (!testing && (col < chase.from || col >= chase.to)) {
      this.laundryDive = null
      return
    }
    if (this.laundryRest > 0) {
      this.laundryRest--
      return
    }
    if (!this.laundryDive) {
      this.laundryDive = { x: this.hero.x, ticks: chase.tell + chase.dive }
      this.sound.play('warn')
      return
    }
    const strike = this.laundryDive
    strike.ticks--
    if (strike.ticks === chase.dive) this.sound.play('shoot')
    if (strike.ticks > 0) return
    this.laundryDives++
    this.cutLaundryGearLine(strike.x)
    if (Math.abs(this.hero.x - strike.x) < chase.radius) {
      if (testing) this.laundryTestDodges = 0
      this.hurt(this.hero.x < strike.x ? -1 : 1)
    } else {
      this.laundryDodges++
      if (testing) this.laundryTestDodges++
      this.sound.play('blip')
    }
    this.laundryDive = null
    this.laundryRest = chase.rest
  }

  /** A dive struck anywhere under the Gear line cuts it loose. */
  private cutLaundryGearLine(x: number) {
    const gear = this.gear
    const line = LAUNDRY.gearLine
    if (!gear?.hanging) return
    if (x < line.from * TILE || x >= (line.to + 1) * TILE) return
    delete gear.hanging
    gear.drop = 0
    this.laundryLineCut = true
    playPlumberCue(this.sound, 'portal')
  }

  /** The cut Gear falls to the last roof, where she can catch or collect it. */
  private dropLaundryGear() {
    const gear = this.gear
    if (!gear || gear.drop === undefined || gear.drop === null) return
    gear.drop = Math.min(gear.drop + GRAVITY, 9)
    gear.y += gear.drop
    const rest = LAUNDRY.row * TILE - 8
    if (gear.y >= rest) {
      gear.y = rest
      gear.drop = null
    }
  }

  private renderLaundryLines(g: CanvasRenderingContext2D) {
    if (this.customLevel || this.endless || this.highContrast) return
    const art = laundryArt(this.stage.code)
    if (!art) return
    const sprite = keyedSprite(art.line)
    if (!sprite) return
    for (const { x, y, w, h } of laundryLineSlots(!!this.activePipeRoom)) {
      if (x + w < this.camera || x > this.camera + W) continue
      g.drawImage(sprite.canvas, x, y, w, h)
    }
  }

  private renderLaundryGearLine(g: CanvasRenderingContext2D) {
    if (this.stage.code !== LAUNDRY_LINE_LEAP.code) return
    const line = LAUNDRY.gearLine
    const y = line.row * TILE + 6
    const left = line.from * TILE
    const right = (line.to + 1) * TILE + 6
    g.save()
    g.strokeStyle = '#e8dcc4'
    g.lineWidth = 1.5
    g.fillStyle = '#6b4a35'
    g.fillRect(left - 3, y - 4, 4, 10)
    g.fillRect(right - 1, y - 4, 4, 10)
    g.beginPath()
    if (this.laundryLineCut || this.gears.has(this.stage.code)) {
      // The two cut ends hang from their posts.
      g.moveTo(left, y)
      g.lineTo(left + 4, y + 22)
      g.moveTo(right, y)
      g.lineTo(right - 4, y + 22)
    } else {
      g.moveTo(left, y)
      g.quadraticCurveTo((left + right) / 2, y + 10, right, y)
      const gear = this.gear
      if (gear?.hanging) {
        g.moveTo(gear.x, y + 1)
        g.lineTo(gear.x, gear.y - 6)
      }
    }
    g.stroke()
    g.restore()
  }

  private renderLaundryDragon(g: CanvasRenderingContext2D) {
    this.renderLaundryGearLine(g)
    if (this.stage.code === LAUNDRY_LINE_LEAP.code) {
      const line = LAUNDRY.testLine
      const x = Math.max(line.from * TILE + 64, this.camera + 95)
      if (x < (line.to + 1) * TILE && this.hero.x > (line.from - 8) * TILE) {
        this.text(
          g,
          this.laundryTestDodges >= 3
            ? 'LINE CLEAR · EXIT OPEN'
            : `DODGE ON THE LINE · ${this.laundryTestDodges}/3`,
          x,
          line.row * TILE - 48,
          10,
          '#fff0bb',
        )
      }
    }
    const strike = this.laundryDive
    if (!strike) return
    const chase = LAUNDRY_DRAGON
    const diving = strike.ticks <= chase.dive
    const y =
      this.cameraY +
      (diving ? 35 + (1 - strike.ticks / chase.dive) * (H - 60) : 48)
    g.save()
    g.fillStyle = diving ? '#eac07a' : '#382847'
    g.globalAlpha = 0.72
    g.fillRect(strike.x - chase.radius, this.cameraY, chase.radius * 2, H)
    g.globalAlpha = 1
    g.translate(strike.x, y)
    const spread = diving
      ? 8
      : Math.max(8, (35 * (strike.ticks - chase.dive)) / chase.tell)
    g.fillStyle = '#251d32'
    g.beginPath()
    g.moveTo(0, -20)
    g.quadraticCurveTo(-spread, -16, -spread, 6)
    g.lineTo(0, -2)
    g.lineTo(spread, 6)
    g.quadraticCurveTo(spread, -16, 0, -20)
    g.fill()
    g.fillRect(-5, -4, 10, 20)
    this.text(g, diving ? 'DIVE!' : 'CANOPY CLOSING', 0, -28, 10, '#fff0bb')
    g.restore()
  }

  private updateAutoScroll() {
    const rail = this.autoScroll
    if (!rail || this.scrollFinished || this.locked || this.activePipeRoom)
      return
    if (this.paradeReversing) {
      const end = Math.max(0, rail.from * TILE - W / 2)
      this.scrollRail = Math.max(
        end,
        (this.scrollRail ?? this.camera) - rail.speed,
      )
      const distance = this.scrollRail + W - this.hero.x
      if (distance < 72 && !this.scrollWarned) {
        this.scrollWarned = true
        this.sound.play('warn')
      } else if (distance > 96) this.scrollWarned = false
      if (distance + HALF < 0) return this.die()
      if (this.scrollRail <= end && this.hero.x <= rail.from * TILE) {
        this.camera = this.scrollRail
        this.scrollRail = null
        this.scrollFinished = true
      }
      return
    }
    if (this.scrollRail === null) {
      if (this.hero.x >= rail.to * TILE) {
        this.scrollFinished = true
        return
      }
      if (this.hero.x < rail.from * TILE) return
      this.scrollRail = Math.max(0, this.hero.x - W / 2)
      this.cameraLead = 0
      this.sound.play('warn')
    }
    const end = Math.max(
      0,
      Math.min(this.stage.cols * TILE - W, rail.to * TILE - W / 2),
    )
    this.scrollRail = Math.min(end, this.scrollRail + rail.speed)
    const distance = this.hero.x - this.scrollRail
    if (distance < 72 && !this.scrollWarned) {
      this.scrollWarned = true
      this.sound.play('warn')
    } else if (distance > 96) this.scrollWarned = false
    if (distance + HALF < 0) return this.die()
    if (this.scrollRail >= end && this.hero.x >= rail.to * TILE) {
      this.camera = this.scrollRail
      this.scrollRail = null
      this.scrollFinished = true
    }
  }

  /** In an Endless run she runs on her own (the campaign moves freely). */
  get runnerOn(): boolean {
    return this.endless && !this.locked
  }

  get runSpeed(): number {
    if (this.endless) return Math.min(ENDLESS_TOP, 2.9 + 0.12 * this.zone)
    return RUNNER_SPEED[Math.min(RUNNER_SPEED.length, this.world) - 1] ?? 3
  }

  /** The top of her hitbox: lower while she slides. */
  get heroTop(): number {
    return this.hero.y + (this.ducking ? DUCK : 0)
  }

  /**
   * Duck: slide on the ground (staying down under a low ceiling), drop fast in
   * the air. In Endless that is B; in the campaign it is Down, or B with no
   * direction held (B with a direction runs). Under a low ceiling she stays
   * crouched even off the ground, so a jump or a hit there never stands her up
   * inside the tile above.
   */
  private updateDuck(keys: InputFrame, move: number) {
    const hero = this.hero
    const down = keys.held.down === true
    const want = this.runnerOn
      ? keys.held.b === true
      : down || (keys.held.b === true && !move)
    this.duckHeld = want
    if (!this.ground) {
      if (this.headroom()) this.ducking = false
      const drop = this.runnerOn ? keys.held.b === true : down
      if (drop && hero.vy > -2) hero.vy = Math.max(hero.vy, 6)
      return
    }
    if (want) this.ducking = true
    else if (this.ducking && this.headroom()) this.ducking = false
  }

  /** Room to stand up: nothing solid where her head would go. */
  private headroom(): boolean {
    const hero = this.hero
    const row = Math.floor((hero.y + 1) / TILE)
    for (
      let col = Math.floor((hero.x - HALF + 1) / TILE);
      col <= Math.floor((hero.x + HALF - 1) / TILE);
      col++
    )
      if (isWall(this.solidAt(col, row))) return false
    return true
  }

  /** Move the heroine with her current hitbox (shorter while ducking). */
  private heroMoveX(dx: number): boolean {
    if (this.scrollRail !== null && this.autoScroll && this.paradeReversing) {
      if (dx < 0) {
        const edge = Math.max(
          this.scrollRail + HALF + 12,
          this.autoScroll.from * TILE,
        )
        dx = Math.max(dx, Math.min(0, edge - this.hero.x))
      }
    } else if (this.scrollRail !== null && this.autoScroll && dx > 0) {
      const edge = Math.min(
        this.scrollRail + W - HALF - 12,
        this.autoScroll.to * TILE,
      )
      dx = Math.min(dx, Math.max(0, edge - this.hero.x))
    }
    const followRamp = this.ground && !this.riding && !this.weightless
    if (!this.ducking) return this.moveX(this.hero, HALF, TALL, dx, followRamp)
    const body: Body = { ...this.hero, y: this.hero.y + DUCK }
    const hit = this.moveX(body, HALF, TALL - DUCK, dx, followRamp)
    this.hero.x = body.x
    this.hero.y = body.y - DUCK
    return hit
  }

  private heroMoveY(dy: number) {
    if (!this.ducking) return this.moveY(this.hero, HALF, TALL, dy)
    const body: Body = { ...this.hero, y: this.hero.y + DUCK }
    const hit = this.moveY(body, HALF, TALL - DUCK, dy)
    this.hero.y = body.y - DUCK
    return hit
  }

  /** The topmost rung of a ladder run: something to stand on from above. */
  ladderTop(col: number, row: number): boolean {
    return (
      this.solidAt(col, row) === SOLID_LADDER &&
      this.solidAt(col, row - 1) !== SOLID_LADDER
    )
  }

  /** A ladder cell in her centre column from head (`from`) to feet (`to`). */
  private ladderBetween(from: number, to: number): boolean {
    const col = Math.floor(this.hero.x / TILE)
    for (
      let row = Math.floor(from / TILE);
      row <= Math.floor((to - 1) / TILE);
      row++
    )
      if (this.solidAt(col, row) === SOLID_LADDER) return true
    return false
  }

  private climbPrevBottom = 0

  /**
   * Where she hangs on the rope in her column. She is wider than a tile, so on a
   * ladder against a wall she hangs flush to that wall rather than centred; a
   * shaft walled on both sides one tile wide is too narrow for her (build two).
   * The whole rope counts, above her as well as below, so a wall beside the
   * upper rungs moves her over before her head can catch on it.
   */
  private ropeX(): number {
    const hero = this.hero
    const col = Math.floor(hero.x / TILE)
    let first = Math.floor((hero.y + 1) / TILE)
    const last = Math.floor((hero.y + TALL + 2 * TILE) / TILE)
    while (first > 0 && this.solidAt(col, first - 1) === SOLID_LADDER) first--
    let wallLeft = false
    let wallRight = false
    for (let row = first; row <= last; row++) {
      if (this.solidAt(col, row) !== SOLID_LADDER && row > first + 1) break
      if (isWall(this.solidAt(col - 1, row))) wallLeft = true
      if (isWall(this.solidAt(col + 1, row))) wallRight = true
    }
    if (wallRight && !wallLeft) return (col + 1) * TILE - HALF - 0.01
    if (wallLeft && !wallRight) return col * TILE + HALF + 0.01
    return col * TILE + TILE / 2
  }

  /**
   * Rope ladders. Up (or down from the top rung) grabs one; while on it there is
   * no gravity, up/down climbs, left/right shuffles and A hops off. Climbing past
   * the top rung stands her on it; climbing down onto a floor lets go. Returns
   * true while she is on a ladder this frame (the normal run/jump/fall is skipped).
   */
  /**
   * Ziplines: a handle she runs or jumps into hooks her on; she slides down
   * the cable, gathering speed on the slope, and lets go at its far end or on
   * A with a small hop.
   */
  private updateZipline(keys: InputFrame): boolean {
    if (!this.ziplines.length) return false
    const hero = this.hero
    if (this.zipRegrab) this.zipRegrab--
    if (!this.zip) {
      if (
        this.zipRegrab ||
        this.climbing ||
        this.mounted ||
        this.weightless ||
        this.specialTimer
      )
        return false
      const line = this.ziplines.findIndex((zip) => {
        const x = (zip.from.col + 0.5) * TILE
        const y = (zip.from.row + 0.5) * TILE
        return (
          Math.abs(hero.x - x) <= HALF && y >= hero.y - 6 && y <= hero.y + 10
        )
      })
      if (line < 0) return false
      this.zip = {
        line,
        along: 0,
        speed: Math.max(ZIP_START, Math.abs(hero.vx)),
      }
      this.ground = false
      this.riding = null
      this.ducking = false
      this.jumpBuffer = 0
      this.grace = 0
      this.sound.play('blip')
    }
    const zip = this.zip
    const { from, to } = this.ziplines[zip.line]!
    const x0 = (from.col + 0.5) * TILE
    const y0 = (from.row + 0.5) * TILE
    const length =
      exactHypot((to.col - from.col) * TILE, (to.row - from.row) * TILE) || 1
    const ux = ((to.col - from.col) * TILE) / length
    const uy = ((to.row - from.row) * TILE) / length
    this.climbPrevBottom = hero.y + TALL
    if (ux) this.facing = ux > 0 ? 1 : -1
    if (keys.pressed.a) {
      hero.vx = ux * zip.speed
      hero.vy = CLIMB_HOP
      this.zip = null
      this.zipRegrab = ZIP_REGRAB
      this.sound.play('blip')
      return false
    }
    zip.speed = Math.max(
      ZIP_START,
      Math.min(ZIP_TOP, zip.speed + ZIP_PULL * uy),
    )
    zip.along = Math.min(length, zip.along + zip.speed)
    hero.x = x0 + ux * zip.along
    hero.y = y0 + uy * zip.along + 2
    hero.vx = ux * zip.speed
    hero.vy = uy * zip.speed
    if (zip.along >= length) {
      hero.vy = 0
      this.zip = null
      this.zipRegrab = ZIP_REGRAB
    }
    return true
  }

  /** Where a firefly swarm hovers: home, or the trail cell it last flitted to. */
  fireflyCell(index: number): { col: number; row: number } {
    const swarm = this.fireflies[index]!
    const step = this.fireflySteps[index] ?? 0
    return step ? swarm.trail![step - 1]! : swarm
  }

  /** A trailing swarm flits on to its next cell once she comes near it. */
  private leadFireflies() {
    this.fireflies.forEach((swarm, i) => {
      const glide = this.fireflyGlide[i]!
      const step = this.fireflySteps[i] ?? 0
      const at = this.fireflyCell(i)
      const x = (at.col + 0.5) * TILE
      const y = at.row * TILE + 4
      glide.x += (x - glide.x) * 0.08
      glide.y += (y - glide.y) * 0.08
      if (!swarm.trail || step >= swarm.trail.length) return
      const near = exactHypot(x - this.hero.x, y - (this.hero.y + TALL / 2))
      if (near <= 3 * TILE) this.fireflySteps[i] = step + 1
    })
  }

  private updateClimb(keys: InputFrame, move: number): boolean {
    const hero = this.hero
    if (this.weightless || this.runnerOn || this.specialTimer) {
      this.climbing = false
      return false
    }
    const up = keys.held.up === true
    const down = keys.held.down === true
    if (!this.climbing) {
      const onBody = this.ladderBetween(hero.y + 2, hero.y + TALL)
      const belowFeet =
        this.ground &&
        this.ladderTop(
          Math.floor(hero.x / TILE),
          Math.floor((hero.y + TALL + 1) / TILE),
        )
      if (!((up && onBody) || (down && belowFeet))) return false
      this.climbing = true
      this.ground = false
      this.riding = null
      this.jumpBuffer = 0
      this.grace = 0
      this.heroMoveX(this.ropeX() - hero.x)
    }
    this.climbPrevBottom = hero.y + TALL
    if (keys.pressed.a) {
      this.climbing = false
      hero.vy = CLIMB_HOP
      hero.vx = move * RUN
      this.jumpBuffer = 0
      this.sound.play('blip')
      return false
    }
    const dy = (Number(down) - Number(up)) * CLIMB
    hero.vx = move * CLIMB_SIDE
    hero.vy = dy
    if (move) this.facing = move > 0 ? 1 : -1
    if (dy || move) this.climbStride += 1
    if (move) this.heroMoveX(hero.vx)
    this.ladderPass = true
    const hit = dy ? this.heroMoveY(dy) : null
    this.ladderPass = false
    if (hit === 'land') {
      // Climbed down onto a floor.
      this.climbing = false
      this.ground = true
      hero.vy = 0
      return true
    }
    if (hit === 'bump') hero.vy = 0
    const col = Math.floor(hero.x / TILE)
    if (!this.ladderBetween(hero.y + 2, hero.y + TALL)) {
      this.climbing = false
      // Past the top rung: stand on it. Shuffled off the side: fall.
      const feetRow = Math.floor((hero.y + TALL + 1) / TILE)
      if (up && this.ladderTop(col, feetRow)) {
        hero.y = feetRow * TILE - TALL
        hero.vy = 0
        this.ground = true
      }
      return true
    }
    return true
  }

  get specialKind(): PlumberSpecial {
    return this.member.special.key
  }

  /** Y: start the heroine's special, if it is ready here. */
  private useSpecial() {
    const hero = this.hero
    const kind = this.specialKind
    if (this.specialCooldown || this.specialTimer) return
    const air = !this.ground
    if (air && this.airSpecial) return
    switch (kind) {
      case 'dash':
        this.specialTimer = 12
        this.specialCooldown = 40
        break
      case 'double-jump':
        if (!air) {
          this.jumpBuffer = 7
          return
        }
        hero.vy = JUMP * 0.92
        this.sprung = true
        this.specialCooldown = 10
        break
      case 'pound':
        if (!air) {
          this.shock(hero.x, hero.y + TALL, 48)
          this.makeNoise(hero.x, hero.y + TALL, true)
          this.specialCooldown = 45
          return
        }
        this.specialTimer = 90
        hero.vx = 0
        hero.vy = 9
        break
      case 'charge':
        this.specialTimer = 22
        this.specialCooldown = 50
        break
      case 'float':
        return
      case 'spin':
        this.specialTimer = 18
        this.specialCooldown = 36
        if (air) hero.vy = Math.min(hero.vy, -1.5)
        this.shock(hero.x, hero.y + TALL / 2, 40)
        break
      case 'roll':
        if (air) return
        this.specialTimer = 24
        this.specialCooldown = 40
        break
      case 'vault':
        if (air) return
        hero.vy = SPRING * 0.95
        this.sprung = true
        this.ground = false
        this.riding = null
        this.specialCooldown = 50
        break
    }
    if (air) this.airSpecial = true
    this.sound.play(kind === 'pound' || kind === 'charge' ? 'boom' : 'extra')
  }

  /** While a special runs it steers the heroine; returns nothing, moves her in place. */
  private driveSpecial(keys: InputFrame) {
    const hero = this.hero
    const kind = this.specialKind
    this.floating = kind === 'float' && !this.ground && keys.held.y === true
    if (this.floating && hero.vy > 1.2) hero.vy = 1.2
    if (!this.specialTimer) return
    this.specialTimer--
    if (kind === 'dash') {
      hero.vx = this.facing * 6.4
      hero.vy = Math.min(hero.vy, 0)
    } else if (kind === 'charge' || kind === 'roll') {
      hero.vx = this.facing * (kind === 'charge' ? 5 : 4.6)
      if (kind === 'charge') this.smashAhead()
    } else if (kind === 'pound') {
      hero.vx = 0
      hero.vy = 9
    } else if (kind === 'spin' && this.specialTimer === 9)
      this.shock(hero.x, hero.y + TALL / 2, 40)
  }

  /** Nothing hurts a heroine mid-charge or mid-roll. */
  private get shielded(): boolean {
    return (
      this.specialTimer > 0 &&
      (this.specialKind === 'charge' || this.specialKind === 'roll')
    )
  }

  private poundLands() {
    this.specialTimer = 0
    this.specialCooldown = 45
    const hero = this.hero
    this.shock(hero.x, hero.y + TALL, 56)
    this.makeNoise(hero.x, hero.y + TALL, true)
    const row = Math.floor((hero.y + TALL + 2) / TILE)
    for (let dx = -1; dx <= 1; dx++) {
      const col = Math.floor(hero.x / TILE) + dx
      if (this.solidAt(col, row) === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
      }
    }
    this.sound.play('boom')
  }

  /** Only a hard landing in Ballast Boots breaks a marked quartz slab. */
  private breakCrystalFloor() {
    const row = Math.floor((this.hero.y + TALL + 2) / TILE)
    const col = Math.floor(this.hero.x / TILE)
    const span = this.brittleFloors.find(
      (floor) => floor.row === row && col >= floor.from && col <= floor.to,
    )
    if (!span || this.solidAt(col, row) !== SOLID_BLOCK) return
    for (let at = span.from; at <= span.to; at++)
      this.setSolid(at, row, SOLID_EMPTY)
    this.crystalFloorBreaks++
    this.ground = false
    this.grace = 0
    this.sound.play('boom')
  }

  /** A hard Ballast Boots landing: breaks the crates underfoot and jolts foes. */
  private ballastLands() {
    const hero = this.hero
    this.shock(hero.x, hero.y + TALL, 36)
    const row = Math.floor((hero.y + TALL + 2) / TILE)
    const crack = MIRROR_CRACK
    const center = Math.floor(hero.x / TILE)
    if (
      this.mirrorHall &&
      this.stage.code === '4-3' &&
      !this.mirrorCracked &&
      row === crack.row &&
      center >= crack.from &&
      center <= crack.to
    ) {
      this.openMirrorCrack()
      playPlumberCue(this.sound, 'portal')
    }
    for (let dx = -1; dx <= 1; dx++) {
      const col = Math.floor(hero.x / TILE) + dx
      if (this.solidAt(col, row) === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
      }
    }
    this.sound.play('boom')
  }

  /** Big Top Gravity: tripled gravity while its Wildwater lasts. */
  private get bigTopGravity(): boolean {
    return this.wildwaterActive && this.wildwater?.bigTop === true
  }

  /**
   * Big Top Gravity: Ballast Boots walking into crates smash the column of
   * crates ahead of her, from her feet to the top of her head.
   */
  private bigTopSmash(dir: 1 | -1) {
    if (!this.bigTopGravity || this.power !== 'ballast') return
    const hero = this.hero
    const col = Math.floor((hero.x + dir * (HALF + 1)) / TILE)
    const top = Math.floor(hero.y / TILE)
    const bottom = Math.floor((hero.y + TALL - 1) / TILE)
    let smashed = false
    for (let row = top; row <= bottom; row++)
      if (this.solidAt(col, row) === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
        smashed = true
      }
    if (!smashed) return
    this.bigTopSmashes++
    this.shock(hero.x + dir * TILE, hero.y + TALL, 36)
    this.sound.play('boom')
  }

  /** A Ballast Boots landing on a high-striker pad rings its bell. */
  private ringStriker() {
    const hero = this.hero
    const col = Math.floor(hero.x / TILE)
    const row = Math.floor((hero.y + TALL + 2) / TILE)
    for (const striker of this.strikers) {
      const { pad } = striker
      if (striker.rang || row !== pad.row || col < pad.from || col > pad.to)
        continue
      striker.rang = this.tick || 1
      this.score += 300
      this.gainTokens(2)
      const reveal = striker.reveal
      if (reveal)
        for (let c = reveal.from; c <= reveal.to; c++)
          if (!this.solidAt(c, reveal.row))
            this.setSolid(c, reveal.row, SOLID_LEDGE)
      this.sound.play('extra')
    }
  }

  /** The board cells of each end of a seesaw, with the rows they sit on. */
  private seesawEnds(seesaw: PlumberRun['seesaws'][number]) {
    const high = seesaw.row - seesaw.lift
    return {
      left: {
        from: seesaw.pivot - seesaw.arm,
        to: seesaw.pivot - 1,
        row: seesaw.down === 'left' ? seesaw.row : high,
      },
      right: {
        from: seesaw.pivot + 1,
        to: seesaw.pivot + seesaw.arm,
        row: seesaw.down === 'right' ? seesaw.row : high,
      },
    }
  }

  /** Lays (or, with `value` 0, lifts) a seesaw's one-way boards. */
  private layPlank(seesaw: PlumberRun['seesaws'][number], value = SOLID_LEDGE) {
    const ends = this.seesawEnds(seesaw)
    for (const end of [ends.left, ends.right])
      for (let col = end.from; col <= end.to; col++)
        this.setSolid(col, end.row, value)
  }

  /**
   * A heavy landing with feet at (`x`, `feetY`): on the raised end of a
   * seesaw it flips the plank, launching the heroine or tossing a golem that
   * stands on the other end.
   */
  private seesawLanding(x: number, feetY: number) {
    const col = Math.floor(x / TILE)
    const row = Math.floor((feetY + 2) / TILE)
    for (const seesaw of this.seesaws) {
      const ends = this.seesawEnds(seesaw)
      const raised = seesaw.down === 'left' ? ends.right : ends.left
      const other = seesaw.down === 'left' ? ends.left : ends.right
      if (row !== raised.row || col < raised.from || col > raised.to) continue
      this.layPlank(seesaw, 0)
      seesaw.down = seesaw.down === 'left' ? 'right' : 'left'
      seesaw.flips++
      seesaw.flipped = this.tick || 1
      this.layPlank(seesaw)
      const on = (bx: number, by: number) => {
        const c = Math.floor(bx / TILE)
        return (
          c >= other.from &&
          c <= other.to &&
          Math.floor((by + 2) / TILE) === other.row
        )
      }
      const hero = this.hero
      if (this.ground && on(hero.x, hero.y + TALL)) {
        hero.vy = SEESAW_LAUNCH
        this.sprung = true
        this.ground = false
        this.riding = null
        this.seesawLaunches++
        playPlumberCue(this.sound, 'spring')
      }
      for (const foe of this.foes) {
        if (foe.state === 'gone' || foe.fade || foe.vy !== 0) continue
        if (!on(foe.x, foe.y)) continue
        foe.vy = foe.kind === 'gasket-golem' ? SEESAW_TOSS : SEESAW_LAUNCH
        foe.tossed = foe.kind === 'gasket-golem'
        if (!foe.tossed) this.defeat(foe, true, 200)
      }
      this.sound.play('boom')
      return
    }
  }

  /** A charge breaks the crate in front of the heroine. */
  private smashAhead() {
    const hero = this.hero
    const col = Math.floor((hero.x + this.facing * (HALF + 3)) / TILE)
    for (
      let row = Math.floor(hero.y / TILE);
      row <= Math.floor((hero.y + TALL - 1) / TILE);
      row++
    )
      if (this.solidAt(col, row) === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
        this.sound.play('pop')
      }
  }

  /** A shockwave: strikes every foe within `radius`, and turns valves. */
  private shock(x: number, y: number, radius: number) {
    for (const foe of this.foes) {
      if (foe.state === 'gone' || foe.fade) continue
      if (foe.kind === 'minnow' && foe.y >= foe.homeY) continue
      if (exactHypot(foe.x - x, foe.y - 10 - y) > radius) continue
      this.strikeFoe(foe)
    }
    for (const valve of this.valves)
      if (!valve.open && exactHypot(valve.x - x, valve.y - 8 - y) < radius) {
        valve.open = true
        this.score += 200
        this.openValveGate(valve.x)
        this.sound.play('extra')
      }
    const boss = this.boss
    if (boss && boss.state === 'recover' && Math.abs(boss.x - x) < radius)
      this.hitBoss()
  }

  /** The headwind that moves the heroine: none while she wears Ballast Boots. */
  heroWindAt(x: number, t: number): number {
    return this.power === 'ballast' ? 0 : this.windAt(x, t)
  }

  /**
   * The headwind push at `x` on tick `t`: gusts blow for half of every cycle.
   * While Tailwind (5-2's Wildwater) lasts every corridor blows east instead.
   */
  windAt(x: number, t: number): number {
    const col = Math.floor(x / TILE)
    if (!this.windy[col]) return 0
    if (this.deadCalm) return 0
    if (this.tailwindBlowing) return TAILWIND
    if (this.sourceTurned) return 0
    const gusting = t % 300 < 150
    if (!this.windRooms.length) return gusting ? -GUST : 0
    const room = this.windRooms.find((r) => col >= r.from && col <= r.to)
    if (!room) return 0
    const cock = this.weathercockDef
    if (cock && col > cock.gate && col < cock.end) {
      // In the vane loft the wind is the Weathercock's: still while it
      // stands, a gale while it spins, and its last way once it is beaten.
      if (this.boss && this.locked)
        return this.boss.state === 'burst'
          ? this.weathercockDir * WEATHERCOCK_GALE
          : 0
      return gusting ? this.weathercockDir * GUST : 0
    }
    if (room.steady || gusting) return room.dir * (room.gust ?? GUST)
    return 0
  }

  /** Dead Calm: the 5-f Wildwater has stilled every wind and updraft. */
  get deadCalm(): boolean {
    return this.wildwaterActive && !!this.wildwater?.deadCalm
  }

  /** Tailwind: the 5-2 Wildwater has reversed every wind corridor. */
  get tailwindBlowing(): boolean {
    return this.wildwaterActive && this.wildwater?.tailwind === true
  }

  /** Source Turns: the sky-6 Wildwater runs the whole course downhill. */
  get sourceTurned(): boolean {
    return this.wildwaterActive && !!this.wildwater?.sourceTurns
  }

  /** The turned source's pull toward the start, in pixels a tick. */
  private sourcePush(): number {
    return this.sourceTurned ? -this.wildwater!.sourceTurns!.flow : 0
  }

  /** Whether a gliding heroine at (`x`, `y`) pixels is inside an updraft. */
  updraftAt(x: number, y: number): boolean {
    if (this.deadCalm || this.sourceTurned) return false
    const col = Math.floor(x / TILE)
    const row = Math.floor(y / TILE)
    return this.updrafts.some(
      (draft) =>
        col >= draft.from &&
        col <= draft.to &&
        row >= draft.top &&
        row <= draft.bottom,
    )
  }

  /**
   * An updraft lifts a heroine gliding on the Sailwing or the Bellows Glider:
   * with jump held inside one she rises instead of sinking.
   */
  private updraftLift() {
    const hero = this.hero
    const lifted =
      this.updrafts.length > 0 &&
      (this.power === 'sailwing' || this.finsOpen) &&
      this.jumpHeld &&
      !this.ground &&
      this.updraftAt(hero.x, hero.y + TALL / 2)
    if (lifted) {
      hero.vy = Math.max(-UPDRAFT_RISE, hero.vy - UPDRAFT_LIFT)
      if (!this.inUpdraft) playPlumberCue(this.sound, 'updraft')
    }
    this.inUpdraft = lifted
  }

  /** Charged: the 5-4 Wildwater has magnetized her to the tower's iron. */
  get charged(): boolean {
    return this.wildwaterActive && this.wildwater?.charged === true
  }

  /** Iron she can hang from: ground or block, never a ledge or ladder. */
  private ironAt(x: number, y: number): boolean {
    const s = this.solidAt(Math.floor(x / TILE), Math.floor(y / TILE))
    return s === SOLID_GROUND || s === SOLID_BLOCK
  }

  /**
   * Charged: stuck to an iron ceiling she walks along it upside down. Down or
   * jump lets go, and so does walking off the ceiling's end.
   */
  private updateCeilingWalk(keys: InputFrame) {
    const hero = this.hero
    if (this.immune) this.immune--
    const move = Number(keys.held.right) - Number(keys.held.left)
    if (move) {
      hero.vx = Math.max(-RUN, Math.min(RUN, hero.vx + move * 0.44))
      this.facing = move > 0 ? 1 : -1
    } else hero.vx *= 0.77
    if (Math.abs(hero.vx) < 0.05) hero.vx = 0
    if (this.heroMoveX(hero.vx)) hero.vx = 0
    this.stride += Math.abs(hero.vx) * 0.17
    const hanging =
      this.ironAt(hero.x - HALF + 2, hero.y - 1) ||
      this.ironAt(hero.x + HALF - 2, hero.y - 1)
    if (
      !this.charged ||
      !hanging ||
      keys.pressed.down ||
      keys.pressed.a ||
      keys.pressed.up
    ) {
      this.ceilingWalking = false
      hero.vy = 0.5
      this.ground = false
    }
    this.collectWildPearl()
    this.updateLightningRods()
    this.camera = this.cameraTarget()
    this.cameraY = this.cameraTargetY()
  }

  /**
   * Lightning Rod Run's rods: each hums (its telegraph), then takes a strike
   * that hurts her anywhere in the air of its storey near the rod. Ballast
   * Boots draw the strike to her from much further away.
   */
  private updateLightningRods() {
    if (!this.lightningRods.length) return
    const hero = this.hero
    const feet = hero.y + TALL
    for (const rod of this.lightningRods) {
      const at = lightningRodPhase(rod, this.tick)
      const x = (rod.col + 0.5) * TILE
      const base = rod.row * TILE
      const seen =
        Math.abs(x - hero.x) < W * 0.6 && Math.abs(base - feet) < H * 0.6
      if (seen && at === rod.period - ROD_BOLT - ROD_HUM)
        playPlumberCue(this.sound, 'rodHum')
      if (at < rod.period - ROD_BOLT) continue
      if (seen && at === rod.period - ROD_BOLT)
        playPlumberCue(this.sound, 'rodStrike')
      const reach = this.power === 'ballast' ? ROD_PULL : ROD_REACH
      if (Math.abs(hero.x - x) >= reach) continue
      if (feet <= base - ROD_HEIGHT * TILE + 1 || feet > base + 2) continue
      const hits = this.stageHits
      this.hurt(hero.x < x ? -1 : 1)
      if (this.stageHits > hits) this.rodStrikes++
      if (this.mode !== 'play') return
    }
  }

  /**
   * Quartz Keep's echo bells: a bell she can see tilts with a warning, then
   * rings; its shockwaves hurt her where they cross her body, inside its
   * chamber only. Ducking clears a high ring, a jump clears a low one.
   */
  private updateEchoBells() {
    if (!this.echoBells.length || this.activePipeRoom) return
    const hero = this.hero
    const feet = hero.y + TALL
    const top = this.heroTop
    for (const bell of this.echoBells) {
      const at = echoBellPhase(bell, this.tick)
      const inside =
        hero.x >= bell.from * TILE - W * 0.25 &&
        hero.x <= (bell.to + 1) * TILE + W * 0.25
      if (inside && at === bell.period - ECHO_BELL_TILT) this.sound.play('warn')
      if (inside && at === 0) this.sound.play('boom')
      for (const wave of echoBellWaves(bell, this.tick)) {
        if (Math.abs(wave.x - hero.x) >= HALF + 6) continue
        if (top >= wave.y + 2 || feet <= wave.y - 2) continue
        const hits = this.stageHits
        this.hurt(wave.dir)
        if (this.stageHits > hits) this.bellHits++
        if (this.mode !== 'play') return
      }
    }
  }

  /** Whatever she holds overhead: the Bellows Glider cannot glide under it. */
  get handsFull(): boolean {
    return (
      this.carrying || !!this.heldRoller || !!this.heldFruit || !!this.heldKey
    )
  }

  /** The Bellows Glider's fins can catch air: dry, untangled, hands free. */
  get finsOpen(): boolean {
    return (
      this.power === 'bellows' &&
      !this.bellowsSoaked &&
      !this.bellowsTangled &&
      !this.handsFull
    )
  }

  /** She is gliding on the Bellows Glider: airborne, falling, jump held. */
  get bellowsGliding(): boolean {
    return this.finsOpen && !this.ground && this.jumpHeld && this.hero.vy > 0
  }

  /**
   * A tap of jump while she glides on the Bellows Glider pumps a short lift
   * and drains the gauge. True when the tap was spent on the bellows.
   */
  private pumpBellows(): boolean {
    if (this.power !== 'bellows' || this.grace || this.ground) return false
    if (this.mounted || this.hero.vy <= 0 || !this.finsOpen) return false
    // Indoors at the Becalmed Inn the canvas only bites in a window draught.
    if (!this.innSailCatches()) return false
    if (this.bellowsPressure < BELLOWS_PUMP_COST) {
      this.sound.play('warn')
      return false
    }
    this.bellowsPressure -= BELLOWS_PUMP_COST
    this.hero.vy = BELLOWS_PUMP
    playPlumberCue(this.sound, 'updraft')
    return true
  }

  /**
   * The Bellows Glider's gauge and canvas: it refills on the ground or inside
   * an updraft, mite rain soaks it, and landing frees tangled fins.
   */
  private updateBellows() {
    if (this.power !== 'bellows') {
      this.bellowsPressure = 1
      this.bellowsSoaked = 0
      this.bellowsTangled = false
      return
    }
    const hero = this.hero
    if (this.ground) this.bellowsTangled = false
    if (this.bellowsSoaked) this.bellowsSoaked--
    if (this.underMiteRain()) {
      if (!this.bellowsSoaked) playPlumberCue(this.sound, 'crateCreak')
      this.bellowsSoaked = BELLOWS_SOAK
    }
    if (this.ground || this.updraftAt(hero.x, hero.y + TALL / 2))
      this.bellowsPressure = Math.min(1, this.bellowsPressure + BELLOWS_REFILL)
  }

  /** An umbrella mite floating down rains on her from above. */
  underMiteRain(): boolean {
    const hero = this.hero
    return this.foes.some((foe) => this.miteRainHits(foe, hero.x, hero.y))
  }

  /** Whether `foe` is an umbrella mite raining on a heroine at `x`, `top`. */
  miteRainHits(foe: Foe, x: number, top: number): boolean {
    return (
      foe.kind === 'umbrella-mite' &&
      foe.state !== 'gone' &&
      !foe.fade &&
      foe.vy > 0 &&
      Math.abs(foe.x - x) < HALF + 6 &&
      top >= foe.y - 8 &&
      top <= foe.y + MITE_RAIN_DEPTH
    )
  }

  /** A paper kite caught by her fins: it crumples and the glide ends. */
  private tangleFins(foe: Foe) {
    foe.fade = 24
    this.bellowsTangled = true
    playPlumberCue(this.sound, 'ropeWhip')
  }

  private beltUnder(body: Body): number {
    if (!this.ground || this.riding || this.power === 'ballast') return 0
    const s = this.solidAt(
      Math.floor(body.x / TILE),
      Math.floor((body.y + TALL + 1) / TILE),
    )
    return s === SOLID_BELT_LEFT ? -BELT : s === SOLID_BELT_RIGHT ? BELT : 0
  }

  cargoPhase(cargo: Cargo): number {
    return (this.tick + cargo.offset) % 240
  }

  private updateCargo() {
    const hero = this.hero
    for (const cargo of this.cargo) {
      if (cargo.state === 'wait') {
        if (this.cargoPhase(cargo) === 0) {
          cargo.state = 'fall'
          cargo.y = cargo.top - TILE
          cargo.vy = 0
        }
        continue
      }
      if (cargo.state === 'landed') {
        if (--cargo.timer > 0) continue
        this.platforms = this.platforms.filter((p) => p !== cargo.pad)
        if (this.riding === cargo.pad) this.riding = null
        cargo.pad = null
        cargo.state = 'wait'
        continue
      }
      cargo.vy = Math.min(5, cargo.vy + 0.18)
      const body: Body = { x: cargo.x, y: cargo.y, vx: 0, vy: cargo.vy }
      const hit = this.moveY(body, 7, TILE, cargo.vy)
      cargo.y = body.y
      if (
        Math.abs(hero.x - cargo.x) < HALF + 7 &&
        hero.y < cargo.y + TILE &&
        hero.y + TALL > cargo.y + 4
      )
        this.hurt(hero.x < cargo.x ? -1 : 1)
      if (hit === 'land') {
        cargo.state = 'landed'
        cargo.timer = 260
        cargo.pad = {
          kind: 'cargo',
          x: cargo.x - 9,
          y: cargo.y,
          w: 18,
          baseX: cargo.x - 9,
          baseY: cargo.y,
          sign: 1,
          dx: 0,
          dy: 0,
        }
        this.platforms.push(cargo.pad)
        this.sound.play('boom')
      } else if (cargo.y > this.stage.rows * TILE) cargo.state = 'wait'
    }
  }

  /** The soot rises only after entry into the chase, not while exploring the
   * old course or its attic. The bell gives one reprieve per life; on a
   * checkpoint respawn the chase starts below her new position.
   */
  private updateSootTide(): boolean {
    const chase = this.sootChaseDef
    if (!chase) return false
    const col = Math.floor(this.hero.x / TILE)
    const feet = this.hero.y + TALL
    if (this.sootTideY === null) {
      if (col < chase.from || col > chase.to || this.activePipeRoom)
        return false
      this.sootTideY = feet + 110
    }
    if (!this.sootBellReached && col >= chase.bell) {
      this.sootBellReached = true
      this.sootTideY = Math.max(this.sootTideY, feet + 110)
      this.sootTidePause = 180
      this.sound.play('blip')
    }
    if (this.sootTidePause > 0) this.sootTidePause--
    else this.sootTideY -= this.sootBellReached ? chase.finalRise : chase.rise
    if (col < chase.from || col > chase.to || feet < this.sootTideY)
      return false
    this.sound.play('warn')
    this.die()
    return true
  }

  private renderSootTide(g: CanvasRenderingContext2D) {
    const chase = this.sootChaseDef
    const y = this.sootTideY
    if (!chase || y === null || y > this.cameraY + H) return
    const left = Math.max(chase.from * TILE, this.camera)
    const right = Math.min((chase.to + 1) * TILE, this.camera + W)
    if (right <= left) return
    const bottom = this.cameraY + H
    g.fillStyle = this.highContrast ? '#171717' : 'rgba(42, 25, 55, 0.82)'
    g.fillRect(left, y, right - left, Math.max(0, bottom - y))
    // The painted soot crest rolls along the tide line once delivered; the
    // code wave stays as the fallback and in high contrast. The kill line is
    // still the code-owned tide height, so the art never moves collision.
    const crest = this.paintedSootCrest()
    if (crest) {
      const ch = CHIMNEY_SOOT_CREST_HEIGHT
      const cw = (crest.width / crest.height) * ch
      const drift = (this.tick * 0.4) % cw
      for (let x = left - drift; x < right; x += cw) {
        const sx = Math.max(0, ((left - x) / cw) * crest.width)
        const ex = Math.min(crest.width, ((right - x) / cw) * crest.width)
        if (ex <= sx) continue
        g.drawImage(
          crest.canvas,
          sx,
          0,
          ex - sx,
          crest.height,
          x + (sx / crest.width) * cw,
          y - ch / 2,
          ((ex - sx) / crest.width) * cw,
          ch,
        )
      }
    } else {
      g.strokeStyle = '#f1ad69'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(left, y)
      for (let x = left + 4; x <= right; x += 4)
        g.lineTo(x, y + Math.sin((x + this.tick) / 13) * 3)
      g.stroke()
    }
    this.text(
      g,
      this.sootTidePause ? 'BELL · REST' : 'SOOT RISING',
      (left + right) / 2,
      y - 5,
      10,
      '#ffd6a3',
    )
  }

  /** The delivered 7-2 soot crest, keyed, outside custom, endless and
   * high-contrast play; null until the art has arrived. */
  private paintedSootCrest() {
    if (this.customLevel || this.endless || this.highContrast) return null
    const art = chimneyChaseArt(this.stage.code)
    return art ? keyedSprite(art.soot) : null
  }

  private updateSoot() {
    const hero = this.hero
    for (const puff of this.soot) {
      puff.vy += 0.2
      puff.x += puff.vx
      puff.y += puff.vy
      if (
        Math.abs(puff.x - hero.x) < HALF + 5 &&
        puff.y > this.heroTop &&
        puff.y < hero.y + TALL
      ) {
        this.hurt(puff.vx < 0 ? -1 : 1)
        puff.y = this.stage.rows * TILE + 99
      }
    }
    this.soot = this.soot.filter(
      (p) =>
        p.y < this.stage.rows * TILE &&
        !isWall(this.solidAt(Math.floor(p.x / TILE), Math.floor(p.y / TILE))),
    )
  }

  /** The stage's ground surface row: three rows above the bottom, in every stage. */
  get groundRow(): number {
    return this.stage.rows - 3
  }

  /** The boss arena's floor row: the stage's own ground unless it is raised. */
  private get arenaFloor(): number {
    return this.spigotDef?.floor ?? this.groundRow
  }

  /** A room is selected by physical presence, including after a checkpoint reload. */
  get activePipeRoom(): PipeRoom | undefined {
    const { x, y } = this.hero
    const centerY = y + TALL / 2
    return this.pipeRooms.find(
      (room) =>
        x > room.left &&
        x < room.right &&
        centerY > room.top &&
        centerY < room.bottom,
    )
  }

  private roomCameraAxis(
    target: number,
    min: number,
    max: number,
    viewport: number,
  ) {
    if (max - min <= viewport) return (min + max - viewport) / 2
    return Math.max(min, Math.min(max - viewport, target - viewport / 2))
  }

  /** Follow the heroine up; on the ground the view sits at the bottom of the stage. */
  private cameraTargetY() {
    const room = this.activePipeRoom
    if (room)
      return this.roomCameraAxis(
        this.hero.y + TALL / 2,
        room.top,
        room.bottom,
        H,
      )
    const max = Math.max(0, this.stage.rows * TILE - H)
    if (this.locked && this.spigotDef) return (this.arenaFloor + 3) * TILE - H
    if (this.locked && !this.pulpjawDef) return max
    const anchor = this.descent ? 0.3 : 0.55
    return Math.max(0, Math.min(max, this.hero.y + TALL / 2 - H * anchor))
  }

  private cameraTarget() {
    const room = this.activePipeRoom
    if (room) return this.roomCameraAxis(this.hero.x, room.left, room.right, W)
    const max = this.stage.cols * TILE - W
    if (this.locked && this.stage.code === '7-f' && !this.steepwellOpen) {
      const left = (this.stage.gate ?? 0) * TILE
      const right = Math.max(left, STEEPWELL_ARENA.end * TILE - W)
      return Math.max(left, Math.min(right, this.hero.x - W * 0.5))
    }
    if (
      this.locked &&
      !this.calliopeOpen &&
      !this.weathercockOpen &&
      !this.echoWardenOpen &&
      !this.steepwellOpen
    )
      return this.midArenaEnd !== null
        ? Math.max(0, this.midArenaEnd * TILE - W)
        : max
    return Math.max(0, Math.min(max, this.hero.x - W * 0.5 + this.cameraLead))
  }

  /** Fruit Becomes Moons is on and she is over its field (sky-2). */
  get fruitMoonsActive(): boolean {
    const moons = this.wildwaterActive && this.wildwater?.fruitMoons
    if (!moons) return false
    const col = Math.floor(this.hero.x / TILE)
    return col >= moons.from && col <= moons.to
  }

  /** Low gravity over the moon field while Fruit Becomes Moons lasts. */
  get moonGravity(): number {
    return this.fruitMoonsActive ? this.wildwater!.fruitMoons!.gravity : 1
  }

  /**
   * The moons, each a springfruit circling her on one orbit. The orbit's
   * centre rides at her waist over the height she last stood or bounced at,
   * easing up after a bounce, so a falling heroine meets the moons there.
   */
  fruitMoonPositions(): {
    x: number
    top: number
    y: number
    squash: number
  }[] {
    if (!this.fruitMoonsActive) return []
    const count = this.wildwater!.fruitMoons!.count
    const turn = (this.tick / MOON_PERIOD) * Math.PI * 2
    const centre = this.moonAnchor - MOON_CENTER
    return Array.from({ length: count }, (_, i) => {
      const angle = turn + (i / count) * Math.PI * 2
      const y = centre + MOON_RY * exactSin(angle)
      return {
        x: this.hero.x + MOON_RX * exactCos(angle),
        y,
        top: y - 10,
        squash: this.moonSquash,
      }
    })
  }

  private updateFruitMoons(prevBottom: number) {
    if (this.moonSquash) this.moonSquash--
    const hero = this.hero
    const feet = hero.y + TALL
    if (!this.fruitMoonsActive) {
      this.moonAnchor = this.moonTarget = feet
      return
    }
    if (this.ground) this.moonTarget = feet
    const gap = this.moonTarget - this.moonAnchor
    this.moonAnchor += Math.max(-MOON_EASE, Math.min(MOON_EASE, gap))
    if (this.ground || hero.vy <= 0) return
    for (const moon of this.fruitMoonPositions()) {
      if (Math.abs(moon.x - hero.x) > MOON_REACH) continue
      if (prevBottom > moon.top + 1 || feet < moon.top) continue
      hero.y = moon.top - TALL
      hero.vy = MOON_BOUNCE
      this.sprung = true
      this.riding = null
      this.moonTarget = moon.top
      this.moonSquash = 10
      this.moonBounces++
      playPlumberCue(this.sound, 'spring')
      return
    }
  }

  private updateSprings(prevBottom: number) {
    const hero = this.hero
    for (const spring of this.springs) {
      if (spring.squash) spring.squash--
      if (spring.sail) spring.y = washdaySailY(spring.sail, this.tick)
      // The Big Top's trampolines flatten under Ballast Boots. Their solid
      // floor still catches her; lighter powers retain the ordinary bounce.
      if (spring.ballastSensitive && this.power === 'ballast') continue
      if (hero.vy < 0 && !this.ground) continue
      const reach = spring.canvasWidth
        ? spring.canvasWidth / 2
        : spring.sugar || spring.sail
          ? 19
          : 12
      if (Math.abs(hero.x - spring.x) > reach) continue
      const top = spring.y - 10
      const feet = hero.y + TALL
      const landing = prevBottom <= top + 1 && feet >= top
      const stepping =
        this.ground &&
        Math.abs(hero.x - spring.x) < (spring.canvasWidth ? reach : 9) &&
        Math.abs(feet - spring.y) < 2
      if (landing || stepping) {
        hero.y = top - TALL
        hero.vy = SPRING
        this.sprung = true
        this.ground = false
        this.riding = null
        spring.squash = 12
        if (spring.harvest !== undefined) this.harvestBounces++
        playPlumberCue(this.sound, 'spring')
      }
    }
    if (hero.vy < 0) return
    for (const fruit of this.fruits) {
      if (fruit.state !== 'resting' || fruit.lantern || fruit.parcel) continue
      if (Math.abs(hero.x - fruit.x) > 11) continue
      const top = fruit.y - 10
      if (prevBottom > top + 1 || hero.y + TALL < top) continue
      const charged = (fruit.pressed ?? 0) > 0
      hero.y = top - TALL
      hero.vy = charged ? PRESS_REBOUND : SPRING
      this.sprung = true
      this.ground = false
      this.riding = null
      fruit.squash = 12
      this.rebounding = charged
      if (charged) {
        fruit.pressed = 0
        this.pressRebounds++
        this.sound.play('extra')
      }
      playPlumberCue(this.sound, 'spring')
      return
    }
  }

  /** World 1 courses cleared so far: each new one restocks the cottage. */
  get worldOneClears(): number {
    return this.worldClears(1)
  }

  /** World 3 courses cleared so far: each new one restocks the beehives. */
  get worldThreeClears(): number {
    return this.worldClears(3)
  }

  private worldClears(world: number): number {
    const cleared = new Set([...this.done, ...this.secrets])
    return worldMap(world).nodes.filter(
      (node) =>
        node.kind !== 'start' && node.kind !== 'bonus' && cleared.has(node.id),
    ).length
  }

  /** The beehives are full: a World 3 course cleared since the last paid round. */
  get honeyStocked(): boolean {
    return this.worldThreeClears > this.beekeeper
  }

  get honeyKeeper(): boolean {
    return this.done.has('3-castle')
  }

  get honeyKeeperLine(): string {
    if (!this.honeyKeeper) return ''
    const jokes = [
      'I used to be a big dill. Wrong orchard.',
      'My old job was the pits. Apricot pits.',
      'I am turning over a new leaf. Several, actually.',
      'Bees like fruit jokes. They always get the buzz.',
    ]
    return jokes[this.worldThreeClears % jokes.length]!
  }

  /**
   * One frame of the honey round: lanterns drop from the hive vents on the
   * seeded beat, a lantern that meets the jar over her head is caught, and one
   * that reaches the floorboards splats. When the round's time is up and the
   * last lantern has landed, it pays out and shows the results.
   */
  private updateHoneyRound() {
    const round = this.honeyRound
    if (!round) return
    round.frame++
    const due = round.schedule[round.next]
    if (due && round.frame >= due.at) {
      round.falling.push({ x: HONEY_VENT_X[due.vent]!, y: HONEY_CEILING_Y + 6 })
      round.next++
    }
    const hero = this.hero
    const mouth = hero.y - HONEY_JAR_TALL
    round.falling = round.falling.filter((lantern) => {
      lantern.y += HONEY_FALL_SPEED
      const inJar =
        Math.abs(lantern.x - hero.x) <= HONEY_CATCH &&
        lantern.y >= mouth - 4 &&
        lantern.y <= mouth + 8
      if (inJar) {
        round.caught++
        this.sound.play('pickup')
        return false
      }
      if (lantern.y + 5 < HONEY_FLOOR_Y) return true
      round.missed++
      round.splats.push({ x: lantern.x, until: this.tick + 40 })
      return false
    })
    round.splats = round.splats.filter((splat) => splat.until > this.tick)
    if (
      round.frame >= HONEY_ROUND_FRAMES &&
      round.next >= round.schedule.length &&
      !round.falling.length
    )
      this.finishHoneyRound()
  }

  /** Pay the round (once per stock, as in Tinker's Cottage) and show it. */
  private finishHoneyRound() {
    const round = this.honeyRound!
    const caught = round.caught
    if (!round.paying) {
      this.honeyOutcome = {
        caught,
        lives: 0,
        item: null,
        result: this.honeyStocked ? 'full' : 'quiet',
      }
      playPlumberCue(this.sound, 'portal')
    } else {
      const lives = honeyLives(caught)
      const item: PlumberTool | null =
        caught >= HONEY_STRONG && this.toolRoll.length < TOOL_ROLL_CAPACITY
          ? 'spare-heart'
          : null
      this.lives = Math.min(99, this.lives + lives)
      if (item) this.toolRoll.push(item)
      this.beekeeper = this.worldThreeClears
      this.honeyOutcome = { caught, lives, item, result: 'paid' }
      if (lives || item) playPlumberCue(this.sound, 'extraLife')
      else this.sound.play('warn')
    }
    this.clearExit = 'normal'
    this.setMode('clear', 200)
  }

  /** World 5 courses cleared so far: each new one restocks the loft. */
  get worldFiveClears(): number {
    return this.worldClears(5)
  }

  /** The loft has kites to fly: a World 5 course cleared since the last paid round. */
  get kiteStocked(): boolean {
    return this.worldFiveClears > this.kitemaker
  }

  /** After 5-castle the repaired Admiral Gust keeps the Kitemaker's Loft. */
  get kiteHost(): boolean {
    return this.done.has('5-castle')
  }

  get kiteHostLine(): string {
    if (!this.kiteHost) return ''
    const jokes = [
      'I used to blow gales. Now I blow kites. Gentler on the knees.',
      'Every ring is a little storm I let go of.',
      'Mind the ribbon. I once lost a whole fleet that way.',
      'They call me Admiral Breeze now. Nobody calls me that.',
    ]
    return jokes[this.worldFiveClears % jokes.length]!
  }

  /**
   * One frame of the kite round: Up and Down reel the kite, which flies just
   * downwind of her hand; rings come in on the seeded beat at the open east
   * doors and ride the breeze west. A ring that passes the kite within its
   * radius is threaded; one that reaches the west wall is missed. When the
   * round's time is up and the last ring is gone, it pays and shows results.
   */
  private updateKiteRound(keys: InputFrame) {
    const round = this.kiteRound
    if (!round) return
    round.frame++
    if (keys.held.up)
      round.kiteY = Math.max(KITE_TOP_Y, round.kiteY - KITE_REEL)
    if (keys.held.down)
      round.kiteY = Math.min(KITE_LOW_Y, round.kiteY + KITE_REEL)
    const due = round.schedule[round.next]
    if (due && round.frame >= due.at) {
      round.rings.push({ x: KITE_RING_START_X, y: KITE_RING_Y[due.lane]! })
      round.next++
    }
    const kiteX = this.hero.x - KITE_TRAIL
    round.rings = round.rings.filter((ring) => {
      const was = ring.x
      ring.x -= round.speed
      if (
        was >= kiteX &&
        ring.x < kiteX &&
        Math.abs(ring.y - round.kiteY) <= KITE_RING_RADIUS
      ) {
        round.threaded++
        round.sparks.push({ x: kiteX, y: ring.y, until: this.tick + 24 })
        this.sound.play('pickup')
        return false
      }
      if (ring.x > KITE_RING_END_X) return true
      round.missed++
      return false
    })
    round.sparks = round.sparks.filter((spark) => spark.until > this.tick)
    if (
      round.frame >= KITE_ROUND_FRAMES &&
      round.next >= round.schedule.length &&
      !round.rings.length
    )
      this.finishKiteRound()
  }

  /** Pay the round once per stock (as the other bonus rooms do) and show it. */
  private finishKiteRound() {
    const round = this.kiteRound!
    const threaded = round.threaded
    if (!round.paying) {
      this.kiteOutcome = {
        threaded,
        items: [],
        result: this.kiteStocked ? 'full' : 'quiet',
      }
      playPlumberCue(this.sound, 'portal')
    } else {
      const earned: PlumberTool[] = [
        ...(threaded >= KITE_GOOD ? (['bellows'] as const) : []),
        ...(threaded >= KITE_STRONG ? (['spare-heart'] as const) : []),
      ]
      const items = earned.slice(
        0,
        Math.max(0, TOOL_ROLL_CAPACITY - this.toolRoll.length),
      )
      this.toolRoll.push(...items)
      this.kitemaker = this.worldFiveClears
      this.kiteOutcome = { threaded, items, result: 'paid' }
      if (items.length) playPlumberCue(this.sound, 'extraLife')
      else this.sound.play('warn')
    }
    this.clearExit = 'normal'
    this.setMode('clear', 200)
  }

  /** The cottage has a prize waiting: a World 1 course cleared since her last pick. */
  get cottageStocked(): boolean {
    return this.worldOneClears > this.cottage
  }

  /**
   * After 1-castle, Madame Pressure (repaired) runs the cottage
   * (GEN2-WORLDS.md 1-b). She stands by the pipes and, once per stock,
   * re-pressurizes a missed pick: the runs reroute and she may pick again.
   */
  get cottageKeeper(): boolean {
    return this.done.has('1-castle')
  }

  /** How the pipes run now: rerouted once Madame Pressure re-pressurizes. */
  cottageLayout(): readonly CottageRun[] {
    const stock = this.worldOneClears
    const rerouted = this.cottageKeeper && this.cottageRetry === stock
    return cottageRuns(rerouted ? stock + 3 : stock)
  }

  /** The vial the cottage's uphill pipe holds for the current stock. */
  cottagePrize(): PlumberPower {
    const prizes: PlumberPower[] = [
      'springstep',
      'bottled-storm',
      'pocket-lift',
    ]
    return prizes[this.worldOneClears % prizes.length]!
  }

  /** Down on a humming cottage pipe: the uphill run wins a vial, one pick per stock. */
  private tryCottagePipe() {
    const hero = this.hero
    const feet = Math.round(hero.y + TALL)
    if (feet !== COTTAGE_PIPE_TOP * TILE) return
    const pick = COTTAGE_PIPE_COLS.findIndex(
      (col) => Math.abs(hero.x - (col * TILE + TILE / 2)) <= 10,
    )
    if (pick < 0) return
    hero.vx = hero.vy = 0
    if (!this.cottageStocked) this.cottageOutcome = 'quiet'
    else if (this.toolRoll.length >= TOOL_ROLL_CAPACITY)
      this.cottageOutcome = 'full'
    else {
      const stock = this.worldOneClears
      if (this.cottageLayout()[pick] === 'uphill') {
        this.toolRoll.push(this.cottagePrize())
        this.cottageOutcome = 'won'
        playPlumberCue(this.sound, 'extraLife')
      } else if (this.cottageKeeper && this.cottageRetry !== stock) {
        this.cottageRetry = stock
        this.cottageOutcome = 'repressurized'
        this.cottageNoticeUntil = this.tick + 150
        playPlumberCue(this.sound, 'portal')
        return
      } else {
        this.cottageOutcome = 'missed'
        this.sound.play('warn')
      }
      this.cottage = stock
    }
    if (this.cottageOutcome === 'quiet' || this.cottageOutcome === 'full')
      playPlumberCue(this.sound, 'portal')
    this.clearExit = 'normal'
    this.setMode('clear', this.cottageOutcome === 'won' ? 150 : 110)
  }

  /** The hatch travels with its float, not with a fixed map column. */
  private tryParadeInterior(): boolean {
    if (!this.riding || this.autopilot) return false
    const index = this.paradeFloats.indexOf(this.riding)
    if (!this.paradeDef?.interiors?.includes(index)) return false
    const deck = this.riding
    if (Math.abs(this.hero.x - deck.x - deck.w / 2) > 14) return false
    this.paradeInterior = { index, offset: deck.w / 2 }
    this.hero.x = deck.x + deck.w / 2
    this.hero.y = deck.y + 40 - TALL
    this.hero.vx = this.hero.vy = 0
    this.riding = null
    this.ducking = this.duckHeld = false
    this.jumpBuffer = this.grace = 0
    playPlumberCue(this.sound, 'portal')
    return true
  }

  /** Walk a compact cutaway room in deck-local coordinates. The scroll
   * never stops, and lingering inside can still cost a life. */
  private updateParadeInterior(keys: InputFrame) {
    const room = this.paradeInterior!
    const deck = this.paradeFloats[room.index]!
    const move = Number(keys.held.right) - Number(keys.held.left)
    room.offset = Math.max(
      HALF,
      Math.min(deck.w - HALF, room.offset + move * 1.8),
    )
    if (move) this.facing = move > 0 ? 1 : -1
    this.hero.x = deck.x + room.offset
    this.hero.y = deck.y + 40 - TALL
    this.hero.vx = this.hero.vy = 0
    this.ground = true
    this.stride += Math.abs(move) * 0.3
    for (const [i, x] of [16, deck.w - 16].entries()) {
      const key = room.index * 2 + i
      if (this.paradeInteriorLoot.has(key) || Math.abs(room.offset - x) > 8)
        continue
      this.paradeInteriorLoot.add(key)
      this.score += 50
      if (!this.gainTokens(1)) playPlumberCue(this.sound, 'token')
    }
    if (keys.pressed.up && Math.abs(room.offset - deck.w / 2) <= 14) {
      this.paradeInterior = null
      this.hero.x = deck.x + deck.w / 2
      this.hero.y = deck.y - TALL
      this.riding = deck
      playPlumberCue(this.sound, 'portal')
    }
    this.updateAutoScroll()
    if (this.mode !== 'play') return
    if (this.scrollRail !== null) this.camera = this.scrollRail
    else this.camera += (this.cameraTarget() - this.camera) * 0.2
    this.cameraY += (this.cameraTargetY() - this.cameraY) * 0.14
  }

  get mirrorExitCol(): number | null {
    const hall = this.mirrorHall
    if (!hall) return null
    return this.mirrorTurns % 2 === 0 ? hall.from + 4 : hall.to - 4
  }

  private trackMirrorTurns(keys: InputFrame) {
    const hall = this.mirrorHall
    if (!hall) return
    const col = this.hero.x / TILE
    if (col < hall.from || col >= hall.to + 1) {
      this.mirrorFacing = 0
      this.mirrorTestTurns = 0
      return
    }
    const move = Number(keys.held.right) - Number(keys.held.left)
    if (!move) return
    if (this.mirrorFacing && move !== this.mirrorFacing) {
      this.mirrorTurns++
      // Read the two ticket mirrors in turn, starting at the east mirror.
      // A premature or seventh turn spoils the sequence: backtracking in
      // place cannot unlock the exit.
      const rightMark = hall.to - 4 + 0.5
      const leftMark = hall.from + 4 + 0.5
      const atRight = move === -1 && Math.abs(col - rightMark) < 1
      const atLeft = move === 1 && Math.abs(col - leftMark) < 1
      const expectsRight = this.mirrorTestTurns % 2 === 0
      if (this.mirrorTestTurns < 6 && (expectsRight ? atRight : atLeft)) {
        this.mirrorTestTurns++
        if (this.mirrorTestTurns === 6) playPlumberCue(this.sound, 'gear')
      } else {
        this.mirrorTestTurns = atRight ? 1 : 0
        this.sound.play('warn')
      }
      for (const ledge of hall.ledges) {
        for (let col = ledge.from; col <= ledge.to; col++) {
          this.setSolid(col, ledge.row, 0)
          this.setSolid(hall.from + hall.to - col, ledge.row, 0)
        }
      }
      for (const ledge of hall.ledges)
        for (let col = ledge.from; col <= ledge.to; col++)
          this.setSolid(
            this.mirrorTurns % 2 === 0 ? col : hall.from + hall.to - col,
            ledge.row,
            SOLID_LEDGE,
          )
      playPlumberCue(this.sound, 'portal')
    }
    this.mirrorFacing = move
  }

  private tryMirrorExit(): boolean {
    const hall = this.mirrorHall
    if (!hall || Math.round(this.hero.y + TALL) !== hall.floor * TILE)
      return false
    for (const col of [hall.from + 4, hall.to - 4]) {
      if (Math.abs(this.hero.x - (col + 0.5) * TILE) > 12) continue
      if (col === this.mirrorExitCol && this.mirrorTestTurns === 6)
        this.stageClear()
      else this.sound.play('warn')
      return true
    }
    return false
  }

  private bazaarPortal(col: number, row: number) {
    this.hero.x = (col + 0.5) * TILE
    this.hero.y = row * TILE - TALL
    this.hero.vx = this.hero.vy = 0
    this.jumpBuffer = 0
    this.grace = 0
    this.riding = null
    this.cameraLead = 0
    this.camera = this.cameraTarget()
    this.cameraY = this.cameraTargetY()
    playPlumberCue(this.sound, 'portal')
  }

  private bazaarLeaveGurgle() {
    this.gurgleWaiting = {
      x: (this.stage.start.col + 1.5) * TILE,
      y: (this.stage.start.row + 1) * TILE,
    }
    this.gurgle = null
    this.travelWithGurgle = true
  }

  /** One purchase per visit; returning from a road never charges twice. */
  private tryBazaarRoad(): boolean {
    if (this.stage.code !== '7-3' || this.autopilot) return false
    const at = (col: number, row: number) =>
      Math.abs(this.hero.x - (col + 0.5) * TILE) <= 10 &&
      Math.round(this.hero.y + TALL) === row * TILE
    for (const road of BAZAAR_ROADS) {
      if (at(road.vendor, BAZAAR_VENDOR_ROW)) {
        if (this.bazaarRoad !== road.id) {
          if (
            this.bazaarRoad ||
            (road.id === 'high' && !this.power) ||
            (road.id === 'middle' &&
              (!this.travelWithGurgle || !this.mounted)) ||
            (road.id === 'low' && this.hearts <= 1)
          ) {
            this.sound.play('warn')
            return true
          }
          if (road.id === 'high') {
            this.power = null
            this.carrying = false
          } else if (road.id === 'middle') this.bazaarLeaveGurgle()
          else this.hearts--
          this.bazaarRoad = road.id
        }
        this.bazaarPortal(road.left + 3, BAZAAR_ROAD_FLOOR)
        return true
      }
      if (this.bazaarRoad !== road.id) continue
      if (at(road.left + 3, BAZAAR_ROAD_FLOOR)) {
        this.bazaarPortal(road.vendor, BAZAAR_VENDOR_ROW)
        return true
      }
      const finale = BAZAAR_FINALES.find((room) => room.id === road.id)!
      if (at(road.right - 3, BAZAAR_ROAD_FLOOR)) {
        this.bazaarPortal(finale.left + 3, BAZAAR_ROAD_FLOOR)
        return true
      }
      if (at(finale.left + 3, BAZAAR_ROAD_FLOOR)) {
        this.bazaarPortal(road.right - 3, BAZAAR_ROAD_FLOOR)
        return true
      }
      if (at(finale.right - 3, finale.exitRow)) {
        this.bazaarPortal(BAZAAR_ROAD_RETURN.col, BAZAAR_ROAD_RETURN.row)
        return true
      }
    }
    // The fourth route is the refusal: once she has paid any vendor this
    // visit, the drain grate under the stalls stays shut.
    const { grate } = BAZAAR_DRAIN
    if (this.bazaarRoad && at(grate.col, grate.row)) {
      this.sound.play('warn')
      return true
    }
    return false
  }

  private tryDoor() {
    if (this.tryBazaarRoad()) return
    if (this.tryMirrorExit()) return
    if (this.tryParadeInterior()) return
    if (this.cottageRun) return this.tryCottagePipe()
    if (this.tryHushDoor()) return
    const hero = this.hero
    const feet = Math.round(hero.y + TALL)
    const doors = this.stage.doors
    for (const door of doors) {
      if (feet !== door.row * TILE) continue
      if (Math.abs(hero.x - (door.col * TILE + TILE / 2)) > 10) continue
      if (
        this.ciderDetour?.hatch === door.col &&
        door.row === HUSH_FLOOR_ROW &&
        !this.ciderHatchOpen
      ) {
        this.sound.play('warn')
        return
      }
      if (
        door.col === this.offbeatDoor?.col &&
        door.row === this.offbeatDoor.row &&
        !this.offbeatDoorOpen
      ) {
        this.sound.play('warn')
        return
      }
      const to = doors[door.to]!
      hero.x = to.col * TILE + TILE / 2
      hero.y = to.row * TILE - TALL
      hero.vx = hero.vy = 0
      this.jumpBuffer = 0
      this.grace = 0
      this.riding = null
      this.cameraLead = 0
      this.camera = this.cameraTarget()
      this.cameraY = this.cameraTargetY()
      playPlumberCue(this.sound, 'portal')
      return
    }
  }

  private hushRoomAt(x: number): number {
    return (this.mazeRooms ?? []).findIndex(
      (room) =>
        x >= room.col * TILE && x < (room.col + hushRoomWidth(room)) * TILE,
    )
  }

  private get teaScreenOpen(): boolean {
    return this.teaScreenUntil > this.tick
  }

  private slideTeaScreen(): boolean {
    if (this.stage.code !== TEAHOUSE_NODE_ID || !this.ground) return false
    const room = this.mazeRooms?.[this.hushRoom]
    if (!room) return false
    const x = (room.col + TEAHOUSE_SCREEN_OFFSET + 0.5) * TILE
    if (Math.abs(this.hero.x - x) > TILE) return false
    this.teaScreenUntil =
      this.hushRoom === this.mazeRooms!.length - 1
        ? this.tick + TEAHOUSE_WHISTLE_TICKS
        : Infinity
    playPlumberCue(this.sound, 'checkpoint')
    return true
  }

  /** Which way the drips in a Hush House room rise right now. */
  hushDripNow(index: number): 'left' | 'right' {
    const room = this.mazeRooms![index]!
    if (this.stage.code === TEAHOUSE_NODE_ID)
      return index === this.hushRoom && this.teaScreenOpen
        ? room.drip === 'left'
          ? 'right'
          : 'left'
        : room.drip
    if (this.fermentDoors) {
      const chipped = this.ciderHaunts?.chipped
      const heading =
        chipped?.room === index &&
        (chipped.goal === 'left' || chipped.goal === 'right')
          ? chipped.goal
          : room.drip
      return this.ciderLive(index) ?? heading
    }
    if (this.lighthouseLens)
      return hushDrip(room, index === this.hushRoom ? this.lensTurns + 1 : 1)
    const drip = hushDrip(
      room,
      index === this.hushRoom ? this.hushCrossed.size : 0,
    )
    const world = this.galleryWorlds?.[index]
    if (world === undefined || this.worldFreed(world)) return drip
    return drip === 'left' ? 'right' : 'left'
  }

  /** 8-h: a world's river is freed once she has cleared its castle. */
  worldFreed(world: number): boolean {
    return this.done.has(`${world}-castle`)
  }

  /**
   * 8-h: whether the painting over a gallery door shows its river running
   * downhill. The door that leads on matches her save; the other does not.
   */
  galleryDownhill(index: number, side: 'left' | 'right'): boolean {
    const world = this.galleryWorlds?.[index] ?? 0
    return (side === this.hushDripNow(index)) === this.worldFreed(world)
  }

  /** The Cider House cue in a room: the live door and the haunts' doings. */
  ciderCue(index: number) {
    const chipped = this.ciderHaunts?.chipped
    const goal = chipped?.room === index ? chipped.goal : null
    return {
      forward: this.hushDripNow(index),
      live: this.ciderLive(index),
      next: goal === 'left' || goal === 'right' ? goal : null,
      decoyScrambled:
        index === this.hushRoom &&
        (this.ciderScrambledAt.get(index) ?? -1) >= this.ciderEnteredAt,
    }
  }

  /** Where a Cider House room's door leads right now. */
  ciderDoor(index: number, side: 'left' | 'right'): number | 'normal' {
    return this.ciderDoors[index]![side]
  }

  /** The Cider House door that leads on right now, if either does. */
  ciderLive(index: number): 'left' | 'right' | null {
    const doors = this.ciderDoors[index]
    if (!doors) return null
    const on = (to: number | 'normal') => to === 'normal' || to === index + 1
    if (on(doors.left)) return 'left'
    return on(doors.right) ? 'right' : null
  }

  private loadCiderHaunts(def: StageDef) {
    this.ciderDetour = def.ciderDetour
    this.ciderHatchOpen = false
    this.ciderDetourDone = false
    this.ciderFollowedDetour = false
    this.ciderAtticSince = 0
    this.ciderScrambledAt.clear()
    const rooms = def.mazeRooms ?? []
    if (!this.fermentDoors || !rooms.length) {
      this.ciderDoors = []
      this.ciderHaunts = null
      return
    }
    this.ciderDoors = rooms.map((room, index) => {
      const back = Math.max(0, index - 1)
      if (room.sealed) return { left: back, right: back }
      const on = index + 1 < rooms.length ? index + 1 : 'normal'
      return room.drip === 'left'
        ? { left: on, right: back }
        : { left: back, right: on }
    })
    const haunt = (decoy: boolean): CiderHaunt => {
      const room = rooms[0]!
      const x = (room.col + (room.entry ?? 12) + 0.5) * TILE
      const y = (decoy ? 14.5 : 16) * TILE
      return {
        room: 0,
        x,
        y,
        fromX: x,
        fromY: y,
        toX: x,
        toY: y,
        goal: null,
        start: 0,
        end: 0,
        trail: false,
      }
    }
    this.ciderHaunts = { chipped: haunt(false), decoy: haunt(true) }
  }

  private ciderHover(index: number, decoy: boolean) {
    const room = this.mazeRooms![index]!
    return {
      x: (room.col + (room.entry ?? 12) + 0.5) * TILE,
      y: (decoy ? 14.5 : 16) * TILE,
    }
  }

  private ciderDoorPoint(index: number, side: 'left' | 'right') {
    const room = this.mazeRooms![index]!
    return {
      x: (room.col + hushDoorOffset(room, side) + 0.5) * TILE,
      y: HUSH_FLOOR_ROW * TILE - 22,
    }
  }

  private ciderPlace(haunt: CiderHaunt, room: number, x: number, y: number) {
    haunt.room = room
    haunt.x = haunt.fromX = haunt.toX = x
    haunt.y = haunt.fromY = haunt.toY = y
    haunt.goal = null
    haunt.trail = false
  }

  private ciderSend(
    haunt: CiderHaunt,
    goal: NonNullable<CiderHaunt['goal']>,
    to: { x: number; y: number },
    end: number,
  ) {
    haunt.fromX = haunt.x
    haunt.fromY = haunt.y
    haunt.toX = to.x
    haunt.toY = to.y
    haunt.goal = goal
    haunt.start = this.tick
    haunt.end = Math.max(this.tick + 1, Math.round(end))
  }

  /** The guide sets off from where it hovers in a room; the decoy reacts. */
  private ciderLead(index: number) {
    const { chipped, decoy } = this.ciderHaunts!
    const room = this.mazeRooms![index]!
    const detour = this.ciderDetour
    if (detour && !this.ciderDetourDone && detour.room === index) {
      this.ciderSend(
        chipped,
        'hatch',
        { x: (detour.hatch + 0.5) * TILE, y: HUSH_FLOOR_ROW * TILE - 6 },
        this.tick + CIDER_HATCH_CROSSING,
      )
      const hover = this.ciderHover(index, true)
      this.ciderPlace(decoy, index, hover.x, hover.y)
      return
    }
    const live = this.ciderLive(index)
    const side = live ? (live === 'left' ? 'right' : 'left') : room.drip
    const door = this.ciderDoorPoint(index, side)
    const gallery = room.sealed && !room.chase
    const ticks = room.chase
      ? CIDER_CHASE_CROSSING
      : gallery
        ? Math.abs(door.x - chipped.x) / CIDER_GALLERY_SPEED
        : CIDER_GUIDE_CROSSING
    this.ciderSend(chipped, side, door, this.tick + ticks)
    if (room.chase && decoy.trail && decoy.room === index - 1) return
    const hover = this.ciderHover(index, true)
    this.ciderPlace(decoy, index, hover.x, hover.y)
    if (room.chase) {
      decoy.trail = true
      this.ciderSend(decoy, side, door, chipped.end + CIDER_CHASE_LAG)
    } else if (gallery)
      // It chases at its own pace, but never lands on the guide's heels:
      // a near door stays lit as long as a compact room's would.
      this.ciderSend(
        decoy,
        side,
        door,
        Math.max(
          this.tick + Math.abs(door.x - decoy.x) / CIDER_DECOY_SPEED,
          chipped.end + CIDER_DECOY_CROSSING - CIDER_GUIDE_CROSSING,
        ),
      )
    else {
      const other = side === 'left' ? 'right' : 'left'
      this.ciderSend(
        decoy,
        other,
        this.ciderDoorPoint(index, other),
        chipped.start + CIDER_DECOY_CROSSING,
      )
    }
  }

  /** She has just come into room `index` (or the attic, -1). */
  private ciderEnter(index: number) {
    const haunts = this.ciderHaunts
    if (!haunts) return
    const chipped = haunts.chipped
    if (index < 0) {
      if (chipped.room === CIDER_IN_ATTIC) this.ciderFollowedDetour = true
      return
    }
    if (chipped.room === CIDER_IN_ATTIC) return this.ciderLeaveAttic(index)
    if (chipped.room !== index) {
      // She strayed from it: the guide doubles back to lead her again.
      const hover = this.ciderHover(index, false)
      this.ciderPlace(chipped, index, hover.x, hover.y)
      this.ciderLead(index)
      return
    }
    if (chipped.goal === null) this.ciderLead(index)
  }

  /** The guide comes back out through the attic hatch, sealing it again. */
  private ciderLeaveAttic(index: number) {
    const detour = this.ciderDetour!
    const chipped = this.ciderHaunts!.chipped
    this.ciderHatchOpen = false
    this.ciderDetourDone = true
    if (index === detour.room)
      this.ciderPlace(
        chipped,
        index,
        (detour.hatch + 0.5) * TILE,
        HUSH_FLOOR_ROW * TILE - 6,
      )
    else {
      const hover = this.ciderHover(index, false)
      this.ciderPlace(chipped, index, hover.x, hover.y)
    }
    this.ciderLead(index)
  }

  /** A haunt passes through the door it reached; the door ferments. */
  private ciderArrive(haunt: CiderHaunt, decoy: boolean) {
    const rooms = this.mazeRooms!
    const index = haunt.room
    const goal = haunt.goal
    if (goal === 'gear') {
      haunt.goal = null
      return
    }
    if (goal === 'hatch') {
      const detour = this.ciderDetour!
      const hatch = this.stage.doors.find(
        (door) => door.col === detour.hatch && door.row === HUSH_FLOOR_ROW,
      )
      const pipe = hatch ? this.stage.doors[hatch.to] : undefined
      this.ciderHatchOpen = true
      this.ciderAtticSince = this.tick
      if (!pipe || !this.gear) {
        this.ciderPlace(haunt, CIDER_IN_ATTIC, haunt.x, haunt.y)
        return
      }
      this.ciderPlace(
        haunt,
        CIDER_IN_ATTIC,
        (pipe.col + 0.5) * TILE,
        pipe.row * TILE - 6,
      )
      this.ciderSend(
        haunt,
        'gear',
        { x: this.gear.x - 18, y: this.gear.y - 20 },
        this.tick + 90,
      )
      return
    }
    if (goal !== 'left' && goal !== 'right') return
    const other = goal === 'left' ? 'right' : 'left'
    if (decoy) {
      const scrambled = Math.max(0, index - 2)
      this.ciderDoors[index]![goal] = scrambled
      this.ciderScrambledAt.set(index, this.tick)
      const chipped = this.ciderHaunts!.chipped
      const next = index + 1
      if (
        haunt.trail &&
        rooms[index]!.chase &&
        rooms[next]?.chase &&
        chipped.room === next &&
        (chipped.goal === 'left' || chipped.goal === 'right')
      ) {
        const hover = this.ciderHover(next, true)
        this.ciderPlace(haunt, next, hover.x, hover.y)
        haunt.trail = true
        this.ciderSend(
          haunt,
          chipped.goal,
          this.ciderDoorPoint(next, chipped.goal),
          chipped.end + CIDER_CHASE_LAG,
        )
        return
      }
      const hover = this.ciderHover(scrambled, true)
      this.ciderPlace(haunt, scrambled, hover.x, hover.y)
      return
    }
    const to = index + 1 < rooms.length ? index + 1 : 'normal'
    const doors = this.ciderDoors[index]!
    doors[goal] = to
    doors[other] = Math.max(0, index - 1)
    if (index === this.hushRoom) this.sound.play('pop')
    if (to === 'normal') {
      this.ciderPlace(haunt, CIDER_OUTSIDE, haunt.x, haunt.y)
      return
    }
    const hover = this.ciderHover(to, false)
    this.ciderPlace(haunt, to, hover.x, hover.y)
    if (rooms[index]!.chase && rooms[to]!.chase) this.ciderLead(to)
  }

  /** Move the Cider House haunts along their trips; doors ferment as they pass. */
  private driftCiderHaunts() {
    const haunts = this.ciderHaunts
    if (!haunts) return
    for (const [haunt, decoy] of [
      [haunts.chipped, false],
      [haunts.decoy, true],
    ] as const) {
      if (!haunt.goal) continue
      if (this.tick >= haunt.end) {
        haunt.x = haunt.toX
        haunt.y = haunt.toY
        this.ciderArrive(haunt, decoy)
        continue
      }
      const t = (this.tick - haunt.start) / (haunt.end - haunt.start)
      haunt.x = haunt.fromX + (haunt.toX - haunt.fromX) * t
      haunt.y = haunt.fromY + (haunt.toY - haunt.fromY) * t
    }
    const detour = this.ciderDetour
    if (
      detour &&
      haunts.chipped.room === CIDER_IN_ATTIC &&
      this.hushRoom === detour.room &&
      this.tick - this.ciderAtticSince >= detour.ticks
    )
      this.ciderLeaveAttic(detour.room)
  }

  /** Reverse a room's drips the first time she crosses each of its flip lines. */
  private trackHushFlips() {
    if (!this.mazeRooms) return
    const x = this.hero.x
    const index = this.hushRoomAt(x)
    if (index !== this.hushRoom) {
      this.clearLensStair()
      this.hushRoom = index
      this.teaScreenUntil = 0
      this.lensTurns = 0
      this.ciderEnteredAt = this.tick
      this.hushCrossed.clear()
      this.hushLastX = x
      this.ciderEnter(index)
      return
    }
    const room = this.mazeRooms[index]
    for (const flip of room?.flips ?? []) {
      if (this.hushCrossed.has(flip)) continue
      const line = (room!.col + flip) * TILE
      if (this.hushLastX < line === x < line) continue
      this.hushCrossed.add(flip)
      playPlumberCue(this.sound, 'checkpoint')
    }
    this.hushLastX = x
  }

  private hushDoorRow(index: number, side: 'left' | 'right'): number {
    const stair = this.lighthouseStair
    if (stair?.room === index && side === this.mazeRooms?.[index]?.drip)
      return stair.steps[stair.steps.length - 1]!.row
    return this.upsideParlour ? HUSH_CEILING_ROW : HUSH_FLOOR_ROW
  }

  private clearLensStair() {
    if (!this.lensStairUntil) return
    for (const step of this.lighthouseStair?.steps ?? [])
      for (let col = step.from; col <= step.to; col++)
        this.setSolid(col, step.row, 0)
    this.lensStairUntil = 0
  }

  private lightLensStair() {
    const stair = this.lighthouseStair
    if (!stair || stair.room !== this.hushRoom) return
    for (const step of stair.steps)
      for (let col = step.from; col <= step.to; col++)
        this.setSolid(col, step.row, SOLID_LEDGE)
    this.lensStairUntil = this.tick + stair.ticks
  }

  private tryHushDoor(): boolean {
    const rooms = this.mazeRooms
    const ceiling = this.upsideParlour
    if (!rooms) return false
    const index = this.hushRoomAt(this.hero.x)
    if (index < 0) return false
    const room = rooms[index]!
    for (const side of ['left', 'right'] as const) {
      const x = (room.col + hushDoorOffset(room, side)) * TILE + TILE / 2
      if (Math.abs(this.hero.x - x) > 10) continue
      const row = this.hushDoorRow(index, side)
      if (Math.round(ceiling ? this.hero.y : this.hero.y + TALL) !== row * TILE)
        continue
      if (
        this.lighthouseStair?.room === index &&
        side === room.drip &&
        !this.lensStairUntil
      ) {
        this.sound.play('warn')
        return true
      }
      if (this.stage.code === TEAHOUSE_NODE_ID && !this.teaScreenOpen) {
        this.sound.play('warn')
        return true
      }
      if (this.lighthouseLens && side !== this.hushDripNow(index)) {
        this.sound.play('warn')
        return true
      }
      const destination = this.fermentDoors
        ? this.ciderDoor(index, side)
        : hushDestination(
            rooms,
            index,
            side,
            this.lighthouseLens ? room.drip : this.hushDripNow(index),
          )
      if (destination === 'normal' && !ceiling) {
        this.stageClear()
        return true
      }
      if (destination === 'normal') this.ceilingLoopComplete = true
      const target = rooms[destination === 'normal' ? 0 : destination]!
      this.hero.x = (target.col + (target.entry ?? 12)) * TILE + TILE / 2
      this.hero.y = ceiling
        ? HUSH_CEILING_ROW * TILE
        : HUSH_FLOOR_ROW * TILE - TALL
      this.hero.vx = this.hero.vy = 0
      this.clearLensStair()
      this.hushRoom = rooms.indexOf(target)
      this.teaScreenUntil = 0
      this.lensTurns = 0
      this.ciderEnteredAt = this.tick
      this.hushCrossed.clear()
      this.hushLastX = this.hero.x
      this.ciderEnter(this.hushRoom)
      this.jumpBuffer = 0
      this.grace = 0
      this.riding = null
      this.cameraLead = 0
      this.camera = this.cameraTarget()
      this.cameraY = this.cameraTargetY()
      playPlumberCue(this.sound, 'portal')
      return true
    }
    return false
  }

  /** Storm Indoors is blowing: every window of the inn has burst open. */
  get innStorm(): boolean {
    return this.wildwaterActive && !!this.wildwater?.stormIndoors
  }

  /** Whether Becalmed Inn window `index` is open: pulled, or burst by the storm. */
  innWindowOpen(index: number): boolean {
    const window = this.innWindows[index]
    return !!window && (this.innStorm || this.tick < window.openUntil)
  }

  /**
   * Which way the weathervanes over a Hush House room's doors point: the
   * forward way while any window of the room is open, null while all are shut.
   */
  innVaneNow(index: number): 'left' | 'right' | null {
    const room = this.mazeRooms?.[index]
    if (!room || !this.innWindows.length) return null
    const right = room.col + hushRoomWidth(room)
    const open = this.innWindows.some(
      (window, i) =>
        window.def.col >= room.col &&
        window.def.col < right &&
        this.innWindowOpen(i),
    )
    return open ? room.drip : null
  }

  /** The way an open window's draught blows at a point (1 east, -1 west), or 0. */
  innDraughtAt(x: number, y: number): number {
    const col = Math.floor(x / TILE)
    const row = Math.floor(y / TILE)
    for (const [i, window] of this.innWindows.entries()) {
      const d = window.def.draught
      if (
        col >= d.from &&
        col <= d.to &&
        row >= d.top &&
        row <= d.bottom &&
        this.innWindowOpen(i)
      )
        return d.push
    }
    return 0
  }

  /**
   * Whether a glider can catch the air where she is. Indoors at the
   * Becalmed Inn no wind blows, so only an open window's draught holds it.
   */
  private innSailCatches(): boolean {
    if (!this.innWindows.length) return true
    return this.innDraughtAt(this.hero.x, this.hero.y + TALL / 2) !== 0
  }

  /** The draught's push on a gliding glider (jump held while falling). */
  private innDraughtPush(): number {
    if (
      !this.innWindows.length ||
      !(this.power === 'sailwing' || this.finsOpen) ||
      !this.jumpHeld ||
      this.ground ||
      this.hero.vy <= 0
    )
      return 0
    return (
      this.innDraughtAt(this.hero.x, this.hero.y + TALL / 2) * INN_DRAUGHT_PUSH
    )
  }

  /** X beside a latch cord opens every window on that cord. */
  private openInnWindow(): boolean {
    if (!this.innWindows.length || !this.ground) return false
    const feet = Math.round(this.hero.y + TALL)
    let pulled = false
    for (const window of this.innWindows) {
      const { latch, latchRow, ticks } = window.def
      if (
        Math.abs(this.hero.x - (latch + 0.5) * TILE) > 12 ||
        Math.abs(feet - latchRow * TILE) > 3
      )
        continue
      window.openUntil = this.tick + ticks
      pulled = true
    }
    if (!pulled) return false
    this.innPulls++
    playPlumberCue(this.sound, 'innWindowOpen')
    return true
  }

  /** A window in her room slams shut in the still air as its time runs out. */
  private updateInnWindows() {
    if (!this.innWindows.length || this.innStorm) return
    const room = this.mazeRooms?.[this.hushRoom]
    if (!room) return
    const right = room.col + hushRoomWidth(room)
    if (
      this.innWindows.some(
        (window) =>
          window.openUntil === this.tick &&
          window.def.col >= room.col &&
          window.def.col < right,
      )
    )
      playPlumberCue(this.sound, 'innWindowSlam')
  }

  /** Storm Indoors: the windows burst and the furniture takes flight. */
  private stormInnFurniture(
    storm: NonNullable<NonNullable<StageDef['wildwater']>['stormIndoors']>,
  ) {
    for (const piece of storm.furniture) {
      const x = piece.from.col * TILE
      const y = piece.from.row * TILE
      const deck: Platform = {
        kind: 'furniture',
        x,
        y,
        w: piece.w * TILE,
        baseX: x,
        baseY: y,
        sign: 0,
        dx: 0,
        dy: 0,
        innFlight: {
          kind: piece.kind,
          fromX: x,
          fromY: y,
          toX: piece.to.col * TILE,
          toY: piece.to.row * TILE,
          travel: piece.travel,
          dwell: piece.dwell,
          phase: piece.phase - this.tick,
        },
      }
      this.innFurniture.push(deck)
      this.platforms.push(deck)
    }
  }

  /** The storm drops: the furniture is put back and the windows shut. */
  private settleInnFurniture() {
    if (!this.innFurniture.length) return
    const flying = new Set(this.innFurniture)
    if (this.riding && flying.has(this.riding)) {
      this.riding = null
      this.ground = false
    }
    this.platforms = this.platforms.filter((deck) => !flying.has(deck))
    this.innFurniture = []
  }

  // --- 6-h Hall of Hums (t-068) ---------------------------------------------

  private loadHumHall(def: StageDef) {
    const hall = def.humHall
    this.humHall = hall
    this.humRoom = -1
    this.humEnteredAt = this.tick
    this.humHeard = []
    this.humSang = { at: -999, note: 0 }
    this.humDecoySang = { at: -999, note: 0 }
    this.humDoorHum = { at: -999, room: -1, side: 'left' }
    this.humNoises = 0
    this.humStalker = null
    this.humWasGround = false
    this.humFallSpeed = 0
    this.hushBrokeAt = 0
    if (!hall) return
    for (const cell of hall.shades)
      this.foes.push(this.humShadeFoe(cell.col, cell.row, { awake: false }))
    this.humStalker = this.humShadeFoe(0, HUM_STALK_ROW - 1, {
      awake: true,
      stalker: true,
      parked: true,
    })
    this.foes.push(this.humStalker)
  }

  private humShadeFoe(
    col: number,
    row: number,
    shade: NonNullable<Foe['humShade']>,
  ): Foe {
    const x = (col + 0.5) * TILE
    const y = (row + 1) * TILE
    return {
      kind: 'siphon-sprite',
      wallpaperShade: true,
      humShade: shade,
      x,
      y,
      vx: 0,
      vy: 0,
      dir: -1,
      state: 'walk',
      timer: 0,
      fade: 0,
      flipped: false,
      homeX: x,
      homeY: y,
      carry: 0,
      pad: null,
    }
  }

  /** Hush Breaks is on: every haunt sings and the house is a chase. */
  get hushBreaking(): boolean {
    return this.wildwaterActive && !!this.wildwater?.hushBreaks
  }

  /** A hall shade that can touch her: awake, not parked and done waiting. */
  humShadeAwake(shade: NonNullable<Foe['humShade']>): boolean {
    return (
      shade.awake && !shade.parked && !(shade.wait && this.tick < shade.wait)
    )
  }

  /** The note a hall door hums: its room's sung note if it leads on. */
  humDoorNote(index: number, side: 'left' | 'right'): number {
    const hum = this.humHall!.hums[index]!
    return side === this.mazeRooms![index]!.drip ? hum.sing : hum.decoy
  }

  /** The walls of a hall room that echo its haunts' song: not the silent one. */
  humEchoes(index: number): ('left' | 'right')[] {
    return index === this.humHall?.silentRoom ? ['right'] : ['left', 'right']
  }

  /** The Test phrase the Score Room's chipped haunt sings. */
  get humPhrase(): number[] {
    const hall = this.humHall
    return hall ? hall.test.map((room) => hall.hums[room]!.sing) : []
  }

  /** Sleeping shades hang on the wallpaper; woken ones drift straight at her. */
  private moveHumShade(foe: Foe, shade: NonNullable<Foe['humShade']>) {
    foe.vx = 0
    if (!this.humShadeAwake(shade)) {
      if (!shade.awake) {
        foe.x = foe.homeX
        foe.y = foe.homeY
      }
      return
    }
    const hero = this.hero
    const speed = shade.chaser
      ? HUM_CHASE_SPEED
      : shade.stalker
        ? HUM_STALK_SPEED
        : HUM_SHADE_SPEED
    const dx = hero.x - foe.x
    const dy = hero.y + TALL - foe.y
    const d = exactHypot(dx, dy)
    if (d < 0.01) return
    const step = Math.min(speed, d)
    foe.vx = (dx / d) * step
    foe.x += foe.vx
    foe.y += (dy / d) * step
    foe.dir = dx < 0 ? -1 : 1
  }

  private updateHumHall() {
    const hall = this.humHall
    if (!hall || this.mode !== 'play') return
    if (this.hushRoom !== this.humRoom) this.enterHumRoom(this.hushRoom)
    if (this.hushBreaking) {
      const since = this.tick - this.hushBrokeAt
      if (since > 0 && since % HUSH_BREAKS_PERIOD === 0)
        playPlumberCue(this.sound, 'hushBreaks')
    } else {
      this.singHumHaunts(hall)
      this.hearHumDoor()
      this.listenHumFloor(hall)
    }
    this.humWasGround = this.ground
    this.humFallSpeed = this.hero.vy
  }

  /**
   * She comes into a hall room (or leaves the hall rooms, -1): the shades go
   * back to sleep, and in a Test room the stalker drops in after her.
   */
  private enterHumRoom(index: number) {
    this.humRoom = index
    this.humEnteredAt = this.tick
    this.humHeard = []
    const breaking = this.hushBreaking
    if (!breaking)
      for (const foe of this.foes) {
        const shade = foe.humShade
        if (!shade || shade.stalker || shade.chaser) continue
        shade.awake = false
        foe.x = foe.homeX
        foe.y = foe.homeY
      }
    const stalker = this.humStalker
    if (!stalker?.humShade) return
    const room = this.mazeRooms?.[index]
    const inTest = !!room && this.humHall!.test.includes(index)
    stalker.humShade.parked = !inTest || breaking
    if (!room || stalker.humShade.parked) return
    stalker.x = (room.col + (room.entry ?? 12) + 0.5) * TILE
    stalker.y = HUM_STALK_ROW * TILE
    stalker.humShade.wait = this.tick + HUM_STALK_DELAY
  }

  /** The haunts' song in her room; in the Score Room, the Test phrase. */
  private singHumHaunts(hall: HumHall) {
    const index = this.humRoom
    if (index < 0) return
    const since = this.tick - this.humEnteredAt - HUM_SING_DELAY
    if (since < 0) return
    const test = hall.test.indexOf(index)
    if (test > 0) return
    if (test === 0) {
      const k = (since % HUM_PHRASE_PERIOD) / HUM_PHRASE_GAP
      if (Number.isInteger(k) && k < hall.test.length)
        this.humSing(hall.hums[hall.test[k]!]!.sing, true)
      return
    }
    const hum = hall.hums[index]!
    const beat = since % HUM_SING_PERIOD
    if (beat === 0) this.humSing(hum.sing, true)
    else if (beat === HUM_DECOY_OFFSET) this.humSing(hum.decoy, false)
  }

  private humSing(note: number, chipped: boolean) {
    if (chipped) {
      this.humSang = { at: this.tick, note }
      this.humHeard.push(note)
    } else this.humDecoySang = { at: this.tick, note }
    playPlumberCue(this.sound, HUM_SING_CUES[note]!)
  }

  /** A door hums its pitch while she stands by it. */
  private hearHumDoor() {
    const index = this.humRoom
    const room = this.mazeRooms?.[index]
    if (!room) return
    for (const side of ['left', 'right'] as const) {
      const x = (room.col + hushDoorOffset(room, side) + 0.5) * TILE
      if (Math.abs(this.hero.x - x) > HUM_DOOR_EAR) continue
      const last = this.humDoorHum
      if (
        last.room === index &&
        last.side === side &&
        this.tick - last.at < HUM_DOOR_PERIOD
      )
        return
      this.humDoorHum = { at: this.tick, room: index, side }
      playPlumberCue(this.sound, HUM_DOOR_CUES[this.humDoorNote(index, side)]!)
      return
    }
  }

  /**
   * An upright step or a hard landing on a quiet floor wakes the shades
   * asleep over it; a crouch-walk (or a slide) makes no sound.
   */
  private listenHumFloor(hall: HumHall) {
    const hero = this.hero
    if (!this.ground || Math.round(hero.y + TALL) !== HUSH_FLOOR_ROW * TILE)
      return
    const col = Math.floor(hero.x / TILE)
    const span = hall.quietFloors.find(
      (each) => col >= each.from && col <= each.to,
    )
    if (!span) return
    const landed = !this.humWasGround && this.humFallSpeed > HUM_LANDING_LOUD
    const stepped = !this.ducking && Math.abs(hero.vx) > HUM_STEP_LOUD
    if (!landed && !stepped) return
    let woke = false
    for (const foe of this.foes) {
      const shade = foe.humShade
      if (!shade || shade.awake || shade.stalker || shade.chaser) continue
      const home = Math.floor(foe.homeX / TILE)
      if (home < span.from - 2 || home > span.to + 2) continue
      shade.awake = true
      woke = true
    }
    if (!woke) return
    this.humNoises++
    playPlumberCue(this.sound, 'humShadeWake')
  }

  /** Hush Breaks: every shade wakes and more rise behind her. */
  private breakHush(breaks: { chasers: { col: number; row: number }[] }) {
    this.hushBrokeAt = this.tick
    for (const foe of this.foes)
      if (foe.humShade && !foe.humShade.stalker) foe.humShade.awake = true
    if (this.humStalker?.humShade) this.humStalker.humShade.parked = true
    for (const cell of breaks.chasers)
      this.foes.push(
        this.humShadeFoe(cell.col, cell.row, { awake: true, chaser: true }),
      )
    playPlumberCue(this.sound, 'hushBreaks')
  }

  /** The Pearl or a death: the chasers go and the house falls asleep. */
  private settleHush() {
    if (!this.humHall) return
    this.foes = this.foes.filter((foe) => !foe.humShade?.chaser)
    this.humRoom = -2
  }

  private toolBox() {
    const hero = this.hero
    const near = hero.x + this.facing * 6
    const far = hero.x + this.facing * 42
    return {
      left: Math.min(near, far),
      right: Math.max(near, far),
      top: hero.y + 2,
      bottom: hero.y + TALL,
    }
  }

  private useTool(grab = false) {
    this.cooldown = 20
    this.swing = 14
    const hero = this.hero
    if (this.heldRoller) {
      if (this.ducking && !this.headroom()) {
        this.sound.play('warn')
        return
      }
      const roller = this.heldRoller
      this.heldRoller = null
      roller.x = hero.x
      roller.y = hero.y + TALL
      roller.vy = Math.min(0, hero.vy)
      this.foes.push(roller)
      this.kick(roller, this.facing)
      return
    }
    if (this.heldFruit) {
      this.tossFruit(grab)
      return
    }
    // The Bellows Glider needs both hands while she glides: nothing is lifted.
    const free = !this.carrying && !this.bellowsGliding
    if (!this.mounted && free && this.liftFruit()) return
    // Mounted or not, free hands lift the waterspout's driftwood log.
    if (free && this.liftLog()) return
    if (!grab && this.mounted && free) {
      if (this.grabRoller(true) || this.slurpSmallFoe() || this.slurpSupply())
        return
    }
    if (grab && free && this.grabRoller()) return
    if (this.carrying) {
      this.carrying = false
      const log = this.waterspout?.log
      const isLog = log?.state === 'carried'
      if (log && isLog) log.state = 'flying'
      this.thrown.push({
        x: hero.x + this.facing * 12,
        y: hero.y - 4,
        vx: this.facing * 4.2 + hero.vx * 0.3,
        vy: -3.2,
        ...(isLog ? { log: true as const } : {}),
      })
      this.sound.play('shoot')
      return
    }
    if (this.power === 'bottled-storm') {
      this.gusts.push({
        x: hero.x + this.facing * 16,
        y: hero.y + 12,
        dir: this.facing,
        life: GUST_LIFE,
      })
      // Echo Sluice: the gust's crack is a noise.
      this.makeNoise(hero.x, hero.y + TALL / 2, true)
    }
    const box = this.toolBox()
    const inBox = (x: number, y: number) =>
      x >= box.left - 10 &&
      x <= box.right + 10 &&
      y >= box.top - 6 &&
      y <= box.bottom + 18
    let struck = false
    for (const foe of this.foes) {
      if (foe.state === 'gone' || foe.fade) continue
      if (!inBox(foe.x, foe.y - 8)) continue
      if (this.mounted && !this.toolPathClear(foe.x, foe.y - 8)) continue
      if (foe.kind === 'minnow' && foe.y >= foe.homeY) continue
      struck = true
      this.strikeFoe(foe)
    }
    for (const valve of this.valves)
      if (!valve.open && inBox(valve.x, valve.y - 8)) {
        valve.open = true
        struck = true
        this.score += 200
        this.openValveGate(valve.x)
        this.sound.play('extra')
      }
    const rowTop = Math.floor(box.top / TILE)
    const rowBottom = Math.floor((box.bottom - 1) / TILE)
    let lifted = false
    for (
      let col = Math.floor(box.left / TILE);
      col <= Math.floor(box.right / TILE);
      col++
    )
      for (let row = rowTop - 1; row <= rowBottom; row++)
        if (this.solidAt(col, row) === SOLID_SNOWBANK) {
          this.setSolid(col, row, 0)
          this.score += 40
          struck = true
        } else if (this.solidAt(col, row) === SOLID_CRATE && !lifted) {
          this.setSolid(col, row, 0)
          struck = true
          if (this.power === 'pocket-lift' || this.bosunArena) {
            this.carrying = lifted = true
            if (!this.bosunArena) this.score += 20
            continue
          }
          this.score += 70
          this.gainTokens(1)
        }
    const boss = this.boss
    if (
      boss &&
      boss.kind !== 'flange' &&
      boss.state === 'recover' &&
      Math.abs(boss.x - (box.left + box.right) / 2) < 46
    ) {
      this.hitBoss()
      struck = true
    }
    playPlumberCue(this.sound, struck ? 'strike' : 'wrench')
  }

  /** With free hands, X lifts a resting springfruit within reach. */
  private liftFruit(): boolean {
    const hero = this.hero
    const box = this.toolBox()
    const fruit = this.fruits.find(
      (candidate) =>
        candidate.state === 'resting' &&
        candidate.x >= Math.min(box.left, hero.x) - 8 &&
        candidate.x <= Math.max(box.right, hero.x) + 8 &&
        candidate.y >= hero.y + 4 &&
        candidate.y <= hero.y + TALL + 6 &&
        this.toolPathClear(candidate.x, candidate.y - 8),
    )
    if (!fruit) return false
    if (fruit.lantern && this.glowstones && this.power !== 'pocket-lift') {
      // A glowstone is too heavy for bare hands: only Pocket Lift lifts it.
      this.sound.play('blip')
      return false
    }
    fruit.state = 'held'
    fruit.vx = fruit.vy = 0
    this.heldFruit = fruit
    this.score += 20
    this.sound.play('pickup')
    return true
  }

  /** X tosses the held springfruit ahead in an arc; Down+X sets it at her feet. */
  private tossFruit(gentle: boolean) {
    const fruit = this.heldFruit
    if (!fruit) return
    const hero = this.hero
    this.heldFruit = null
    fruit.state = 'flying'
    const ahead = hero.x + this.facing * 12
    const clear = !this.fruitWall(ahead, hero.y + TALL - 2)
    fruit.x = clear ? ahead : hero.x
    if (gentle) {
      fruit.y = hero.y + TALL - 1
      fruit.vx = 0
      fruit.vy = 0
      this.sound.play('pop')
    } else {
      fruit.y = hero.y + 2
      fruit.vx = clear ? this.facing * 3.4 + hero.vx * 0.3 : 0
      fruit.vy = -3
      this.sound.play('shoot')
    }
  }

  /** A hit loosens her grip: the fruit drops where she stands. */
  private dropFruit() {
    const fruit = this.heldFruit
    if (!fruit) return
    this.heldFruit = null
    fruit.state = 'flying'
    fruit.x = this.hero.x
    fruit.y = this.hero.y + 2
    fruit.vx = 0
    fruit.vy = 0
  }

  /** Where each carryable moss lantern glows from, and how far. */
  lanternGlows(): { x: number; y: number; r: number; left: number }[] {
    return this.fruits
      .filter((fruit) => fruit.lantern && !this.lanternDimmed(fruit))
      .map((fruit) => ({
        x: fruit.x,
        y: fruit.y - 10,
        r: fruit.state === 'held' ? CARRY_LANTERN_GLOW : RESTING_LANTERN_GLOW,
        left: this.lanternBurnLeft(fruit),
      }))
  }

  /** Share (0 to 1) of a lantern's damp-air burn still left; 1 if unburned. */
  lanternBurnLeft(fruit: Springfruit): number {
    const ticks = this.lanternFlicker?.ticks
    if (!ticks || !fruit.lantern) return 1
    return Math.max(0, 1 - (fruit.burn ?? 0) / ticks)
  }

  /** A lantern burned down in damp air casts no light until it relights. */
  lanternDimmed(fruit: Springfruit): boolean {
    return !!fruit.lantern && this.lanternBurnLeft(fruit) <= 0
  }

  /** 3-2 Rootcellar's lantern-and-root mechanics, once per tick of play. */
  private updateRootcellar() {
    this.burnLanterns()
    this.swayRootCurtains()
    this.regrowRoots()
    this.thumpHare()
    this.wakeRoots()
  }

  /** Damp air burns a carried lantern down; out of it, a lantern relights. */
  private burnLanterns() {
    const damp = this.lanternFlicker
    if (!damp) return
    const left = damp.from * TILE
    const right = (damp.to + 1) * TILE
    for (const fruit of this.fruits) {
      if (!fruit.lantern) continue
      if (fruit.x < left || fruit.x >= right) {
        fruit.burn = 0
        continue
      }
      if (fruit.state !== 'held' || (fruit.burn ?? 0) >= damp.ticks) continue
      fruit.burn = (fruit.burn ?? 0) + 1
      if (fruit.burn === damp.ticks) this.sound.play('warn')
    }
  }

  /** Root curtains withdraw from lantern light and creep back without it. */
  private swayRootCurtains() {
    for (const curtain of this.rootCurtains) {
      let lit = this.autopilot
      for (let row = curtain.top; !lit && row <= curtain.bottom; row++)
        lit = this.lanternLit(
          curtain.col * TILE + TILE / 2,
          row * TILE + TILE / 2,
        )
      curtain.unlit = lit ? 0 : curtain.unlit + 1
      const open = lit || (curtain.open && curtain.unlit < ROOT_CURTAIN_CREEP)
      if (open === curtain.open) continue
      if (!open && this.curtainOccupied(curtain)) continue
      curtain.open = open
      for (let row = curtain.top; row <= curtain.bottom; row++)
        this.setSolid(curtain.col, row, open ? 0 : SOLID_BLOCK)
      if (open && !this.autopilot) this.sound.play('pop')
    }
  }

  private curtainOccupied(curtain: {
    col: number
    top: number
    bottom: number
  }): boolean {
    for (let row = curtain.top; row <= curtain.bottom; row++)
      if (this.heroOverlapsCell(curtain.col, row)) return true
    const left = curtain.col * TILE
    const right = left + TILE
    return this.fruits.some(
      (fruit) =>
        fruit.state !== 'held' &&
        fruit.x + 7 > left &&
        fruit.x - 7 < right &&
        fruit.y > curtain.top * TILE &&
        fruit.y - 14 < (curtain.bottom + 1) * TILE,
    )
  }

  /** Crumbled roots grow back, unless she stands in their way. */
  private regrowRoots() {
    if (!this.regrowingRoots.size) return
    const cols = this.stage.cols
    for (const [cell, left] of this.regrowingRoots) {
      if (left > 1) {
        this.regrowingRoots.set(cell, left - 1)
        continue
      }
      if (this.heroOverlapsCell(cell % cols, Math.floor(cell / cols))) continue
      this.solid[cell] = SOLID_FRAGILE_ICE
      this.regrowingRoots.delete(cell)
    }
  }

  /** The alcove hare thumps; within earshot, louder the nearer she stands. */
  private thumpHare() {
    const alcove = this.hareAlcove
    if (!alcove || this.tick - this.hareThumpTick < HARE_THUMP_PERIOD) return
    this.hareThumpTick = this.tick
    const x = (alcove.hare.col + 0.5) * TILE
    const y = (alcove.hare.row + 1) * TILE
    const distance = exactHypot(this.hero.x - x, this.hero.y + TALL - y)
    this.hareThumpVolume =
      distance > HARE_HEARING ? 0 : 1 - (0.8 * distance) / HARE_HEARING
    if (!this.hareThumpVolume) return
    this.hareThumpsHeard++
    const cue = PLUMBER_ACTION_CUES.hareThump
    if (!this.sound.playNotes) this.sound.play(cue.fallback)
    else
      this.sound.playNotes(
        cue.notes.map((note) => ({
          ...note,
          vol: (note.vol ?? 0.05) * this.hareThumpVolume,
        })),
      )
  }

  /** Roots Wake: root spans grow wherever lantern light reaches them. */
  private wakeRoots() {
    const spans = this.wildwaterActive ? this.wildwater?.rootsWake : undefined
    if (!spans) return
    const hero = this.hero
    for (const span of spans)
      for (let col = span.from; col <= span.to; col++) {
        const cell = span.row * this.stage.cols + col
        const lit = this.lanternLit(
          col * TILE + TILE / 2,
          span.row * TILE + TILE / 2,
        )
        if (lit) {
          this.addWildwaterTile(col, span.row, SOLID_LEDGE)
          continue
        }
        const underfoot =
          this.ground &&
          Math.abs(hero.y + TALL - span.row * TILE) < 2 &&
          hero.x + HALF > col * TILE &&
          hero.x - HALF < (col + 1) * TILE
        if (this.wildwaterCells.has(cell) && !underfoot) {
          this.solid[cell] = 0
          this.wildwaterCells.delete(cell)
        }
      }
  }

  /** Break 4-3's sealed mirror open (a Ballast Boots slam does this). */
  openMirrorCrack(): void {
    const crack = MIRROR_CRACK
    this.mirrorCracked = true
    for (let col = crack.from; col <= crack.to; col++)
      this.setSolid(col, crack.row, 0)
  }

  /** The secret exit can be seen and used (a lantern valve once lit). */
  get secretExitShown(): boolean {
    return (
      !!this.secretGoal &&
      (!this.lanternValve || this.bypassValveSeen) &&
      (!this.prismValve || this.prismLocks.every((lock) => lock.open)) &&
      (!this.mirrorHall || this.stage.code !== '4-3' || this.mirrorCracked)
    )
  }

  /** A lantern's light finds the Bypass Valve; it stays found this visit. */
  private revealBypassValve() {
    const goal = this.secretGoal
    if (!goal || !this.lanternValve || this.bypassValveSeen) return
    const dead = this.glowpipes.find((pipe) => pipe.dead)
    if (dead) {
      // Glowpipe Caverns: a glowstone brought to the dead glowpipe lights it.
      const x = (dead.col + 0.5) * TILE
      const y = ((dead.top + dead.bottom + 1) / 2) * TILE
      const near = this.fruits.some(
        (fruit) =>
          fruit.lantern &&
          Math.abs(fruit.x - x) <= DEAD_GLOWPIPE_REACH &&
          Math.abs(fruit.y - 10 - y) <= DEAD_GLOWPIPE_REACH,
      )
      if (!near) return
    } else if (!this.lanternLit(goal.x, goal.y - 12)) return
    this.bypassValveSeen = true
    this.sound.play('extra')
  }

  /** Whether a carryable moss lantern's light reaches the point (x, y). */
  lanternLit(x: number, y: number): boolean {
    return this.lanternGlows().some(
      (glow) => exactHypot(glow.x - x, glow.y - y) <= glow.r,
    )
  }

  private fruitWall(x: number, y: number): boolean {
    return isWall(this.solidAt(Math.floor(x / TILE), Math.floor(y / TILE)))
  }

  private fruitRestsOn(s: number): boolean {
    return isWall(s) || s === SOLID_LEDGE || s === SOLID_WATER
  }

  private updateFruits() {
    const hero = this.hero
    for (const fruit of this.fruits) {
      if (fruit.squash) fruit.squash--
      if (fruit.pressed) fruit.pressed--
      if (fruit.state === 'held') {
        fruit.x = hero.x
        fruit.y = hero.y - 2
        continue
      }
      if (fruit.state === 'resting' && this.stage.code === '3-f') {
        const col = Math.floor(fruit.x / TILE)
        const row = Math.floor(fruit.y / TILE)
        const belt = this.solidAt(col, row)
        const push =
          belt === SOLID_BELT_RIGHT
            ? BELT
            : belt === SOLID_BELT_LEFT
              ? -BELT
              : 0
        if (
          push &&
          !this.fruitWall(fruit.x + push + Math.sign(push) * 7, fruit.y - 8)
        )
          fruit.x += push
        if (!this.fruitRestsOn(this.solidAt(Math.floor(fruit.x / TILE), row))) {
          fruit.state = 'flying'
          fruit.vy = 0
        }
      }
      if (fruit.state !== 'flying') continue
      fruit.vy = Math.min(8, fruit.vy + GRAVITY)
      if (fruit.vx) {
        const nx = fruit.x + fruit.vx
        const edge = nx + Math.sign(fruit.vx) * 7
        if (
          this.fruitWall(edge, fruit.y - 3) ||
          this.fruitWall(edge, fruit.y - 12)
        )
          fruit.vx = 0
        else fruit.x = nx
      }
      const col = Math.floor(fruit.x / TILE)
      const ny = fruit.y + fruit.vy
      if (fruit.vy > 0) {
        const row = Math.floor(ny / TILE)
        if (
          fruit.y <= row * TILE &&
          this.fruitRestsOn(this.solidAt(col, row))
        ) {
          fruit.y = row * TILE
          fruit.vx = fruit.vy = 0
          fruit.state = 'resting'
          fruit.squash = 8
          this.sound.play('pop')
          if (fruit.parcel) this.deliverParcel(fruit)
          continue
        }
      } else if (this.fruitWall(fruit.x, ny - 14)) {
        fruit.vy = 0
        continue
      }
      fruit.y = ny
      if (fruit.y > this.stage.rows * TILE + 32) {
        fruit.x = fruit.homeX
        fruit.y = fruit.homeY
        fruit.vx = fruit.vy = 0
        fruit.state = 'resting'
      }
    }
  }

  private toolPathClear(x: number, y: number): boolean {
    const startY = this.hero.y + TALL - 10
    const dx = x - this.hero.x
    const dy = y - startY
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4)
    for (let i = 1; i <= steps; i++) {
      const col = Math.floor((this.hero.x + (dx * i) / steps) / TILE)
      const row = Math.floor((startY + (dy * i) / steps) / TILE)
      if (isWall(this.solidAt(col, row))) return false
    }
    return true
  }

  private slurpSmallFoe(): boolean {
    const hero = this.hero
    const foe = this.foes.find((candidate) => {
      const dx = (candidate.x - hero.x) * this.facing
      const small =
        candidate.kind === 'pumpbug' ||
        candidate.kind === 'cork-crab' ||
        (candidate.kind === 'minnow' && candidate.y < candidate.homeY)
      return (
        small &&
        !candidate.giant &&
        !candidate.glide &&
        !candidate.fade &&
        candidate.state !== 'gone' &&
        dx >= 0 &&
        dx <= 42 &&
        Math.abs(candidate.y - hero.y - TALL) <= 20 &&
        this.toolPathClear(candidate.x, candidate.y - 8)
      )
    })
    if (!foe) return false
    this.defeat(foe, true, 150)
    if (foe.kind === 'minnow') this.gurgle!.water = true
    else this.gainTokens(1)
    return true
  }

  private slurpSupply(): boolean {
    const gurgle = this.gurgle!
    const hero = this.hero
    const pickup = this.pickups.find((item) => {
      const dx = (item.x - hero.x) * this.facing
      return (
        !item.taken &&
        dx >= 0 &&
        dx <= 42 &&
        Math.abs(item.y - hero.y - TALL / 2) <= 20 &&
        this.toolPathClear(item.x, item.y)
      )
    })
    if (pickup) {
      pickup.x = hero.x
      pickup.y = hero.y + TALL / 2
      return true
    }
    if (gurgle.water) return false
    const row = Math.floor((hero.y + TALL + 2) / TILE)
    for (let distance = TILE; distance <= 42; distance += TILE) {
      const col = Math.floor((hero.x + distance * this.facing) / TILE)
      const x = col * TILE + TILE / 2
      const surface = row * TILE - 1
      if (
        this.solidAt(col, row) === SOLID_WATER &&
        this.toolPathClear(x, surface)
      ) {
        gurgle.water = true
        this.sound.play('pickup')
        return true
      }
    }
    return false
  }

  private grabRoller(allowLive = false): boolean {
    const hero = this.hero
    const index = this.foes.findIndex((foe) => {
      const dx = (foe.x - hero.x) * this.facing
      return (
        foe.kind === 'rivet-roller' &&
        (foe.state === 'stunned' ||
          (allowLive && (foe.state === 'walk' || foe.state === 'idle'))) &&
        (!this.mounted || this.toolPathClear(foe.x, foe.y - 8)) &&
        !foe.giant &&
        !foe.glide &&
        !foe.fade &&
        dx >= 0 &&
        dx <= 42 &&
        Math.abs(foe.y - hero.y - TALL) <= 20
      )
    })
    if (index < 0) return false
    this.heldRoller = this.foes.splice(index, 1)[0]!
    this.sound.play('pickup')
    return true
  }

  private returnHeldRoller() {
    const roller = this.heldRoller
    if (!roller) return
    this.heldRoller = null
    roller.x = roller.homeX
    roller.y = roller.homeY
    roller.vx = 0
    roller.vy = 0
    roller.timer = 300
    this.foes.push(roller)
  }

  /** A wrench or a gust landing on a foe. */
  private strikeFoe(foe: Foe) {
    if (foe.humShade) return
    if (this.tame(foe) && !TAME_KEEPS.has(foe.kind)) return this.greetTame(foe)
    if (foe.kind === 'moss-lantern') {
      if (foe.state !== 'flat') this.flatten(foe)
    } else if (foe.kind === 'gasket-golem' && foe.state !== 'stunned')
      this.loosen(foe)
    else if (foe.kind !== 'rivet-roller') this.defeat(foe, true, 150)
    else if (foe.state === 'stunned') this.kick(foe, this.facing)
    else {
      foe.state = 'stunned'
      foe.timer = 300
      foe.vx = 0
      this.score += 100
    }
  }

  /** A dropped reserve power sinks toward her and expires if she misses it. */
  private driftReserveDrops() {
    const hero = this.hero
    for (const pickup of this.pickups) {
      if (pickup.taken || pickup.falling === undefined) continue
      pickup.falling--
      if (pickup.falling <= 0) {
        pickup.taken = true
        continue
      }
      const dx = hero.x - pickup.x
      pickup.x += Math.max(-1.5, Math.min(1.5, dx * 0.08))
      if (pickup.y < hero.y + TALL / 2) pickup.y += 1.25
    }
  }

  /** A hit just cost her power: the banked reserve drops in from above. */
  private dropReserve() {
    if (!this.reserve) return
    this.pickups.push({
      x: this.hero.x,
      y: Math.max(this.cameraY + 12, this.hero.y - 120),
      kind: this.reserve,
      taken: false,
      falling: RESERVE_DROP_FRAMES,
    })
    this.reserve = null
  }

  private turnWildTap(): boolean {
    const wild = this.wildwater
    if (!wild || this.wildwaterActive || this.wildwaterSpent || !this.ground)
      return false
    if (wild.teosTap) return false
    const x = wild.tap.col * TILE + TILE / 2
    const y = wild.tap.row * TILE
    if (Math.abs(this.hero.x - x) > 12 || Math.abs(this.hero.y + TALL - y) > 3)
      return false
    if ((wild.ceilingLoop || wild.hullRoll || wild.throughPool) && this.mounted)
      return false
    if (wild.assembly && this.heldRoller) return false
    if (wild.bigTop && this.power !== 'ballast') {
      // Only the boots can carry her through the Big Top's gravity.
      this.sound.play('warn')
      return true
    }
    if (
      wild.tailwind &&
      this.power !== 'sailwing' &&
      this.power !== 'bellows'
    ) {
      // The race is flown: without the glider the tailwind only blows her off.
      this.sound.play('warn')
      return true
    }
    if (wild.inversion && (this.power !== 'tidecoat' || this.mounted)) {
      this.sound.play('warn')
      return true
    }
    if (
      (wild.tide || wild.drain) &&
      this.power !== 'tidecoat' &&
      !this.mounted
    ) {
      // The sea would swallow a heroine who cannot swim.
      this.sound.play('warn')
      return true
    }
    if (wild.paradeReversal) {
      const parade = this.paradeDef
      if (
        !parade ||
        !this.autoScroll ||
        !this.scrollFinished ||
        this.paradeRolled < parade.travel * TILE
      ) {
        this.sound.play('warn')
        return true
      }
      this.scrollFinished = false
      this.scrollWarned = false
      this.scrollRail = Math.max(0, this.hero.x - W / 2)
      this.cameraLead = 0
      this.paradeRolling = true
    }
    this.wildwaterActive = true
    this.mirrorPairTicks = 0
    if (wild.clockStops) {
      this.clockStopLandings = 0
      for (const foe of this.foes) {
        if (foe.state === 'gone' || foe.fade) continue
        const width = foe.giant ? 32 : 24
        const y = foe.y - (foe.giant ? 36 : 24)
        this.platforms.push({
          kind: 'frozen',
          x: foe.x - width / 2,
          y,
          w: width,
          baseX: foe.x - width / 2,
          baseY: y,
          sign: 1,
          dx: 0,
          dy: 0,
        })
      }
    }
    if (wild.eyeOfStorm) this.airPressure = AIR_PRESSURE_CAPACITY
    if (wild.blackoutBeat) this.blackoutStart = this.tick
    if (wild.neonRush) {
      this.neonRushStart = this.tick
      this.neonRushOrigin = this.hero.x + NEON_RUSH_LEAD
    }
    if (wild.spin) {
      this.turnGreenhouse(1)
      this.greenhouseTurn = { dir: 1, ticks: GREENHOUSE_TURN_TICKS }
    }
    for (const spot of wild.hares ?? []) {
      const x = spot.col * TILE + TILE / 2
      const y = (spot.row + 1) * TILE
      const hare: Foe = {
        kind: 'spring-hare',
        x,
        y,
        vx: 0,
        vy: 0,
        dir: -1,
        state: 'walk',
        timer: 30,
        fade: 0,
        flipped: false,
        homeX: x,
        homeY: y,
        carry: 0,
        pad: null,
      }
      this.wokenHares.push(hare)
      this.foes.push(hare)
    }
    for (const shade of wild.lampOut?.shades ?? []) {
      const x = shade.col * TILE + TILE / 2
      const y = shade.row * TILE
      this.foes.push({
        kind: 'siphon-sprite',
        wallpaperShade: true,
        x,
        y,
        vx: 0,
        vy: 0,
        dir: -1,
        state: 'walk',
        timer: 0,
        fade: 0,
        flipped: false,
        homeX: x,
        homeY: y,
        carry: 0,
        pad: null,
      })
    }
    if (wild.tentCollapse) {
      const { from, to, row } = wild.tentCollapse
      this.springs.push({
        x: ((from + to + 1) * TILE) / 2,
        y: row * TILE,
        squash: 0,
        canvasWidth: (to - from + 1) * TILE,
        ballastSensitive: true,
      })
    }
    if (wild.spunSugar) {
      const cart = this.orchardCarts[wild.spunSugar.line]
      if (cart) {
        this.platforms = this.platforms.filter((p) => p !== cart.deck)
        if (this.riding === cart.deck) this.riding = null
      }
      for (const cloud of wild.spunSugar.clouds)
        this.springs.push({
          x: (cloud.col + 0.5) * TILE,
          y: cloud.row * TILE,
          squash: 0,
          sugar: true,
        })
    }
    if (wild.washdayWind) {
      // The washing on the lines inflates into floating sails.
      for (const [i, sail] of wild.washdayWind.sails.entries()) {
        const y = sail.row * TILE + 10
        this.springs.push({
          x: (sail.col + 0.5) * TILE,
          y,
          squash: 0,
          sail: { baseY: y, phase: i * 17 },
        })
      }
      playPlumberCue(this.sound, 'tailwind')
    }
    if (wild.harvestWind) {
      this.harvestStartedAt = this.tick
      this.harvestBounces = 0
      for (let i = 0; i < HARVEST_FRUIT; i++)
        this.springs.push({ x: 0, y: 0, squash: 0, harvest: i })
      this.updateHarvestWind()
    }
    if (wild.assembly) {
      this.assemblyFoes = this.foes
      this.foes = []
      const { belt, crates } = wild.assembly
      for (let col = belt.from; col <= belt.to; col++) {
        const cell = belt.row * this.stage.cols + col
        this.assemblyFloor.set(cell, this.solid[cell]!)
        this.setSolid(col, belt.row, SOLID_BELT_RIGHT)
      }
      for (const crate of crates) {
        const x = crate.col * TILE - TILE / 2
        const y = crate.row * TILE
        this.platforms.push({
          kind: 'assembly',
          x,
          y,
          w: TILE * 2,
          baseX: x,
          baseY: y,
          sign: 1,
          dx: 0,
          dy: 0,
        })
      }
    }
    if (wild.ceilingLoop || wild.hullRoll || wild.throughPool) {
      this.ground = false
      this.ducking = false
      this.climbing = false
      this.riding = null
      this.grace = 0
      this.jumpBuffer = 0
      this.hero.vy = 0
    }
    if (wild.reverseLifts) this.liftReverseAt = this.tick
    if (wild.backflow)
      for (let index = 0; index < wild.backflow.count; index++)
        this.platforms.push({
          kind: 'stair',
          x: 0,
          y: 0,
          w: wild.backflow.width * TILE,
          baseX: 0,
          baseY: 0,
          sign: 0,
          dx: 0,
          dy: 0,
          stair: { index, started: this.tick },
        })
    if (wild.rainSplits) this.splitRain(wild.rainSplits)
    if (wild.cometRide) {
      const at = cometRideAt(wild.cometRide.path, 0, TILE)
      this.platforms.push({
        kind: 'comet',
        ...at,
        w: wild.cometRide.width * TILE,
        baseX: at.x,
        baseY: at.y,
        sign: 0,
        dx: 0,
        dy: 0,
        comet: { gone: 0, launched: false },
      })
    }
    if (wild.stormIndoors) this.stormInnFurniture(wild.stormIndoors)
    if (wild.hushBreaks) this.breakHush(wild.hushBreaks)
    if (wild.tailwind) playPlumberCue(this.sound, 'tailwind')
    if (wild.charged) playPlumberCue(this.sound, 'rodHum')
    if (wild.deadCalm) playPlumberCue(this.sound, 'deadCalm')
    if (wild.bubbling) this.ciderStartedAt = this.tick
    if (wild.juiceFlood) this.juiceStartedAt = this.tick
    if (wild.paintRuns) this.paintStartedAt = this.tick
    if (wild.wellFills) this.wellFilledAt = this.tick
    if (wild.steeping) this.floatTeaCups(wild.steeping)
    if (wild.clockHands) this.startClockHands(wild.clockHands)
    if (wild.tilt) {
      for (const { col, row } of wild.tilt.ramps)
        this.addWildwaterTile(col, row, SOLID_SLOPE_UP)
      for (const support of wild.tilt.supports)
        for (let col = support.from; col <= support.to; col++)
          this.addWildwaterTile(col, support.row, SOLID_GROUND)
      const x = wild.tilt.roller.col * TILE + TILE / 2
      const y = wild.tilt.roller.row * TILE
      const roller: Foe = {
        kind: 'pumpbug',
        x,
        y,
        vx: 0,
        vy: 0,
        dir: -1,
        state: 'walk',
        timer: 0,
        fade: 0,
        flipped: false,
        homeX: x,
        homeY: y,
        carry: 0,
        pad: null,
      }
      this.tiltRoller = roller
      this.foes.push(roller)
    }
    for (const step of wild.steps) {
      for (let col = step.from; col <= step.to; col++) {
        this.addWildwaterTile(col, step.row, SOLID_LEDGE)
      }
    }
    for (const { col, top, bottom } of wild.barnacles ?? [])
      for (let row = top; row <= bottom; row++)
        this.addWildwaterTile(col, row, SOLID_LADDER)
    if (wild.siphonStalls) {
      const { from, to, top, bottom } = wild.siphonStalls
      for (let col = from; col <= to; col++)
        for (let row = top; row <= bottom; row++)
          this.addWildwaterTile(col, row, SOLID_WATER)
    }
    if (wild.tide) {
      const { row, from, to } = wild.tide
      for (let col = from; col <= to; col++)
        for (let r = row; r < this.stage.rows; r++)
          this.addWildwaterTile(col, r, SOLID_WATER)
    }
    if (wild.freeze) {
      const { row, from, to } = wild.freeze
      for (let col = from; col <= to; col++) {
        if (this.solidAt(col, row) !== SOLID_WATER) continue
        const cell = row * this.stage.cols + col
        // Drained cells refill as water when the Wildwater ends.
        this.drainedCells.add(cell)
        this.setSolid(col, row, SOLID_ICE)
        this.wildwaterCells.add(cell)
      }
    }
    if (wild.inversion) {
      const { from, to, top, bottom, depth } = wild.inversion
      for (let col = from; col <= to; col++) {
        for (let row = bottom - depth + 1; row <= bottom; row++) {
          if (this.solidAt(col, row) !== SOLID_WATER) continue
          const cell = row * this.stage.cols + col
          this.drainedCells.add(cell)
          this.setSolid(col, row, 0)
        }
        for (let row = top; row < top + depth; row++)
          this.addWildwaterTile(col, row, SOLID_WATER)
      }
    }
    if (wild.drain) this.drainTicks = 0
    if (wild.fleet) this.launchGhostFleet(wild.fleet, wild.tap.col)
    if (wild.skipRopes) {
      this.snappedCars = this.platforms.filter((p) => p.cable?.snaps)
      this.platforms = this.platforms.filter((p) => !p.cable?.snaps)
      if (this.riding?.cable?.snaps) this.riding = null
      this.ropeBeatAt = this.tick
    }
    playPlumberCue(this.sound, 'portal')
    return true
  }

  private startClockHands(clock: NonNullable<WildwaterDef['clockHands']>) {
    for (const hand of clock.hands) {
      const deck: Platform = {
        kind: 'clock-hand',
        x: 0,
        y: 0,
        w: TILE * 3,
        baseX: (clock.col + 0.5) * TILE,
        baseY: clock.row * TILE,
        sign: 1,
        dx: 0,
        dy: 0,
        clockHand: { ...hand, started: this.tick - this.clockStoppedTicks },
      }
      const at = this.platformAt(deck, this.tick - this.clockStoppedTicks)
      deck.x = at.x
      deck.y = at.y
      this.platforms.push(deck)
    }
    this.sound.play('blip')
  }

  /** Steeping: every floating cup rests on the tea as a boat deck. */
  private floatTeaCups(tea: NonNullable<WildwaterDef['steeping']>) {
    this.teaStartedAt = this.tick
    const y = (tea.bottom + 1) * TILE - TEA_CUP_RIM
    for (const cup of tea.cups) {
      const x = cup.col * TILE
      this.platforms.push({
        kind: 'cup',
        x,
        y,
        w: cup.width * TILE,
        baseX: x,
        baseY: y,
        sign: 0,
        dx: 0,
        dy: 0,
      })
    }
    playPlumberCue(this.sound, 'spring')
  }

  /** Steeping: the tea's current surface in pixels, while it lasts. */
  teaSurface(): number | null {
    const tea = this.wildwaterActive ? this.wildwater?.steeping : undefined
    if (!tea) return null
    const filled = Math.min(1, (this.tick - this.teaStartedAt) / tea.rise)
    const floor = (tea.bottom + 1) * TILE
    return floor - (floor - tea.top * TILE) * filled
  }

  /** Ghost Fleet Sails: the wrecks refloat beside the tap as ghost decks. */
  private launchGhostFleet(fleet: GhostFleet, tapCol: number) {
    fleet.ships.forEach((ship, index) => {
      const x = ship.col * TILE
      const y = ship.row * TILE
      this.platforms.push({
        kind: 'ghost',
        x,
        y,
        w: ship.width * TILE,
        baseX: x,
        baseY: y,
        sign: 0,
        phase: index,
        dx: 0,
        dy: 0,
      })
    })
    this.fleetTick = 0
    this.fleetRail = true
    // Frame the nest at the screen's west edge, with the fleet ahead of it.
    this.scrollRail = Math.max(
      0,
      Math.min(this.stage.cols * TILE - W, (tapCol - 1) * TILE),
    )
    this.cameraLead = 0
  }

  /**
   * The fleet sails east together once it has refloated, carrying the camera
   * with it while she is aboard or hopping between decks; each ship sinks on
   * its own schedule. Falling below the fleet lets the camera go. When the
   * last ship has sunk, Wildwater ends unless the Pearl was taken.
   */
  private sailGhostShip(p: Platform, fleet: GhostFleet) {
    const ship = fleet.ships[p.phase ?? 0]!
    if (this.fleetTick >= ship.sinks) p.y += GHOST_SINK
    else if (this.fleetTick > fleet.refloat) p.x += fleet.speed
  }

  private updateGhostFleet(fleet: GhostFleet) {
    const sailing = this.fleetTick > fleet.refloat
    const gone = (p: Platform) =>
      p.kind === 'ghost' && p.y > p.baseY + GHOST_SINK_DEPTH
    if (this.riding && gone(this.riding)) {
      this.riding = null
      this.ground = false
    }
    this.platforms = this.platforms.filter((p) => !gone(p))
    const lowest = Math.max(...fleet.ships.map((ship) => ship.row))
    // Fallen below the fleet, or left behind off the screen's west edge.
    if (
      this.fleetRail &&
      (this.hero.y > (lowest + 3) * TILE ||
        this.hero.x + HALF < (this.scrollRail ?? 0))
    )
      this.fleetRail = false
    if (this.fleetRail) {
      const end = Math.max(0, this.stage.cols * TILE - W)
      this.scrollRail = Math.min(
        end,
        (this.scrollRail ?? this.camera) + (sailing ? fleet.speed : 0),
      )
    } else if (this.scrollRail !== null && !this.autoScroll)
      this.scrollRail = null
    if (!this.platforms.some((p) => p.kind === 'ghost')) this.stopWildwater()
  }

  /**
   * Low Tide: the sea falls one row at a time from the surface over
   * LOW_TIDE_TICKS, then the stranded fish start to flop as bouncy platforms.
   */
  private updateLowTide() {
    const drain = this.wildwaterActive ? this.wildwater?.drain : undefined
    if (!drain || this.drainTicks < 0 || this.drainTicks > LOW_TIDE_TICKS)
      return
    const rows = drain.bottom - drain.top + 1
    const dry = Math.min(
      rows,
      Math.floor(((this.drainTicks + 1) * rows) / LOW_TIDE_TICKS),
    )
    const cols = this.stage.cols
    for (let row = drain.top; row < drain.top + dry; row++)
      for (let col = drain.from; col <= drain.to; col++) {
        const cell = row * cols + col
        if (this.solid[cell] !== SOLID_WATER || this.drainedCells.has(cell))
          continue
        const kept = drain.keep?.some(
          (k) =>
            col >= k.from && col <= k.to && row >= k.top && row <= k.bottom,
        )
        if (kept) continue
        this.solid[cell] = 0
        this.drainedCells.add(cell)
      }
    if (this.drainTicks === LOW_TIDE_TICKS) {
      // Ledges under the old waterline are bared only once the sea is out.
      for (const step of this.wildwater?.steps ?? [])
        for (let col = step.from; col <= step.to; col++)
          this.addWildwaterTile(col, step.row, SOLID_LEDGE)
      for (const col of drain.fish)
        this.springs.push({
          x: col * TILE + TILE / 2,
          y: drain.bed * TILE,
          squash: 0,
          fish: true,
        })
      playPlumberCue(this.sound, 'spring')
    }
    this.drainTicks++
  }

  /** True once Low Tide has emptied its basin and the fish are flopping. */
  get lowTideDry(): boolean {
    return this.drainTicks > LOW_TIDE_TICKS
  }

  /** Spillway Opens: a rising water sheet lifts her until its crest. */
  private onEscalator(): boolean {
    const wild = this.wildwaterActive ? this.wildwater : undefined
    if (!wild) return false
    // Lanterns Fly swarms lift her exactly as a spillway sheet does.
    const sheets = [...(wild.escalators ?? []), ...(wild.lanternsFly ?? [])]
    if (!sheets.length) return false
    const { x, y } = this.hero
    const feet = y + TALL
    return sheets.some(
      (sheet) =>
        x >= sheet.col * TILE &&
        x < (sheet.col + sheet.width) * TILE &&
        feet > sheet.top * TILE &&
        feet <= (sheet.bottom + 1) * TILE,
    )
  }

  /** Bubbling Over: the cider's current surface in pixels, while it lasts. */
  ciderSurface(): number | null {
    const cider = this.wildwaterActive ? this.wildwater?.bubbling : undefined
    if (!cider) return null
    const filled = Math.min(1, (this.tick - this.ciderStartedAt) / cider.rise)
    const floor = (cider.bottom + 1) * TILE
    return floor - (floor - cider.top * TILE) * filled
  }

  /** The cider surface when she is in or just above it, otherwise null. */
  private ciderUnderHero(): number | null {
    const surface = this.ciderSurface()
    const cider = this.wildwater?.bubbling
    if (surface === null || !cider) return null
    const { x, y } = this.hero
    if (x < cider.from * TILE || x >= (cider.to + 1) * TILE) return null
    return y + TALL >= surface + CIDER_FLOAT - CIDER_BAND ? surface : null
  }

  /** Paint Runs: the paint's current surface in pixels, while it lasts. */
  paintSurface(): number | null {
    const paint = this.wildwaterActive ? this.wildwater?.paintRuns : undefined
    if (!paint) return null
    const filled = Math.min(1, (this.tick - this.paintStartedAt) / paint.rise)
    const floor = (paint.bottom + 1) * TILE
    return floor - (floor - paint.top * TILE) * filled
  }

  /** The paint surface when she is in or just above it, otherwise null. */
  private paintUnderHero(): number | null {
    const surface = this.paintSurface()
    const paint = this.wildwater?.paintRuns
    if (surface === null || !paint) return null
    const { x, y } = this.hero
    if (x < paint.from * TILE || x >= (paint.to + 1) * TILE) return null
    return y + TALL >= surface + PAINT_FLOAT - CIDER_BAND ? surface : null
  }

  /** Juice Flood: the juice's current surface in pixels, while it lasts. */
  juiceSurface(): number | null {
    const juice = this.wildwaterActive ? this.wildwater?.juiceFlood : undefined
    if (!juice) return null
    const filled = Math.min(1, (this.tick - this.juiceStartedAt) / juice.rise)
    const floor = (juice.bottom + 1) * TILE
    return floor - (floor - juice.top * TILE) * filled
  }

  /** Whether she is wading in Juice Flood juice (feet below its surface). */
  inJuice(): boolean {
    const surface = this.juiceSurface()
    const juice = this.wildwater?.juiceFlood
    if (surface === null || !juice) return false
    const { x, y } = this.hero
    return (
      x >= juice.from * TILE &&
      x < (juice.to + 1) * TILE &&
      y + TALL > surface + 4 &&
      y < (juice.bottom + 1) * TILE
    )
  }

  /**
   * Fruit presses (3-f Pressroom Keep): each plate follows its fixed cycle.
   * A slam crushes a heroine caught under the plate unless she holds a
   * springfruit overhead, which props it; a resting springfruit it lands on
   * is pressed and squirts out to the press's side as the plate lifts.
   */
  private updatePresses() {
    const hero = this.hero
    this.presses.forEach((press, index) => {
      const plate = pressPlate(press, this.tick)
      const left = press.col * TILE
      const right = (press.col + press.width) * TILE
      const rest = press.top * TILE
      let bottom = plate.bottom
      if (plate.state === 'lift' || plate.state === 'up')
        for (const fruit of this.fruits) {
          if (fruit.squirt !== index + 1) continue
          this.squirtFruit(fruit, press.squirt ?? 1, (press.width * TILE) / 2)
        }
      if (plate.state === 'slam' || plate.state === 'hold')
        for (const fruit of this.fruits) {
          if (fruit.state !== 'resting' || fruit.lantern) continue
          if (fruit.x < left - 1 || fruit.x > right + 1) continue
          if (fruit.y <= rest || bottom < fruit.y - 10) continue
          if (fruit.squirt === index + 1) continue
          fruit.pressed = PRESS_CHARGE
          fruit.squirt = index + 1
          fruit.squash = 12
          this.fruitsPressed++
          this.sound.play('pop')
        }
      if (plate.state === 'up' || plate.state === 'tell')
        this.pressPropped[index] = false
      else if (
        this.mode === 'play' &&
        hero.x + HALF - 3 > left &&
        hero.x - HALF + 3 < right &&
        hero.y + TALL > rest &&
        hero.y < bottom
      ) {
        if (this.heldFruit) {
          bottom = Math.max(rest, Math.min(bottom, hero.y - 12))
          if (plate.state !== 'lift' && !this.pressPropped[index]) {
            this.pressPropped[index] = true
            this.pressProps++
            this.sound.play('pop')
          }
        } else if (bottom > hero.y + 4) {
          this.sound.play('boom')
          this.die()
        }
      }
      this.pressBottoms[index] = bottom
    })
  }

  /** A pressed springfruit pops out from under a plate `half` px wide. */
  private squirtFruit(fruit: Springfruit, dir: number, half: number) {
    fruit.squirt = undefined
    if (fruit.state !== 'resting') return
    fruit.state = 'flying'
    fruit.vx = dir * Math.max(4.5, (half + 20) / 12)
    fruit.vy = -2.6
    this.sound.play('shoot')
  }

  /** Rain Splits Light: every lane's raindrops swell into platforms. */
  private splitRain(
    rain: NonNullable<NonNullable<StageDef['wildwater']>['rainSplits']>,
  ) {
    rain.lanes.forEach((_, lane) => {
      for (let index = 0; index < prismDropsPerLane(rain); index++) {
        const at = prismDropAt(rain, lane, index, 0, TILE)
        this.platforms.push({
          kind: 'raindrop',
          ...at,
          w: rain.width * TILE,
          baseX: at.x,
          baseY: at.y,
          sign: 0,
          dx: 0,
          dy: 0,
          drop: { lane, index, started: this.tick },
        })
      }
    })
  }

  /** Well Fills: the row its cloud water has risen to, or null while dry. */
  get wellSurfaceRow(): number | null {
    const well = this.wildwaterActive ? this.wildwater?.wellFills : undefined
    if (!well) return null
    const rows = well.bottom + 1 - well.top
    const risen = ((this.tick - this.wellFilledAt) / well.rise) * rows
    return well.bottom + 1 - Math.min(rows, Math.floor(risen))
  }

  private fillCloudwell() {
    const well = this.wildwater?.wellFills
    const surface = this.wellSurfaceRow
    if (!well || surface === null || surface > well.bottom) return
    for (let col = well.from; col <= well.to; col++)
      this.addWildwaterTile(col, surface, SOLID_WATER)
  }

  private addWildwaterTile(col: number, row: number, solid: number) {
    if (this.solidAt(col, row)) return
    this.setSolid(col, row, solid)
    this.wildwaterCells.add(row * this.stage.cols + col)
  }

  private lockAssemblyCrate(): boolean {
    const crate = this.riding
    if (!this.wildwaterActive || crate?.kind !== 'assembly') return false
    if (crate.sign !== 0) {
      crate.baseX = crate.x
      crate.sign = 0
      this.sound.play('pickup')
    }
    return true
  }

  private get assemblyReady(): boolean {
    return this.platforms
      .filter((platform) => platform.kind === 'assembly')
      .every((platform) => platform.sign === 0)
  }

  /**
   * Harvest Wind (GEN2-WORLDS 3-1: "every fruit drops at once and rolls
   * downhill as a bouncing avalanche she rides down"). The whole canopy lets
   * go together: every fruit falls from the branches in the same frames, lands
   * spread along the chute, then the avalanche rolls downhill as one, each
   * fruit hopping, and the leader wraps back to the top so the slope never
   * empties while she rides it down to the Pearl.
   */
  private updateHarvestWind() {
    const wind = this.wildwaterActive && this.wildwater?.harvestWind
    if (!wind) return
    const elapsed = this.tick - this.harvestStartedAt
    const drop = Math.min(1, elapsed / HARVEST_DROP_FRAMES)
    const rolled =
      Math.max(0, elapsed - HARVEST_DROP_FRAMES) / HARVEST_PERIOD_FRAMES
    const span = wind.to - wind.from
    for (const fruit of this.springs) {
      if (fruit.harvest === undefined) continue
      const progress = (fruit.harvest / HARVEST_FRUIT + rolled) % 1
      fruit.x = (wind.from + 0.5 + span * progress) * TILE
      // Downhill over the chute's upper half, then along its floor.
      const descent = Math.min(1, progress * 2)
      const slope = (wind.top + (wind.bottom - wind.top) * descent) * TILE
      const canopy = (wind.top - HARVEST_CANOPY_ROWS) * TILE
      // Fall together (accelerating), then hop down the slope.
      const fall = canopy + (slope - canopy) * drop * drop
      const hop =
        drop < 1 || descent >= 1
          ? 0
          : Math.abs(exactSin((progress * span * Math.PI) / 2)) *
            TILE *
            0.75 *
            (1 - descent)
      fruit.y = fall - hop
    }
  }

  private stopWildwater() {
    this.clearRingWave()
    if (this.crystalCells.size) this.sound.play('pop')
    this.crystalCells.clear()
    this.crystalSeeds = []
    if (this.ceilingWalking) this.hero.vy = 0.5
    this.wallWalking = false
    this.ceilingWalking = false
    if (this.snappedCars.length) {
      this.platforms.push(...this.snappedCars)
      this.snappedCars = []
    }
    for (const p of this.sortingCrates)
      if (p.sorting!.up && p.sorting!.state !== 'gone') this.stowSortingCrate(p)
    if (this.clockStopped) {
      if (this.riding?.kind === 'frozen') {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter((deck) => deck.kind !== 'frozen')
    }
    if (this.paradeReversing) {
      this.scrollRail = null
      this.scrollFinished = false
      this.scrollWarned = false
      this.paradeRolling = false
    }
    if (this.greenhouseTurned) {
      const inside = this.turnGreenhouse(-1)
      if (inside && this.mode === 'play')
        this.greenhouseTurn = { dir: -1, ticks: GREENHOUSE_TURN_TICKS }
    }
    if (this.fleetTick >= 0) {
      if (this.riding?.kind === 'ghost') {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter((p) => p.kind !== 'ghost')
      if (this.fleetRail && !this.autoScroll) this.scrollRail = null
      this.fleetTick = -1
      this.fleetRail = false
    }
    if (this.wildwater?.lampOut)
      this.foes = this.foes.filter((foe) => !foe.wallpaperShade)
    if (this.wildwater?.clockHands) {
      if (this.riding?.kind === 'clock-hand') {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter((p) => p.kind !== 'clock-hand')
    }
    if (this.platforms.some((p) => p.kind === 'cup')) {
      // Steeping: the tea drains and the cups settle back onto their shelves.
      if (this.riding?.kind === 'cup') {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter((p) => p.kind !== 'cup')
    }
    this.settleInnFurniture()
    if (this.platforms.some((p) => p.stair || p.drop || p.comet)) {
      // Backflow: the uphill steps drain back into the spillway. Rain Splits
      // Light: the coloured drops are rain again. Tail Catches: the comet goes.
      if (this.riding?.stair || this.riding?.drop || this.riding?.comet) {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter(
        (p) => !p.stair && !p.drop && !p.comet,
      )
    }
    this.settleHush()
    if (this.wokenHares.length) {
      const hares = new Set(this.wokenHares)
      this.foes = this.foes.filter((foe) => !hares.has(foe))
      this.wokenHares = []
    }
    if (this.wildwaterActive && this.wildwater?.spunSugar) {
      const cart = this.orchardCarts[this.wildwater.spunSugar.line]
      if (cart && !this.platforms.includes(cart.deck))
        this.platforms.push(cart.deck)
      this.springs = this.springs.filter((spring) => !spring.sugar)
    }
    if (this.wildwater?.washdayWind)
      this.springs = this.springs.filter((spring) => !spring.sail)
    if (this.wildwater?.tentCollapse)
      this.springs = this.springs.filter((spring) => !spring.canvasWidth)
    if (this.wildwater?.harvestWind)
      this.springs = this.springs.filter(
        (spring) => spring.harvest === undefined,
      )
    if (this.tiltRoller) {
      this.foes = this.foes.filter((foe) => foe !== this.tiltRoller)
      this.tiltRoller = null
    }
    if (this.assemblyFoes) {
      this.foes.push(...this.assemblyFoes)
      this.assemblyFoes = null
      if (this.riding?.kind === 'assembly') {
        this.riding = null
        this.ground = false
      }
      this.platforms = this.platforms.filter((p) => p.kind !== 'assembly')
      for (const [cell, solid] of this.assemblyFloor) this.solid[cell] = solid
      this.assemblyFloor.clear()
    }
    if (this.upsideParlour) {
      this.ground = false
      this.hero.vy = 0
      this.grace = 0
      this.jumpBuffer = 0
    }
    this.ceilingLoopComplete = false
    if (this.liftReverseAt !== null) {
      this.liftPhaseOffset += 2 * (this.liftReverseAt - this.tick)
      this.liftReverseAt = null
    }
    if (this.wildwater?.barnacles && this.climbing) {
      this.climbing = false
      this.ground = false
    }
    for (const cell of this.wildwaterCells) this.solid[cell] = 0
    this.wildwaterCells.clear()
    // Low Tide or Moonpool Inversion ends: the original basin refills.
    for (const cell of this.drainedCells)
      if (!this.solid[cell]) this.solid[cell] = SOLID_WATER
    this.drainedCells.clear()
    if (this.drainTicks >= 0) {
      this.springs = this.springs.filter((spring) => !spring.fish)
      this.drainTicks = -1
    }
    this.wildwaterActive = false
  }

  /**
   * Greenhouse Spin: turn the room's square interior a quarter turn, clockwise
   * (dir 1) or back (dir -1), with its tiles, the heroine and the planters
   * hanging inside it. Turned planters hang still at their new anchors.
   * Thunder Station's deck turns the same way, given as `spin`.
   * Returns whether she was inside the room.
   */
  private turnGreenhouse(dir: 1 | -1, spin = this.wildwater?.spin): boolean {
    if (!spin) return false
    const { left, top, size } = spin
    const cols = this.stage.cols
    const before: number[] = []
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++)
        before.push(this.solid[(top + j) * cols + left + i]!)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const ti = dir === 1 ? size - 1 - j : j
        const tj = dir === 1 ? i : size - 1 - i
        this.solid[(top + tj) * cols + left + ti] = before[j * size + i]!
      }
    const room = {
      left: left * TILE,
      top: top * TILE,
      right: (left + size) * TILE,
      bottom: (top + size) * TILE,
    }
    const cx = (room.left + room.right) / 2
    const cy = (room.top + room.bottom) / 2
    const turn = (x: number, y: number) =>
      dir === 1
        ? { x: cx - (y - cy), y: cy + (x - cx) }
        : { x: cx + (y - cy), y: cy - (x - cx) }
    const within = (x: number, y: number) =>
      x >= room.left && x <= room.right && y >= room.top && y <= room.bottom
    if (dir === 1) {
      for (const p of this.platforms) {
        if (p.kind !== 'planter') continue
        const anchorX = p.baseX + p.w / 2
        const anchorY = p.baseY - PLANTER_CHAIN
        if (!within(anchorX, anchorY)) continue
        this.turnedPlanters.set(p, { x: p.baseX, y: p.baseY })
        const anchor = turn(anchorX, anchorY)
        p.baseX = anchor.x - p.w / 2
        p.baseY = anchor.y + PLANTER_CHAIN
      }
    } else {
      for (const [p, home] of this.turnedPlanters) {
        p.baseX = home.x
        p.baseY = home.y
      }
      this.turnedPlanters.clear()
    }
    this.greenhouseTurned = dir === 1
    const hero = this.hero
    const middle = hero.y + TALL / 2
    if (!within(hero.x, middle)) return false
    const moved = turn(hero.x, middle)
    hero.x = moved.x
    hero.y = moved.y - TALL / 2
    hero.vx = hero.vy = 0
    this.ground = false
    this.riding = null
    this.climbing = false
    this.settleHeroInOpenAir()
    return true
  }

  /** After the room turns, nudge her body clear of any wall it overlaps. */
  private settleHeroInOpenAir() {
    const hero = this.hero
    const fits = (x: number, y: number) => {
      for (
        let row = Math.floor(y / TILE);
        row <= Math.floor((y + TALL - 1) / TILE);
        row++
      )
        for (
          let col = Math.floor((x - HALF) / TILE);
          col <= Math.floor((x + HALF - 1) / TILE);
          col++
        )
          if (isWall(this.solidAt(col, row))) return false
      return true
    }
    if (fits(hero.x, hero.y)) return
    for (let reach = 1; reach <= TILE * 2; reach++)
      for (const [dx, dy] of [
        [reach, 0],
        [-reach, 0],
        [0, -reach],
        [0, reach],
      ] as const)
        if (fits(hero.x + dx, hero.y + dy)) {
          hero.x += dx
          hero.y += dy
          return
        }
  }

  get mirrorTwinX(): number | null {
    const hall = this.mirrorHall
    if (!hall || !this.wildwaterActive || !this.wildwater?.mirrorPair)
      return null
    if (this.hero.x < hall.from * TILE || this.hero.x >= (hall.to + 1) * TILE)
      return null
    return (hall.from + hall.to + 1) * TILE - this.hero.x
  }

  /** Eye of the Storm passes once she leaves the eye's columns. */
  private passEye() {
    if (this.wildwater?.eyeOfStorm && this.wildwaterActive && !this.eyeCalm)
      this.stopWildwater()
    // Dead Calm holds only over its own rooms: leaving them, or going down a
    // pipe, lets the wind blow again.
    const calm = this.deadCalm ? this.wildwater!.deadCalm! : null
    const col = this.hero.x / TILE
    if (calm && (this.activePipeRoom || col < calm.from || col >= calm.to + 1))
      this.stopWildwater()
    // Crystal Growth likewise holds only over its own section.
    const growth = this.crystalGrowing ? this.wildwater!.crystalGrowth! : null
    if (
      growth &&
      (this.activePipeRoom || col < growth.from || col >= growth.to + 1)
    )
      this.stopWildwater()
  }

  /** In Eye of the Storm's calm every foe in the eye floats up and bobs. */
  private floatInEye(foe: Foe): boolean {
    const eye = this.wildwater?.eyeOfStorm
    if (!eye || !this.wildwaterActive) return false
    const col = foe.homeX / TILE
    if (col < eye.from || col >= eye.to + 1) return false
    const lift = foe.homeY - 3 * TILE + exactSin(this.tick / 24 + col) * 4
    foe.y += (lift - foe.y) * 0.04
    foe.vy = 0
    return true
  }

  get prismCopies() {
    const split = this.wildwaterActive ? this.wildwater?.prismSplit : undefined
    return (split?.bridges ?? []).map((bridge) => ({
      x: this.hero.x + bridge.offset * TILE,
      color: bridge.color,
      offset: bridge.offset,
    }))
  }

  private prismBridgeLit(bridge: { row: number; from: number }): boolean {
    return this.wildwaterCells.has(bridge.row * this.stage.cols + bridge.from)
  }

  private updatePrismSplit(): boolean {
    const split = this.wildwater?.prismSplit
    if (!split) return true
    for (const bridge of split.bridges) {
      if (this.prismBridgeLit(bridge)) continue
      const x = this.hero.x + bridge.offset * TILE
      if (
        !this.ground ||
        Math.abs(x - (bridge.plate.col + 0.5) * TILE) > 10 ||
        Math.abs(this.hero.y + TALL - bridge.plate.row * TILE) > 3
      )
        continue
      for (let col = bridge.from; col <= bridge.to; col++)
        this.addWildwaterTile(col, bridge.row, SOLID_LEDGE)
      playPlumberCue(this.sound, 'portal')
    }
    return split.bridges.every((bridge) => this.prismBridgeLit(bridge))
  }

  private collectWildPearl() {
    const wild = this.wildwater
    if (!wild || !this.wildwaterActive) return
    if (!this.updatePrismSplit()) return
    if (wild.clockStops && !this.clockStopLandings) return
    const pair = wild.mirrorPair
    if (pair && this.mirrorPairTicks < pair.hold) {
      const twin = this.mirrorTwinX
      const left = (pair.left + 0.5) * TILE
      const right = (pair.right + 0.5) * TILE
      const aligned =
        twin !== null &&
        this.ground &&
        Math.abs(this.hero.y + TALL - pair.row * TILE) <= 3 &&
        ((Math.abs(this.hero.x - left) <= 6 && Math.abs(twin - right) <= 6) ||
          (Math.abs(this.hero.x - right) <= 6 && Math.abs(twin - left) <= 6))
      this.mirrorPairTicks = aligned ? this.mirrorPairTicks + 1 : 0
      if (this.mirrorPairTicks < pair.hold) return
      playPlumberCue(this.sound, 'portal')
    }
    if (wild.paradeReversal && this.paradeRolled > 0) return
    if (wild.ceilingLoop && !this.ceilingLoopComplete) return
    if (wild.assembly && !this.assemblyReady) return
    if (wild.harvestWind && !this.harvestBounces) return
    const x = wild.pearl.col * TILE + TILE / 2
    const y = wild.pearl.row * TILE - 10
    if (
      Math.abs(this.hero.x - x) > 12 ||
      Math.abs(this.hero.y + TALL / 2 - y) > 18
    )
      return
    this.stopWildwater()
    this.wildwaterSpent = true
    if (!this.pearls.has(this.stage.code)) {
      this.pearls.add(this.stage.code)
      this.recordQuest('pearl-found')
      this.score += 1000
      if (!this.customLevel && !this.endless) this.remember()
    }
    playPlumberCue(this.sound, 'gear')
    if (wild.sourceTurns) this.rideSourceHome(wild.sourceTurns.home)
  }

  /** The source rights itself and its first rising water carries her back up. */
  private rideSourceHome(home: { col: number; row: number }) {
    const hero = this.hero
    hero.x = (home.col + 0.5) * TILE
    hero.y = home.row * TILE - TALL
    hero.vx = hero.vy = 0
    this.ground = true
    this.riding = null
    this.grace = 0
    this.jumpBuffer = 0
    this.cameraLead = 0
    this.camera = this.cameraTarget()
    this.cameraY = this.cameraTargetY()
    playPlumberCue(this.sound, 'portal')
  }

  /** Ticks for each row of a valve lock to drain once every wheel is turned. */
  static readonly LOCK_DRAIN_TICKS_PER_ROW = 12

  /**
   * X beside a valve-lock wheel turns it. The right next wheel stays turned;
   * a wrong one shuts every wheel again. The last wheel starts the drain.
   */
  private turnLockValve(): boolean {
    const lock = this.valveLock
    if (!lock || lock.drain >= 0 || !this.ground) return false
    const index = lock.valves.findIndex(
      (v) =>
        Math.abs(this.hero.x - v.x) <= 12 &&
        Math.abs(this.hero.y + TALL - v.y) <= 3,
    )
    if (index < 0) return false
    const valve = lock.valves[index]!
    if (valve.turned) return true
    if (index !== lock.next) {
      for (const v of lock.valves) v.turned = false
      lock.next = 0
      this.sound.play('warn')
      return true
    }
    valve.turned = true
    lock.next++
    this.sound.play('extra')
    if (lock.next === lock.valves.length) {
      lock.drain = 0
      playPlumberCue(this.sound, 'portal')
    }
    return true
  }

  /** The lock drains from the surface down, then its gate swings open. */
  private drainValveLock() {
    const lock = this.valveLock
    if (!lock || lock.drain < 0 || lock.open) return
    lock.drain++
    const { from, to, top, bottom } = lock.basin
    const per = PlumberRun.LOCK_DRAIN_TICKS_PER_ROW
    const dry = Math.min(bottom - top + 1, Math.floor(lock.drain / per))
    for (let row = top; row < top + dry; row++)
      for (let col = from; col <= to; col++)
        if (this.solidAt(col, row) === SOLID_WATER) this.setSolid(col, row, 0)
    if (dry < bottom - top + 1) return
    lock.open = true
    for (let row = lock.gate.from; row <= lock.gate.to; row++)
      this.setSolid(lock.gate.col, row, 0)
    this.score += 500
    playPlumberCue(this.sound, 'portal')
  }

  /** X beside a tide-lock wheel opens that lock's gate. */
  private turnTideLock(): boolean {
    const flight = this.tideLocks
    if (!flight || !this.ground) return false
    const lock = flight.locks.find(
      (l) =>
        Math.abs(this.hero.x - l.x) <= 12 &&
        Math.abs(this.hero.y + TALL - l.y) <= 3,
    )
    if (!lock) return false
    if (lock.open) return true
    lock.open = true
    for (let row = lock.gate.from; row <= lock.gate.to; row++)
      if (this.solidAt(lock.gate.col, row) === SOLID_GATE)
        this.setSolid(lock.gate.col, row, 0)
    this.score += 200
    this.sound.play('extra')
    if (flight.locks.every((l) => l.open)) {
      flight.done = true
      this.score += 500
      playPlumberCue(this.sound, 'portal')
    }
    return true
  }

  /**
   * The fort tide floods each basin from its bed up toward its high row and
   * drains it again on a fixed cycle; only open cells or the tide's own water
   * change. A rising tide warns once per cycle.
   */
  /** Climb the fort's rising-water escape before the arena gate opens. */
  private updateBulwarkShaft(): boolean {
    const escape = this.bulwarkShaft
    if (!escape || escape.done) return false
    const shaft = BULWARK.shaft
    const hero = this.hero
    const col = Math.floor(hero.x / TILE)
    if (escape.clock < 0) {
      if (col < shaft.from || col > shaft.to) return false
      escape.clock = 0
      this.sound.play('warn')
    }
    if (
      col >= shaft.from &&
      col <= shaft.to &&
      hero.y + TALL <= (shaft.top + 1) * TILE
    ) {
      escape.done = true
      escape.depth = 0
      for (let row = shaft.top; row <= shaft.bottom; row++)
        for (let x = shaft.from; x <= shaft.to; x++)
          if (this.solidAt(x, row) === SOLID_WATER)
            this.setSolid(x, row, SOLID_EMPTY)
      for (let row = 1; row <= shaft.bottom; row++)
        this.setSolid(shaft.gate, row, SOLID_EMPTY)
      this.sound.play('extra')
      return false
    }
    escape.clock++
    const depth = Math.max(
      0,
      Math.min(
        shaft.bottom - shaft.top + 1,
        Math.floor((escape.clock - shaft.warning) / shaft.rise) + 1,
      ),
    )
    if (depth > escape.depth) {
      escape.depth = depth
      const row = shaft.bottom - depth + 1
      for (let x = shaft.from; x <= shaft.to; x++)
        if (this.solidAt(x, row) === SOLID_EMPTY)
          this.setSolid(x, row, SOLID_WATER)
    }
    // The ladder remains climbable, but it is not a pocket of dry air.
    if (
      depth > 0 &&
      col >= shaft.from &&
      col <= shaft.to &&
      hero.y + TALL - 6 >= (shaft.bottom - depth + 1) * TILE &&
      this.power !== 'tidecoat' &&
      !this.mounted
    ) {
      this.sound.play('pop')
      this.die()
      return true
    }
    return false
  }

  private updateFortTide() {
    const tide = this.fortTide
    if (!tide) return
    tide.clock++
    tide.basins.forEach((basin, index) => {
      const rows = basin.bed - basin.high + 1
      const depth = fortTideDepth(tide.period, rows, tide.clock)
      if (depth === tide.depth[index]) return
      if (index === 0 && depth > 0 && tide.depth[index] === 0)
        this.sound.play('warn')
      tide.depth[index] = depth
      for (let row = basin.high; row <= basin.bed; row++) {
        const wet = row > basin.bed - depth
        for (let col = basin.from; col <= basin.to; col++) {
          const solid = this.solidAt(col, row)
          if (wet && solid === SOLID_EMPTY) this.setSolid(col, row, SOLID_WATER)
          else if (!wet && solid === SOLID_WATER)
            this.setSolid(col, row, SOLID_EMPTY)
        }
      }
    })
  }

  /** Ticks left before the tide comes in (null when no clock is running). */
  tideLeft(): number | null {
    const flight = this.tideLocks
    if (!flight || flight.clock < 0 || flight.done) return null
    return Math.max(0, flight.ticks - flight.clock)
  }

  /**
   * Crossing the flight's first column starts the tide clock; at zero, with a
   * gate still shut, the tide sweeps her away (a death refloods the flight).
   * Returns true when it does.
   */
  private runTideClock(): boolean {
    const flight = this.tideLocks
    if (!flight || flight.done || this.activePipeRoom) return false
    if (flight.clock < 0) {
      if (this.hero.x < flight.start) return false
      flight.clock = 0
      this.sound.play('warn')
    }
    flight.clock++
    const left = flight.ticks - flight.clock
    if (left === 300) this.sound.play('warn')
    if (left > 0) return false
    this.die()
    return true
  }

  /**
   * A kicked rivet roller slamming the rusted valve turns it: the gutter
   * ledges unfold, and the roller is spent against the valve.
   */
  private strikeRustValve(roller: Foe) {
    const valve = this.rustValve
    if (!valve || valve.open) return
    if (Math.abs(roller.x - valve.x) > 18 || Math.abs(roller.y - valve.y) > 12)
      return
    valve.open = true
    for (const ledge of valve.ledges)
      for (let col = ledge.from; col <= ledge.to; col++)
        if (!this.solidAt(col, ledge.row))
          this.setSolid(col, ledge.row, SOLID_LEDGE)
    roller.fade = 20
    this.score += 500
    this.sound.play('extra')
    playPlumberCue(this.sound, 'portal')
  }

  get gearPressOpen(): boolean {
    const press = this.gearPress
    return !press || this.tick % press.period >= press.period - press.open
  }

  private collectPickups() {
    const hero = this.hero
    this.driftReserveDrops()
    if (this.gearFlash) this.gearFlash--
    const gear = this.gear
    if (
      gear &&
      !gear.taken &&
      !gear.hanging &&
      this.gearPressOpen &&
      Math.abs(gear.x - hero.x) < 16 &&
      gear.y > hero.y - 12 &&
      gear.y < hero.y + TALL + 10
    ) {
      gear.taken = true
      this.recordQuest('gear-found')
      this.gears.add(this.stage.code)
      this.score += 1000
      this.gearFlash = 120
      if (!this.demo) this.remember()
      if (!this.endless) {
        this.feat('first-gear')
        this.progressFeats()
      }
      playPlumberCue(this.sound, 'gear')
    }
    for (const pickup of this.pickups) {
      if (pickup.taken && pickup.booth) {
        if (pickup.restock) pickup.restock--
        else pickup.taken = false
      }
      if (pickup.taken) continue
      if (Math.abs(pickup.x - hero.x) > 15) continue
      if (pickup.y < hero.y - 10 || pickup.y > hero.y + TALL + 8) continue
      if (pickup.booth && pickup.kind === this.power) continue
      pickup.taken = true
      if (pickup.booth) pickup.restock = BOOTH_RESTOCK_TICKS
      this.score += 100
      if (pickup.kind === 'heart')
        this.hearts = Math.min(this.heartCapacity, this.hearts + 1)
      else {
        // Already powered: the power she had is banked in the reserve box.
        if (this.power) this.reserve = this.power
        this.power = pickup.kind
        this.carrying = false
      }
      playPlumberCue(this.sound, pickup.kind === 'heart' ? 'heart' : 'power')
    }
  }

  /**
   * Brass keys and padlocked bolts. Touching a waiting key while her hands are
   * free picks it up; it rides above her head. Touching any padlocked bolt cell
   * while holding one spends the key and opens that whole connected bolt. A hit
   * sends the held key back to where it started, so a key can never be lost in
   * a pit (and a death reloads the stage, keys and bolts with it).
   */
  private updateKeys() {
    const hero = this.hero
    const held = this.heldKey
    if (held) {
      held.x = hero.x
      held.y =
        hero.y - (this.carrying || this.heldRoller || this.heldFruit ? 28 : 8)
      if (held.wheel) return
      const left = Math.floor((hero.x - HALF - 2) / TILE)
      const right = Math.floor((hero.x + HALF + 2) / TILE)
      const top = Math.floor((hero.y - 2) / TILE)
      const bottom = Math.floor((hero.y + TALL + 1) / TILE)
      for (let col = left; col <= right; col++)
        for (let row = top; row <= bottom; row++)
          if (this.solidAt(col, row) === SOLID_LOCK) {
            this.openBolt(col, row)
            held.state = 'used'
            this.heldKey = null
            return
          }
      return
    }
    if (this.bellowsGliding) return
    for (const key of this.keys) {
      if (key.state !== 'waiting') continue
      if (Math.abs(key.x - hero.x) > 14) continue
      if (key.y < hero.y - 10 || key.y > hero.y + TALL + 8) continue
      key.state = 'held'
      this.heldKey = key
      if (!key.wheel) this.score += 50
      playPlumberCue(this.sound, 'key')
      return
    }
  }

  /** Open every padlocked cell connected (side by side or stacked) to this one. */
  private openBolt(col: number, row: number) {
    const stack = [[col, row]]
    while (stack.length) {
      const [c, r] = stack.pop()!
      if (this.solidAt(c!, r!) !== SOLID_LOCK) continue
      this.setSolid(c!, r!, 0)
      stack.push([c! + 1, r!], [c! - 1, r!], [c!, r! + 1], [c!, r! - 1])
    }
    this.boltsOpened++
    this.score += 150
    playPlumberCue(this.sound, 'bolt')
  }

  /** A hit (or anything that loosens her grip) returns the key to its start. */
  private sendKeyHome() {
    const key = this.heldKey
    if (!key) return
    key.x = key.homeX
    key.y = key.homeY
    key.state = 'waiting'
    this.heldKey = null
  }

  private collectAirCanisters() {
    if (!this.stage.space) return
    const x = this.hero.x
    const y = this.hero.y + TALL / 2
    this.airDockActive = false
    for (const dock of this.airDocks) {
      if (exactHypot(x - dock.x, y - dock.y) > 40) continue
      this.airDockActive = true
      this.airPressure = Math.min(
        AIR_PRESSURE_CAPACITY,
        this.airPressure + AIR_DOCK_RECHARGE,
      )
    }
    for (const canister of this.airCanisters) {
      if (canister.taken) continue
      if (Math.abs(x - canister.x) > 16 || Math.abs(y - canister.y) > 18)
        continue
      canister.taken = true
      this.airPressure = Math.min(
        AIR_PRESSURE_CAPACITY,
        this.airPressure + AIR_CANISTER_REFILL,
      )
      this.score += 125
      this.sound.play('extra')
    }
  }

  private updateGusts() {
    for (const gust of this.gusts) {
      gust.x += gust.dir * 4.2
      gust.y += (gust.rise ?? 0) * 4.2
      gust.life--
      if (this.jamWeathercock(gust)) {
        gust.life = 0
        continue
      }
      const col = Math.floor(gust.x / TILE)
      const row = Math.floor(gust.y / TILE)
      if (this.ricochetGust(gust, col, row)) continue
      const s = this.solidAt(col, row)
      const panel = this.stormPanel
      const room = this.mazeRooms?.[this.hushRoom]
      if (
        this.lighthouseLens &&
        room &&
        gust.life > 0 &&
        col === room.col + LIGHTHOUSE_LENS_OFFSET &&
        row === HUSH_FLOOR_ROW - 1
      ) {
        this.lensTurns++
        this.lightLensStair()
        gust.life = 0
        playPlumberCue(this.sound, 'portal')
        const hatch = this.lighthouseHatch
        if (
          hatch &&
          !this.lighthouseHatchOpen &&
          this.hushRoom === hatch.room &&
          this.lensTurns >= hatch.turns
        ) {
          // The beam's third sweep unseals the roof: the rungs run on through.
          this.lighthouseHatchOpen = true
          this.setSolid(hatch.col - 1, hatch.row, 0)
          this.setSolid(hatch.col, hatch.row, SOLID_LADDER)
          this.setSolid(hatch.col + 1, hatch.row, 0)
          playPlumberCue(this.sound, 'checkpoint')
        }
      } else if (
        gust.life > 0 &&
        panel &&
        !this.stormPanelOpen &&
        col === panel.col &&
        row >= panel.top &&
        row <= panel.bottom
      ) {
        for (let y = panel.top; y <= panel.bottom; y++)
          this.setSolid(panel.col, y, 0)
        this.stormPanelOpen = true
        gust.life = 0
        playPlumberCue(this.sound, 'portal')
      } else if (s === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
        gust.life = 0
      } else if (isWall(s)) {
        gust.life = 0
        // Echo Sluice: a gust that cracks against a noise gate rings it.
        if (this.echoGateAt(col)) this.makeNoise(gust.x, gust.y, true)
      }
      for (const foe of this.foes) {
        if (!gust.life || foe.state === 'gone' || foe.fade) continue
        if (foe.kind === 'minnow' && foe.y >= foe.homeY) continue
        if (Math.abs(foe.x - gust.x) > 14 || Math.abs(foe.y - 10 - gust.y) > 20)
          continue
        this.strikeFoe(foe)
        gust.life = 0
      }
      if (this.pressureGust(gust)) continue
      // Only a gust that reaches the valve turns it, not one passing a floor above or below.
      for (const valve of this.valves)
        if (
          !valve.open &&
          Math.abs(valve.x - gust.x) < 14 &&
          Math.abs(valve.y - 8 - gust.y) < 20
        ) {
          valve.open = true
          this.score += 200
          this.openValveGate(valve.x)
          this.sound.play('extra')
        }
      const boss = this.boss
      if (
        gust.life &&
        boss &&
        boss.state === 'recover' &&
        Math.abs(boss.x - gust.x) < 26
      ) {
        this.hitBoss()
        gust.life = 0
      }
    }
    this.gusts = this.gusts.filter((g) => g.life > 0)
  }

  /**
   * Silica Steps: index the reflecting pools' hidden stones and the crystal
   * faces, and set up each prism lock with its Bottled Storm vial.
   */
  private loadSilica(def: StageDef, cols: number) {
    this.silicaPools = def.silicaPools ?? []
    this.silicaHidden.clear()
    for (const pool of this.silicaPools)
      for (const stone of pool.stones)
        for (let col = stone.from; col <= stone.to; col++)
          this.silicaHidden.add(stone.row * cols + col)
    this.crystalFaces.clear()
    for (const face of def.crystalFaces ?? [])
      this.crystalFaces.set(face.row * cols + face.col, face.face)
    this.ricochets = 0
    this.prismLocks = (def.prismLocks ?? []).map((lock) => {
      const vial: Pickup = {
        x: (lock.vial.col + 0.5) * TILE,
        y: (lock.vial.row + 1) * TILE - 8,
        kind: 'bottled-storm',
        taken: false,
      }
      this.pickups.push(vial)
      return { def: lock, lit: lock.prisms.map(() => -1), open: false, vial }
    })
  }

  /** The pool a tile column lies in, if any. */
  silicaPoolAt(col: number) {
    return this.silicaPools.find((pool) => col >= pool.from && col <= pool.to)
  }

  /** Whether the Gear hangs over a pool, so only the water shows it. */
  private get gearInPool(): boolean {
    const gear = this.gear
    if (!gear) return false
    const pool = this.silicaPoolAt(Math.floor(gear.x / TILE))
    return !!pool && gear.y < pool.surface * TILE
  }

  /**
   * A gust entering a crystal face turns through a right angle and carries
   * on afresh; one reaching a prism lights it. True when the gust is spent.
   */
  private ricochetGust(gust: Gust, col: number, row: number): boolean {
    if (!this.crystalFaces.size && !this.prismLocks.length) return false
    const cell = row * this.stage.cols + col
    if (gust.cell === cell || gust.life <= 0) return false
    gust.cell = cell
    for (const lock of this.prismLocks) {
      const index = lock.def.prisms.findIndex(
        (prism) => prism.col === col && prism.row === row,
      )
      if (index < 0) continue
      if (!lock.open) {
        lock.lit[index] = this.tick
        playPlumberCue(this.sound, 'prismRing')
      }
      gust.life = 0
      return true
    }
    const face = this.crystalFaces.get(cell)
    if (!face) return false
    const dx = gust.dir
    const dy = gust.rise ?? 0
    gust.dir = face === '/' ? -dy : dy
    gust.rise = face === '/' ? -dx : dx
    gust.x = (col + 0.5) * TILE
    gust.y = (row + 0.5) * TILE
    gust.life = GUST_LIFE
    this.ricochets++
    playPlumberCue(this.sound, 'crystalPing')
    return false
  }

  /**
   * Prism locks: a timed prism goes dark `hold` ticks after it was lit; with
   * every prism lit together the crystal door opens for good. A spent vial
   * fills again beside a shut lock whenever she has no Bottled Storm.
   */
  private updatePrismLocks() {
    for (const lock of this.prismLocks) {
      if (lock.open) continue
      const hold = lock.def.hold
      if (hold)
        lock.lit = lock.lit.map((at) =>
          at >= 0 && this.tick - at >= hold ? -1 : at,
        )
      if (lock.lit.every((at) => at >= 0)) {
        lock.open = true
        const { door } = lock.def
        for (let row = door.top; row <= door.bottom; row++)
          this.setSolid(door.col, row, 0)
        playPlumberCue(this.sound, 'portal')
        continue
      }
      const vial = lock.vial
      if (
        vial.taken &&
        this.power !== 'bottled-storm' &&
        Math.abs(this.hero.x - vial.x) > 3 * TILE
      )
        vial.taken = false
    }
  }

  /** Through the Pool ends once she leaves the roof or rises into a skylight. */
  private passThroughPool() {
    const span = this.wildwater?.throughPool
    if (!span || !this.wildwaterActive) return
    const col = Math.floor(this.hero.x / TILE)
    const lost = this.hero.y < (span.roof + 1) * TILE - 4
    if (!lost && col >= span.from && col <= span.to) return
    this.stopWildwater()
    // Up into a skylight, she drops straight back down through it.
    if (lost) this.hero.vx = 0
  }

  /**
   * Pilot: the next prism a shut lock ahead still needs, and where to shoot
   * it from. Null when no lock waits within reach.
   */
  private pilotPrismShot(): {
    lock: PrismLockState
    shot: { row: number; from: number; to: number }
  } | null {
    const col = Math.floor(this.hero.x / TILE)
    for (const lock of this.prismLocks) {
      if (lock.open || lock.def.door.col < col) continue
      if (lock.def.door.col - col > 40) return null
      const index = lock.lit.findIndex((at) => at < 0)
      if (index < 0) return null
      const shot = lock.def.prisms[index]!.shot
      if (col < Math.min(shot.from, lock.def.vial.col) - 12) return null
      return { lock, shot }
    }
    return null
  }

  private updateThrown() {
    const hero = this.hero
    for (const crate of this.thrown) {
      crate.vy = Math.min(9, crate.vy + GRAVITY)
      crate.x += crate.vx
      crate.y += crate.vy
      const col = Math.floor(crate.x / TILE)
      const row = Math.floor((crate.y + 8) / TILE)
      const spout = this.waterspout
      if (
        crate.log &&
        spout &&
        crate.vy > 0 &&
        crate.x >= spout.left &&
        crate.x < spout.right &&
        crate.y + 8 >= spout.surface
      ) {
        crate.y = 1e9
        this.launchSpoutLog()
        continue
      }
      let done = false
      for (const foe of this.foes) {
        if (done || foe.state === 'gone' || foe.fade) continue
        if (
          Math.abs(foe.x - crate.x) > 16 ||
          Math.abs(foe.y - 10 - crate.y) > 18
        )
          continue
        this.defeat(foe, true, 200)
        done = true
      }
      const boss = this.boss
      if (
        !done &&
        boss &&
        boss.state === 'recover' &&
        Math.abs(boss.x - crate.x) < 26 &&
        crate.y > boss.y - 70
      ) {
        this.hitBoss(false, !crate.log)
        done = true
      }
      const s = this.solidAt(col, row)
      if (!done && s === SOLID_CRATE) {
        this.setSolid(col, row, 0)
        this.score += 70
        this.gainTokens(1)
        done = true
      } else if (!done && (isWall(s) || s === SOLID_LEDGE)) {
        const restRow = row - 1
        const overHero =
          Math.abs(hero.x - (col * TILE + 8)) < HALF + 8 &&
          hero.y < (restRow + 1) * TILE &&
          hero.y + TALL > restRow * TILE
        if (
          !crate.log &&
          crate.vy > 0 &&
          !this.solidAt(col, restRow) &&
          !overHero
        )
          this.setSolid(col, restRow, SOLID_CRATE)
        done = true
        this.sound.play('boom')
        // Echo Sluice: a dropped crate's thud is the one soft noise.
        if (!crate.log) this.makeNoise(crate.x, crate.y + 8, false)
      }
      if (done || crate.y > this.stage.rows * TILE) crate.y = 1e9
    }
    this.thrown = this.thrown.filter((c) => c.y < 1e8)
  }

  private collectTokens() {
    const hero = this.hero
    for (const token of this.tokensOnMap) {
      if (token.taken) continue
      if (Math.abs(token.x - hero.x) > 15) continue
      if (token.y < hero.y - 10 || token.y > hero.y + TALL + 8) continue
      token.taken = true
      this.score += 50
      if (!this.gainTokens(1)) playPlumberCue(this.sound, 'token')
    }
  }

  /**
   * Every hundred tokens is a life, whether picked up, smashed out of a crate
   * or won back from a thief.
   */
  private gainTokens(count: number): boolean {
    this.recordQuest('token-gained', count)
    this.tokens += count
    if (this.tokens < 100) return false
    this.lives += Math.floor(this.tokens / 100)
    this.tokens %= 100
    this.feat('hundred-tokens')
    playPlumberCue(this.sound, 'extraLife')
    return true
  }

  private kick(foe: Foe, dir: number) {
    foe.state = 'kicked'
    foe.dir = dir
    foe.timer = 420
    foe.vx = dir * 4.6
    this.score += 100
    this.sound.play('boom')
  }

  private defeat(foe: Foe, flipped: boolean, points: number) {
    foe.fade = 30
    foe.flipped = flipped
    this.score += points + (foe.giant ? 200 : 0)
    this.release(foe)
    this.sound.play('pop')
  }

  /**
   * A foe leaving play lets go of what it held: a flattened lantern's step goes
   * with it (no invisible floor left behind) and a thief drops its tokens.
   */
  private release(foe: Foe) {
    if (foe.pad) {
      this.platforms = this.platforms.filter((p) => p !== foe.pad)
      if (this.riding === foe.pad) this.riding = null
      foe.pad = null
    }
    if (foe.carry) {
      this.gainTokens(foe.carry)
      foe.carry = 0
    }
  }

  private flatten(foe: Foe) {
    foe.state = 'flat'
    foe.timer = 360
    foe.pad = {
      kind: 'lantern',
      x: foe.x - 16,
      y: foe.y - 9,
      w: 32,
      baseX: foe.x - 16,
      baseY: foe.y - 9,
      sign: 1,
      dx: 0,
      dy: 0,
    }
    this.platforms.push(foe.pad)
    this.score += 50
    this.sound.play('pop')
  }

  /** A gasket golem's first hit knocks its armour plate loose. */
  private loosen(foe: Foe) {
    foe.state = 'stunned'
    foe.timer = 180
    this.score += 100
    this.sound.play('pop')
  }

  /** A hare born in the stage's hutch never hops out of it. */
  private keepInHutch(foe: Foe) {
    const hutch = this.hareHutch
    if (!hutch || foe.homeX < hutch.left || foe.homeX >= hutch.right) return
    const half = foe.giant ? 14 : 9
    if (foe.x < hutch.left + half) {
      foe.x = hutch.left + half
      foe.dir = 1
    } else if (foe.x > hutch.right - half) {
      foe.x = hutch.right - half
      foe.dir = -1
    }
  }

  /** Walk, fall and turn; returns true when it is standing on something. */
  private walkFoe(
    foe: Foe,
    speed: number,
    turnAtEdge: boolean,
    fall = 9,
  ): boolean {
    foe.vx = foe.dir * speed
    const halfWidth = foe.giant ? 14 : 9
    const height = foe.giant ? 32 : 16
    const body: Body = { x: foe.x, y: foe.y - height, vx: foe.vx, vy: foe.vy }
    if (speed && this.moveX(body, halfWidth, height, foe.vx, foe.vy === 0))
      foe.dir *= -1
    else if (speed && turnAtEdge && foe.vy === 0) {
      const aheadCol = Math.floor((body.x + foe.dir * 10) / TILE)
      const belowRow = Math.floor((foe.y + 2) / TILE)
      const s = this.solidAt(aheadCol, belowRow)
      if (!isWall(s) && !isSlope(s) && s !== SOLID_LEDGE && s !== SOLID_BRIDGE)
        foe.dir *= -1
    }
    body.vy = Math.min(fall, foe.vy + GRAVITY)
    const landed = this.moveY(body, halfWidth, height, body.vy) === 'land'
    if (landed) body.vy = 0
    foe.x = body.x
    foe.y = body.y + height
    foe.vy = body.vy
    return landed
  }

  /**
   * The open tap a teacup formation drifts toward. A tap is a valve switch
   * the heroine has wrenched (or gusted) open: `valves` are the only taps in
   * the engine with an open/shut state, so "open tap" means `valve.open`.
   * Only taps within TEACUP_RANGE of the formation's centre count, and in a
   * Hush House only taps in the same room (its walls are solid to her).
   */
  teacupTap(foe: Foe): { x: number; y: number } | null {
    const cup = foe.teacup
    if (!cup) return null
    const cx = foe.homeX - cup.dx
    const cy = foe.homeY - cup.dy
    const room = this.mazeRooms ? this.hushRoomAt(cx) : -1
    let best: { x: number; y: number } | null = null
    let bestDistance = TEACUP_RANGE
    for (const valve of this.valves) {
      if (!valve.open) continue
      if (room >= 0 && this.hushRoomAt(valve.x) !== room) continue
      const distance = exactHypot(valve.x - cx, valve.y - cy)
      if (distance > bestDistance) continue
      best = valve
      bestDistance = distance
    }
    return best
  }

  /** Drift with the formation toward the nearest open tap, bobbing as it goes. */
  private moveTeacup(foe: Foe) {
    const cup = foe.teacup!
    foe.timer++
    const tap = this.teacupTap(foe)
    foe.vx = 0
    if (tap) {
      // Every cup in a formation shares the same displacement to its slot
      // above the tap and the same speed, so the spacing holds en route.
      const dx = tap.x + cup.dx - foe.homeX
      const dy = tap.y - TEACUP_HOVER + cup.dy - foe.homeY
      const distance = exactHypot(dx, dy)
      if (distance > 0.01) {
        const step = Math.min(TEACUP_SPEED, distance)
        foe.vx = (dx / distance) * step
        foe.homeX += foe.vx
        foe.homeY += (dy / distance) * step
        foe.dir = dx < 0 ? -1 : 1
      }
    }
    foe.x = foe.homeX
    foe.y = foe.homeY + exactSin(foe.timer / 20 + cup.phase) * TEACUP_BOB
  }

  /** Downhill direction of the ramp under a foe's feet, or 0 off a ramp. */
  private rampDownhill(foe: Foe): number {
    const col = Math.floor(foe.x / TILE)
    for (const row of [
      Math.floor((foe.y - 1) / TILE),
      Math.floor((foe.y + 1) / TILE),
    ]) {
      const tile = this.solidAt(col, row)
      if (tile === SOLID_SLOPE_UP) return -1
      if (tile === SOLID_SLOPE_DOWN) return 1
    }
    return 0
  }

  /**
   * 1-1's downhill finish: a crest pumpbug waits until she reaches the hill,
   * then charges. On a ramp it turns downhill and gains speed up to RUSH_MAX;
   * on the flat it bleeds speed back to a normal patrol.
   */
  private moveRusher(foe: Foe, rush: NonNullable<Foe['rush']>) {
    if (foe.state === 'idle') {
      if (this.hero.x >= this.slopeRush!.wake * TILE && rush.delay-- <= 0)
        foe.state = 'walk'
      this.walkFoe(foe, 0, false)
      return
    }
    const downhill = foe.vy === 0 ? this.rampDownhill(foe) : 0
    if (downhill) {
      foe.dir = downhill
      rush.speed = Math.min(RUSH_MAX, rush.speed + RUSH_ACCEL)
    } else rush.speed = Math.max(PUMPBUG_WALK, rush.speed - RUSH_DRAG)
    this.walkFoe(foe, rush.speed, rush.speed <= PUMPBUG_WALK)
  }

  private moveFoe(foe: Foe) {
    const hero = this.hero
    if (foe.teacup) {
      this.moveTeacup(foe)
      return
    }
    if (foe.humShade) {
      this.moveHumShade(foe, foe.humShade)
      return
    }
    if (foe.wallpaperShade) {
      const cellar = this.hushCellar!
      const inside =
        hero.x > (cellar.first + 1) * TILE && hero.x < cellar.last * TILE
      if (inside && this.ground && Math.abs(hero.vx) < 0.15) {
        foe.dir = hero.x < foe.x ? -1 : 1
        this.walkFoe(foe, 1.4, true)
      } else {
        foe.vx = 0
      }
      return
    }
    if (foe.glide) {
      if (foe.carry) {
        // A glider that stole tokens patrols its line from edge to edge, back
        // over the spot it struck, until she catches it.
        const right = this.stage.cols * TILE - TILE
        foe.x = Math.max(TILE, Math.min(right, foe.x + foe.dir * 1.3))
        if (foe.x <= TILE) foe.dir = 1
        else if (foe.x >= right) foe.dir = -1
      } else {
        if (hero.x > foe.x - 400) foe.x -= 1.3
        foe.dir = -1
      }
      foe.y = foe.homeY + exactSin(this.tick / 9) * 1.5
      return
    }
    switch (foe.kind) {
      case 'pumpbug': {
        if (foe.rush) {
          this.moveRusher(foe, foe.rush)
          return
        }
        const tilt = this.wildwaterActive && this.wildwater?.tilt
        const downhill =
          tilt &&
          this.rampFloor(foe.x, 9, foe.y - 1, foe.y + TILE) !== undefined
        if (downhill) {
          foe.dir = -1
          this.walkFoe(foe, 3.2, false)
        } else if (foe === this.tiltRoller && foe.x < TILE * 2) {
          foe.state = 'gone'
        } else {
          this.walkFoe(foe, PUMPBUG_WALK, true)
        }
        return
      }
      case 'cork-crab':
        this.walkFoe(foe, foe.tending ? 0 : 0.8, true)
        return
      case 'rivet-roller': {
        if (foe.state === 'idle' && Math.abs(hero.x - foe.x) < 190) {
          foe.state = 'walk'
          foe.dir = hero.x < foe.x ? -1 : 1
        }
        if (foe.state === 'stunned' && --foe.timer <= 0) foe.state = 'walk'
        if (foe.state === 'kicked' && --foe.timer <= 0) {
          foe.fade = 20
          return
        }
        const speed =
          foe.state === 'kicked'
            ? 4.6
            : foe.state === 'walk'
              ? this.boss?.kind === 'flange' && this.locked && this.boss.hp <= 1
                ? 2
                : 1.5
              : 0
        this.walkFoe(foe, speed, false)
        return
      }
      case 'minnow': {
        foe.timer++
        if (foe.y >= foe.homeY && foe.timer % 170 === 0) foe.vy = -9.6
        if (foe.vy || foe.y < foe.homeY) {
          foe.vy += GRAVITY * 0.9
          foe.y += foe.vy
          if (foe.y >= foe.homeY) {
            foe.y = foe.homeY
            foe.vy = 0
          }
        }
        foe.x = foe.homeX + exactSin(foe.timer / 30) * 6
        return
      }
      case 'glass-gull': {
        foe.timer = Math.max(0, foe.timer - 1)
        if (foe.state === 'swoop') {
          foe.x += foe.vx
          foe.y += foe.vy
          if (!foe.timer || foe.y > foe.homeY + 150) {
            foe.state = 'walk'
            foe.timer = 120
          }
          return
        }
        const speed = foe.carry ? 2 : 1.1
        if (foe.carry) foe.dir = foe.x < hero.x ? -1 : 1
        else if (Math.abs(foe.x - foe.homeX) > 120)
          foe.dir = foe.x < foe.homeX ? 1 : -1
        foe.x += foe.dir * speed
        // A fleeing thief is cornered at the stage's edge, never lost off it.
        if (foe.carry)
          foe.x = Math.max(TILE, Math.min(this.stage.cols * TILE - TILE, foe.x))
        const rest = foe.homeY + exactSin(this.tick / 20 + foe.homeX) * 6
        foe.y += Math.max(-1.6, Math.min(1.6, rest - foe.y))
        const dx = hero.x - foe.x
        const dy = hero.y + 8 - foe.y
        if (!foe.carry && !foe.timer && Math.abs(dx) < 70 && dy > 20) {
          // A rider on a drifting deck is led by where the deck will carry
          // her by the time the dive arrives.
          const drift =
            this.riding?.kind === 'drift' || this.riding?.kind === 'cart'
              ? this.riding.dx
              : 0
          const aim = dx + (drift * exactHypot(dx, dy)) / 2.6
          const d = exactHypot(aim, dy) || 1
          foe.state = 'swoop'
          foe.vx = (aim / d) * 2.6
          foe.vy = (dy / d) * 2.6
          foe.timer = 70
          foe.dir = dx < 0 ? -1 : 1
        }
        return
      }
      case 'moss-lantern':
        if (foe.state === 'flat') {
          if (--foe.timer <= 0) {
            foe.state = 'walk'
            this.release(foe)
          }
          return
        }
        foe.timer++
        if (foe.vy === 0 && foe.timer % 90 === 0) foe.vy = -4
        this.walkFoe(foe, 0, false)
        return
      case 'gasket-golem': {
        const rider = foe.paradeGolem
        const deck = rider && this.paradeFloats[rider.float]
        if (rider && deck) {
          if (foe.state === 'stunned') {
            if (--foe.timer <= 0) foe.state = 'walk'
          } else {
            rider.offset += foe.dir * 0.45
            if (rider.offset <= 12 || rider.offset >= deck.w - 12) {
              rider.offset = Math.max(12, Math.min(deck.w - 12, rider.offset))
              foe.dir *= -1
            }
          }
          foe.x = deck.x + rider.offset
          foe.y = deck.y
          foe.vx = foe.state === 'stunned' ? 0 : foe.dir * 0.45
          foe.vy = 0
          return
        }
        const falling = foe.vy
        if (foe.state === 'stunned') {
          if (--foe.timer <= 0) foe.state = 'walk'
          this.walkFoe(foe, 0, true)
        } else this.walkFoe(foe, foe.tossed ? 0 : 0.45, true)
        if (foe.tossed && falling > 0 && foe.vy === 0) {
          foe.tossed = false
          this.seesawLanding(foe.x, foe.y)
        }
        return
      }
      case 'umbrella-mite':
        this.walkFoe(foe, 0.7, false, 1.1)
        return
      case 'puddle-mimic': {
        const dx = hero.x - foe.x
        if (foe.state === 'idle') {
          if (Math.abs(dx) < 70 && Math.abs(hero.y + TALL - foe.y) < 40) {
            foe.state = 'walk'
            foe.timer = 110
            foe.dir = dx < 0 ? -1 : 1
          }
          this.walkFoe(foe, 0, false)
          return
        }
        if (--foe.timer <= 0) foe.state = 'idle'
        this.walkFoe(foe, foe.timer < 95 ? 1.5 : 0, true)
        return
      }
      case 'siphon-sprite': {
        foe.timer++
        const dx = hero.x - foe.x
        if (Math.abs(dx) < 160) foe.dir = dx < 0 ? -1 : 1
        if (Math.abs(dx) < 160) foe.x += foe.dir * 0.55
        foe.y = foe.homeY + exactSin(foe.timer / 18) * 10
        return
      }
      case 'chimney-spirit': {
        foe.timer++
        foe.dir = hero.x < foe.x ? -1 : 1
        const phase = foe.timer % 200
        if (phase === 0 && Math.abs(hero.x - foe.x) < 240) {
          this.soot.push({
            x: foe.x,
            y: foe.y - 24,
            vx: Math.max(-2.4, Math.min(2.4, (hero.x - foe.x) / 55)),
            vy: -5,
          })
          this.sound.play('shoot')
        }
        this.walkFoe(foe, 0, false)
        return
      }
      case 'tea-kettle-knight': {
        const dx = hero.x - foe.x
        if (foe.state === 'swoop') {
          if (--foe.timer <= 0) {
            foe.state = 'idle'
            foe.timer = 70
          }
          this.walkFoe(foe, 3.1, true)
          return
        }
        if (foe.state === 'stunned') {
          if (--foe.timer <= 0) {
            foe.state = 'swoop'
            foe.timer = 32
            this.sound.play('warn')
          }
          this.walkFoe(foe, 0, true)
          return
        }
        if (foe.state === 'idle' && --foe.timer <= 0) foe.state = 'walk'
        if (Math.abs(dx) < 150) foe.dir = dx < 0 ? -1 : 1
        if (foe.state === 'walk' && Math.abs(dx) < 84) {
          foe.state = 'stunned'
          foe.timer = 45
        }
        this.walkFoe(foe, 0.5, true)
        return
      }
      case 'paper-kite': {
        foe.timer++
        if (Math.abs(foe.x - foe.homeX) > 88)
          foe.dir = foe.x < foe.homeX ? 1 : -1
        foe.x += foe.dir * 1.0
        foe.y = foe.homeY + exactSin(foe.timer / 26 + foe.homeX) * 20
        return
      }
      case 'spring-hare': {
        if (foe.state === 'stunned') {
          if (--foe.timer <= 0) foe.state = 'walk'
          this.walkFoe(foe, 0, false)
          this.keepInHutch(foe)
          return
        }
        const grounded = foe.vy === 0
        if (grounded && --foe.timer <= 0) {
          foe.vy = -7.4
          foe.dir = hero.x < foe.x ? -1 : 1
          foe.timer = 60
        }
        this.walkFoe(foe, grounded ? 0 : 1.3, false)
        this.keepInHutch(foe)
        return
      }
    }
  }

  private updateFoes(prevBottom: number) {
    const hero = this.hero
    for (const foe of this.foes) {
      if (foe.fade) {
        foe.fade--
        if (!foe.fade) foe.state = 'gone'
        continue
      }
      if (foe.state === 'gone') continue
      if (foe.glad) foe.glad--
      if (!this.floatInEye(foe)) this.moveFoe(foe)
      if (foe.fade) continue
      if (foe.y > this.stage.rows * TILE + 40) {
        foe.state = 'gone'
        continue
      }
      if (
        foe.state === 'kicked' &&
        foe.kind === 'rivet-roller' &&
        this.boss?.kind === 'flange' &&
        this.boss.state === 'recover' &&
        Math.abs(foe.x - this.boss.x) < 30 &&
        Math.abs(foe.y - this.boss.y) < 24
      ) {
        this.hitBoss(true)
        foe.state = 'gone'
        continue
      }
      if (foe.state === 'kicked' && foe.kind === 'rivet-roller')
        this.strikeRustValve(foe)
      if (foe.state === 'kicked')
        for (const other of this.foes)
          if (
            other !== foe &&
            !other.fade &&
            other.state !== 'gone' &&
            Math.abs(other.x - foe.x) < 18 &&
            Math.abs(other.y - foe.y) < 18
          ) {
            this.defeat(other, true, 200)
          }
      if (foe.kind === 'minnow' && foe.y >= foe.homeY) continue
      if (foe.kind === 'moss-lantern' && foe.state === 'flat') continue
      if (foe.kind === 'puddle-mimic' && foe.state === 'idle') continue
      if (foe.humShade && !this.humShadeAwake(foe.humShade)) continue
      const overlap =
        Math.abs(foe.x - hero.x) < HALF + (foe.giant ? 16 : 9) &&
        hero.y + TALL > foe.y - (foe.giant ? 36 : 18) &&
        this.heroTop < foe.y
      if (!overlap || this.mode !== 'play') continue
      if (foe.humShade) {
        this.hurt(foe.x < hero.x ? 1 : -1)
        continue
      }
      const stomp = hero.vy > 0.5 && prevBottom <= foe.y - (foe.giant ? 26 : 10)
      if (this.tame(foe) && !TAME_KEEPS.has(foe.kind)) {
        // Downstream: she can bounce on a tame enemy all day, and it is glad.
        if (stomp) {
          hero.vy = this.jumpHeld ? -7.6 : -5.4
          this.ground = false
          this.greetTame(foe)
        }
        continue
      }
      if (this.tame(foe) && !stomp && foe.state !== 'stunned') continue
      if (this.shielded && !stomp) {
        if (this.specialKind === 'charge') this.strikeFoe(foe)
        continue
      }
      if (stomp && this.specialKind === 'pound' && this.specialTimer) {
        this.defeat(foe, true, 200)
        continue
      }
      if (stomp) {
        hero.vy = this.jumpHeld ? -7.6 : -5.4
        this.ground = false
        if (foe.giant && !foe.giantHits) {
          foe.giantHits = 1
          this.score += 50
          this.sound.play('pop')
          continue
        }
        if (foe.kind === 'rivet-roller') {
          if (foe.state === 'stunned') this.kick(foe, hero.x < foe.x ? 1 : -1)
          else {
            foe.state = 'stunned'
            foe.timer = 300
            this.score += 100
            this.sound.play('pop')
          }
        } else if (foe.kind === 'moss-lantern') this.flatten(foe)
        else if (foe.kind === 'gasket-golem' && foe.state !== 'stunned')
          this.loosen(foe)
        else if (foe.kind === 'spring-hare') {
          hero.vy = SPRING * 0.92
          this.sprung = true
          foe.state = 'stunned'
          foe.timer = 40
          this.score += 50
          this.sound.play('extra')
        } else this.defeat(foe, foe.kind !== 'pumpbug', 100)
      } else if (foe.kind === 'rivet-roller' && foe.state === 'stunned')
        this.kick(foe, hero.x < foe.x ? 1 : -1)
      else if (foe.kind === 'spring-hare' && foe.state === 'stunned') continue
      else if (foe.kind === 'spring-hare' && this.sprung && hero.vy < 0) {
        foe.state = 'stunned'
        foe.timer = 40
        continue
      } else if (foe.kind === 'gasket-golem' && foe.state === 'stunned')
        continue
      else if (foe.kind === 'paper-kite' && this.bellowsGliding)
        this.tangleFins(foe)
      else if (foe.kind === 'glass-gull' && this.tokens > 0 && !foe.carry) {
        if (this.immune) continue
        foe.carry = Math.min(5, this.tokens)
        this.tokens -= foe.carry
        foe.state = 'walk'
        foe.timer = 200
        this.immune = 50
        this.sound.play('warn')
      } else if (foe.kind === 'glass-gull' && foe.carry) continue
      else if (foe.state !== 'kicked' || foe.timer < 400)
        this.hurt(foe.x < hero.x ? 1 : -1)
    }
  }

  ventActive(vent: Vent): number {
    return this.ventActiveAt(vent, this.tick)
  }

  ventActiveAt(vent: Vent, tick: number): number {
    const crab = vent.crab
    if (crab && (crab.state === 'gone' || crab.fade)) return 0
    const phase = (tick + vent.offset) % 180
    if (phase >= 120) return 2
    if (phase >= 100) return 1
    return 0
  }

  /**
   * Pair each underwater vent with the cork crab on the seabed beside it
   * (within two tiles, same floor): the crab stays and works the cork.
   */
  private tendVents() {
    for (const vent of this.vents) {
      const col = Math.floor(vent.x / TILE)
      const row = Math.floor((vent.y - 1) / TILE)
      if (this.solid[row * this.stage.cols + col] !== SOLID_WATER) continue
      const crab = this.foes.find(
        (foe) =>
          foe.kind === 'cork-crab' &&
          !foe.tending &&
          foe.y === vent.y &&
          Math.abs(foe.x - vent.x) <= TILE * 2,
      )
      if (!crab) continue
      crab.tending = true
      crab.dir = crab.x < vent.x ? 1 : -1
      vent.crab = crab
    }
  }

  private updateVents() {
    const hero = this.hero
    for (const vent of this.vents) {
      if (this.ventActive(vent) !== 2) continue
      if (Math.abs(hero.x - vent.x) > HALF + 7) continue
      if (hero.y + TALL < vent.y - 60) continue
      this.hurt(hero.x < vent.x ? -1 : 1)
    }
    for (const wave of this.waves) {
      wave.x += wave.dir * 2.7
      if (Math.abs(wave.x - hero.x) < HALF + 10 && hero.y + TALL > wave.y - 22)
        this.hurt(wave.dir)
    }
    const left = (this.stage.gate ?? 0) * TILE
    const right = this.stage.cols * TILE
    this.waves = this.waves.filter((w) => w.x > left && w.x < right)
  }

  private crackIce() {
    // The autopilot cannot keep moving the way a player must on crumbling
    // roots, so they hold for it (like its pilot-only ledges elsewhere).
    if (!this.ground || (this.crumblingRoots && this.autopilot)) return
    const row = Math.floor((this.hero.y + TALL + 2) / TILE)
    for (const col of [
      Math.floor((this.hero.x - HALF + 2) / TILE),
      Math.floor((this.hero.x + HALF - 2) / TILE),
    ]) {
      if (this.solidAt(col, row) !== SOLID_FRAGILE_ICE) continue
      const id = row * this.stage.cols + col
      const next = (this.fragileIce.get(id) ?? 0) + 1
      if (next >= (this.crumblingRoots ? ROOT_CRUMBLE_TICKS : 42)) {
        this.setSolid(col, row, 0)
        this.fragileIce.delete(id)
        if (this.crumblingRoots) this.regrowingRoots.set(id, ROOT_REGROW_TICKS)
        this.sound.play('pop')
      } else this.fragileIce.set(id, next)
    }
  }

  private updateWinterHazards(prevBottom: number) {
    const hero = this.hero
    for (const icicle of this.icicles) {
      if (icicle.state === 'gone') continue
      if (icicle.state === 'idle') {
        if (
          Math.abs(icicle.x - hero.x) <= 42 &&
          hero.y + TALL >= icicle.top &&
          hero.y <= icicle.top + 190
        ) {
          icicle.state = 'warning'
          icicle.timer = 28
          this.sound.play('warn')
        }
      } else if (icicle.state === 'warning') {
        icicle.timer--
        if (icicle.timer <= 0) icicle.state = 'falling'
      } else {
        icicle.vy = Math.min(9, icicle.vy + 0.37)
        icicle.y += icicle.vy
        if (
          Math.abs(icicle.x - hero.x) < HALF + 6 &&
          icicle.y >= this.heroTop &&
          icicle.y - 24 <= hero.y + TALL
        )
          this.hurt(icicle.x < hero.x ? 1 : -1)
        const col = Math.floor(icicle.x / TILE)
        const row = Math.floor((icicle.y + 1) / TILE)
        if (
          isWall(this.solidAt(col, row)) ||
          icicle.y > this.stage.rows * TILE
        ) {
          icicle.state = 'gone'
          this.sound.play('pop')
        }
      }
    }
    for (const ball of this.snowballs) {
      if (ball.gone) continue
      const direction = Math.sign(ball.vx)
      const side = this.solidAt(
        Math.floor((ball.x + direction * 10) / TILE),
        Math.floor((ball.y - 8) / TILE),
      )
      if (isWall(side)) ball.vx *= -1
      ball.x += ball.vx
      const underneath = this.solidAt(
        Math.floor(ball.x / TILE),
        Math.floor((ball.y + 2) / TILE),
      )
      if (!isWall(underneath) && underneath !== SOLID_LEDGE) {
        ball.vy = Math.min(8, ball.vy + GRAVITY)
        ball.y += ball.vy
      } else if (ball.vy > 0) {
        ball.y = Math.floor((ball.y + 2) / TILE) * TILE
        ball.vy = 0
      }
      if (
        ball.x < 0 ||
        ball.x > this.stage.cols * TILE ||
        ball.y > this.stage.rows * TILE + 20
      ) {
        ball.gone = true
        continue
      }
      if (
        Math.abs(ball.x - hero.x) < HALF + 11 &&
        hero.y + TALL > ball.y - 18 &&
        this.heroTop < ball.y
      ) {
        if (hero.vy > 0.5 && prevBottom <= ball.y - 11) {
          ball.gone = true
          hero.vy = -6
          this.ground = false
          this.score += 125
          this.sound.play('pop')
        } else this.hurt(ball.x < hero.x ? 1 : -1)
      }
    }
  }

  /** Space-only hazards: orbiting fragments deal contact damage; flares announce a radial push. */
  private updateSpaceHazards() {
    const hero = this.hero
    const midY = hero.y + TALL / 2
    if (this.solarBurst > 0) this.solarBurst--
    for (const debris of this.orbitingDebris) {
      const fragment = orbitingDebrisPosition(debris, this.tick)
      if (
        Math.abs(fragment.x - hero.x) < HALF + 10 &&
        Math.abs(fragment.y - midY) < TALL / 2 + 10
      )
        this.hurt(hero.x < fragment.x ? -1 : 1)
    }
    for (const gust of this.solarGusts) {
      if (solarGustPhase(gust, this.tick) !== SOLAR_BLAST) continue
      const dx = hero.x - gust.x
      const dy = midY - gust.y
      const distance = exactHypot(dx, dy)
      this.solarBurst = 17
      if (distance >= SOLAR_RADIUS) continue
      const strength = 3.1 * (1 - distance / (SOLAR_RADIUS * 1.6))
      const inv = Math.max(distance, 1)
      hero.vx = Math.max(
        -AIR_JET_TOP_SPEED,
        Math.min(AIR_JET_TOP_SPEED, hero.vx + ((dx || 1) / inv) * strength),
      )
      hero.vy = Math.max(
        -AIR_JET_TOP_SPEED,
        Math.min(AIR_JET_TOP_SPEED, hero.vy + (dy / inv) * strength),
      )
      this.sound.play('warn')
    }
  }

  private get bandstandFloat(): Platform | undefined {
    const index = this.paradeDef?.bandstand
    if (index === undefined || this.autopilot) return undefined
    return this.paradeFloats[index]
  }

  private updateCheckpoints() {
    for (const flag of this.checkpoints) {
      if (flag.reached) continue
      if (this.stage.space) {
        if (
          Math.abs(this.hero.x - flag.x) > 16 ||
          Math.abs(this.hero.y + TALL / 2 - (flag.y - TALL / 2)) > 22
        )
          continue
      } else if (
        Math.abs(this.hero.x - flag.x) > 16 ||
        this.hero.y + TALL < flag.y - 24 ||
        this.hero.y > flag.y + 8
      )
        continue
      flag.reached = true
      if (this.stage.space) this.airPressure = AIR_PRESSURE_CAPACITY
      this.checkpoint = { x: flag.x, y: flag.y - TALL }
      this.paradeCheckpoint = null
      // A Gurgle who strayed from a dried puddle catches up at each new
      // flag, so a one-way ride (a drifting raft) never strands her without
      // him. One she parked on purpose stays where she left him.
      if (this.gurgle?.state === 'parked' && this.gurgle.strayed) {
        this.gurgle.x = flag.x
        this.gurgle.y = flag.y
      }
      this.score += 100
      playPlumberCue(this.sound, 'checkpoint')
    }
    const bandstand = this.bandstandFloat
    if (
      bandstand &&
      this.riding === bandstand &&
      this.paradeCheckpoint === null
    ) {
      this.paradeCheckpoint = this.paradeRolled
      this.checkpoint = {
        x: bandstand.x + bandstand.w / 2,
        y: bandstand.y - TALL,
      }
      this.score += 100
      playPlumberCue(this.sound, 'checkpoint')
    }
  }

  private taunt(words: string) {
    this.bossLine = { words, timer: this.bossLineTicks }
  }

  private get pressureCastle(): boolean {
    return (
      this.stage.code === '1-4' &&
      this.boss?.kind === 'pressure' &&
      this.stage.gate !== null &&
      this.stage.cols - this.stage.gate >= 30
    )
  }

  private pressureValveXs(): number[] {
    const gate = this.stage.gate ?? 0
    return [6, 13, 20].map((offset) => (gate + offset) * TILE + TILE / 2)
  }

  private pressureVentXs(): number[] {
    const gate = this.stage.gate ?? 0
    return [8, 22].map((offset) => (gate + offset) * TILE + TILE / 2)
  }

  private get pressureRefillX(): number {
    return ((this.stage.gate ?? 0) + 4) * TILE + TILE / 2
  }

  /** Only the travelling Storm projectile operates a relief valve. */
  private pressureGust(gust: Gust): boolean {
    const boss = this.boss
    if (
      !this.pressureCastle ||
      !this.locked ||
      !boss ||
      boss.hp !== 1 ||
      boss.state === 'hurt' ||
      !gust.life
    )
      return false
    if (Math.abs(boss.floor - 8 - gust.y) >= 18) return false
    const index = this.pressureValveXs().findIndex(
      (x, i) => i >= this.pressureRelief && Math.abs(x - gust.x) < 14,
    )
    if (index < 0) return false
    gust.life = 0
    if (index !== this.pressureRelief) {
      this.pressureRelief = 0
      this.taunt('Wrong valve! Follow the numbers from one.')
      this.sound.play('warn')
    } else {
      this.pressureRelief++
      if (this.pressureRelief === 3) this.hitBoss()
      else {
        this.taunt('Relief valve opened. Next: ' + (this.pressureRelief + 1))
        playPlumberCue(this.sound, 'portal')
      }
    }
    return true
  }

  private updatePressureFinale(boss: Boss) {
    // The governor holds her in place, leaving the floor controls accessible.
    boss.x = (this.stage.cols - 4) * TILE
    boss.y = boss.floor
    if (
      this.power !== 'bottled-storm' &&
      (!this.pressureRefill || this.pressureRefill.taken)
    ) {
      this.pressureRefill = {
        x: this.pressureRefillX,
        y: boss.floor - 8,
        kind: 'bottled-storm',
        taken: false,
      }
      this.pickups.push(this.pressureRefill)
    }
    if (boss.timer > 0) return
    if (boss.state === 'tell') {
      boss.state = 'burst'
      boss.timer = 36
      this.waves.push({ x: boss.x - 24, y: boss.floor, dir: -1 })
      this.sound.play('boom')
    } else if (boss.state === 'burst') {
      boss.state = 'recover'
      boss.timer = 150
    } else {
      boss.state = 'tell'
      boss.timer = 60
      this.sound.play('warn')
    }
  }

  private get captainArena(): boolean {
    return this.stage.code === '2-4' && this.locked && !this.autopilot
  }

  private updateCaptainArena() {
    const boss = this.boss
    if (!this.captainArena || !boss) return
    const arena = CAPTAIN_ARENA
    const phase = 4 - boss.hp
    if (phase !== this.captainPhase) {
      this.captainPhase = phase
      // A phase transition settles the previous attack before the new deck
      // or dry-shelf recovery pickup becomes available.
      this.waves = []
      const row = arena.floorRow - 1
      // Raise the middle deck, then settle it before flooding.
      for (let col = arena.ramp; col <= arena.downRamp; col++) {
        const tile =
          phase !== 2
            ? SOLID_EMPTY
            : col === arena.ramp
              ? SOLID_SLOPE_UP
              : col === arena.downRamp
                ? SOLID_SLOPE_DOWN
                : SOLID_GROUND
        this.setSolid(col, row, tile)
      }
      for (let y = row - 1; y <= row; y++)
        for (let col = arena.floodFrom; col <= arena.floodTo; col++)
          this.setSolid(col, y, phase === 3 ? SOLID_WATER : SOLID_EMPTY)
      this.seaCurrents =
        phase === 3
          ? [
              {
                from: arena.floodFrom,
                to: arena.floodTo,
                top: row - 1,
                bottom: row,
                push: arena.push,
              },
            ]
          : []
      if (phase === 2) {
        this.sound.play('warn')
        this.taunt('The deck tilts! Fight the westward tide!')
      }
      if (phase === 3) {
        this.sound.play('boom')
        this.taunt('The dock floods! Tidecoat on the dry shelf!')
      }
    }
    if (phase === 2 && this.ground && this.power !== 'ballast')
      this.moveX(this.hero, HALF, TALL, arena.push)
    if (
      phase === 3 &&
      this.power !== 'tidecoat' &&
      (!this.captainRefill || this.captainRefill.taken)
    ) {
      this.captainRefill = {
        x: (arena.refill + 0.5) * TILE,
        y: boss.floor - 8,
        kind: 'tidecoat',
        taken: false,
      }
      this.pickups.push(this.captainRefill)
    }
    if (phase === 4 && this.captainRefill) this.captainRefill.taken = true
  }

  private get baronArena(): boolean {
    return (
      this.stage.code === '3-4' &&
      this.locked &&
      !this.autopilot &&
      this.boss?.kind === 'slam'
    )
  }

  /** The Overripe Baron wobbles and drips; in phase two he spits seeds. */
  private baronTell(boss: Boss) {
    this.baronTellTicks = 0
    this.sound.play('warn')
    if (this.baronPhase === 2) this.spitBaronSeeds(boss)
  }

  /** A seed for each sprout spot not yet growing, lobbed to land on it. */
  private spitBaronSeeds(boss: Boss) {
    const arena = BARON_ARENA
    const floor = arena.floorRow * TILE
    const mouthY = boss.y - 50
    const t = BARON_SEED_FLIGHT
    arena.sprouts.forEach((col, spot) => {
      if (this.baronSprouts[spot]) return
      if (this.baronSeeds.some((seed) => seed.spot === spot)) return
      const x = (col + 0.5) * TILE
      this.baronSeeds.push({
        x: boss.x,
        y: mouthY,
        vx: (x - boss.x) / t,
        vy: (floor - mouthY - (BARON_SEED_GRAVITY * t * (t + 1)) / 2) / t,
        spot,
      })
    })
    if (this.baronSeeds.length) this.sound.play('shoot')
  }

  /** A sprout's leaf cells: a low leaf west of its stalk, a high leaf on top. */
  baronLeaves(spot: number): { col: number; row: number }[] {
    const arena = BARON_ARENA
    const col = arena.sprouts[spot]!
    return [
      { col: col - 3, row: arena.lowLeaf },
      { col: col - 2, row: arena.lowLeaf },
      { col: col - 1, row: arena.highLeaf },
      { col, row: arena.highLeaf },
      { col: col + 1, row: arena.highLeaf },
    ]
  }

  private wiltBaronSprouts() {
    for (const cell of this.baronLeafCells)
      if (this.solid[cell] === SOLID_LEDGE) this.solid[cell] = SOLID_EMPTY
    this.baronLeafCells.clear()
    this.baronSprouts = this.baronSprouts.map(() => 0)
    this.baronSeeds = []
  }

  /**
   * The 3-4 arena (GEN2-WORLDS 3-castle). Phase one is the belly-slam. In
   * phase two each tell spits seeds that sprout as leaf platforms, and each
   * slam floods the floor with juice she must ride out up a sprout. In phase
   * three he goes soft: stomps only bounce her, and the fight ends when a
   * bounce carries her to the stem hanging from the roof.
   */
  private updateBaronArena() {
    const boss = this.boss
    if (!this.baronArena || !boss) return
    const arena = BARON_ARENA
    const hero = this.hero
    const phase = 4 - boss.hp
    if (phase !== this.baronPhase) {
      this.baronPhase = phase
      if (phase === 2) {
        this.sound.play('warn')
        this.taunt('Seeds! Climb a sprout before the juice floods!')
        // The first volley comes as he reels, so the sprouts stand before
        // his next slam; each tell after that replants any spot left bare.
        this.spitBaronSeeds(boss)
      }
      if (phase >= 3) {
        this.wiltBaronSprouts()
        this.baronJuice = 0
        this.waves = []
      }
      if (phase === 3) {
        this.sound.play('boom')
        this.taunt('Too soft to squash! Bounce up to my stem!')
      }
    }
    if (boss.state === 'tell') this.baronTellTicks++
    const floor = arena.floorRow * TILE
    for (const seed of this.baronSeeds) {
      seed.vy += BARON_SEED_GRAVITY
      seed.x += seed.vx
      seed.y += seed.vy
      if (
        Math.abs(seed.x - hero.x) < HALF + 4 &&
        seed.y > hero.y &&
        seed.y < hero.y + TALL
      )
        this.hurt(seed.vx < 0 ? -1 : 1)
      if (seed.y >= floor) {
        seed.y = floor
        this.baronSprouts[seed.spot] = Math.max(
          1,
          this.baronSprouts[seed.spot]!,
        )
      }
    }
    this.baronSeeds = this.baronSeeds.filter((seed) => seed.y < floor)
    this.baronSprouts.forEach((grown, spot) => {
      if (!grown || grown > BARON_SPROUT_TICKS) return
      this.baronSprouts[spot] = grown + 1
      if (grown + 1 <= BARON_SPROUT_TICKS) return
      for (const { col, row } of this.baronLeaves(spot)) {
        if (this.solidAt(col, row)) continue
        this.setSolid(col, row, SOLID_LEDGE)
        this.baronLeafCells.add(row * this.stage.cols + col)
      }
      playPlumberCue(this.sound, 'spring')
    })
    if (this.baronJuice > 0) {
      this.baronJuice--
      if (
        this.ground &&
        !this.riding &&
        Math.abs(hero.y + TALL - floor) < 2 &&
        hero.x > (arena.gate + 1) * TILE
      )
        this.hurt(hero.x < boss.x ? -1 : 1)
    }
    if (
      phase === 3 &&
      boss.state !== 'hurt' &&
      boss.state !== 'defeat' &&
      this.baronStemReached()
    )
      this.hitBoss(false, false, true)
  }

  /** Her body is up at the stem's tip, by the roof. */
  baronStemReached(): boolean {
    const { col, row } = BARON_ARENA.stem
    return (
      Math.abs(this.hero.x - (col + 0.5) * TILE) < HALF + 6 &&
      this.hero.y < (row + 1) * TILE
    )
  }

  private get bosunArena(): boolean {
    return this.stage.code === '2-f' && this.locked && !this.autopilot
  }

  private updateBosunDrain() {
    if (!this.bosunArena || !this.boss) return
    const plugged = this.boss.state === 'recover'
    this.bosunDrainTicks = plugged ? this.bosunDrainTicks + 1 : 0
    const drain = BOSUN_DRAIN
    const depth = Math.min(drain.rows, Math.ceil(this.bosunDrainTicks / 60))
    for (let row = drain.bottom - drain.rows + 1; row <= drain.bottom; row++) {
      for (let col = drain.from; col <= drain.to; col++) {
        const solid = this.solidAt(col, row)
        if (row > drain.bottom - depth && solid === SOLID_EMPTY)
          this.setSolid(col, row, SOLID_WATER)
        else if (row <= drain.bottom - depth && solid === SOLID_WATER)
          this.setSolid(col, row, SOLID_EMPTY)
      }
    }
    if (!plugged || this.carrying || this.thrown.length) return
    // A lost throw can always be retried from the dry loading shelf.
    if (
      this.solidAt(drain.supply, drain.bottom) === SOLID_EMPTY &&
      Math.abs(this.hero.x - (drain.supply + 0.5) * TILE) > HALF + TILE / 2
    )
      this.setSolid(drain.supply, drain.bottom, SOLID_CRATE)
  }

  private get duchessArena(): boolean {
    return (
      !!this.clockWheel &&
      this.stage.code === '4-4' &&
      this.locked &&
      this.boss?.kind === 'chime'
    )
  }

  /** Introduce two clockwork rollers when the second phase begins. */
  private seedDuchessFoes(boss: Boss) {
    if (this.duchessClockwork.length) return
    const gate = this.stage.gate!
    for (const col of [gate + 12, gate + 25]) {
      const x = (col + 0.5) * TILE
      const foe: Foe = {
        kind: 'rivet-roller',
        x,
        y: boss.floor,
        vx: 0,
        vy: 0,
        dir: col < gate + 20 ? 1 : -1,
        state: 'idle',
        timer: 0,
        fade: 0,
        flipped: false,
        homeX: x,
        homeY: boss.floor,
        carry: 0,
        pad: null,
      }
      this.foes.push(foe)
      this.duchessClockwork.push(foe)
    }
  }

  /** Rewind living rollers only, so defeating one cannot farm rewards. */
  private rewindDuchessFoes(boss: Boss) {
    for (const foe of this.duchessClockwork) {
      if (foe === this.heldRoller || foe.fade || foe.state === 'gone') continue
      foe.x = foe.homeX
      foe.y = foe.homeY
      foe.vx = foe.vy = 0
      foe.dir = foe.homeX < boss.home ? 1 : -1
      foe.state = 'idle'
      foe.timer = 0
    }
    this.duchessRewinds++
    this.sound.play('extra')
  }

  /**
   * Admiral Gust's phases at Thunder Station: his second turns the station
   * deck a quarter turn (Greenhouse Spin's turn), his third is the eye, where
   * she floats and jets as on a space stage.
   */
  private advanceGaleStation(boss: Boss) {
    const deck = this.galeStationDeck!
    if (boss.hp === 2) {
      this.turnGreenhouse(1, deck)
      this.greenhouseTurn = { dir: 1, ticks: GREENHOUSE_TURN_TICKS, spin: deck }
      this.stationTurns++
      this.taunt('The station turns! Mind the deck!')
      this.sound.play('warn')
    } else if (boss.hp === 1) {
      this.waves = []
      this.airPressure = AIR_PRESSURE_CAPACITY
      this.taunt('Into the eye! Jet with X and drop on me if you dare!')
    }
  }

  private releaseDuchessWheel(boss: Boss) {
    if (this.platforms.some((deck) => deck.finaleOrbit)) return
    const orbit = { started: this.tick, radiusX: 80, radiusY: 32, period: 180 }
    const left = ((this.stage.gate ?? 0) + 3) * TILE
    const right = (this.stage.cols - 2) * TILE
    const center = Math.max(left + 112, Math.min(right - 112, boss.home))
    for (let index = 0; index < 4; index++) {
      const deck: Platform = {
        kind: 'gondola',
        x: 0,
        y: 0,
        w: 2 * TILE,
        baseX: center,
        baseY: boss.floor - 40,
        sign: index,
        dx: 0,
        dy: 0,
        finaleOrbit: orbit,
      }
      const at = this.platformAt(deck, this.tick)
      deck.x = at.x
      deck.y = at.y
      this.platforms.push(deck)
    }
    this.taunt('The wheel is loose! Ride above the fourth chime!')
    this.sound.play('warn')
  }

  private updateBoss(prevBottom: number) {
    const boss = this.boss!
    if (this.bossLine && --this.bossLine.timer <= 0) this.bossLine = null
    const hero = this.hero
    boss.timer--
    if (this.pulpjawDef) return this.updatePulpjaw(boss, prevBottom)
    if (this.calliopeArena) return this.updateCalliope(boss, prevBottom)
    if (this.weathercockDef) return this.updateWeathercock(boss, prevBottom)
    if (this.echoWardenDef) return this.updateEchoWarden(boss)
    if (this.ewerDef) return this.updateEwer(boss, prevBottom)
    if (this.spigotDef) return this.updateSpigot(boss, prevBottom)
    const left = ((this.stage.gate ?? 0) + 3) * TILE
    const right = ((this.midArenaEnd ?? this.stage.cols) - 2) * TILE
    if (
      this.pressureCastle &&
      this.locked &&
      boss.hp === 1 &&
      boss.state !== 'wait' &&
      boss.state !== 'hurt'
    )
      return this.updatePressureFinale(boss)
    switch (boss.state) {
      case 'wait':
        return
      case 'walk': {
        boss.dir = hero.x < boss.x ? -1 : 1
        const step =
          this.bosunArena || this.captainArena
            ? 0
            : boss.kind === 'flange'
              ? boss.hp > 1
                ? 0
                : Math.max(
                    -1.6,
                    Math.min(1.6, boss.home + boss.dir * 32 - boss.x),
                  )
              : boss.kind === 'gale' ||
                  boss.kind === 'spigot' ||
                  boss.kind === 'dive'
                ? Math.max(
                    -boss.speed,
                    Math.min(boss.speed, boss.home - boss.x),
                  )
                : boss.dir * boss.speed
        boss.x = Math.max(left, Math.min(right, boss.x + step))
        if (boss.timer <= 0) {
          boss.state = 'tell'
          boss.timer =
            boss.kind === 'burrow' && this.stage.code === '6-4'
              ? prismMoleTiming(boss.hp).tell
              : boss.kind === 'chime'
                ? 80
                : 60
          if (this.duchessArena) {
            this.duchessChimes = 0
            if (boss.hp === 2) this.seedDuchessFoes(boss)
          }
          if (
            boss.kind === 'flange' ||
            this.captainArena ||
            this.stage.code === '7-f'
          )
            this.sound.play('warn')
          if (this.stage.code === '7-4' && boss.hp === 2) {
            this.dragonRainX = Math.max(left + 30, Math.min(right - 30, hero.x))
            this.sound.play('warn')
          } else if (this.stage.code === '7-4') this.sound.play('warn')
          if (this.baronArena) this.baronTell(boss)
          if (boss.kind === 'burrow')
            boss.x = Math.max(left, Math.min(right, hero.x))
          if (boss.kind === 'spigot') {
            boss.dir = this.rng() < 0.5 ? -1 : 1
            boss.timer = 70
          }
        }
        break
      }
      case 'tell':
        if (this.stage.code === '7-f' && boss.timer === 30)
          this.sound.play('blip')
        if (this.bosunArena && (boss.timer === 40 || boss.timer === 20))
          this.sound.play('blip')
        if (boss.kind === 'chime' && boss.timer % 20 === 0 && boss.timer > 0) {
          this.sound.play('blip')
          if (this.duchessArena) {
            this.duchessChimes++
            if (boss.hp === 2 && this.duchessChimes === 3)
              this.rewindDuchessFoes(boss)
          }
        }
        if (boss.kind === 'spigot' && boss.timer % 14 === 0)
          this.sound.play('warn')
        if (this.galeStation && boss.timer % 15 === 0 && boss.timer > 0) {
          // His sails fill and creak before each gale.
          this.galeCreaks++
          this.sound.play('blip')
        }
        if (boss.timer <= 0) this.bossAttack(boss)
        break
      case 'burst':
        if (this.bosunArena) {
          boss.x = Math.max(
            boss.home - 32,
            Math.min(boss.home + 32, boss.x + boss.dir * 3),
          )
          if (boss.timer <= 0) {
            boss.x = boss.home
            boss.state = 'recover'
            boss.timer = 120
            this.taunt('Drain plugged! Throw a crate from the dry shelf!')
          }
        } else if (this.stage.code === '7-4' && boss.hp === 2) {
          if (this.dragonRainX !== null && boss.timer % 20 === 0) {
            const x = this.dragonRainX
            if (Math.abs(hero.x - x) < 27) this.hurt(hero.x < x ? -1 : 1)
            this.sound.play('shoot')
          }
          if (boss.timer <= 0) {
            this.dragonRainX = null
            boss.y = boss.floor
            boss.state = 'recover'
            boss.timer = 180
          }
        } else if (boss.kind === 'dive') {
          const cage = this.stage.code === '7-4' && boss.hp === 1
          const lo = cage ? Math.max(left + 24, boss.home - 144) : left + 24
          const hi = cage ? Math.min(right - 30, boss.home + 104) : right - 30
          boss.x = Math.max(lo, Math.min(hi, boss.x + boss.vx))
          if (boss.x <= lo || boss.x >= hi) {
            boss.state = 'recover'
            boss.timer = this.stage.code === '7-f' ? 180 : 130
            this.sound.play('boom')
          }
        } else if (boss.kind === 'slam') {
          boss.x = Math.max(left, Math.min(right, boss.x + boss.vx))
          boss.vy += GRAVITY
          boss.y += boss.vy
          if (boss.y >= boss.floor) {
            boss.y = boss.floor
            boss.vy = 0
            // Phase two's slam floods the floor with juice instead.
            if (this.baronArena && this.baronPhase === 2)
              this.baronJuice = BARON_ARENA.juiceTicks
            else
              this.waves.push(
                { x: boss.x - 28, y: boss.y, dir: -1 },
                { x: boss.x + 28, y: boss.y, dir: 1 },
              )
            this.sound.play('boom')
            boss.state = 'recover'
            boss.timer = 130
          }
        } else if (boss.timer <= 0) {
          if (this.pressureCastle && boss.hp === 2) boss.y = boss.floor
          boss.state = 'recover'
          boss.timer =
            boss.kind === 'flange' ? 240 : this.captainArena ? 180 : 120
          if (boss.kind === 'spigot')
            this.waves.push(
              { x: boss.x - 26, y: boss.y, dir: -1 },
              { x: boss.x + 26, y: boss.y, dir: 1 },
            )
          if (boss.kind === 'anchor' || boss.kind === 'chime')
            this.waves.push({
              x: boss.x + boss.dir * 40,
              y: boss.y,
              dir: boss.dir,
            })
        }
        break
      case 'recover':
        if (this.bosunArena) boss.timer = Math.max(1, boss.timer)
        else if (boss.timer <= 0) {
          boss.state = 'walk'
          boss.timer =
            boss.kind === 'burrow' && this.stage.code === '6-4'
              ? prismMoleTiming(boss.hp).dig
              : 100 + Math.floor(this.rng() * 60)
        }
        break
      case 'hurt':
        if (boss.timer <= 0) {
          boss.state = boss.hp > 0 ? 'walk' : 'defeat'
          boss.timer =
            boss.hp > 0
              ? boss.kind === 'burrow' && this.stage.code === '6-4'
                ? prismMoleTiming(boss.hp).dig
                : 80
              : 170
        }
        return
      case 'defeat':
        if (boss.timer > 0) return
        if (this.stage.code === '7-f') this.openSteepwellWall()
        else this.stageClear()
        return
    }
    if (this.steepwellBoiling && hero.y + TALL > boss.floor - 12) {
      const vent = STEEPWELL_ARENA.boil.find(
        (col) => Math.abs(hero.x - (col + 0.5) * TILE) < 11,
      )
      if (vent !== undefined) this.hurt(hero.x < boss.x ? -1 : 1)
    }
    if (this.pressureCastle && boss.hp === 2 && boss.state === 'burst') {
      // Floor jets lift Madame Pressure into the float zone. Pip can ride
      // either jet as a short boost; the boss returns to floor on recovery.
      boss.y = boss.floor - exactSin((1 - boss.timer / 66) * Math.PI) * 48
      if (
        this.ground &&
        Math.abs(hero.y + TALL - boss.floor) < 3 &&
        this.pressureVentXs().some((x) => Math.abs(x - hero.x) < 18)
      ) {
        hero.vy = -8.8
        this.ground = false
        this.riding = null
        this.sound.play('blip')
      }
    }
    if (boss.state === 'burst' && boss.kind === 'anchor') {
      const reachA = boss.x
      const reachB = boss.x + boss.dir * 96
      const inReach =
        hero.x + HALF > Math.min(reachA, reachB) &&
        hero.x - HALF < Math.max(reachA, reachB) &&
        hero.y + TALL > boss.y - 56 &&
        hero.y < boss.y - 8
      if (inReach) this.hurt(boss.dir)
    }
    if (boss.state === 'burst' && boss.kind === 'chime') {
      const swing = Math.abs(hero.x - boss.x) < 84
      if (swing && hero.y + TALL > boss.y - 30)
        this.hurt(hero.x < boss.x ? -1 : 1)
    }
    if (boss.state === 'burst' && boss.kind === 'spigot') {
      const reach = (hero.x - boss.x) * boss.dir
      if (reach > 4 && reach < JET + HALF && hero.y + TALL > boss.y - 72)
        this.hurt(boss.dir)
    }
    if (
      boss.state === 'burst' &&
      boss.kind === 'gale' &&
      this.power !== 'ballast'
    )
      this.moveX(hero, HALF, TALL, hero.x < boss.x ? -1.5 : 1.5)
    if (boss.kind === 'burrow' && boss.state === 'tell') return
    const top =
      boss.y -
      (boss.kind === 'flange' && boss.hp <= 1
        ? 84
        : boss.kind === 'dive' && boss.state === 'burst'
          ? 34
          : 66)
    const close =
      Math.abs(boss.x - hero.x) < HALF + 18 &&
      hero.y + TALL > top &&
      hero.y < boss.y
    // Standing up on a high leaf, she is above the Baron's belly.
    const leafHigh =
      this.baronArena &&
      this.ground &&
      hero.y + TALL <= BARON_ARENA.highLeaf * TILE + 1
    if (!close || leafHigh) {
      if (
        boss.kind === 'pressure' &&
        boss.state === 'burst' &&
        exactHypot(boss.x - hero.x, boss.y - 30 - (hero.y + 14)) < 62
      )
        this.hurt(hero.x < boss.x ? -1 : 1)
      return
    }
    const stomp = hero.vy > 0.5 && prevBottom <= top + 12
    if (stomp && this.baronArena && this.baronPhase === 3) {
      // Soft and bouncy: no squash, but a springfruit-high bounce.
      hero.y = top - TALL
      hero.vy = SPRING
      this.sprung = true
      this.ground = false
      this.riding = null
      playPlumberCue(this.sound, 'spring')
      return
    }
    if (stomp && boss.state === 'recover' && boss.kind !== 'flange') {
      hero.vy = -7.2
      this.hitBoss()
    } else if (stomp) {
      hero.vy = -6
      hero.vx = hero.x < boss.x ? -3 : 3
    } else if (boss.state !== 'recover') this.hurt(hero.x < boss.x ? -1 : 1)
  }

  get steepwellBoiling(): boolean {
    return (
      this.stage.code === '7-f' &&
      !!this.boss &&
      this.boss.hp <= 2 &&
      this.boss.state === 'burst'
    )
  }

  private bossAttack(boss: Boss) {
    boss.state = 'burst'
    if (this.baronArena) this.baronTells.push(this.baronTellTicks)
    if (boss.kind === 'flange') {
      boss.timer = boss.hp > 1 ? 24 : 16
      const dir = this.hero.x < boss.x ? -1 : 1
      boss.dir = dir
      // One fresh roller per volley; the player can always retry a missed throw.
      if (!this.heldRoller) {
        const left = ((this.stage.gate ?? 0) + 3) * TILE
        const right = (this.stage.cols - 2) * TILE
        const x = Math.max(left, Math.min(right, boss.x + dir * 44))
        this.foes = this.foes.filter((foe) => foe.kind !== 'rivet-roller')
        this.foes.push({
          kind: 'rivet-roller',
          x,
          y: boss.y,
          vx: 0,
          vy: 0,
          dir,
          state: 'walk',
          timer: 0,
          fade: 0,
          flipped: false,
          homeX: x,
          homeY: boss.y,
          carry: 0,
          pad: null,
        })
      }
      this.sound.play('shoot')
    } else if (boss.kind === 'pressure') {
      if (this.pressureCastle && boss.hp === 2) {
        boss.timer = 66
        this.sound.play('boom')
        return
      }
      boss.timer = 36
      this.waves.push(
        { x: boss.x - 24, y: boss.y, dir: -1 },
        { x: boss.x + 24, y: boss.y, dir: 1 },
      )
      this.sound.play('boom')
    } else if (boss.kind === 'anchor') {
      boss.timer = 40
      boss.dir = this.hero.x < boss.x ? -1 : 1
      this.sound.play('shoot')
    } else if (boss.kind === 'chime') {
      if (this.duchessArena) this.duchessChimes = 4
      boss.timer = 36
      boss.dir = this.hero.x < boss.x ? -1 : 1
      this.sound.play('boom')
    } else if (boss.kind === 'spigot') {
      boss.timer = 50
      this.sound.play('boom')
    } else if (boss.kind === 'burrow') {
      boss.timer = 24
      const offsets =
        this.stage.code === '6-4' ? prismMoleTiming(boss.hp).offsets : [-24, 24]
      for (const offset of offsets)
        this.waves.push({
          x: boss.x + offset,
          y: boss.y,
          dir: offset < 0 ? -1 : 1,
        })
      this.sound.play('boom')
    } else if (boss.kind === 'dive') {
      if (this.stage.code === '7-4' && boss.hp === 2) {
        boss.timer = 80
        boss.y = boss.floor - 112
        this.sound.play('shoot')
        return
      }
      boss.timer = 999
      boss.dir = this.hero.x < boss.x ? -1 : 1
      boss.vx =
        boss.dir * (this.stage.code === '7-4' && boss.hp === 1 ? 5.4 : 4.4)
      this.sound.play('shoot')
    } else if (boss.kind === 'gale') {
      boss.timer = 90
      boss.dir = this.hero.x < boss.x ? -1 : 1
      this.waves.push({ x: boss.x + boss.dir * 30, y: boss.y, dir: boss.dir })
      this.sound.play('warn')
    } else {
      boss.vy = -9.6
      boss.vx = Math.max(-3.4, Math.min(3.4, (this.hero.x - boss.x) / 44))
      boss.dir = boss.vx < 0 ? -1 : 1
      this.sound.play('blip')
    }
  }

  /**
   * Old Pulpjaw (GEN2-WORLDS.md 3-f mid-boss), a living press. He drifts over
   * her at hover height; drips gather under his plate (the tell) and he slams
   * to the floor, hurting her if she is under it and pressing any springfruit
   * there. As he lifts, a pressed fruit squirts out toward her, and only its
   * rebound carries her up onto the release valve on his crown, the one place
   * he can be hurt. A plain landing on his crown just bounces off.
   */
  private updatePulpjaw(boss: Boss, prevBottom: number) {
    const arena = this.pulpjawDef!
    const hero = this.hero
    const half = (arena.width * TILE) / 2
    const hover = arena.hover * TILE
    const left = ((this.stage.gate ?? 0) + 1) * TILE + half
    const right = (this.stage.cols - 1) * TILE - half
    switch (boss.state) {
      case 'wait':
        return
      case 'walk': {
        // He lifts straight up off the floor before he drifts after her.
        const lifting = boss.y > hover
        boss.y = Math.max(hover, boss.y - PULPJAW_LIFT)
        boss.dir = hero.x < boss.x ? -1 : 1
        const step = Math.max(
          -boss.speed,
          Math.min(boss.speed, hero.x - boss.x),
        )
        if (!lifting) boss.x = Math.max(left, Math.min(right, boss.x + step))
        if (boss.timer <= 0 && boss.y <= hover) {
          boss.state = 'tell'
          boss.timer = PULPJAW_TELL
          this.sound.play('warn')
        }
        break
      }
      case 'tell':
        if (boss.timer % 16 === 0) this.sound.play('blip')
        if (boss.timer <= 0) {
          boss.state = 'burst'
          boss.vy = 0
        }
        break
      case 'burst':
        boss.vy += PULPJAW_FALL
        boss.y = Math.min(boss.floor, boss.y + boss.vy)
        if (boss.y >= boss.floor) {
          boss.vy = 0
          boss.state = 'recover'
          boss.timer = PULPJAW_HOLD
          this.sound.play('boom')
          for (const fruit of this.fruits) {
            if (fruit.state !== 'resting' || fruit.lantern) continue
            if (Math.abs(fruit.x - boss.x) > half - 2) continue
            if (Math.abs(fruit.y - boss.floor) > 4) continue
            fruit.pressed = PRESS_CHARGE
            fruit.squirt = -1
            fruit.squash = 12
            this.fruitsPressed++
          }
        }
        break
      case 'recover':
        if (boss.timer <= 0) {
          const dir = hero.x < boss.x ? -1 : 1
          for (const fruit of this.fruits)
            if (fruit.squirt === -1) this.squirtFruit(fruit, dir, half)
          boss.state = 'walk'
          boss.timer = 110
        }
        break
      case 'hurt':
        boss.y = Math.max(hover, boss.y - PULPJAW_LIFT)
        if (boss.timer <= 0) {
          boss.state = boss.hp > 0 ? 'walk' : 'defeat'
          boss.timer = boss.hp > 0 ? 90 : 170
        }
        return
      case 'defeat':
        if (boss.timer <= 0) this.stageClear()
        return
    }
    if (Math.abs(hero.x - boss.x) >= half + HALF - 3) return
    const crown = boss.y - PULPJAW_HEAD
    if (hero.vy >= 0 && prevBottom <= crown + 6 && hero.y + TALL >= crown) {
      hero.y = crown - TALL
      if (this.rebounding && Math.abs(hero.x - boss.x) < half) {
        hero.vy = -7.2
        this.hitBoss()
        this.rebounding = false
        return
      }
      hero.vy = -6
      hero.vx = hero.x < boss.x ? -2.5 : 2.5
      this.sound.play('pop')
      return
    }
    if (hero.y + TALL <= crown || hero.y >= boss.y) return
    if (boss.state === 'burst' && hero.y < boss.y) {
      this.hurt(hero.x < boss.x ? -1 : 1)
      return
    }
    if (hero.vy < 0 && hero.y > boss.y - 14) {
      hero.y = boss.y
      hero.vy = 0.5
      return
    }
    hero.x = boss.x + (hero.x < boss.x ? -1 : 1) * (half + HALF - 3)
  }

  private updateCalliope(boss: Boss, prevBottom: number) {
    const arena = this.calliopeArena!
    const hero = this.hero
    const keyY = arena.keyRow * TILE
    switch (boss.state) {
      case 'wait':
        return
      case 'walk':
        if (boss.timer <= 0) {
          boss.state = 'tell'
          boss.timer = 72
          this.calliopePipes = 1
          this.sound.play('blip')
        }
        break
      case 'tell': {
        const lit = Math.min(3, Math.floor((72 - boss.timer) / 24) + 1)
        if (lit !== this.calliopePipes) this.sound.play('blip')
        this.calliopePipes = lit
        if (boss.timer <= 0) {
          boss.state = 'burst'
          boss.timer = 110
          this.calliopeNotes = [0, 1, 2].map((i) => ({
            x: boss.x - 18 - i * 8,
            y: boss.floor - 18 - i * 14,
            returning: false,
          }))
          this.sound.play('warn')
        }
        break
      }
      case 'burst':
        if (boss.timer <= 0) {
          boss.state = 'recover'
          boss.timer = 100
        }
        break
      case 'recover':
        if (boss.timer <= 0) {
          boss.state = 'walk'
          boss.timer = 60
          this.calliopeNotes = []
        }
        break
      case 'hurt':
        if (boss.timer <= 0) {
          boss.state = boss.hp > 0 ? 'walk' : 'defeat'
          boss.timer = boss.hp > 0 ? 60 : 170
        }
        return
      case 'defeat':
        if (boss.timer <= 0) this.openCalliopeWall()
        return
    }

    const stomp =
      prevBottom < keyY - 0.5 &&
      hero.y + TALL >= keyY - 0.5 &&
      this.ground &&
      arena.keys.some((col) => Math.abs(hero.x - (col + 0.5) * TILE) < 12)
    if (
      stomp &&
      this.calliopeNotes.some((note) => !note.returning) &&
      (boss.state === 'burst' || boss.state === 'recover')
    ) {
      for (const note of this.calliopeNotes) note.returning = true
      this.calliopeReturns++
      this.sound.play('extra')
    }
    for (const note of this.calliopeNotes) {
      note.x += note.returning ? 4 : -1.4
      if (note.returning && note.x >= boss.x - 8) {
        this.calliopeNotes = []
        this.hitBoss(false, false, false, true)
        return
      }
      if (
        !note.returning &&
        Math.abs(note.x - hero.x) < HALF + 5 &&
        note.y > hero.y &&
        note.y < hero.y + TALL
      ) {
        this.hurt(-1)
        note.x = arena.gate * TILE - 1
      }
    }
    this.calliopeNotes = this.calliopeNotes.filter(
      (note) => note.x > arena.gate * TILE,
    )
  }

  /**
   * The Weathercock (GEN2-WORLDS.md 5-f mid-boss): a brass rooster on its
   * pivot. It stands, its tail rattles (the tell), then it spins and swings
   * the wind round: the loft's gale blows the new way while it turns, faster
   * than she can run, so only Ballast Boots hold her in place. A Bottled
   * Storm gust that reaches it during the rattle jams the pivot; jammed, it
   * droops and a stomp hurts it. Touching it while it spins hurts her.
   */
  private updateWeathercock(boss: Boss, prevBottom: number) {
    const arena = this.weathercockDef!
    const hero = this.hero
    if (boss.state !== 'defeat') {
      this.restockWeathercockStand(arena.boots, 'ballast')
      this.restockWeathercockStand(arena.storm, 'bottled-storm')
    }
    switch (boss.state) {
      case 'wait':
        // It stands idle a moment once the gate shuts behind her.
        boss.timer = WEATHERCOCK_IDLE
        return
      case 'walk':
        if (boss.timer <= 0) {
          boss.state = 'tell'
          boss.timer = WEATHERCOCK_RATTLE
        }
        break
      case 'tell':
        if (
          boss.timer > 0 &&
          (WEATHERCOCK_RATTLE - boss.timer) % WEATHERCOCK_RATTLE_STEP === 0
        ) {
          this.weathercockRattles++
          playPlumberCue(this.sound, 'tailRattle')
        }
        if (boss.timer <= 0) {
          boss.state = 'burst'
          boss.timer = WEATHERCOCK_SPIN
          this.weathercockDir = this.weathercockDir === 1 ? -1 : 1
          boss.dir = this.weathercockDir
          this.weathercockSpins++
          playPlumberCue(this.sound, 'vaneSpin')
        }
        break
      case 'burst':
      case 'recover':
        if (boss.timer <= 0) {
          boss.state = 'walk'
          boss.timer = WEATHERCOCK_IDLE
        }
        break
      case 'hurt':
        if (boss.timer <= 0) {
          boss.state = boss.hp > 0 ? 'walk' : 'defeat'
          boss.timer = boss.hp > 0 ? WEATHERCOCK_IDLE : 170
        }
        return
      case 'defeat':
        if (boss.timer <= 0) this.openWeathercockWall()
        return
    }
    const top = boss.y - WEATHERCOCK_TALL
    const close =
      Math.abs(boss.x - hero.x) < HALF + 12 &&
      hero.y + TALL > top &&
      hero.y < boss.y
    if (!close) return
    const stomp = hero.vy > 0.5 && prevBottom <= top + 12
    if (stomp && boss.state === 'recover') {
      hero.vy = -7.2
      this.hitBoss()
    } else if (stomp) {
      // A turning vane will not hold her: she glances off its comb.
      hero.vy = -6
      hero.vx = hero.x < boss.x ? -2 : 2
    } else if (boss.state === 'burst') this.hurt(hero.x < boss.x ? -1 : 1)
  }

  /** A Weathercock stand puts out a fresh vial whenever she is not wearing it. */
  private restockWeathercockStand(col: number, kind: PlumberPower) {
    if (this.power === kind) return
    const x = col * TILE + TILE / 2
    const stocked = this.pickups.some(
      (p) => !p.taken && p.kind === kind && Math.abs(p.x - x) < 2,
    )
    if (!stocked)
      this.pickups.push({ x, y: this.boss!.floor - 8, kind, taken: false })
  }

  /** A Bottled Storm gust in the rattle jams the Weathercock's pivot. */
  private jamWeathercock(gust: { x: number; y: number }): boolean {
    const boss = this.boss
    if (!this.weathercockDef || !boss || boss.state === 'defeat') return false
    if (Math.abs(boss.x - gust.x) > 20) return false
    if (Math.abs(boss.y - WEATHERCOCK_TALL / 2 - gust.y) > 28) return false
    if (boss.state === 'tell') {
      boss.state = 'recover'
      boss.timer = WEATHERCOCK_JAM
      this.weathercockJams++
      this.taunt('My pivot is jammed!')
      playPlumberCue(this.sound, 'pivotJam')
    }
    return true
  }

  private recordEchoActions(keys: InputFrame) {
    const boss = this.boss
    if (!this.locked || !boss || this.activePipeRoom) return
    if (boss.state !== 'walk' && boss.state !== 'tell') return
    const action =
      keys.pressed.a || keys.pressed.up
        ? 'jump'
        : keys.pressed.down
          ? 'duck'
          : keys.pressed.x
            ? 'tool'
            : null
    if (!action) return
    this.echoActions.push(action)
    if (this.echoActions.length > 3) this.echoActions.shift()
  }

  private updateEchoWarden(boss: Boss) {
    const arena = this.echoWardenDef!
    for (const wave of this.echoWaves) {
      wave.x += wave.dir * 3
      if (
        Math.abs(wave.x - this.hero.x) < HALF + 6 &&
        this.heroTop < wave.y + 2 &&
        this.hero.y + TALL > wave.y - 2
      )
        this.hurt(wave.dir)
    }
    this.echoWaves = this.echoWaves.filter(
      (wave) => wave.x > arena.gate * TILE && wave.x < arena.end * TILE,
    )
    switch (boss.state) {
      case 'wait':
        boss.timer = ECHO_WARDEN_LISTEN
        return
      case 'walk':
        if (boss.timer <= 0) {
          boss.state = 'tell'
          boss.timer = ECHO_WARDEN_TELL
          this.sound.play('warn')
        }
        break
      case 'tell':
        if (boss.timer > 0) break
        this.echoRings++
        this.sound.play('boom')
        if (
          this.echoActions.length === 3 &&
          new Set(this.echoActions).size > 1
        ) {
          this.echoBackfires++
          this.hitBoss(false, false, false, false, true)
        } else {
          this.echoQueue = Array.from(
            { length: 3 },
            (_, i) => this.echoActions[i] ?? 'duck',
          )
          boss.state = 'burst'
          boss.timer = 3 * ECHO_WARDEN_BEAT
        }
        this.echoActions = []
        break
      case 'burst':
        if (boss.timer % ECHO_WARDEN_BEAT === 0 && this.echoQueue.length) {
          const action = this.echoQueue.shift()!
          const height = action === 'jump' ? 18 : action === 'duck' ? 5 : 11
          this.echoWaves.push({
            x: boss.x,
            y: boss.floor - height,
            dir: this.hero.x < boss.x ? -1 : 1,
          })
          this.sound.play('blip')
        }
        if (boss.timer <= 0) {
          boss.state = 'walk'
          boss.timer = ECHO_WARDEN_LISTEN
        }
        break
      case 'recover':
        boss.state = 'walk'
        boss.timer = ECHO_WARDEN_LISTEN
        break
      case 'hurt':
        if (boss.timer <= 0) {
          boss.state = boss.hp > 0 ? 'walk' : 'defeat'
          boss.timer = boss.hp > 0 ? ECHO_WARDEN_LISTEN : 170
        }
        break
      case 'defeat':
        if (boss.timer > 0) break
        for (let row = 0; row < this.stage.rows; row++)
          if (this.solidAt(arena.end, row) === SOLID_BLOCK)
            this.setSolid(arena.end, row, 0)
        this.echoWardenOpen = true
        this.echoWaves = []
        this.boss = null
        this.sound.play('extra')
        break
    }
  }

  /**
   * The reversing spillway (8-f): every `every` ticks each of its belt spans
   * turns round, so the water runs the other way.
   */
  private updateSpillwayFlow() {
    const flow = this.spillwayFlowDef
    if (!flow) return
    const reversed =
      Math.floor((this.tick - this.spillwayStart) / flow.every) % 2 === 1
    if (reversed === this.spillwayReversed) return
    this.spillwayReversed = reversed
    this.spillwayReversals++
    for (const span of flow.spans)
      for (let col = span.from; col <= span.to; col++) {
        const s = this.solidAt(col, span.row)
        if (s === SOLID_BELT_LEFT)
          this.setSolid(col, span.row, SOLID_BELT_RIGHT)
        else if (s === SOLID_BELT_RIGHT)
          this.setSolid(col, span.row, SOLID_BELT_LEFT)
      }
    if (Math.abs(this.hero.x / TILE - flow.spans[0]!.from) < 160)
      this.sound.play('blip')
  }

  /** True while the spillway's next reversal is being warned. */
  get spillwayWarning(): boolean {
    const flow = this.spillwayFlowDef
    return (
      !!flow &&
      (this.tick - this.spillwayStart) % flow.every >= flow.every - flow.warn
    )
  }

  /** A stomp on Ewer, or his body against her, this tick (`top` px). */
  private ewerContact(boss: Boss, prevBottom: number, top: number) {
    const hero = this.hero
    const close =
      Math.abs(boss.x - hero.x) < HALF + 16 &&
      hero.y + TALL > top &&
      hero.y < boss.y
    if (!close) return
    const stomp = hero.vy > 0.5 && prevBottom <= top + 12
    if (stomp && boss.state === 'recover') {
      hero.vy = -7.2
      this.hitBoss()
    } else if (stomp) {
      hero.vy = -6
      hero.vx = hero.x < boss.x ? -3 : 3
    } else if (boss.state !== 'recover') this.hurt(hero.x < boss.x ? -1 : 1)
  }

  /**
   * Undercurator Ewer (GEN2-WORLDS.md 8-f mid-boss). Phase one: he bows
   * before each pour, which sends a wave each way along the floor, and
   * straightens open to a stomp. Phase two: the medley, the seven earlier
   * fortress mid-bosses' tricks in miniature with their own tells, in order;
   * after the last he is dizzy in a deep bow, open to the final stomp. If she
   * lets the bow pass, the medley plays again from the start.
   */
  private updateEwer(boss: Boss, prevBottom: number) {
    const arena = this.ewerDef!
    const hero = this.hero
    const left = (arena.gate + 2) * TILE
    const right = (arena.end - 1) * TILE
    const trick = this.ewerTrick >= 0 ? EWER_MEDLEY[this.ewerTrick] : null
    const toward = hero.x < boss.x ? -1 : 1
    switch (boss.state) {
      case 'wait':
        return
      case 'walk': {
        // He walks back to the middle of his arena between pours and tricks.
        const step = Math.max(-2, Math.min(2, boss.home - boss.x))
        boss.x += step
        boss.dir = toward
        if (boss.timer > 0) break
        boss.state = 'tell'
        if (!trick) {
          boss.timer = EWER_BOW
          this.sound.play('blip')
          break
        }
        boss.timer = trick.tell
        this.taunt(trick.taunt)
        this.sound.play('warn')
        if (trick.trick === 'drip') this.ewerMarks = [hero.x]
        if (trick.trick === 'echo') this.ewerMarks = []
        if (trick.trick === 'notes') this.ewerNotes = []
        break
      }
      case 'tell':
        if (!trick) {
          if (boss.timer === EWER_BOW / 2) this.sound.play('blip')
        } else if (trick.trick === 'roller' || trick.trick === 'lunge') {
          if (boss.timer === 30) this.sound.play('blip')
        } else if (trick.trick === 'clack') {
          if (boss.timer === 40 || boss.timer === 20) this.sound.play('blip')
        } else if (trick.trick === 'notes') {
          if (boss.timer % 24 === 0 && boss.timer > 0) this.sound.play('blip')
        } else if (trick.trick === 'gale') {
          if (boss.timer % 10 === 0 && boss.timer > 0) this.sound.play('blip')
        } else if (trick.trick === 'echo') {
          if (boss.timer % 20 === 0 && boss.timer > 0) this.sound.play('warn')
        }
        if (boss.timer > 0) break
        boss.state = 'burst'
        if (!trick) {
          boss.timer = EWER_POUR
          this.ewerPours++
          this.waves.push(
            { x: boss.x - 26, y: boss.floor, dir: -1 },
            { x: boss.x + 26, y: boss.floor, dir: 1 },
          )
          this.sound.play('boom')
          break
        }
        boss.timer = trick.burst
        this.ewerPlayed.push(trick.trick)
        boss.dir = toward
        if (trick.trick === 'roller')
          this.waves.push({
            x: boss.x + toward * 30,
            y: boss.floor,
            dir: toward,
          })
        if (trick.trick === 'drip') {
          this.ewerSlam = trick.burst
          this.sound.play('boom')
        }
        if (trick.trick === 'clack' || trick.trick === 'lunge')
          boss.vx = toward * (trick.trick === 'lunge' ? 4 : 3)
        break
      case 'burst':
        if (trick?.trick === 'clack' || trick?.trick === 'lunge') {
          boss.x = Math.max(left, Math.min(right, boss.x + boss.vx))
          if (trick.trick === 'lunge' && (boss.x <= left || boss.x >= right)) {
            boss.timer = 0
            this.sound.play('boom')
          }
        }
        if (trick?.trick === 'notes' && boss.timer % 36 === 0)
          this.ewerNotes.push({
            x: boss.x + boss.dir * 22,
            y: boss.floor - 10,
            dir: boss.dir,
          })
        if (trick?.trick === 'gale' && this.power !== 'ballast')
          this.moveX(hero, HALF, TALL, (boss.x < hero.x ? -1 : 1) * EWER_GALE)
        if (trick?.trick === 'echo') {
          // He marks where she stands on three beats; each mark rings later.
          const elapsed = trick.burst - boss.timer - 1
          if (elapsed % EWER_ECHO_BEAT === 0 && elapsed <= 2 * EWER_ECHO_BEAT) {
            this.ewerMarks.push(hero.x)
            this.sound.play('blip')
          }
          const ring = elapsed - EWER_ECHO_DELAY
          if (
            ring >= 0 &&
            ring % EWER_ECHO_BEAT === 0 &&
            ring <= 2 * EWER_ECHO_BEAT &&
            this.ewerMarks.length
          ) {
            const x = this.ewerMarks.shift()!
            this.ewerRings++
            this.sound.play('boom')
            if (
              Math.abs(hero.x - x) < EWER_ECHO_REACH + HALF &&
              hero.y + TALL > boss.floor - 30
            )
              this.hurt(hero.x < x ? -1 : 1)
          }
        }
        if (boss.timer > 0) break
        boss.vx = 0
        this.ewerNotes = []
        this.ewerMarks = []
        if (!trick) {
          boss.state = 'recover'
          boss.timer = EWER_OPEN
        } else if (this.ewerTrick === EWER_MEDLEY.length - 1) {
          boss.state = 'recover'
          boss.timer = EWER_DIZZY
          this.taunt('Oh dear, my head! One last bow...')
        } else {
          this.ewerTrick++
          boss.state = 'walk'
          boss.timer = EWER_REST
        }
        break
      case 'recover':
        if (boss.timer > 0) break
        boss.state = 'walk'
        boss.timer = EWER_REST
        if (this.ewerTrick >= 0) this.ewerTrick = 0
        break
      case 'hurt':
        if (boss.timer > 0) return
        boss.state = boss.hp > 0 ? 'walk' : 'defeat'
        boss.timer = boss.hp > 0 ? EWER_REST * 2 : 170
        if (boss.hp > 0) this.ewerTrick = 0
        return
      case 'defeat':
        if (boss.timer > 0) return
        this.waves = []
        return this.stageClear()
    }
    if (this.ewerSlam > 0) {
      this.ewerSlam--
      const x = this.ewerMarks[0]
      if (
        x !== undefined &&
        Math.abs(hero.x - x) < EWER_DRIP_REACH + HALF &&
        hero.y + TALL > boss.floor - 40
      )
        this.hurt(hero.x < x ? -1 : 1)
    }
    for (const note of this.ewerNotes) {
      note.x += note.dir * 2.2
      if (
        Math.abs(note.x - hero.x) < HALF + 5 &&
        note.y > hero.y &&
        note.y < hero.y + TALL
      )
        this.hurt(note.dir)
    }
    this.ewerNotes = this.ewerNotes.filter(
      (note) => note.x > left - TILE && note.x < right + TILE,
    )
    const low =
      boss.state === 'burst' &&
      (trick?.trick === 'lunge' || trick?.trick === 'clack')
    this.ewerContact(boss, prevBottom, boss.y - (low ? 30 : 60))
  }

  private spigotValveX(index: number): number {
    return (VALVE_HALL.valves[index]! + 0.5) * TILE
  }

  private spigotActNow(boss: Boss) {
    const acts = SPIGOT_PHASES[Math.max(0, Math.min(2, 3 - boss.hp))]!
    return acts[Math.min(this.spigotAct, acts.length - 1)]!
  }

  /** Pick the valves that hiss: one, two for rain, all but Teo's at the last. */
  private hissValves(trick: string) {
    const count = VALVE_HALL.valves.length
    const last = this.spigotValves[0] ?? this.spigotQuiet ?? -1
    const pick = (last + 1 + Math.floor(this.rng() * (count - 1))) % count
    this.spigotQuiet = trick === 'stardrain' ? pick : null
    if (trick === 'stardrain')
      this.spigotValves = VALVE_HALL.valves
        .map((_, index) => index)
        .filter((index) => index !== pick)
    else
      this.spigotValves = trick === 'rain' ? [pick, (pick + 2) % count] : [pick]
  }

  /**
   * Lady Spigot (GEN2-WORLDS.md 8-castle). She rides a pipe rail out of
   * reach and opens whichever valve hisses; each phase plays its worlds'
   * acts in order, then she drops to the floor winded, open to a stomp. In
   * the last act three valves hiss and Teo knocks behind the quiet one: X
   * there cues him to open it, which knocks her down. Missed, the phase
   * plays again.
   */
  private updateSpigot(boss: Boss, prevBottom: number) {
    const hall = this.spigotDef!
    const hero = this.hero
    const act = this.spigotActNow(boss)
    const down = ['recover', 'hurt', 'defeat'].includes(boss.state)
    const rail = down ? boss.floor : boss.floor - SPIGOT_RAIL
    if (boss.state !== 'wait')
      boss.y += Math.max(-5, Math.min(7, rail - boss.y))
    switch (boss.state) {
      case 'wait':
        return
      case 'walk':
        boss.dir = hero.x < boss.x ? -1 : 1
        if (boss.timer > 0) break
        this.hissValves(act.trick)
        boss.state = 'tell'
        boss.timer = act.tell
        if (act.trick === 'stardrain') this.taunt('Every valve! All at once!')
        break
      case 'tell': {
        const to =
          act.trick === 'stardrain'
            ? boss.home
            : this.spigotValveX(this.spigotValves[0]!)
        boss.x += Math.max(-7, Math.min(7, to - boss.x))
        if (boss.timer % 16 === 0) playPlumberCue(this.sound, 'valveHiss')
        if (this.spigotQuiet !== null && boss.timer % 40 === 0)
          playPlumberCue(this.sound, 'teoKnock')
        if (boss.timer > 0) break
        boss.state = 'burst'
        boss.timer = act.burst
        this.spigotFruits = []
        this.spigotMarks = []
        this.sound.play('boom')
        break
      }
      case 'burst':
        this.playSpigotAct(boss, act.trick, act.burst - boss.timer - 1)
        for (const index of this.spigotValves) {
          const x = this.spigotValveX(index)
          if (Math.abs(hero.x - x) < act.reach + HALF - 3)
            this.hurt(hero.x < x ? -1 : 1)
        }
        if (boss.timer > 0) break
        this.spigotMarks = []
        if (act.trick !== 'stardrain' && this.spigotActLast(boss)) {
          boss.state = 'recover'
          boss.timer = SPIGOT_OPEN
          break
        }
        this.spigotAct = act.trick === 'stardrain' ? 0 : this.spigotAct + 1
        boss.state = 'walk'
        boss.timer = SPIGOT_REST
        break
      case 'recover':
        if (boss.timer > 0) break
        this.spigotAct = 0
        boss.state = 'walk'
        boss.timer = SPIGOT_REST
        break
      case 'hurt':
        this.spigotFruits = []
        if (boss.timer > 0) return
        this.spigotAct = 0
        boss.state = boss.hp > 0 ? 'walk' : 'defeat'
        boss.timer = boss.hp > 0 ? SPIGOT_REST * 2 : 170
        return
      case 'defeat':
        if (boss.timer > 0) return
        this.checkpoint = {
          x: (hall.end + 2.5) * TILE,
          y: HEART_ESCAPE.terraces[0]!.floor * TILE - TALL,
        }
        return this.freeHeart()
    }
    for (const fruit of this.spigotFruits) {
      fruit.y += SPIGOT_FRUIT_SPEED
      if (
        Math.abs(fruit.x - hero.x) < HALF + 5 &&
        fruit.y > hero.y &&
        fruit.y < hero.y + TALL
      )
        this.hurt(hero.x < fruit.x ? -1 : 1)
    }
    this.spigotFruits = this.spigotFruits.filter((f) => f.y < boss.floor - 4)
    if (boss.state !== 'recover' || boss.y < boss.floor) return
    const top = boss.y - 66
    const stomped =
      Math.abs(boss.x - hero.x) < HALF + 18 &&
      hero.y + TALL > top &&
      hero.y < boss.y &&
      hero.vy > 0.5 &&
      prevBottom <= top + 12
    if (!stomped) return
    hero.vy = -7.2
    this.hitBoss()
  }

  private spigotActLast(boss: Boss): boolean {
    const acts = SPIGOT_PHASES[Math.max(0, Math.min(2, 3 - boss.hp))]!
    return this.spigotAct >= acts.length - 1
  }

  /** What an open valve brings with it, `t` ticks into the act. */
  private playSpigotAct(boss: Boss, trick: string, t: number) {
    const hero = this.hero
    const x = this.spigotValveX(this.spigotValves[0]!)
    if (
      (trick === 'tide' && t === 0) ||
      (trick === 'chime' && (t === 0 || t === 42))
    ) {
      this.waves.push(
        { x: x - 26, y: boss.floor, dir: -1 },
        { x: x + 26, y: boss.floor, dir: 1 },
      )
      this.sound.play('boom')
    }
    if (trick === 'orchard' && t % 18 === 0 && t <= 54)
      this.spigotFruits.push({ x: hero.x, y: boss.floor - 214 })
    if (trick === 'gale' && this.power !== 'ballast')
      this.moveX(hero, HALF, TALL, hero.x < x ? SPIGOT_GALE : -SPIGOT_GALE)
    if (trick !== 'crystal') return
    if (t % SPIGOT_BEAT === 0 && t <= 2 * SPIGOT_BEAT) {
      this.spigotMarks.push(hero.x)
      this.sound.play('blip')
    }
    const ring = t - SPIGOT_RING_DELAY
    if (
      ring < 0 ||
      ring % SPIGOT_BEAT ||
      ring > 2 * SPIGOT_BEAT ||
      !this.spigotMarks.length
    )
      return
    const mark = this.spigotMarks.shift()!
    this.sound.play('boom')
    if (
      Math.abs(hero.x - mark) < SPIGOT_RING_REACH + HALF &&
      hero.y + TALL > boss.floor - 30
    )
      this.hurt(hero.x < mark ? -1 : 1)
  }

  /** X at the quiet valve: Teo opens it from inside and knocks her down. */
  private cueTeo(): boolean {
    const boss = this.boss
    if (this.spigotQuiet === null || !this.ground || boss?.state !== 'tell')
      return false
    if (Math.abs(this.hero.x - this.spigotValveX(this.spigotQuiet)) > 16)
      return false
    this.spigotCues++
    this.spigotValves = []
    boss.state = 'recover'
    boss.timer = SPIGOT_REELING
    this.taunt('Who is in my pipes?')
    playPlumberCue(this.sound, 'teoKnock')
    this.sound.play('boom')
    return true
  }

  /** The hall's east wall opens and Teo turns his tap: run for the outflow. */
  private freeHeart() {
    const col = this.spigotDef!.end
    for (let row = 0; row < this.arenaFloor; row++)
      if (this.solidAt(col, row) === SOLID_BLOCK) this.setSolid(col, row, 0)
    this.heartFreed = true
    this.locked = false
    this.boss = null
    this.waves = []
    if (this.wildwater?.teosTap && !this.wildwaterSpent)
      this.wildwaterActive = true
    playPlumberCue(this.sound, 'teosTap')
  }

  /**
   * The gallery's back gate: she starts at the heart gate when she walked in
   * from 8-h, or when that is the only road she has opened.
   */
  private get entersHeartGate(): boolean {
    if (this.stage.code !== VALVEHEART_CODE || this.autopilot) return false
    const { from, front } = VALVEHEART_BACK_GATE
    if (!this.secrets.has(from)) return false
    return this.heartApproach
      ? this.heartApproach === from
      : !this.done.has(front)
  }

  private arriveAtHeartGate() {
    const x = (HEART_GATE.checkpoint + 0.5) * TILE
    const flag = this.checkpoints.find((each) => each.x === x)
    if (!flag) return
    flag.reached = true
    this.checkpoint = { x: flag.x, y: flag.y - TALL }
    this.placeHero()
  }

  private pilotSpigot(
    input: InputFrame,
    boss: Boss,
    wave: boolean,
  ): InputFrame {
    const hero = this.hero
    const act = this.spigotActNow(boss)
    const jump = () => {
      if (this.ground) input.pressed.a = true
      input.held.a = true
    }
    let to = hero.x
    if (boss.state === 'recover') {
      to = boss.x
      if (boss.y >= boss.floor && Math.abs(boss.x - hero.x) < 52) jump()
    } else if (this.spigotQuiet !== null && boss.state === 'tell') {
      to = this.spigotValveX(this.spigotQuiet)
      if (Math.abs(to - hero.x) < 10 && this.ground) input.pressed.x = true
    } else if (boss.state === 'tell' || boss.state === 'burst') {
      const clear = act.reach + HALF + 26
      const shut = (x: number) =>
        this.spigotValves.some(
          (index) => Math.abs(this.spigotValveX(index) - x) < clear,
        ) ||
        this.spigotMarks.some((x2) => Math.abs(x2 - x) < 34) ||
        this.spigotFruits.some((fruit) => Math.abs(fruit.x - x) < 24)
      const left = (this.stage.gate! + 2) * TILE
      const right = (this.spigotDef!.end - 1) * TILE
      const spots = Array.from(
        { length: Math.floor((right - left) / 8) },
        (_, i) => left + i * 8,
      ).filter((x) => !shut(x))
      if (shut(hero.x) && spots.length)
        to = spots.reduce((best, x) =>
          Math.abs(x - hero.x) < Math.abs(best - hero.x) ? x : best,
        )
    }
    if (to > hero.x + 4) input.held.right = true
    else if (to < hero.x - 4) input.held.left = true
    if (wave) jump()
    if (!this.ground && hero.vy < 0) input.held.a = true
    return input
  }

  /** The heart gate, Teo's cell and the flood behind her on the way out. */
  private renderHeart(g: CanvasRenderingContext2D) {
    this.renderFlowWarning(g)
    const cell = TEO_CELL
    if (this.activePipeRoom && this.hero.x > cell.left * TILE) {
      const x = (cell.teo + 0.5) * TILE
      const floor = cell.floor * TILE
      drawSprite(g, PLUMBER_ART.cast('teo-helping'), x, floor, 46)
      drawCellBars(g, cell.bars * TILE, (cell.top + 1) * TILE, floor)
      const middle = ((cell.left + cell.right + 1) / 2) * TILE
      const y = (cell.top + 2) * TILE
      this.text(g, 'TEO: I kept a Gear for you, top shelf!', middle, y, 10)
      this.text(
        g,
        'She opens the valve that hisses. The quiet one is me: X!',
        middle,
        y + 14,
        10,
        '#8dffc4',
      )
    }
    if (!this.heartFreed) return
    if (this.scrollRail !== null)
      drawHeartFlood(g, this.scrollRail + 16, this.cameraY, H, this.tick)
    const door = HEART_ESCAPE.terraces[0]!
    this.text(
      g,
      'TEO: Tap is open! Ride it down!',
      (door.from + 9) * TILE,
      (door.floor - 6) * TILE,
      12,
      '#8dffc4',
    )
  }

  private heartArt() {
    return this.highContrast || this.customLevel || this.endless
      ? null
      : valveheartArt(this.stage.code)
  }

  /** The heart gate stands behind its pennant and swings open at her touch. */
  private renderHeartGate(g: CanvasRenderingContext2D) {
    const x = (HEART_GATE.door + 0.5) * TILE
    if (Math.abs(x - this.camera - W / 2) > W) return
    const near = (this.hero.x - (HEART_GATE.checkpoint - 1) * TILE) / 90
    const open = Math.max(0, Math.min(1, near))
    const floor = HEART_GATE.floor * TILE
    const art = this.heartArt()
    const frame = art ? keyedSprite(art.gateFrame) : null
    const door = art ? keyedSprite(art.gateDoor) : null
    if (art && frame && door) {
      drawSprite(g, art.gateFrame, x, floor, 140)
      g.save()
      g.translate(x - 50, 0)
      g.scale(1 - open * 0.8, 1)
      // Mirrored, so its painted hinge stands on the side it swings from.
      drawSprite(g, art.gateDoor, 50, floor - 18, 100, { flipX: true })
      g.restore()
    } else drawHeartGate(g, x, floor, open)
    this.text(
      g,
      'THE HEART GATE',
      x,
      HEART_GATE.floor * TILE - 140,
      10,
      '#ffcf82',
    )
  }

  /** Teo at the outflow, waiting for her. */
  private renderTeoWaiting(
    g: CanvasRenderingContext2D,
    goal: { x: number; y: number },
  ) {
    const hop =
      this.mode === 'clear' && !this.stillCamera
        ? Math.abs(Math.sin(this.tick / 7)) * 5
        : 0
    drawSprite(g, PLUMBER_ART.cast('teo-helping'), goal.x, goal.y - hop, 46, {
      flipX: true,
    })
    this.text(
      g,
      this.mode === 'clear' ? 'You found me!' : 'TEO',
      goal.x,
      this.mode === 'clear' ? goal.y + 18 : goal.y - 54,
      11,
      '#8dffc4',
    )
  }

  /** The four valves, what they pour and who is behind the quiet one. */
  private renderSpigotActs(g: CanvasRenderingContext2D, boss: Boss) {
    const act = this.spigotActNow(boss)
    const floor = boss.floor
    const telling = boss.state === 'tell'
    const pouring = boss.state === 'burst'
    const left = (this.stage.gate! + 1) * TILE
    g.fillStyle = '#4d5f78'
    g.fillRect(left, floor - SPIGOT_RAIL, this.spigotDef!.end * TILE - left, 6)
    const art = this.heartArt()
    const painted = !!art && !!keyedSprite(art.valve)
    VALVE_HALL.valves.forEach((_, index) => {
      const x = this.spigotValveX(index)
      if (painted) drawSprite(g, art!.valve, x, floor, 50)
      const quiet = index === this.spigotQuiet
      const on = this.spigotValves.includes(index)
      const cued = quiet && boss.state === 'recover' && this.spigotCues > 0
      drawHeartValve(
        g,
        x,
        floor,
        quiet && (telling || cued)
          ? 'teo'
          : on && telling
            ? 'hiss'
            : on && pouring
              ? 'open'
              : 'shut',
        this.tick,
        painted,
      )
      if (on && pouring) drawHeartGeyser(g, x, floor, act.reach, this.tick)
      if (on && telling) {
        g.fillStyle = 'rgba(255, 138, 107, 0.22)'
        g.fillRect(x - act.reach, floor - 4, act.reach * 2, 4)
        this.text(g, 'HISS', x, floor - 56, 10, '#ffb49c')
      }
      if (quiet && telling) {
        drawTeoKnock(g, x, floor, this.tick)
        this.text(g, 'TAP TAP · X', x, floor - 60, 11, '#8dffc4')
      }
      if (cued && boss.timer > SPIGOT_REELING - 50)
        drawHeartGeyser(g, x, floor, 12, this.tick)
    })
    for (const fruit of this.spigotFruits) {
      g.fillStyle = 'rgba(20, 20, 40, 0.35)'
      g.fillRect(fruit.x - 8, floor - 2, 16, 2)
      this.drawSpringfruitArt(g, fruit.x, fruit.y, 1)
    }
    for (const x of this.spigotMarks) {
      g.strokeStyle = '#e4d5ff'
      g.lineWidth = 2
      g.beginPath()
      g.ellipse(x, floor - 2, SPIGOT_RING_REACH, 4, 0, 0, Math.PI * 2)
      g.stroke()
    }
    if (!this.locked) return
    const label =
      boss.state === 'recover'
        ? 'WINDED · STRIKE'
        : telling || pouring
          ? act.world
          : ''
    if (label) {
      // On the rail her label hangs under it, clear of the heads-up bar.
      const y = boss.state === 'recover' ? boss.y - 92 : boss.y + 20
      this.text(g, label, boss.x, y, 10, '#ffe08a')
    }
  }

  /** A springfruit: Orchard Updraft's painted fruit, else the shared prop. */
  private drawSpringfruitArt(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    squash: number,
  ) {
    const orchard =
      !this.highContrast && !this.customLevel && !this.endless
        ? orchardUpdraftArt(this.stage.code)?.springfruit
        : undefined
    return (
      (!!orchard && drawSprite(g, orchard, x, y, 18, { squash })) ||
      drawSprite(g, PLUMBER_ART.prop('springfruit'), x, y, 18, { squash })
    )
  }

  /** Warning chevrons on belt spans that are about to turn their flow. */
  private renderFlowWarning(g: CanvasRenderingContext2D) {
    const flow = this.spillwayFlowDef
    if (!flow || !this.spillwayWarning) return
    for (const span of flow.spans) {
      const s = this.solidAt(span.from, span.row)
      const now = s === SOLID_BELT_RIGHT ? 1 : -1
      drawFlowWarning(g, span, -now, TILE, this.tick)
    }
  }

  /** The reversing spillway's warning chevrons and the curtain at its foot. */
  private renderBastion(g: CanvasRenderingContext2D) {
    this.renderFlowWarning(g)
    const art =
      !this.highContrast && !this.customLevel && !this.endless
        ? spillwayBastionArt(this.stage.code)
        : null
    const sheet = art ? keyedSprite(art.curtain) : null
    if (sheet) {
      // The painted water sheet covers the curtain's tiles, hiding the Gear
      // ledge behind it; streaks keep it falling.
      const c = BASTION_FOOT.curtain
      const x = c.from * TILE
      const w = (c.to - c.from + 1) * TILE
      const top = c.top * TILE
      const h = (c.bottom - c.top + 1) * TILE
      g.save()
      g.globalAlpha *= 0.85
      g.drawImage(sheet.canvas, x - 4, top, w + 8, h + 4)
      g.restore()
      g.fillStyle = 'rgba(232, 248, 255, 0.4)'
      for (let i = 0; i < w; i += 9) {
        const fall = (this.tick * 3 + i * 11) % h
        g.fillRect(x + i + 2, top + fall, 2, 16)
      }
    } else drawSpillwayCurtain(g, TILE, this.tick)
  }

  /** Undercurator Ewer, his drips, notes, echoes and the trick he plays. */
  private renderEwer(g: CanvasRenderingContext2D, boss: Boss) {
    const trick = this.ewerTrick >= 0 ? EWER_MEDLEY[this.ewerTrick] : null
    const telling = boss.state === 'tell'
    const bow =
      boss.state === 'recover'
        ? 1
        : telling && !trick
          ? Math.sin(((EWER_BOW - boss.timer) / EWER_BOW) * Math.PI)
          : 0
    const low =
      boss.state === 'burst' &&
      (trick?.trick === 'lunge' || trick?.trick === 'clack')
    const flash = boss.state === 'hurt' && this.tick % 6 < 3
    const art =
      !this.highContrast && !this.customLevel && !this.endless
        ? spillwayBastionArt(this.stage.code)
        : null
    // The painted Ewer needs both delivered poses; until then he is drawn.
    const idle = art?.ewerIdle ? keyedSprite(art.ewerIdle) : null
    const bowing = art && idle ? keyedSprite(art.ewerBow) : null
    if (art && idle && bowing && !flash) {
      const pose = bow > 0.35 ? art.ewerBow : art.ewerIdle!
      drawSprite(g, pose, boss.x, boss.y, 66, {
        flipX: boss.dir < 0,
        squash: low ? 0.6 : 1,
      })
    } else
      drawEwer(g, {
        x: boss.x,
        y: boss.y,
        dir: boss.dir,
        bow,
        low,
        flash,
        dizzy: boss.state === 'recover' && this.ewerTrick >= 0,
        tick: this.tick,
      })
    if (trick?.trick === 'drip' && this.ewerMarks.length) {
      const x = this.ewerMarks[0]!
      g.fillStyle = telling ? 'rgba(170, 120, 210, 0.8)' : '#b27ad6'
      if (telling)
        for (let i = 0; i < 3; i++)
          g.fillRect(
            x - 8 + i * 7,
            boss.floor - 120 + ((this.tick * 2 + i * 13) % 90),
            3,
            6,
          )
      else
        g.fillRect(
          x - EWER_DRIP_REACH,
          boss.floor - 120,
          EWER_DRIP_REACH * 2,
          120,
        )
    }
    if (trick?.trick === 'echo')
      for (const x of this.ewerMarks) {
        g.strokeStyle = '#e4d5ff'
        g.lineWidth = 2
        g.beginPath()
        g.ellipse(x, boss.floor - 2, EWER_ECHO_REACH, 4, 0, 0, Math.PI * 2)
        g.stroke()
      }
    for (const note of this.ewerNotes) {
      g.fillStyle = '#ffd36e'
      g.beginPath()
      g.arc(note.x, note.y, 5, 0, Math.PI * 2)
      g.fill()
      g.fillRect(note.x + 3, note.y - 12, 2, 12)
    }
    const label = trick
      ? telling || boss.state === 'burst'
        ? trick.from.toUpperCase()
        : 'MEDLEY'
      : boss.state === 'recover'
        ? 'STRIKE NOW'
        : telling
          ? 'BOW · POUR COMING'
          : ''
    if (boss.state === 'recover' && trick) {
      this.text(g, 'DIZZY · STRIKE NOW', boss.x, boss.floor - 84, 9, '#ffe08a')
    } else if (label) this.text(g, label, boss.x, boss.floor - 84, 9, '#cfeaf5')
  }

  /** The beaten Sir Steepwell opens the arena's east wall onto the steam Test. */
  private openSteepwellWall() {
    const col = STEEPWELL_ARENA.end - 1
    for (let row = 0; row < this.stage.rows; row++)
      if (this.solidAt(col, row) === SOLID_BLOCK) this.setSolid(col, row, 0)
    this.steepwellOpen = true
    this.boss = null
    this.sound.play('extra')
  }

  /** The beaten Weathercock opens the loft's east wall onto the Test. */
  private openWeathercockWall() {
    const col = this.weathercockDef!.end
    for (let row = 0; row < this.stage.rows; row++)
      if (this.solidAt(col, row) === SOLID_BLOCK) this.setSolid(col, row, 0)
    this.weathercockOpen = true
    this.boss = null
    this.sound.play('extra')
  }

  /** The beaten Calliope opens the arena's east wall onto the Test corridor. */
  private openCalliopeWall() {
    const col = this.calliopeArena!.end
    for (let row = 0; row < this.stage.rows; row++)
      if (this.solidAt(col, row) === SOLID_BLOCK) this.setSolid(col, row, 0)
    this.calliopeOpen = true
    this.calliopeNotes = []
    this.boss = null
    this.sound.play('extra')
  }

  private hitBoss(
    roller = false,
    crate = false,
    stem = false,
    returnedNote = false,
    echoBackfire = false,
  ) {
    const boss = this.boss!
    if (this.echoWardenDef && !echoBackfire) return
    if (this.calliopeArena && !returnedNote) return
    // Soft in phase three, the Baron only falls to a plucked stem.
    if (this.baronArena && this.baronPhase === 3 && !stem) return
    // Old Pulpjaw is hurt only through his release valve, by a rebound.
    if (
      this.pulpjawDef &&
      (!this.rebounding || boss.state === 'hurt' || boss.state === 'defeat')
    )
      return
    if (boss.kind === 'flange' && !roller) return
    if (this.bosunArena && (!crate || boss.state !== 'recover')) return
    if (this.pressureCastle && boss.hp === 1 && this.pressureRelief < 3) return
    boss.hp--
    if (this.stage.code === '7-4') {
      this.dragonRainX = null
      boss.y = boss.floor
    }
    if (this.duchessArena && boss.hp === 1) this.releaseDuchessWheel(boss)
    this.taunt(
      boss.hp > 1
        ? boss.taunts.hit[0]
        : boss.hp > 0
          ? boss.taunts.hit[1]
          : boss.taunts.defeat,
    )
    if (this.galeStation) this.advanceGaleStation(boss)
    if (this.pressureCastle) {
      boss.y = boss.floor
      this.waves = []
    }
    boss.state = 'hurt'
    boss.timer = 50
    boss.speed *= 1.25
    this.score += 1000
    playPlumberCue(this.sound, 'bossHit')
  }

  private hurt(dir: number) {
    if (this.immune || this.shielded || this.mode !== 'play') return
    if (this.mods.noDamage) return
    this.stageHits++
    if (this.mounted) {
      const gurgle = this.gurgle!
      gurgle.state = 'puddle'
      gurgle.x = this.hero.x
      gurgle.y = this.hero.y + TALL
      gurgle.timer = 300
      gurgle.recovery = 0
      gurgle.water = false
      gurgle.hopped = false
    } else if (this.power) {
      this.power = null
      this.carrying = false
      this.dropReserve()
    } else this.hearts--
    this.returnHeldRoller()
    this.sendKeyHome()
    this.dropFruit()
    this.immune = 90
    this.hurtAge = 0
    this.hero.vx = dir * 3.2
    this.hero.vy = -4.4
    this.ground = false
    this.climbing = false
    if (this.zip) {
      this.zip = null
      this.zipRegrab = ZIP_REGRAB
    }
    this.riding = null
    if (this.hearts <= 0) this.die()
    else playPlumberCue(this.sound, 'hurt')
  }

  private die() {
    this.stopWildwater()
    this.stageHits++
    this.climbing = false
    this.zip = null
    this.specialTimer = 0
    this.power = null
    this.carrying = false
    this.heldRoller = null
    this.heldFruit = null
    playPlumberCue(this.sound, 'death')
    this.setMode('dying', 80)
  }

  private afterDeath() {
    if (this.endless) {
      this.rememberEndless()
      this.lives = 0
      this.setMode('over', 220)
      return
    }
    if (!this.autopilot) {
      this.lives--
      this.deaths++
      this.timedAttempt = false
    }
    if (this.lives <= 0) {
      if (!this.customLevel) {
        this.remember()
        this.archiveOutcome('game-over')
        this.remember({ lives: START_LIVES, score: 0, tokens: 0 })
      }
      this.setMode('over', 220)
      return
    }
    const flags = this.checkpoints.map((f) => f.reached)
    const stageCheckpoint = this.checkpoint
    const paradeCheckpoint = this.paradeCheckpoint
    const paradeInteriorLoot = this.paradeInteriorLoot
    const bazaarRoad = this.bazaarRoad
    const heartFreed = this.heartFreed
    // An unhatched Gurgle waits in its barrel; she does not gain a companion
    // for the first half by dying before the fish market.
    const hatched = this.rainBarrel?.hatched ?? true
    const optional = optionalCourse(this.stage.code)
    if (this.customLevel) this.loadDef(this.customLevel)
    else if (this.cottageRun) this.loadDef(TINKERS_COTTAGE)
    else if (this.honeyRun) this.loadDef(BEEKEEPERS_COTTAGE)
    else if (this.kiteRun) this.loadDef(KITEMAKERS_LOFT)
    else if (optional)
      this.loadDef(
        (this.chapelCacheRun && chapelCacheCourse(this.stage.code)) || optional,
      )
    else this.loadStage(this.stageIndex)
    this.bazaarRoad = bazaarRoad
    if (bazaarRoad === 'middle') this.bazaarLeaveGurgle()
    this.checkpoints.forEach((f, i) => {
      f.reached = flags[i] ?? false
    })
    this.checkpoint = stageCheckpoint
    if (heartFreed) this.freeHeart()
    this.paradeInteriorLoot = paradeInteriorLoot
    if (paradeCheckpoint !== null && this.bandstandFloat) {
      this.paradeCheckpoint = paradeCheckpoint
      this.paradeRolled = paradeCheckpoint
      this.paradeRolling = true
      for (const deck of [...this.paradeFloats, ...this.paradeBrass]) {
        deck.x = deck.baseX + paradeCheckpoint
      }
      const stilt = this.paradeStilt
      if (stilt) {
        stilt.x = stilt.baseX + paradeCheckpoint
        stilt.y = stilt.baseY - this.stiltBob()
      }
      this.positionBalloonGear()
      this.positionParadeGolems()
    }
    if (this.rainBarrel) this.rainBarrel.hatched = hatched
    if (this.gurgle && hatched) {
      this.gurgle.state = 'parked'
      this.gurgle.x = stageCheckpoint.x
      this.gurgle.y = stageCheckpoint.y + TALL
    }
    this.placeHero()
    if (this.paradeCheckpoint !== null && this.bandstandFloat) {
      this.riding = this.bandstandFloat
      this.ground = true
    }
    this.setMode('play')
  }

  private chapelCacheVial(): PlumberPower {
    if (this.stage.code === '4-c') return 'tidecoat'
    if (this.stage.code === '6-c') return 'sailwing'
    return 'springstep'
  }

  private stageClear(exit: 'normal' | 'secret' = 'normal') {
    if (this.mode !== 'play') return
    this.clearExit = exit
    this.recordTime(this.chapelCacheRun ? 'cache' : exit)
    if (this.chapelCacheRun) {
      if (
        !this.chapelCaches.has(this.stage.code) &&
        this.toolRoll.length < TOOL_ROLL_CAPACITY
      ) {
        this.chapelCaches.add(this.stage.code)
        this.toolRoll.push(this.chapelCacheVial())
        this.lives = Math.min(99, this.lives + 1)
        this.gainTokens(20)
        this.lives = Math.min(99, this.lives)
        playPlumberCue(this.sound, 'extraLife')
      }
      this.setMode('clear', 170)
      return
    }
    if (exit === 'normal' && chapelCourse(this.stage.code)) {
      if (this.stage.code === '4-c') this.seaCurrents = []
      for (const [cell, chapel] of this.inactiveSwitchBlocks) {
        if (chapel !== this.stage.code) continue
        this.setSolid(
          cell % this.stage.cols,
          Math.floor(cell / this.stage.cols),
          SOLID_BLOCK,
        )
        this.inactiveSwitchBlocks.delete(cell)
        if (chapel === '6-c') this.poweredRoseBlocks.add(cell)
      }
    }
    this.cleared.push(this.stage.code)
    this.recordQuest('course-clear')
    if (exit === 'secret') this.recordQuest('secret-exit')
    if (this.stageHits === 0) this.recordQuest('hitless-clear')
    if (!this.endless) {
      if (this.stageHits === 0) this.feat('full-hearts')
      if (this.stage.code === '1-1') {
        this.feat('first-valve')
        this.master(`roster-${this.member.key}`)
        const held = new Set([...this.masteryHeld, ...this.earnedMastery])
        if (rosterComplete(held)) this.feat('full-roster')
      }
    }
    this.score += 1000 + this.hearts * 200
    this.sound.play('level')
    this.setMode('clear', this.autopilot ? 30 : 170)
  }

  /** Demo and test pilot: predicts each jump against the tiles and the moving platforms. */
  private pilotInput(): InputFrame {
    const input = emptyInput()
    if (this.mode !== 'play') return input
    if (this.swimming) {
      input.held.right = true
      const curtain = this.stage.code === '8-2' ? PUMP_TIDE_POOL.curtain : null
      const col = this.hero.x / TILE
      // Pump Archives: dive under the reading-pool curtain, then surface.
      if (curtain && col > curtain.from - 4 && col < curtain.to + 1.5)
        input.held.down = true
      else input.held.a = true
      this.pilotRight = true
      this.pilotHold = 8
      return input
    }
    const boss = this.boss
    if (boss && this.locked && boss.state !== 'defeat')
      return this.pilotBoss(input)
    if (this.runnerOn) return this.pilotRunner(input)
    if (
      this.stage.code === LAUNDRY_LINE_LEAP.code &&
      this.laundryTestDodges < 3
    ) {
      const line = LAUNDRY.testLine
      const col = this.hero.x / TILE
      if (col >= line.from - 3) {
        const middle = (line.from + line.to + 1) / 2
        if (this.laundryTesting) {
          const strike = this.laundryDive
          if (
            strike &&
            Math.abs(this.hero.x - strike.x) < LAUNDRY_DRAGON.radius + 12
          ) {
            input.held[strike.x / TILE < middle ? 'right' : 'left'] = true
          }
        } else {
          input.held[col < middle ? 'right' : 'left'] = true
          input.held.a = true
          if (this.ground) input.pressed.a = true
        }
        return input
      }
    }
    const hero = this.hero
    const feet = hero.y + TALL
    if (!this.ground) {
      input.held.a = this.pilotHold > 0
      if (this.pilotHold) this.pilotHold--
      input.held.right = this.pilotRight
      // Echo Sluice: still over firm ground with a shut noise gate ahead,
      // check the drift, so she lands short of the pit before that gate.
      if (hero.vx > 1 && this.pilotEchoGate()) {
        const col = Math.floor(hero.x / TILE)
        if ([0, 1, 2].every((k) => this.pilotFloorBelow(col + k))) {
          input.held.right = false
          input.held.left = true
        }
      }
      return input
    }
    if (this.pilotSeek !== null) {
      if (hero.x > this.pilotSeek) {
        input.held.left = true
        return input
      }
      this.pilotSeek = null
    }
    const dash = this.pilotLongBridge(input)
    if (dash) return dash
    let go = true
    let turn = false
    let jump: { hold: number; right: boolean } | null = null
    const footRow = Math.floor((feet + 1) / TILE)
    const aheadCol = Math.floor((hero.x + HALF + 4) / TILE)
    const bodyRows = [
      Math.floor((hero.y + 2) / TILE),
      Math.floor((feet - 2) / TILE),
    ]
    let wall = 0
    for (let row = bodyRows[0]!; row <= bodyRows[1]!; row++) {
      const s = this.solidAt(aheadCol, row)
      if (isWall(s)) wall = s
    }
    // Only her head is blocked: duck and crawl under it.
    let low = false
    for (
      let row = Math.floor((hero.y + DUCK + 2) / TILE);
      row <= bodyRows[1]!;
      row++
    )
      if (isWall(this.solidAt(aheadCol, row))) low = true
    if ((wall && !low) || (this.ducking && !this.headroom())) {
      input.held.down = true
      input.held.right = true
      return input
    }
    // Quartz Keep's echo corridor: crawl under a high ring, wait for a low
    // one and hop it as it reaches her.
    if (this.pilotEchoBell(input)) return input
    // Silica Steps: a shut prism lock ahead. Fetch its vial if she has no
    // Bottled Storm, then fire east from each prism's shot in turn.
    const prism = this.pilotPrismShot()
    if (prism) {
      const { lock, shot } = prism
      const vial = lock.vial
      if (this.power !== 'bottled-storm' && !vial.taken) {
        if (hero.x > vial.x + 4) input.held.left = true
        else input.held.right = hero.x < vial.x - 4
        return input
      }
      const from = shot.from * TILE + TILE / 2
      const to = (shot.to + 1) * TILE - TILE / 2
      const middle = (from + to) / 2
      if (hero.x < from || (hero.x < middle && Math.abs(hero.vx) > 0.5)) {
        input.held.right = hero.x < middle
      } else if (hero.x > to) input.held.left = true
      else if (this.facing < 0) input.held.right = true
      else if (!this.cooldown && Math.abs(hero.vx) < 1.2) input.pressed.x = true
      return input
    }
    // Pump Archives: the sealed filing panel just ahead. Face it and gust.
    const panel = this.stormPanel
    if (
      panel &&
      !this.stormPanelOpen &&
      this.ground &&
      this.power === 'bottled-storm' &&
      panel.col * TILE > hero.x &&
      panel.col * TILE - hero.x < TILE * 3
    ) {
      if (this.facing < 0) input.held.right = true
      else if (!this.cooldown) input.pressed.x = true
      return input
    }
    // Echo Sluice: a shut noise gate just ahead. Stand and make a noise to
    // lift it: a Ballast Boots hop, a Bottled Storm gust or a ground pound.
    if (this.ground && this.pilotEchoGate()) {
      // Stop first: a hop with way on would carry her off an island.
      if (Math.abs(hero.vx) > 0.2) {
        // Counter-steer only while she is really moving; let friction
        // settle the last of it, or she jitters about the stop.
        if (Math.abs(hero.vx) > 1) {
          input.held.left = hero.vx > 0
          input.held.right = hero.vx < 0
        }
        return input
      }
      if (this.power === 'ballast') {
        input.pressed.a = true
        input.held.a = true
        this.pilotHold = 15
        this.pilotRight = false
        return input
      }
      if (this.facing < 0) input.held.right = true
      else if (this.power === 'bottled-storm' && !this.cooldown)
        input.pressed.x = true
      else if (this.specialKind === 'pound' && !this.specialCooldown)
        input.pressed.y = true
      return input
    }
    const gate = this.gateAhead()
    // The gate's own switch: the nearest valve still shut.
    const valve = this.valves
      .filter((v) => !v.open)
      .sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0]
    if (gate !== null && valve && valve.x < hero.x + 40) {
      const dx = valve.x - hero.x
      if (dx < 6) {
        input.held.left = true
        go = false
      } else if (dx < 40) {
        go = false
        // Face the switch first: a step back to it leaves her facing away.
        if (this.facing < 0) turn = true
        else if (!this.cooldown) input.pressed.x = true
      }
    } else if (wall === SOLID_CRATE) {
      go = false
      if (!this.cooldown) input.pressed.x = true
    } else if (wall && this.carrying && !this.cooldown) {
      input.pressed.x = true
    } else if (wall) {
      jump = this.pickJump(
        (land) => land.feet < feet - 4 || land.x > hero.x + 24,
      )
      if (!jump) {
        const spring = this.springs.find(
          (s) => s.x < hero.x && hero.x - s.x < TILE * 9,
        )
        if (spring) {
          this.pilotSeek = spring.x - TILE * 2
          input.held.left = true
          return input
        } else jump = { hold: 16, right: true }
      }
    }
    const edge = !this.supportedAt(hero.x + HALF + 6, feet, footRow)
    const springNear = this.springs.some(
      (s) =>
        s.x > hero.x - 4 && s.x - hero.x < TILE * 3 && Math.abs(s.y - feet) < 6,
    )
    if (edge && !jump && go && !springNear) {
      jump = this.pickJump(
        (land) => land.x > hero.x + 12 || land.feet < feet - 12,
      )
      if (!jump) go = false
    }
    // A glider at head height: duck and let it pass (crawling, never off an edge).
    const glider = this.foes.find(
      (f) =>
        f.glide &&
        !f.fade &&
        f.state !== 'gone' &&
        f.x - hero.x > -24 &&
        f.x - hero.x < 100 &&
        Math.abs(f.y - (feet - 16)) < 14,
    )
    if (glider && !jump) {
      input.held.down = true
      // Ducked, a walker ahead gets the wrench instead of a crawl into it.
      const walker = this.foes.find(
        (f) =>
          !f.glide &&
          !f.fade &&
          f.state !== 'gone' &&
          f.x - hero.x > -8 &&
          f.x - hero.x < 64 &&
          Math.abs(f.y - feet) < 20,
      )
      if (walker && !this.cooldown) input.pressed.x = true
      input.held.right = go && !edge && !walker
      return input
    }
    for (const foe of this.foes) {
      if (foe.state === 'gone' || foe.fade) continue
      if (foe.kind === 'minnow') continue
      if (foe.kind === 'moss-lantern' && foe.state === 'flat') continue
      const dx = foe.x - hero.x
      if (
        foe.kind === 'glass-gull' ||
        foe.kind === 'paper-kite' ||
        foe.kind === 'siphon-sprite'
      ) {
        if (
          Math.abs(dx) < 64 &&
          Math.abs(foe.y - 9 - (hero.y + 13)) < 46 &&
          !this.cooldown
        ) {
          if (dx * this.facing < 0) input.held.left = dx < 0
          input.pressed.x = true
        }
        continue
      }
      if (foe.kind === 'rivet-roller') {
        // Rollers come fast: swing early, and jump one kicked back at her.
        const coming =
          foe.state === 'kicked' && Math.sign(foe.vx) === Math.sign(-dx)
        if (dx < (coming ? -56 : -10) || dx > 110) continue
        if (Math.abs(foe.y - feet) > 34) continue
        if (
          foe.state === 'walk' &&
          !this.cooldown &&
          dx <= 48 &&
          dx >= 0 &&
          foe.y - feet <= 26
        )
          input.pressed.x = true
        else if (
          !jump &&
          ((coming && Math.abs(dx) < 70) ||
            (foe.state === 'stunned' && dx < 34))
        )
          jump = this.pickJump((land) => land.x > foe.x + 16)
        continue
      }
      if (dx < -10 || dx > 70 || Math.abs(foe.y - feet) > 34) continue
      if (
        foe.kind === 'gasket-golem' ||
        foe.kind === 'tea-kettle-knight' ||
        foe.kind === 'chimney-spirit' ||
        foe.kind === 'puddle-mimic'
      ) {
        if (!this.cooldown && dx < 54) input.pressed.x = true
        continue
      }
      if (foe.state === 'stunned' || foe.state === 'kicked') {
        if (dx < 34 && foe.state === 'stunned' && !jump)
          jump = this.pickJump((land) => land.x > foe.x + 12)
      } else if (!this.cooldown && dx < 54) input.pressed.x = true
    }
    const aheadBridge = [1, 2, 3].some(
      (k) =>
        this.solid[
          footRow * this.stage.cols + Math.floor(hero.x / TILE) + k
        ] === SOLID_BRIDGE,
    )
    const onBridge =
      this.solid[footRow * this.stage.cols + Math.floor(hero.x / TILE)] ===
      SOLID_BRIDGE
    if (aheadBridge && !onBridge && this.bridgeLeft() < 120) {
      go = false
      jump = null
    }
    for (const cargo of this.cargo) {
      const dx = cargo.x - hero.x
      const phase = this.cargoPhase(cargo)
      const coming =
        (cargo.state === 'fall' && cargo.y + TILE < feet) ||
        (cargo.state === 'wait' && phase > 200)
      if (!coming || dx < -24 || dx > 64) continue
      if (Math.abs(dx) < 24) {
        input.held.left = true
        input.held.right = false
        return input
      }
      go = false
      jump = null
    }
    for (const vent of this.vents) {
      const dx = vent.x - hero.x
      if (dx < -HALF - 10 || dx > 46 || Math.abs(vent.y - feet) > 20) continue
      const phase = (this.tick + vent.offset) % 180
      if (phase >= 64 && dx > 6) {
        go = false
        jump = null
      }
    }
    if (hero.x > this.pilotBest + 2) {
      this.pilotBest = hero.x
      this.pilotStuck = 0
    } else if (go && ++this.pilotStuck > 240) {
      jump = { hold: 16, right: true }
      this.pilotStuck = 0
    }
    if (jump) {
      input.pressed.a = true
      input.held.a = true
      // The press frame already holds A: hold for the rest of the simulated frames.
      this.pilotHold = Math.max(0, jump.hold - 1)
      this.pilotRight = jump.right
      input.held.right = jump.right
      return input
    }
    input.held.right = (go || turn) && !input.held.left
    return input
  }

  /** The pilot's answer to an echo bell's shockwave coming at her, if any. */
  private pilotEchoBell(input: InputFrame): boolean {
    if (!this.echoBells.length) return false
    const hero = this.hero
    let high = false
    let low = Infinity
    for (const bell of this.echoBells) {
      const waves = echoBellWaves(bell, this.tick)
      // A ring is due: treat its waves as already at the bell.
      if (echoBellTilting(bell, this.tick)) {
        const x = (bell.col + 0.5) * TILE
        if (x >= bell.from * TILE && x <= (bell.to + 1) * TILE)
          waves.push({
            x,
            y: echoBellPeal(bell, this.tick, 1) === 'high' ? 0 : TILE * 99,
            dir: hero.x < x ? -1 : 1,
          })
      }
      for (const wave of waves) {
        const dx = hero.x - wave.x
        if (Math.sign(dx) !== wave.dir && Math.abs(dx) > HALF + 10) continue
        const near = Math.abs(dx)
        if (near > 96) continue
        const isHigh =
          wave.y === 0 ||
          (wave.y !== TILE * 99 &&
            wave.y < bell.row * TILE - (ECHO_BELL_HIGH + ECHO_BELL_LOW) / 2)
        if (isHigh) high = high || near < 72
        else low = Math.min(low, near)
      }
    }
    if (high) {
      input.held.down = true
      input.held.right = true
      return true
    }
    if (low === Infinity || low > 64) return false
    if (low < HALF + 6 + ECHO_BELL_SPEED * 4) {
      input.pressed.a = true
      input.held.a = true
      this.pilotHold = 9
      this.pilotRight = false
      return true
    }
    // Hold still and let it come: a wave from behind barely gains on her.
    if (Math.abs(this.hero.vx) > 1) {
      input.held.left = this.hero.vx > 0
      input.held.right = this.hero.vx < 0
    }
    return true
  }

  /** Extras the pilot reaches for: the gear, powers and hearts still waiting ahead. */
  private pilotTarget(): Pickup | null {
    const hero = this.hero
    const ahead = (p: { x: number; y: number }) =>
      p.x > hero.x + 4 && p.x < hero.x + 220
    const gear = this.gear
    if (gear && !gear.taken && ahead(gear))
      return { x: gear.x, y: gear.y, kind: 'heart', taken: false }
    return this.pickups.find((p) => !p.taken && ahead(p)) ?? null
  }

  /** Runner pilot: she runs on her own, so the pilot only jumps, ducks and swings. */
  private pilotRunner(input: InputFrame): InputFrame {
    const hero = this.hero
    const feet = hero.y + TALL
    const glider = this.foes.find(
      (f) =>
        f.glide &&
        !f.fade &&
        f.state !== 'gone' &&
        f.x - hero.x > -24 &&
        f.x - hero.x < 120,
    )
    if (!this.ground) {
      input.held.a = this.pilotHold > 0
      if (this.pilotHold) this.pilotHold--
      if (glider && hero.vy > 0 && glider.x - hero.x < 90) input.held.b = true
      // A valve passing under a hop still gets its swing.
      const lever = this.valves.find(
        (v) => !v.open && v.x > hero.x && v.x - hero.x < 40,
      )
      if (lever && !this.cooldown && !this.carrying) input.pressed.x = true
      return input
    }
    const ahead = (dx: number, row: number) =>
      this.solidAt(Math.floor((hero.x + HALF + dx) / TILE), row)
    const headRow = Math.floor((feet - TALL + 1) / TILE)
    const footRow = Math.floor((feet - 2) / TILE)
    let wall = 0
    let beam = false
    for (const dx of [2, 10, 18, 26]) {
      const head = ahead(dx, headRow)
      const foot = ahead(dx, footRow)
      if (isWall(foot)) {
        if (!wall && dx <= 18) wall = foot
      } else if (isWall(head) && !wall) beam = true
    }
    let jump: number | null = null
    const choose = (good: (land: { x: number; feet: number }) => boolean) => {
      for (const hold of [16, 12, 8, 4, 1]) {
        const land = this.simulateJump(hold, true)
        if (
          land &&
          good(land) &&
          !land.scorched &&
          !this.ventAt(land.x, land.feet)
        )
          return hold
      }
      return null
    }
    // Extras first: a jump whose arc touches the target, or a climb toward it.
    const target = this.pilotTarget()
    // A pickup on the running line comes to her; only jump for raised ones.
    if (target && target.y < feet - 20 && !beam && !this.ducking) {
      for (const hold of [16, 14, 12, 10, 8, 6, 4, 2]) {
        const land = this.simulateJump(hold, true, target)
        if (land?.touched && !this.ventAt(land.x, land.feet)) {
          jump = hold
          break
        }
      }
      if (jump === null && target.y < feet - 40 && target.x - hero.x < 140)
        jump = choose((land) => land.feet < feet - 8 && land.x < target.x + 24)
    }
    // Swing at what the wrench can clear.
    const valve = this.valves.find(
      (v) => !v.open && v.x > hero.x - 4 && v.x - hero.x < 96,
    )
    // A carried crate goes first: X throws it, and a valve needs the wrench.
    if (this.carrying && !this.cooldown) input.pressed.x = true
    else if (valve && valve.x - hero.x < 40 && !this.cooldown)
      input.pressed.x = true
    // With Pocket Lift a swing lifts the crate, and a carried crate would cost
    // the swing a valve needs: near a valve, hop crates instead.
    const liftNearValve =
      this.power === 'pocket-lift' &&
      this.valves.some((v) => !v.open && v.x > hero.x && v.x - hero.x < 240)
    if (wall === SOLID_CRATE && !this.cooldown && !valve && !liftNearValve)
      input.pressed.x = true
    for (const foe of this.foes) {
      if (foe.state === 'gone' || foe.fade || foe.kind === 'minnow') continue
      if (foe.kind === 'moss-lantern' && foe.state === 'flat') continue
      const dx = foe.x - hero.x
      if (dx < -6 || dx > 60) continue
      if (foe.glide) continue
      if (Math.abs(foe.y - feet) > 30) continue
      if (!this.cooldown && dx < 52 && !valve) input.pressed.x = true
    }
    if (jump === null && wall === SOLID_CRATE && liftNearValve)
      // The lowest hop that clears it, so the wrench still reaches the lever.
      for (const hold of [1, 3, 5, 8]) {
        const land = this.simulateJump(hold, true)
        if (land && land.x > hero.x + 24) {
          jump = hold
          break
        }
      }
    if (jump === null && wall && wall !== SOLID_CRATE && wall !== SOLID_GATE)
      jump = choose((land) => land.feet < feet - 4 || land.x > hero.x + 24)
    const below = Math.floor((feet + 1) / TILE)
    const next = Math.floor((hero.x + HALF + 6) / TILE)
    // A crystal bridge may fade under her mid-crossing, so jump it like a gap.
    const bridge = this.solid[below * this.stage.cols + next] === SOLID_BRIDGE
    const edge = bridge || !this.supportedAt(hero.x + HALF + 6, feet, below)
    if (jump === null && edge)
      jump =
        choose((land) => land.x > hero.x + 12 || land.feet < feet - 12) ?? 16
    for (const vent of this.vents) {
      const dx = vent.x - hero.x
      if (jump !== null || dx < 4 || dx > 48 || Math.abs(vent.y - feet) > 20)
        continue
      const arrive = Math.floor((dx - HALF - 7) / this.runSpeed)
      const leave = Math.ceil((dx + HALF + 7) / this.runSpeed)
      let hot = false
      for (let k = Math.max(0, arrive); k <= leave; k++)
        if (this.ventActiveAt(vent, this.tick + k) === 2) hot = true
      if (hot) jump = choose((land) => land.x > vent.x + HALF + 6)
    }
    if (glider && Math.abs(glider.y - (feet - 16)) < 14) {
      const reach = glider.x - hero.x
      if (reach < 100 || (jump !== null && !edge)) jump = null
      if (reach < 100) beam = true
    }
    if (jump !== null && !beam) {
      input.pressed.a = true
      input.held.a = true
      this.pilotHold = jump
      return input
    }
    input.held.b = beam
    return input
  }

  /**
   * A blinking sign longer than a walk crosses in one lit phase (the 7-1
   * Test): settle on the bank, then sprint flat out as it blinks on. Hopping
   * it like a short bridge loses the run. Returns the input while it drives.
   */
  private pilotLongBridge(input: InputFrame): InputFrame | null {
    const hero = this.hero
    const row = Math.floor((hero.y + TALL + 1) / TILE)
    const cols = this.stage.cols
    const isBridge = (col: number) =>
      col >= 0 && col < cols && this.solid[row * cols + col] === SOLID_BRIDGE
    const col = Math.floor(hero.x / TILE)
    let from = -1
    if (isBridge(col)) {
      from = col
      while (isBridge(from - 1)) from--
    } else {
      for (let k = 1; k <= PILOT_DASH_BANK && from < 0; k++)
        if (isBridge(col + k)) from = col + k
    }
    let to = from
    while (from >= 0 && isBridge(to + 1)) to++
    if (from < 0 || to - from + 1 < PILOT_DASH_SPAN) {
      this.pilotDash = false
      return null
    }
    if (this.inNeonRush(from)) return null
    const settled = col >= from - 4 && col <= from - 2
    if (
      !this.pilotDash &&
      settled &&
      Math.abs(hero.vx) < 0.4 &&
      this.bridgeLeftAt(from) >= BRIDGE_LIT - 8
    )
      this.pilotDash = true
    if (this.pilotDash) {
      input.held.right = true
      input.held.b = true
      return input
    }
    if (col >= from - 2 && hero.vx > 0.2) input.held.left = true
    else if (col < from - 3) input.held.right = true
    return input
  }

  /**
   * A noise gate (not the hush gate) close ahead of her that is shut, or about
   * to drop, if any.
   */
  private pilotEchoGate() {
    if (!this.echoGates.length) return undefined
    const hero = this.hero
    const top = Math.floor(hero.y / TILE)
    const bottom = Math.floor((hero.y + TALL - 1) / TILE)
    // A Bottled Storm gust carries a noise much further than she can.
    // but only down a clear line: a step in the way stops the gust short.
    const row = Math.floor((hero.y + TALL / 2) / TILE)
    const from = Math.floor(hero.x / TILE) + 1
    const clear = (col: number) => {
      for (let c = from; c < col; c++)
        if (isWall(this.solidAt(c, row))) return false
      return true
    }
    return this.echoGates.find((gate) => {
      if (gate.hush || gate.open >= 60) return false
      if (gate.top > bottom || gate.bottom < top) return false
      const ahead = (gate.col + 0.5) * TILE - hero.x
      const reach = this.power === 'bottled-storm' && clear(gate.col) ? 10 : 6.5
      return ahead > 0 && ahead < reach * TILE
    })
  }

  /** Any wall in this column from her feet down: ground, not a pit. */
  private pilotFloorBelow(col: number): boolean {
    const feet = Math.floor((this.hero.y + TALL) / TILE)
    for (let row = feet; row < this.stage.rows; row++)
      if (isWall(this.solidAt(col, row))) return true
    return false
  }

  private gateAhead(): number | null {
    const from = Math.floor(this.hero.x / TILE)
    for (let col = from; col < from + 10; col++)
      for (let row = 0; row < this.stage.rows; row++)
        if (this.solidAt(col, row) === SOLID_GATE) return col
    return null
  }

  private supportedAt(x: number, feet: number, footRow: number): boolean {
    const col = Math.floor(x / TILE)
    for (let row = footRow; row <= footRow + 2; row++) {
      const s = this.solidAt(col, row)
      if (isWall(s) || s === SOLID_LEDGE || s === SOLID_BRIDGE) return true
    }
    if (this.rampFloor(x, 0.5, feet - TILE, feet + TILE * 2) !== undefined)
      return true
    return this.platforms.some(
      (p) => x >= p.x && x <= p.x + p.w && Math.abs(p.y - feet) < 6,
    )
  }

  private isBloom(p: Platform): boolean {
    return (
      p.kind === 'piston' &&
      this.wildwaterActive &&
      this.wildwater?.bloomPistons === true
    )
  }

  platformAt(p: Platform, t: number): { x: number; y: number } {
    if (p.echo) return this.ringWaveAt(p, t)
    const backflow = p.stair && this.wildwater?.backflow
    if (backflow) {
      const f =
        ((t - p.stair!.started) / backflow.period +
          p.stair!.index / backflow.count) %
        1
      return {
        x:
          (backflow.from.col + (backflow.to.col - backflow.from.col) * f) *
          TILE,
        y:
          (backflow.from.row + (backflow.to.row - backflow.from.row) * f) *
          TILE,
      }
    }
    const comet = p.comet && this.wildwater?.cometRide
    if (comet) return cometRideAt(comet.path, p.comet!.gone, TILE)
    const split = p.drop && this.wildwater?.rainSplits
    if (split) {
      const { lane, index, started } = p.drop!
      return prismDropAt(split, lane, index, t - started, TILE)
    }
    if (p.clockHand) {
      const { radius, period, phase, started } = p.clockHand
      const angle = (2 * Math.PI * (t - started)) / period + phase
      return {
        x: p.baseX + exactSin(angle) * radius * TILE - p.w / 2,
        y: p.baseY + exactCos(angle) * radius * TILE,
      }
    }
    if (p.trapeze) {
      const { radius, period } = p.trapeze
      const angle = 0.4 * exactSin((2 * Math.PI * t) / period)
      return {
        x: p.baseX + radius * exactSin(angle) - p.w / 2,
        y: p.baseY + radius * exactCos(angle),
      }
    }
    if (p.innFlight) {
      const flight = p.innFlight
      const f = cableCarFraction(t + flight.phase, flight.travel, flight.dwell)
      return {
        x: flight.fromX + (flight.toX - flight.fromX) * f,
        y: flight.fromY + (flight.toY - flight.fromY) * f,
      }
    }
    if (p.mill) {
      const { radius, period, count } = p.mill
      const angle = Math.PI * 2 * (t / period + p.sign / count)
      return {
        x: p.baseX + exactSin(angle) * radius - p.w / 2,
        y: p.baseY + exactCos(angle) * radius,
      }
    }
    if (p.cable) {
      const run = p.cable
      const f = cableCarFraction(t + run.phase, run.travel, run.dwell)
      return {
        x: run.fromX + (run.toX - run.fromX) * f,
        y: run.fromY + (run.toY - run.fromY) * f,
      }
    }
    if (p.finaleOrbit) {
      const orbit = p.finaleOrbit
      const angle =
        Math.PI * 2 * ((t - orbit.started) / orbit.period + p.sign / 4)
      return {
        x: p.baseX + exactSin(angle) * orbit.radiusX - p.w / 2,
        y: p.baseY + exactCos(angle) * orbit.radiusY,
      }
    }
    if (p.kind === 'gondola' && this.clockWheel) {
      const wheel = this.clockWheel
      const angle = Math.PI * 2 * (t / wheel.period + p.sign / wheel.count)
      return {
        x: p.baseX + exactSin(angle) * wheel.radiusX * TILE - p.w / 2,
        y: p.baseY + exactCos(angle) * wheel.radiusY * TILE,
      }
    }
    if (p.kind === 'piston') {
      const col = p.baseX / TILE + 1
      const beat = this.beatPlatforms?.find(
        (zone) => col >= zone.from && col <= zone.to,
      )
      if (beat) {
        const step =
          Math.floor((t - this.musicBoxPausedTicks) / beat.period) % 8
        const height = [0, 1, 2, 3, 4, 3, 2, 1][step]!
        return { x: p.baseX, y: p.baseY + height * TILE }
      }
    }
    if (p.kind === 'planter') {
      // The autopilot and attract demo ride the planters hanging still.
      if (this.autopilot || this.turnedPlanters.has(p))
        return { x: p.baseX, y: p.baseY }
      if (
        this.wildwaterActive &&
        this.wildwater?.greenhouseSpin &&
        !this.wildwater.spin
      )
        return { x: p.baseX, y: p.baseY }
      const angle = p.sign * exactSin((t * Math.PI * 2) / 180) * 0.55
      return {
        x: p.baseX + exactSin(angle) * 48,
        y: p.baseY + (exactCos(angle) - 1) * 48,
      }
    }
    if (p.kind === 'assembly')
      return {
        x: p.baseX + p.sign * 8 * exactSin((t * Math.PI * 2) / 100),
        y: p.baseY,
      }
    if (this.isBloom(p)) return { x: p.baseX, y: p.baseY }
    if (
      p.kind === 'lantern' ||
      p.kind === 'cargo' ||
      p.kind === 'crate' ||
      p.kind === 'pier' ||
      p.kind === 'spout' ||
      p.kind === 'ghost' ||
      p.kind === 'cup' ||
      p.kind === 'cart' ||
      p.kind === 'float'
    )
      return { x: p.x, y: p.y }
    if (p.kind === 'drift') {
      const ride = this.raftRides.find((r) => r.raft === p)
      if (ride && ride.cartEndY !== undefined) {
        const fraction = (p.x - p.baseX) / (ride.endX - p.baseX)
        return { x: p.x, y: p.baseY + fraction * (ride.cartEndY - p.baseY) }
      }
      return {
        x: p.x,
        y: p.baseY + 2 * exactSin((t * Math.PI * 2) / 150),
      }
    }
    if (p.kind === 'raft')
      return {
        x: p.baseX,
        y: p.baseY + p.sign * 5 * exactSin((t * Math.PI * 2) / 150),
      }
    if (p.kind === 'piston')
      return {
        x: p.baseX,
        y:
          p.baseY +
          64 *
            (0.5 - 0.5 * exactCos(((t + (p.phase ?? 0)) * Math.PI * 2) / 220)),
      }
    const phase =
      (this.liftReverseAt === null ? t : 2 * this.liftReverseAt - t) +
      this.liftPhaseOffset
    return {
      x: p.baseX + p.sign * 80 * exactSin((phase * Math.PI * 2) / 280),
      y: p.baseY,
    }
  }

  /** The first jump whose simulated landing is solid and passes `good`. */
  private pickJump(
    good: (land: { x: number; feet: number }) => boolean,
  ): { hold: number; right: boolean } | null {
    for (const option of [
      { hold: 16, right: true },
      { hold: 8, right: true },
      { hold: 3, right: true },
      { hold: 16, right: false },
    ]) {
      const land = this.simulateJump(option.hold, option.right)
      if (land && good(land) && !this.ventAt(land.x, land.feet)) return option
    }
    return null
  }

  private ventAt(x: number, feet: number): boolean {
    return this.vents.some(
      (v) => Math.abs(v.x - x) < HALF + 9 && Math.abs(v.y - feet) < 4,
    )
  }

  private simulateJump(hold: number, right: boolean, target?: Pickup | null) {
    try {
      return this.predictJump(hold, right, target)
    } finally {
      this.clock = null
    }
  }

  private predictJump(hold: number, right: boolean, target?: Pickup | null) {
    const body: Body = { ...this.hero }
    let touched = false
    let scorched = false
    let vx = right ? body.vx : body.vx * 0.5
    const spring = this.power === 'springstep'
    const sail = this.power === 'sailwing' || this.finsOpen
    let vy = spring ? SPRING_JUMP : JUMP
    for (let k = 1; k <= 120; k++) {
      this.clock = this.tick + k
      vx = this.runnerOn
        ? this.runSpeed
        : right
          ? Math.min(RUN, vx + 0.44)
          : vx * (sail && k <= hold && vy > 0 ? SAIL_DRAG : 0.77)
      if (this.moveX(body, HALF, TALL, vx)) vx = 0
      const gust = this.heroWindAt(body.x, this.tick + k)
      if (gust) this.moveX(body, HALF, TALL, gust)
      if (k > hold && vy < -3.4) vy = -3.4
      const floating = spring && k <= hold && vy > 0
      const sailing = sail && k <= hold && vy > 0
      vy = Math.min(
        sailing ? SAIL_FALL : floating ? 4 : 9,
        vy + GRAVITY * (floating || sailing ? FLOAT : 1),
      )
      const prevBottom = body.y + TALL
      const hit = this.moveY(body, HALF, TALL, vy)
      for (const vent of this.vents)
        if (
          Math.abs(body.x - vent.x) < HALF + 7 &&
          body.y + TALL > vent.y - 62 &&
          this.ventActiveAt(vent, this.tick + k) === 2
        )
          scorched = true
      if (
        target &&
        Math.abs(target.x - body.x) < 15 &&
        target.y > body.y - 10 &&
        target.y < body.y + TALL + 8
      )
        touched = true
      if (hit === 'land')
        return { x: body.x, feet: body.y + TALL, touched, scorched }
      if (hit === 'bump') vy = 0.5
      if (vy >= 0)
        for (const p of this.platforms) {
          const at = this.platformAt(p, this.tick + k)
          const before = this.platformAt(p, this.tick + k - 1)
          if (prevBottom > before.y + 0.6) continue
          if (
            body.y + TALL < at.y ||
            body.x + HALF < at.x + 2 ||
            body.x - HALF > at.x + p.w - 2
          )
            continue
          return { x: body.x, feet: at.y, touched, scorched }
        }
      if (body.y > this.stage.rows * TILE) return null
    }
    return null
  }

  private pilotBoss(input: InputFrame): InputFrame {
    const hero = this.hero
    const boss = this.boss!
    if (this.echoWardenDef) {
      if (boss.state === 'walk' || boss.state === 'tell') {
        if (!this.echoActions.length && this.ground) {
          input.held.a = true
          input.pressed.a = true
        } else if (this.echoActions.length === 1 && this.ground) {
          input.held.down = true
          input.pressed.down = true
        } else if (this.echoActions.length === 2) input.pressed.x = true
      }
      return input
    }
    const dx = boss.x - hero.x
    const wave = this.waves.find(
      (w) => Math.abs(w.x - hero.x) < 56 && Math.sign(hero.x - w.x) === w.dir,
    )
    if (this.spigotDef) return this.pilotSpigot(input, boss, !!wave)
    if (this.pressureCastle && boss.hp === 1) {
      const powered = this.power === 'bottled-storm'
      const valve = this.pressureValveXs()[this.pressureRelief]
      const target =
        powered && valve !== undefined ? valve - 48 : this.pressureRefillX
      if (hero.x < target - 5) input.held.right = true
      else if (hero.x > target + 5) input.held.left = true
      if (wave && this.ground) {
        input.pressed.a = true
        input.held.a = true
      } else if (!this.ground && hero.vy < 0) input.held.a = true
      else if (
        powered &&
        valve !== undefined &&
        this.ground &&
        valve - hero.x >= 24 &&
        valve - hero.x <= 80 &&
        !this.cooldown
      ) {
        input.held.left = false
        input.held.right = true
        input.pressed.x = true
      }
      return input
    }
    const keep =
      boss.kind === 'anchor' ? 130 : boss.kind === 'chime' ? 116 : 100
    if (
      boss.kind === 'spigot' &&
      (boss.state === 'tell' || boss.state === 'burst')
    ) {
      const reach = (hero.x - boss.x) * boss.dir
      if (reach > -6 && reach < JET + 24) {
        if (boss.dir > 0) input.held.right = true
        else input.held.left = true
      }
      if (wave && this.ground) {
        input.pressed.a = true
        input.held.a = true
      }
      if (!this.ground && hero.vy < 0) input.held.a = true
      return input
    }
    if (boss.kind === 'dive') {
      if (
        this.stage.code === '7-4' &&
        boss.hp === 2 &&
        this.dragonRainX !== null
      ) {
        const x = this.dragonRainX
        if (Math.abs(hero.x - x) < 42) {
          const right = (this.stage.cols - 2) * TILE
          const escapeRight = x < right - 64
          input.held[escapeRight ? 'right' : 'left'] = true
        }
        return input
      }
      const coming =
        boss.state === 'burst' && Math.sign(hero.x - boss.x) === boss.dir
      if (coming && Math.abs(dx) < 84 && this.ground) {
        input.pressed.a = true
        input.held.a = true
      } else if (boss.state === 'recover') {
        if (dx > 4) input.held.right = true
        else if (dx < -4) input.held.left = true
        if (Math.abs(dx) < 52 && this.ground) input.pressed.a = true
        input.held.a = true
      } else if (boss.state !== 'burst' && Math.abs(dx) < keep) {
        if (dx > 0) input.held.left = true
        else input.held.right = true
      }
      if (!this.ground && hero.vy < 0) input.held.a = true
      return input
    }
    // A slam that will land within reach throws its shockwave out from under
    // it, too close to outrun: be in the air as it comes down.
    if (
      boss.kind === 'slam' &&
      boss.state === 'burst' &&
      boss.vy > 0 &&
      Math.abs(dx) < 96 &&
      boss.floor - boss.y < boss.vy * 6
    ) {
      if (this.ground) input.pressed.a = true
      input.held.a = true
      return input
    }
    // The gale stays at home and only blows: lean into the gust at arm's length
    // and hop its wave, so the recover window is close enough to stomp in.
    if (
      boss.kind === 'gale' &&
      (boss.state === 'tell' || boss.state === 'burst')
    ) {
      if (Math.abs(dx) > keep) {
        if (dx > 0) input.held.right = true
        else input.held.left = true
      }
      if (wave && this.ground) {
        input.pressed.a = true
        input.held.a = true
      }
      if (!this.ground && hero.vy < 0) input.held.a = true
      return input
    }
    // Finish an escape jump in its original direction. Recomputing the
    // direction each frame can reverse her above the boss and land on it.
    if (boss.kind === 'pressure' && this.pilotPressureEscape) {
      if (this.ground) this.pilotPressureEscape = 0
      else {
        if (this.pilotPressureEscape > 0) input.held.right = true
        else input.held.left = true
        input.held.a = true
        input.held.b = true
        return input
      }
    }
    const flee = () => {
      const away = dx > 0 ? -1 : 1
      const row = Math.floor((hero.y + TALL - 4) / TILE)
      const cornered = [1, 2, 3, 4].some((k) =>
        isWall(
          this.solidAt(Math.floor((hero.x + away * k * TILE) / TILE), row),
        ),
      )
      // Pinned against the arena wall: hop over the boss instead.
      if (cornered) {
        if (boss.kind === 'pressure' && this.ground && boss.state !== 'burst') {
          this.pilotPressureEscape = away < 0 ? 1 : -1
          if (away < 0) input.held.right = true
          else input.held.left = true
          input.pressed.a = true
          input.held.a = true
          input.held.b = true
          return
        }
        if (boss.state !== 'walk' || Math.abs(dx) < 56) return
        if (away < 0) input.held.right = true
        else input.held.left = true
        if (this.ground) input.pressed.a = true
        input.held.a = true
      } else if (away < 0) input.held.left = true
      else input.held.right = true
    }
    // Madame Pressure's arena is long enough to leave the entry gate behind.
    // Do not retreat into the closed gate from across the arena: her waves
    // then pin the pilot in the corner before it can reach a recover window.
    if (
      boss.kind === 'pressure' &&
      boss.state === 'walk' &&
      Math.abs(dx) > keep + 24
    ) {
      if (dx > 0) input.held.right = true
      else input.held.left = true
      if (wave && this.ground) {
        input.pressed.a = true
        input.held.a = true
      }
      if (!this.ground && hero.vy < 0) input.held.a = true
      return input
    }
    if (
      boss.kind === 'pressure' &&
      (boss.state === 'tell' || boss.state === 'burst') &&
      Math.abs(dx) >= keep
    ) {
      if (wave && this.ground) {
        input.pressed.a = true
        input.held.a = true
      }
      if (!this.ground && hero.vy < 0) input.held.a = true
      return input
    }
    if (boss.state === 'recover' || boss.state === 'hurt') {
      if (boss.state === 'recover') {
        if (dx > 4) input.held.right = true
        else if (dx < -4) input.held.left = true
        if (Math.abs(dx) < 52 && this.ground) input.pressed.a = true
        input.held.a = true
      } else if (Math.abs(dx) < keep) flee()
    } else if (
      boss.state === 'tell' ||
      boss.state === 'burst' ||
      Math.abs(dx) < keep
    )
      flee()
    if (wave && this.ground) {
      input.pressed.a = true
      input.held.a = true
    }
    if (!this.ground && hero.vy < 0) input.held.a = true
    return input
  }

  render(g: CanvasRenderingContext2D) {
    this.renderMode(g)
    if (plumberModsActive(this.mods)) this.renderUnranked(g)
  }

  /** The explicit label on every screen of a modified game. */
  private renderUnranked(g: CanvasRenderingContext2D) {
    const y = this.mode === 'title' || this.mode === 'files' ? H - 18 : 27
    g.fillStyle = 'rgba(122, 28, 52, 0.88)'
    g.fillRect(4, y, 64, 14)
    this.text(g, 'UNRANKED', 36, y + 11, 9, '#ffe3ea')
  }

  private renderMode(g: CanvasRenderingContext2D) {
    switch (this.mode) {
      case 'title':
        return this.renderTitle(g)
      case 'files':
        return this.renderFiles(g)
      case 'map':
        return this.renderMap(g)
      case 'shop':
        return this.renderShop(g)
      case 'chimes':
        return this.renderChimes(g)
      case 'select':
        return this.renderSelect(g)
      case 'name':
        return this.renderName(g)
      case 'victory':
        return this.renderVictory(g)
      case 'credits':
        return this.renderCredits(g)
      case 'coda':
        return this.renderCoda(g)
      case 'story':
        return this.renderStory(g)
      default:
        this.renderStage(g)
        if (this.mode === 'intro') this.renderIntro(g)
        if (this.mode === 'clear' && this.cottageRun)
          this.renderBanner(g, ...this.cottageBanner())
        else if (this.mode === 'clear' && this.honeyRun)
          this.renderBanner(g, ...this.honeyBanner())
        else if (this.mode === 'clear' && this.kiteRun)
          this.renderBanner(g, ...this.kiteBanner())
        else if (
          this.mode === 'play' &&
          this.cottageRun &&
          this.cottageOutcome === 'repressurized' &&
          this.tick < this.cottageNoticeUntil
        )
          this.renderBanner(g, ...this.cottageBanner())
        else if (this.mode === 'clear')
          this.renderBanner(
            g,
            this.clearExit === 'secret' ? 'SECRET EXIT!' : 'STAGE CLEAR',
            `+${1000 + this.hearts * 200}`,
          )
        if (this.mode === 'over' && this.endless)
          this.renderBanner(
            g,
            this.distance >= this.endlessBest ? 'NEW BEST!' : 'RUN OVER',
            `${this.distance} m · zone ${this.zone + 1} · best ${this.endlessBest} m`,
          )
        else if (this.mode === 'over')
          this.renderBanner(
            g,
            'GAME OVER',
            this.customLevel
              ? 'Try this course again from the Maker'
              : this.unranked
                ? 'Unranked sandbox: your file is unchanged'
                : `Your file keeps ${this.stage.code} on the world map`,
          )
    }
  }

  private plate(
    g: CanvasRenderingContext2D,
    code: string,
    pan: number,
    preferred?: string | null,
    band?: { top: number; bottom: number } | null,
  ) {
    const back = g.createLinearGradient(0, 0, 0, H)
    back.addColorStop(0, '#76d8d6')
    back.addColorStop(0.55, '#d6f7dc')
    back.addColorStop(1, '#ffe5c8')
    g.fillStyle = back
    g.fillRect(0, 0, W, H)
    const path = plumberStageArt(code)
    const chosen = preferred ? stagePlate(preferred) : null
    const plate = chosen ?? (path ? stagePlate(path) : null)
    if (!plate) return
    // A letterboxed render draws from its painted band alone.
    const cut = chosen && band ? band : { top: 0, bottom: 1 }
    const sy = plate.naturalHeight * cut.top
    const sh = plate.naturalHeight * (cut.bottom - cut.top)
    const cover = Math.max(W / plate.naturalWidth, H / sh) * 1.18
    const pw = plate.naturalWidth * cover
    const ph = sh * cover
    g.drawImage(
      plate,
      0,
      sy,
      plate.naturalWidth,
      sh,
      -pan * (pw - W),
      H - ph,
      pw,
      ph,
    )
  }

  private text(
    g: CanvasRenderingContext2D,
    words: string,
    x: number,
    y: number,
    size: number,
    color = '#fff4dc',
    align: CanvasTextAlign = 'center',
  ) {
    g.font = `900 ${size}px "Lilita One", system-ui, sans-serif`
    g.textAlign = align
    g.lineJoin = 'round'
    g.lineWidth = Math.max(3, size / 5)
    g.strokeStyle = '#1b3440'
    g.strokeText(words, x, y)
    g.fillStyle = color
    g.fillText(words, x, y)
    g.textAlign = 'left'
  }

  /** How long a story panel stays up before it moves on by itself. */
  get storyPanelTicks() {
    return Math.round(
      STORY_PANEL * (this.slowReading ? PLUMBER_SLOW_READING : 1),
    )
  }

  /** How long the rescue credits roll before the run ends by itself. */
  get creditsTicks() {
    return Math.round(
      CREDITS_TICKS * (this.slowReading ? PLUMBER_SLOW_READING : 1),
    )
  }

  /** How long a boss's speech plate stays up. */
  get bossLineTicks() {
    return Math.round(
      BOSS_LINE_TICKS * (this.slowReading ? PLUMBER_SLOW_READING : 1),
    )
  }

  /** The size reading text draws at: scaled by large text, shrunk to fit its width. */
  readSize(
    g: CanvasRenderingContext2D,
    words: string,
    size: number,
    width = W - 16,
  ) {
    const wanted = this.largeText ? Math.round(size * PLUMBER_LARGE_TEXT) : size
    g.font = `900 ${wanted}px "Lilita One", system-ui, sans-serif`
    const wide = g.measureText(words).width
    return wide > width ? Math.max(size, (wanted * width) / wide) : wanted
  }

  /** Story, banner and speech lines: drawn through the reading options. */
  private read(
    g: CanvasRenderingContext2D,
    words: string,
    x: number,
    y: number,
    size: number,
    color = '#fff4dc',
    width = W - 16,
  ) {
    this.text(g, words, x, y, this.readSize(g, words, size, width), color)
  }

  private renderTitle(g: CanvasRenderingContext2D) {
    this.plate(g, '1-1', (Math.sin(this.tick / 400) + 1) / 2)
    if (this.titleDownstream) {
      drawDownstreamWash(g, '#ffb27a', W, H, 0.5)
      if (!this.stillCamera) drawDownstreamGlints(g, this.tick, W, H)
    }
    g.fillStyle = 'rgba(12, 40, 52, 0.35)'
    g.fillRect(0, 0, W, H)
    this.text(g, 'SAVE THE', W / 2, 70, 26, '#ffd98a')
    this.text(g, 'PLUMBER', W / 2, 112, 46, '#fff4dc')
    this.text(
      g,
      `Worlds 1–${LAST_WORLD} · Bluebell Pipeworks to ${PLUMBER_WORLDS[LAST_WORLD - 1]!.name}`,
      W / 2,
      140,
      12,
      '#bdf0e6',
    )
    const items = this.menuItems
    items.forEach((item, i) => {
      const label =
        item === 'endless'
          ? `ENDLESS${this.endlessBest ? `  BEST ${this.endlessBest} M` : ''}`
          : this.file.slots.some(Boolean)
            ? 'PLAY  ·  CHOOSE A FILE'
            : 'NEW GAME'
      const y = 172 + i * 24
      const on = i === this.menu
      if (on) {
        g.fillStyle = 'rgba(255, 217, 138, 0.25)'
        g.fillRect(W / 2 - 112, y - 18, 224, 24)
      }
      this.text(
        g,
        `${on ? '▶ ' : ''}${label}`,
        W / 2,
        y,
        16,
        on ? '#ffd98a' : '#fff4dc',
      )
    })
    this.text(
      g,
      'A  JUMP     B  RUN     ↓  DUCK     X  WRENCH     Y  SPECIAL',
      W / 2,
      256,
      10,
      '#d6f2ee',
    )
  }

  private renderFiles(g: CanvasRenderingContext2D) {
    this.plate(g, '1-1', 0.35)
    g.fillStyle = 'rgba(12, 40, 52, 0.62)'
    g.fillRect(0, 0, W, H)
    const title =
      this.fileIntent === 'new'
        ? 'CHOOSE AN EMPTY FILE'
        : this.fileIntent === 'continue'
          ? 'CONTINUE A FILE'
          : 'CHOOSE A FILE'
    this.text(g, title, W / 2, 40, 24, '#ffd98a')
    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = this.file.slots[i] ?? null
      const y = 66 + i * 58
      const on = i === this.slotCursor
      g.fillStyle = on
        ? 'rgba(255, 217, 138, 0.28)'
        : 'rgba(255, 244, 220, 0.1)'
      g.fillRect(48, y, W - 96, 50)
      if (on) {
        g.strokeStyle = '#ffd98a'
        g.lineWidth = 2
        g.strokeRect(48, y, W - 96, 50)
      }
      this.text(
        g,
        `FILE ${i + 1}`,
        62,
        y + 20,
        14,
        on ? '#ffd98a' : '#fff4dc',
        'left',
      )
      if (!slot) {
        this.text(g, 'NEW ADVENTURE', W / 2 + 30, y + 31, 14, '#d6f2ee')
        continue
      }
      const member = rosterFor(rosterHeroine(slot.heroine))
      const node = mapNode(slot.node)
      const progress = {
        done: slot.done ?? [],
        secrets: slot.secrets,
        gears: slot.gears,
      }
      const minutes = Math.floor((slot.time ?? 0) / 60)
      const where = node?.stage ?? `World ${node?.world ?? 1}`
      this.text(
        g,
        (slot.name ?? member.name).toUpperCase(),
        62,
        y + 40,
        12,
        '#d6f2ee',
        'left',
      )
      this.text(
        g,
        `${completionPercent(progress)}%`,
        W - 64,
        y + 22,
        18,
        '#ffd98a',
        'right',
      )
      this.text(
        g,
        this.eraseArmed && on
          ? 'PRESS Y AGAIN TO ERASE  ·  B KEEPS IT'
          : `${where}  ·  ⚙ ${slot.gears?.length ?? 0}  ·  ×${slot.lives}  ·  ${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`,
        W / 2 + 40,
        y + 40,
        11,
        this.eraseArmed && on ? '#ff9f8a' : '#fff4dc',
      )
    }
    this.text(
      g,
      this.fileIntent
        ? 'A  SELECT     B  BACK'
        : 'A  PLAY     Y  ERASE     B  BACK',
      W / 2,
      256,
      10,
      '#d6f2ee',
    )
  }

  /** Where she stands on the map this tick (mid-walk along a path, or on her node). */
  private mapHeroPoint(): { x: number; y: number } {
    const here = mapNode(this.mapNodeId)!
    const walk = this.mapWalk
    if (!walk) return { x: here.x, y: here.y }
    const from = mapNode(walk.from)!
    const to = mapNode(walk.to)!
    const t = walk.t / MAP_WALK
    const heading = warpHeading(walk.path, walk.from)
    if (!heading)
      return {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      }
    // A warp walks off this map's edge; the next map is drawn on arrival.
    const edge = MAP_EDGE[heading](from)
    return {
      x: from.x + (edge.x - from.x) * t,
      y: from.y + (edge.y - from.y) * t,
    }
  }

  private renderChimes(g: CanvasRenderingContext2D) {
    this.renderMap(g)
    const round = this.chimeRound
    if (!round) return
    g.fillStyle = 'rgba(20, 21, 44, 0.94)'
    g.beginPath()
    g.roundRect(16, 9, W - 32, H - 18, 12)
    g.fill()
    this.text(g, "PROSPECTOR'S CABIN", W / 2, 33, 20, '#efd5ff')
    if (this.chimeHost) {
      const name = 'Prism Mole'
      drawSprite(g, bossAnimation(name).still, W - 52, 82, 46, {
        flipX: bossStillFlipX(name, -1),
      })
      this.text(g, 'PRISM MOLE', W - 62, 92, 9, '#efd5ff')
      this.read(g, this.chimeHostLine, W / 2 - 24, 56, 11, '#efd5ff')
    } else this.text(g, 'The crystal chimes are singing.', W / 2, 56, 12)
    const stock = this.chimeStocked
      ? this.toolRoll.length >= TOOL_ROLL_CAPACITY
        ? 'FULL TOOL ROLL · PRACTICE'
        : 'PRIZES AVAILABLE'
      : 'RESTING · PRACTICE'
    this.text(g, stock, W / 2, 79, 11, '#ffd98a')
    const colors = ['#d891db', '#7adbec', '#a6e99a', '#f1c580']
    for (const [i, button] of CHIME_KEYS.entries()) {
      const x = 93 + i * 98
      const lit = round.highlight === i && this.tick < round.highlightUntil
      g.fillStyle = lit ? colors[i]! : '#292f52'
      g.strokeStyle = colors[i]!
      g.lineWidth = lit ? 3 : 1
      g.beginPath()
      g.roundRect(x - 42, 107, 84, 68, 8)
      g.fill()
      g.stroke()
      this.text(g, String(i + 1), x, 138, 22, lit ? '#17182c' : colors[i]!)
      this.text(g, button.toUpperCase(), x, 161, 11, lit ? '#17182c' : '#fff')
    }
    if (round.phase === 'result') {
      const label = round.items.length
        ? round.items.map((item) => item.replace('-', ' ')).join(' + ')
        : round.result === 'full'
          ? 'Tool roll full. No stock spent.'
          : round.result === 'quiet'
            ? 'Practice complete. Clear a new course to restock.'
            : 'No prize this time. Clear a course to restock.'
      this.text(g, `ECHOES SOLVED ${round.solved}/3`, W / 2, 198, 15)
      this.read(g, label.toUpperCase(), W / 2, 220, 11, '#ffd98a')
      this.text(g, 'A / B  RETURN TO MAP', W / 2, 246, 11)
    } else {
      const prompt =
        round.phase === 'listen'
          ? 'LISTEN AND WATCH'
          : `REPEAT  ${round.matched}/${round.pattern.length}`
      this.text(g, `ROUND ${round.round + 1}/3 · ${prompt}`, W / 2, 198, 14)
      this.text(
        g,
        'TWO ECHOES: STORM VIAL · THREE: SPARE HEART',
        W / 2,
        220,
        10,
        '#ffd98a',
      )
      this.text(g, 'D-PAD  ECHO    A  HEAR AGAIN    B  LEAVE', W / 2, 246, 11)
    }
  }

  private renderShop(g: CanvasRenderingContext2D) {
    this.renderMap(g)
    g.fillStyle = 'rgba(12, 30, 42, 0.96)'
    g.beginPath()
    g.roundRect(16, 9, W - 32, H - 18, 12)
    g.fill()
    const booth = this.prizeBooth
    const stall = this.lanternStall
    const tap = this.tapRoom
    const money = booth ? 'tickets' : 'tokens'
    this.text(
      g,
      booth
        ? 'PRIZE BOOTH'
        : stall
          ? 'LANTERN STALL'
          : tap
            ? 'THE LAST TAP ROOM'
            : "CHANDLER'S SHOP",
      W / 2,
      32,
      20,
      '#ffd98a',
    )
    this.text(g, this.shopkeeper, W / 2, 51, 12)
    this.text(
      g,
      `${money.toUpperCase()} ${this.tokens}   ·   TOOL ROLL ${this.toolRoll.length}/6`,
      W / 2,
      70,
      12,
    )
    if (this.prizeHost) this.renderPrizeHost(g)
    if (this.stallHost) this.renderStallHost(g)
    if (this.tapHost) this.renderTapHost(g)
    if (tap) this.renderTeoNotes(g)
    for (const [i, offer] of this.shopStock.entries()) {
      const y = 80 + i * 31
      const selected = i === this.shopCursor
      g.fillStyle = selected ? '#357d81' : '#234653'
      g.beginPath()
      g.roundRect(30, y, W - 60, 27, 5)
      g.fill()
      this.text(g, offer.label, 46, y + 18, 13, '#fff4dc', 'left')
      this.text(
        g,
        `${offer.price} ${money}`,
        W - 46,
        y + 18,
        12,
        this.tokens >= offer.price ? '#ffd98a' : '#ee9c9c',
        'right',
      )
    }
    if (this.prizeHost && !this.shopNotice)
      this.read(g, `DUCHESS: ${this.prizeHostLine}`, W / 2, 196, 11, '#ffd98a')
    if (this.stallHost && !this.shopNotice)
      this.read(g, `DRAGON: ${this.stallHostLine}`, W / 2, 196, 11, '#ffd98a')
    const idle = stall
      ? this.toolRoll[0]
        ? `X trades your ${toolLabel(this.toolRoll[0])}.`
        : 'Pay tokens, or bring an item to trade.'
      : this.tapHost
        ? `SPIGOT: ${this.tapHostLine}`
        : 'Use purchases on the map.'
    this.text(g, this.shopNotice || idle, W / 2, tap ? 226 : 220, 11)
    this.text(
      g,
      stall
        ? 'UP / DOWN  SELECT   A  BUY   X  TRADE   B  LEAVE'
        : tap
          ? 'UP / DOWN  SELECT   A  BUY   LEFT / RIGHT  NOTES   B  LEAVE'
          : 'UP / DOWN  SELECT    A  BUY    B  LEAVE',
      W / 2,
      246,
      11,
    )
  }

  /** Teo's notes, a slip of paper each: the one she is reading is lit. */
  private renderTeoNotes(g: CanvasRenderingContext2D) {
    const notes = this.teoNotes
    const total = Object.keys(TEO_VALVE_NOTES).length + 1
    const left = W / 2 - ((total - 1) * 18) / 2
    for (let i = 0; i < total; i++) {
      const pinned = i < notes.length
      g.save()
      g.translate(left + i * 18, 185)
      g.rotate(((i % 3) - 1) * 0.12)
      g.globalAlpha = pinned ? 1 : 0.18
      g.fillStyle = i === this.tapNote ? '#ffd98a' : '#fff4dc'
      g.fillRect(-6, -7, 12, 14)
      if (pinned) {
        g.fillStyle = '#6b8a94'
        for (const y of [-3, 0, 3]) g.fillRect(-4, y, 8, 1)
      }
      g.restore()
    }
    const words = notes[this.tapNote] ?? TEO_FIRST_NOTE
    this.read(g, `TEO: ${words}`, W / 2, 207, 11, '#ffd98a', W - 48)
  }

  private renderTapHost(g: CanvasRenderingContext2D) {
    const x = W - 52
    const floor = 64
    const name = 'Lady Spigot'
    const drawn = drawSprite(g, bossAnimation(name).still, x, floor, 40, {
      flipX: bossStillFlipX(name, -1),
    })
    if (drawn) return
    g.fillStyle = '#c99a4a'
    g.fillRect(x - 5, floor - 26, 10, 26)
    g.fillRect(x - 14, floor - 32, 28, 6)
    g.fillRect(x - 18, floor - 26, 13, 5)
  }

  private renderStallHost(g: CanvasRenderingContext2D) {
    const x = W - 52
    const floor = 64
    const name = 'The Umbrella Dragon'
    const drawn = drawSprite(g, bossAnimation(name).still, x, floor, 40, {
      flipX: bossStillFlipX(name, -1),
    })
    if (drawn) return
    g.fillStyle = '#ff9fb8'
    g.beginPath()
    g.moveTo(x - 18, floor - 20)
    g.quadraticCurveTo(x, floor - 44, x + 18, floor - 20)
    g.closePath()
    g.fill()
    g.strokeStyle = '#33285e'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(x, floor - 20)
    g.lineTo(x, floor - 4)
    g.stroke()
  }

  private renderPrizeHost(g: CanvasRenderingContext2D) {
    const x = W - 52
    const floor = 64
    const name = 'Tick-Tock Duchess'
    const drawn = drawSprite(g, bossAnimation(name).still, x, floor, 40, {
      flipX: bossStillFlipX(name, -1),
    })
    if (!drawn) {
      g.fillStyle = '#c9a24a'
      g.beginPath()
      g.arc(x, floor - 22, 13, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#3d2a14'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, floor - 22)
      g.lineTo(x, floor - 31)
      g.moveTo(x, floor - 22)
      g.lineTo(x + 6, floor - 22)
      g.stroke()
    }
  }

  private renderMap(g: CanvasRenderingContext2D) {
    const here = mapNode(this.mapNodeId)!
    const world = here.world
    const map = worldMap(world)
    const def = PLUMBER_WORLDS[world - 1]
    const progress = this.progress
    const open = openPaths(progress)
    const pal = def?.palette ?? {
      skyTop: '#2b3a7a',
      skyBottom: '#f2b8e6',
      far: '#8fc7f2',
      ground: '#c9e9ff',
      accent: '#5fb7ff',
      ink: '#1b3440',
    }
    // The painted plate (conductor art/GEN2-ROUND-1, Krea 2) over a code-drawn land.
    const sky = g.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, pal.skyTop)
    sky.addColorStop(1, pal.skyBottom)
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    // The plate's motion loop when it has shipped and loaded, else the still plate.
    const clip = map.clip ? loopingVideo(map.clip) : null
    const plate = map.plate ? stagePlate(map.plate) : null
    if (clip) g.drawImage(clip, 0, 0, W, H)
    else if (plate) g.drawImage(plate, 0, 0, W, H)
    else {
      g.fillStyle = pal.far
      for (let i = 0; i < 6; i++) {
        g.beginPath()
        g.ellipse(
          40 + i * 90,
          250 - (i % 2) * 18,
          90,
          70 + (i % 3) * 12,
          0,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
    if (this.downstream) {
      drawDownstreamWash(g, '#ffce8a', W, H, 0.22)
      drawDownstreamGlints(g, this.stillCamera ? 0 : this.tick, W, H)
    }
    // Paths: open ones dotted in cream (pink for secret exits); new ones drawn in.
    const reveal = new Set(this.mapReveal)
    const grow = this.mapRevealTimer ? 1 - this.mapRevealTimer / MAP_REVEAL : 1
    const ends = (path: MapPath, id: string) => {
      const node = mapNode(id)!
      if (node.world === world) return node
      const other = mapNode(id === path.from ? path.to : path.from)!
      const heading = warpHeading(path, other.id)!
      return MAP_EDGE[heading](other)
    }
    g.lineCap = 'round'
    for (const path of open) {
      const a = mapNode(path.from)!
      const b = mapNode(path.to)!
      if (a.world !== world && b.world !== world) continue
      const p = ends(path, path.from)
      const q = ends(path, path.to)
      const k = reveal.has(path) ? grow : 1
      g.setLineDash([5, 6])
      // The dots march along the trail.
      g.lineDashOffset = -(this.tick % 44) / 4
      g.lineWidth = 6
      g.strokeStyle = 'rgba(27, 52, 64, 0.55)'
      g.beginPath()
      g.moveTo(p.x, p.y)
      g.lineTo(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k)
      g.stroke()
      g.lineWidth = 3
      g.strokeStyle = path.unlock?.exit === 'secret' ? '#ff9fd6' : '#fff4dc'
      g.stroke()
      g.setLineDash([])
      g.lineDashOffset = 0
    }
    // The node she stands on pulses when there is a stage to enter.
    if (here.stage && !this.mapWalk) {
      const pulse = (this.tick % 60) / 60
      g.strokeStyle = `rgba(255, 217, 138, ${0.9 - pulse * 0.9})`
      g.lineWidth = 3
      g.beginPath()
      g.arc(here.x, here.y, 14 + pulse * 12, 0, Math.PI * 2)
      g.stroke()
    }
    const bobHints = new Map(
      this.plumbBobHints.map((entry) => [entry.node, entry.hides] as const),
    )
    for (const node of map.nodes) {
      const reachable = nodeReachable(node.id, progress)
      if (node.kind === 'start') {
        if (!reachable) continue
        g.fillStyle = '#fff4dc'
        g.strokeStyle = pal.ink
        g.lineWidth = 2
        g.beginPath()
        g.arc(node.x, node.y, 6, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        continue
      }
      // Secret-only nodes stay hidden until a path reaches them.
      const secretOnly =
        !open.some((p) => p.to === node.id || p.from === node.id) &&
        map.paths.every((p) => p.to !== node.id || p.unlock?.exit === 'secret')
      if (!reachable && secretOnly) continue
      const built = nodeBuilt(node)
      const cleared =
        progress.done.includes(node.id) || !!progress.secrets?.includes(node.id)
      g.globalAlpha = reachable ? 1 : 0.4
      const size = node.kind === 'castle' ? 26 : node.kind === 'level' ? 20 : 18
      g.fillStyle = cleared
        ? '#5fc48a'
        : !built
          ? '#c8c2b4'
          : node.kind === 'castle'
            ? '#9a6bd1'
            : pal.accent
      g.strokeStyle = pal.ink
      g.lineWidth = 3
      g.beginPath()
      if (node.kind === 'level' || node.kind === 'castle')
        g.roundRect(node.x - size / 2, node.y - size / 2, size, size, 6)
      else g.arc(node.x, node.y, size / 2, 0, Math.PI * 2)
      g.fill()
      if (!built) g.setLineDash([3, 3])
      g.stroke()
      g.setLineDash([])
      if (node.kind === 'castle') {
        g.fillStyle = pal.ink
        for (let i = -1; i <= 1; i++)
          g.fillRect(node.x + i * 8 - 2, node.y - size / 2 - 6, 4, 6)
      }
      g.globalAlpha = 1
      if (!reachable) continue
      this.text(
        g,
        cleared ? '✔' : NODE_GLYPH[node.kind](node),
        node.x,
        node.y + 5,
        11,
        '#fff4dc',
      )
      const gearCode = nodeGearCode(node)
      if (gearCode && progress.gears?.includes(gearCode)) {
        g.fillStyle = '#ffd24a'
        g.beginPath()
        g.arc(node.x + size / 2, node.y - size / 2, 4, 0, Math.PI * 2)
        g.fill()
      }
      const hint = bobHints.get(node.id)
      if (hint) {
        const label = hint.map((find) => PLUMB_BOB_GLYPH[find]).join(' ')
        g.fillStyle = 'rgba(20, 24, 44, 0.85)'
        g.beginPath()
        g.roundRect(node.x - 16, node.y - size / 2 - 20, 32, 13, 4)
        g.fill()
        this.text(g, label, node.x, node.y - size / 2 - 10, 9, '#ff9fd6')
      }
    }
    const at = this.mapHeroPoint()
    // Standing, she breathes and bobs; walking, her run cycle plays.
    const idle = !this.mapWalk
    const bob = idle ? Math.abs(Math.sin(this.tick / 14)) * 2 : 0
    g.fillStyle = 'rgba(12, 24, 32, 0.35)'
    g.beginPath()
    g.ellipse(at.x, at.y - 7, 10 - bob, 3, 0, 0, Math.PI * 2)
    g.fill()
    this.drawHeroSprite(
      g,
      at.x,
      at.y - 8 - bob,
      null,
      1.35 + (idle ? Math.sin(this.tick / 14) * 0.015 : 0),
    )
    // Header: the world; footer: where she stands and how much of the world is done.
    g.fillStyle = 'rgba(12, 40, 52, 0.66)'
    g.fillRect(0, 0, W, 26)
    g.fillRect(0, H - 34, W, 34)
    this.text(
      g,
      `${map.special ? 'SECRET' : `WORLD ${world}`}  ·  ${map.name.toUpperCase()}`,
      10,
      18,
      13,
      '#ffd98a',
      'left',
    )
    this.text(
      g,
      `${completionPercent(progress)}%`,
      W - 10,
      18,
      13,
      '#ffd98a',
      'right',
    )
    if (this.downstream)
      this.text(g, 'DOWNSTREAM', W - 56, 18, 10, '#99f5ff', 'right')
    const powerLabel = (power: PlumberTool | null) =>
      power ? power.replaceAll('-', ' ').toUpperCase() : 'EMPTY'
    this.text(
      g,
      `POWER ${powerLabel(this.power)}  ·  RESERVE ${powerLabel(this.reserve)}`,
      10,
      H - 24,
      9,
      '#ffd98a',
      'left',
    )
    if (this.reserve)
      this.text(g, 'Y  EQUIP RESERVE', W - 10, H - 24, 9, '#ffd98a', 'right')
    if (this.toolRoll.length)
      this.text(
        g,
        `X  USE ${powerLabel(this.toolRoll[0]!)} (${this.toolRoll.length})`,
        10,
        H - 4,
        8,
        '#ffd98a',
        'left',
      )
    const c = worldCompletion(world, progress)
    const soon = !nodeBuilt(here) && here.kind !== 'start'
    this.text(
      g,
      `${here.kind === 'start' ? '' : `${here.id.toUpperCase()}  `}${here.name.toUpperCase()}${soon ? '  ·  COMING SOON' : ''}`,
      10,
      H - 14,
      12,
      soon ? '#d6f2ee' : '#fff4dc',
      'left',
    )
    this.text(
      g,
      `STAGES ${c.stagesDone}/${c.stages}  ·  ⚙ ${c.gearsFound}/${c.gears}${c.secrets ? `  ·  SECRETS ${c.secretsFound}/${c.secrets}` : ''}`,
      W - 10,
      H - 14,
      11,
      '#d6f2ee',
      'right',
    )
    const best = bestPlumberTime(this.file.times, here.id)
    if (best)
      this.text(
        g,
        `BEST ${formatMakerTime(best)}`,
        W - 10,
        H - 4,
        8,
        '#ffd98a',
        'right',
      )
    if (this.mapToast)
      this.renderBanner(
        g,
        'COMING SOON',
        `${here.name} is designed and on its way. Walk on!`,
      )
    else if (nodeBuilt(here) && !this.mapWalk) {
      const hop = Math.abs(Math.sin(this.tick / 10)) * 4
      g.fillStyle = '#ffd98a'
      g.strokeStyle = '#1b3440'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(at.x - 6, at.y - 58 - hop)
      g.lineTo(at.x + 6, at.y - 58 - hop)
      g.lineTo(at.x, at.y - 50 - hop)
      g.closePath()
      g.fill()
      g.stroke()
      if (Math.floor(this.tick / 30) % 2)
        this.text(g, 'A  ENTER', at.x, at.y - 64 - hop, 10, '#ffd98a')
    }
  }

  private renderSelect(g: CanvasRenderingContext2D) {
    this.plate(g, '1-1', 0.2)
    g.fillStyle = 'rgba(12, 40, 52, 0.62)'
    g.fillRect(0, 0, W, H)
    this.text(g, 'CHOOSE YOUR HEROINE', W / 2, 30, 20, '#ffd98a')
    const cw = 66
    const ch = 92
    PLUMBER_ROSTER.forEach((member, i) => {
      const x = 16 + (i % 4) * (cw + 8)
      const y = 46 + Math.floor(i / 4) * (ch + 10)
      const on = i === this.cursor
      g.fillStyle = on ? '#ffd98a' : '#fff4dc'
      g.fillRect(x - 3, y - 3, cw + 6, ch + 6)
      g.fillStyle = '#d6f2ee'
      g.fillRect(x, y, cw, ch)
      const portrait = stagePlate(rosterPortrait(member))
      if (portrait) {
        const s =
          Math.max(cw / portrait.naturalWidth, ch / portrait.naturalHeight) *
          1.25
        const pw = portrait.naturalWidth * s
        g.save()
        g.beginPath()
        g.rect(x, y, cw, ch)
        g.clip()
        g.drawImage(
          portrait,
          x + (cw - pw) / 2,
          y - 4,
          pw,
          portrait.naturalHeight * s,
        )
        g.restore()
      } else if (typeof Path2D !== 'undefined')
        drawHeroine(
          g,
          rosterHeroine(seedForRoster(i, () => 0)),
          x + cw / 2,
          y + ch - 6,
          70,
          {
            stride: 0,
            run: 0,
            airborne: false,
            rising: false,
            facing: 1,
            tick: this.tick,
          },
        )
      g.fillStyle = 'rgba(27, 52, 64, 0.78)'
      g.fillRect(x, y + ch - 16, cw, 16)
      this.text(
        g,
        member.name,
        x + cw / 2,
        y + ch - 4,
        11,
        on ? '#ffd98a' : '#fff4dc',
      )
    })
    const member = PLUMBER_ROSTER[this.cursor]!
    const px = 330
    this.text(g, member.name, px + 70, 70, 24, '#ffd98a')
    this.text(g, member.build, px + 70, 90, 11, '#d6f2ee')
    this.text(g, member.signature, px + 70, 106, 10, '#d6f2ee')
    this.text(g, `Y · ${member.special.name}`, px + 70, 124, 11, '#ffd98a')
    const frame = Math.floor(this.tick / 6) % 6
    const runReady = keyedSheet(member.run, 6) !== null
    const drawn = drawSheetFrame(
      g,
      runReady ? member.run : member.actions,
      6,
      runReady ? frame : actionPoses(member).idle,
      px + 70,
      206,
      80 * member.scale,
    )
    if (!drawn && typeof Path2D !== 'undefined')
      drawHeroine(
        g,
        rosterHeroine(seedForRoster(this.cursor, () => 0)),
        px + 70,
        206,
        66,
        {
          stride: this.tick / 4,
          run: 1,
          airborne: false,
          rising: false,
          facing: 1,
          tick: this.tick,
        },
      )
    this.text(
      g,
      '◀ ▶  CHOOSE    A  START    B  SURPRISE',
      W / 2,
      260,
      10,
      '#fff4dc',
    )
  }

  /** Name entry: her portrait beside an arcade letter wheel. */
  private renderName(g: CanvasRenderingContext2D) {
    this.plate(g, '1-1', 0.2)
    g.fillStyle = 'rgba(12, 40, 52, 0.7)'
    g.fillRect(0, 0, W, H)
    const member = this.member
    this.text(g, 'WHAT IS HER NAME?', W / 2, 30, 20, '#ffd98a')
    const portrait = stagePlate(rosterPortrait(member))
    const pw = 96
    const ph = 132
    const px = 28
    const py = 52
    g.fillStyle = '#ffd98a'
    g.fillRect(px - 3, py - 3, pw + 6, ph + 6)
    g.fillStyle = '#d6f2ee'
    g.fillRect(px, py, pw, ph)
    if (portrait) {
      const s = Math.max(
        pw / portrait.naturalWidth,
        ph / portrait.naturalHeight,
      )
      g.save()
      g.beginPath()
      g.rect(px, py, pw, ph)
      g.clip()
      g.drawImage(
        portrait,
        px + (pw - portrait.naturalWidth * s) / 2,
        py,
        portrait.naturalWidth * s,
        portrait.naturalHeight * s,
      )
      g.restore()
    } else if (typeof Path2D !== 'undefined')
      drawHeroine(
        g,
        rosterHeroine(this.heroineSeed),
        px + pw / 2,
        py + ph - 8,
        100,
        {
          stride: 0,
          run: 0,
          airborne: false,
          rising: false,
          facing: 1,
          tick: this.tick,
        },
      )
    this.text(g, member.special.name, px + pw / 2, py + ph + 20, 11, '#ffd98a')
    const cell = 26
    const left = 150
    const top = 92
    const blink = Math.floor(this.tick / 15) % 2 === 0
    for (let i = 0; i < PLUMBER_NAME_MAX; i++) {
      const x = left + i * (cell + 4)
      const on = i === this.nameCursor
      g.fillStyle = on ? 'rgba(255, 217, 138, 0.28)' : 'rgba(27, 52, 64, 0.6)'
      g.fillRect(x, top, cell, cell + 8)
      g.fillStyle = on ? '#ffd98a' : '#5ed1c3'
      g.fillRect(x, top + cell + 6, cell, 2)
      const letter = this.nameDraft[i]
      if (letter)
        this.text(g, letter, x + cell / 2, top + cell - 2, 20, '#fff4dc')
      else if (on && blink)
        this.text(g, '_', x + cell / 2, top + cell - 2, 20, '#ffd98a')
      if (on) {
        this.text(g, '▲', x + cell / 2, top - 6, 10, '#ffd98a')
        this.text(g, '▼', x + cell / 2, top + cell + 22, 10, '#ffd98a')
      }
    }
    const typed = this.nameDraft.join('')
    const name = typed ? plumberName(typed) : member.name
    this.text(
      g,
      name ? `“${name}” sets out to save Teo` : 'Try another name',
      left + (PLUMBER_NAME_MAX * (cell + 4)) / 2,
      top + 72,
      12,
      name ? '#d6f2ee' : '#ff9f8a',
    )
    this.text(
      g,
      '▲ ▼  LETTER    ◀ ▶  MOVE    B  ERASE    Y  RESET    A  START',
      W / 2,
      260,
      10,
      '#fff4dc',
    )
  }

  /** Calm motion, switched from the cabinet mid-run (reduced-motion support, t-012). */
  setStillCamera(still: boolean) {
    this.stillCamera = still
  }

  /**
   * Where the story cinematic draws its painted panel: a slow push-in and pan,
   * or, under calm motion, the same framing held still at its midpoint.
   */
  storyPanelFrame(t: number) {
    const shot = this.stillCamera ? 0.5 : t
    const zoom = 1.04 + shot * 0.06
    const w = W * zoom
    const h = H * zoom
    const drift = this.storyPanel === 2 ? 1 : 0
    return { x: (W - w) * (drift ? 1 - shot : shot), y: (H - h) * 0.5, w, h }
  }

  /**
   * A cutscene's painted motion loop once shipped and playing, else its still
   * plate or the loop's poster. Calm motion always draws the still.
   */
  cutsceneArt(key: string): CanvasImageSource | null {
    const clip = plumberCinematicClip(key)
    if (this.stillCamera) pauseLoopingVideo()
    const video = clip && !this.stillCamera ? loopingVideo(clip) : null
    if (video) return video
    const poster = plumberCinematicPoster(key)
    return (
      stagePlate(PLUMBER_ART.cutscene(key)) ??
      (poster ? stagePlate(poster) : null)
    )
  }

  private renderStory(g: CanvasRenderingContext2D) {
    const panel = STORY[Math.min(this.storyPanel, STORY.length - 1)]!
    const art = this.cutsceneArt(panel.art)
    const t = 1 - this.modeTimer / this.storyPanelTicks
    if (art) {
      const frame = this.storyPanelFrame(t)
      g.drawImage(art, frame.x, frame.y, frame.w, frame.h)
    } else {
      g.fillStyle = '#1c2946'
      g.fillRect(0, 0, W, H)
    }
    g.fillStyle = 'rgba(12, 24, 40, 0.68)'
    g.fillRect(0, H - 62, W, 62)
    const name = this.displayName
    panel.lines.forEach((line, i) =>
      this.read(
        g,
        line.replace('{name}', name),
        W / 2,
        H - 40 + i * 18,
        12,
        i ? '#d6f2ee' : '#fff4dc',
      ),
    )
    if (Math.floor(this.tick / 30) % 2)
      this.text(g, 'A ▶   START SKIP', W - 62, 16, 9, '#ffd98a')
  }

  /** Downstream's coda pages, after The Headwater and after the credits. */
  private renderCoda(g: CanvasRenderingContext2D) {
    const panel = this.coda[0]
    if (!panel) return
    const own =
      panel === DOWNSTREAM_PANEL ? stagePlate(HEADWATER_ART.coda) : null
    const art = own ?? this.cutsceneArt(panel.art)
    if (art) g.drawImage(art, 0, 0, W, H)
    else {
      g.fillStyle = '#1c2946'
      g.fillRect(0, 0, W, H)
    }
    if (!own) drawDownstreamWash(g, downstreamWash(this.world), W, H, 0.25)
    if (!this.stillCamera) drawDownstreamGlints(g, this.tick, W, H)
    g.fillStyle = 'rgba(12, 24, 40, 0.68)'
    g.fillRect(0, H - 78, W, 78)
    this.text(g, panel.title, W / 2, H - 54, 20, '#ffd98a')
    panel.lines.forEach((line, i) =>
      this.read(g, line, W / 2, H - 34 + i * 18, 12, i ? '#d6f2ee' : '#fff4dc'),
    )
    if (Math.floor(this.tick / 30) % 2)
      this.text(g, 'A ▶', W - 22, 16, 9, '#ffd98a')
  }

  private cottageIntro(): string {
    if (this.cottageKeeper && this.cottageStocked)
      return this.toolRoll.length >= TOOL_ROLL_CAPACITY
        ? 'MADAME PRESSURE: YOUR TOOL ROLL IS FULL, DEAR'
        : 'MADAME PRESSURE RUNS THE COTTAGE · PICK THE UPHILL PIPE'
    if (!this.cottageStocked) return 'THE PIPES ARE QUIET · CLEAR A NEW COURSE'
    if (this.toolRoll.length >= TOOL_ROLL_CAPACITY)
      return 'TOOL ROLL FULL · USE A VIAL ON THE MAP'
    return 'THREE PIPES HUM · DOWN ON THE ONE RUNNING UPHILL'
  }

  private cottageBanner(): [string, string] {
    switch (this.cottageOutcome) {
      case 'won':
        return [
          'UPHILL!',
          `${this.toolRoll.at(-1)!.replaceAll('-', ' ').toUpperCase()} VIAL ADDED TO THE TOOL ROLL`,
        ]
      case 'missed':
        return [
          'ONLY A GURGLE',
          'That pipe ran level or down. Clear a new course to restock.',
        ]
      case 'repressurized':
        return [
          'RE-PRESSURIZED!',
          'Madame Pressure reroutes the pipes. One more pick, dear.',
        ]
      case 'full':
        return ['TOOL ROLL FULL', 'Use a vial on the map, then come back.']
      default:
        return ['THE PIPES ARE QUIET', 'Clear a new World 1 course to restock.']
    }
  }

  /**
   * The three pipes' runs up the workshop's back wall: each climbs from its
   * mouth, then turns east along the wall rising, level or falling. They hum
   * (a shimmer runs along them) while the cottage is stocked.
   */
  private renderCottagePipes(g: CanvasRenderingContext2D) {
    const runs = this.cottageLayout()
    const humming = this.cottageStocked
    g.save()
    g.fillStyle = 'rgba(58, 36, 24, 0.55)'
    g.fillRect(TILE, 4 * TILE, 30 * TILE, 17 * TILE)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    COTTAGE_PIPE_COLS.forEach((col, i) => {
      const x = col * TILE + TILE / 2
      const turn = (12 + i) * TILE
      const rise = runs[i] === 'uphill' ? -2 : runs[i] === 'downhill' ? 2 : 0
      const end = { x: x + 5 * TILE, y: turn + rise * TILE }
      const path = () => {
        g.beginPath()
        g.moveTo(x, COTTAGE_PIPE_TOP * TILE)
        g.lineTo(x, turn)
        g.lineTo(end.x, end.y)
      }
      g.strokeStyle = '#1b3440'
      g.lineWidth = 12
      path()
      g.stroke()
      g.strokeStyle = '#2f9a7f'
      g.lineWidth = 8
      path()
      g.stroke()
      g.fillStyle = '#c99a3c'
      g.beginPath()
      g.arc(end.x, end.y, 6, 0, Math.PI * 2)
      g.fill()
      if (!humming) return
      g.strokeStyle = 'rgba(214, 247, 236, 0.75)'
      g.lineWidth = 2
      g.setLineDash([4, 10])
      g.lineDashOffset = -((this.tick + i * 5) % 14)
      path()
      g.stroke()
      g.setLineDash([])
      const buzz = Math.sin(this.tick / 3 + i) * 2
      g.fillStyle = 'rgba(255, 217, 138, 0.8)'
      g.fillRect(x - 9 + buzz, COTTAGE_PIPE_TOP * TILE - 8, 3, 3)
      g.fillRect(x + 6 - buzz, COTTAGE_PIPE_TOP * TILE - 11, 3, 3)
    })
    g.restore()
  }

  /**
   * Madame Pressure, repaired, minding the cottage by the east wall. Her
   * gauge reads green while the pipes hum and red once a stock is spent.
   */
  private renderCottageKeeper(g: CanvasRenderingContext2D) {
    const x = 28 * TILE
    const floor = 21 * TILE
    const stocked = this.cottageStocked
    const still = bossAnimation('Madame Pressure').still
    const drawn = drawSprite(
      g,
      stocked ? still : still.replace('-idle.webp', '-tell.webp'),
      x,
      floor + 2,
      64,
      { flipX: true },
    )
    if (!drawn) {
      g.fillStyle = '#b8743a'
      g.fillRect(x - 14, floor - 52, 28, 52)
      g.fillStyle = '#e9d6a8'
      g.beginPath()
      g.arc(x, floor - 44, 10, 0, Math.PI * 2)
      g.fill()
    }
    const gx = x
    const gy = floor - 74
    g.save()
    g.fillStyle = 'rgba(12, 24, 30, 0.8)'
    g.beginPath()
    g.arc(gx, gy, 9, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#c99a3c'
    g.lineWidth = 2
    g.stroke()
    const sway = this.stillCamera ? 0 : Math.sin(this.tick / 9) * 0.15
    const angle = (stocked ? -2.2 : -0.9) + sway
    g.strokeStyle = stocked ? '#8ad66b' : '#e8705f'
    g.beginPath()
    g.moveTo(gx, gy)
    g.lineTo(gx + Math.cos(angle) * 7, gy + Math.sin(angle) * 7)
    g.stroke()
    g.restore()
  }

  private renderHoneyKeeper(g: CanvasRenderingContext2D) {
    const x = 28 * TILE
    const floor = HONEY_FLOOR_Y
    const name = 'The Overripe Baron'
    const drawn = drawSprite(g, bossAnimation(name).still, x, floor, 44, {
      flipX: bossStillFlipX(name, -1),
    })
    if (!drawn) {
      g.fillStyle = '#bb7848'
      g.beginPath()
      g.ellipse(x, floor - 17, 14, 17, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#8ad66b'
      g.fillRect(x - 2, floor - 39, 4, 9)
    }
    this.text(g, 'BARON', x, floor - 48, 9, '#fff4dc')
  }

  private kiteIntro(): string {
    if (!this.kiteStocked) return 'THE KITES ARE RESTING · CLEAR A NEW COURSE'
    if (this.toolRoll.length >= TOOL_ROLL_CAPACITY)
      return 'TOOL ROLL FULL · A PRACTICE ROUND'
    return `UP / DOWN REEL THE KITE · ${KITE_GOOD} RINGS FOR A GLIDER · ${KITE_STRONG} FOR A HEART`
  }

  private kiteBanner(): [string, string] {
    const outcome = this.kiteOutcome
    const threaded = outcome?.threaded ?? 0
    if (outcome?.result === 'full')
      return [
        `${threaded} RINGS`,
        'Tool roll full: a practice round. Use an item, then come back.',
      ]
    if (outcome?.result !== 'paid')
      return [
        `${threaded} RINGS`,
        'The kites are resting. Clear a new World 5 course to restring them.',
      ]
    const prizes = outcome.items.map((item) =>
      item === 'bellows'
        ? 'BELLOWS GLIDER VIAL ADDED TO THE TOOL ROLL'
        : 'SPARE HEART ADDED TO THE TOOL ROLL',
    )
    return [
      `${threaded} RINGS!`,
      prizes.length
        ? prizes.join(' · ')
        : `Thread ${KITE_GOOD} rings for a prize. Clear a new course to restring.`,
    ]
  }

  /**
   * The loft's sky wash through the open east doors, the breeze lines, the
   * rings riding in and the flash of each one threaded (code-drawn until
   * painted art arrives).
   */
  private renderKiteLoft(g: CanvasRenderingContext2D) {
    const round = this.kiteRound
    g.save()
    g.fillStyle = 'rgba(150, 206, 236, 0.38)'
    g.fillRect(TILE, KITE_CEILING_Y, 28 * TILE, KITE_FLOOR_Y - KITE_CEILING_Y)
    g.fillStyle = '#6b4a2e'
    for (let x = 2 * TILE; x < 29 * TILE; x += 3 * TILE)
      g.fillRect(x, KITE_CEILING_Y, 3, 10)
    g.strokeStyle = 'rgba(255, 255, 255, 0.28)'
    g.lineWidth = 1
    const drift = (this.tick * (round?.speed ?? KITE_RING_SPEED)) % 48
    for (const y of KITE_RING_Y) {
      for (let x = 29 * TILE - drift; x > TILE; x -= 48) {
        g.beginPath()
        g.moveTo(x, y + 5)
        g.lineTo(x - 14, y + 5)
        g.stroke()
      }
    }
    g.fillStyle = '#3d2a1a'
    g.fillRect(28 * TILE, KITE_CEILING_Y, 8, KITE_FLOOR_Y - KITE_CEILING_Y)
    for (const ring of round?.rings ?? []) {
      g.strokeStyle = '#e94f6a'
      g.lineWidth = 3
      g.beginPath()
      g.ellipse(ring.x, ring.y, 5, KITE_RING_RADIUS + 1, 0, 0, Math.PI * 2)
      g.stroke()
      g.strokeStyle = '#ffe08a'
      g.lineWidth = 1
      g.beginPath()
      g.ellipse(ring.x, ring.y, 5, KITE_RING_RADIUS + 1, 0, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = '#ffe08a'
      g.fillRect(ring.x - 1, ring.y + KITE_RING_RADIUS, 2, 6)
    }
    for (const spark of round?.sparks ?? []) {
      const fade = Math.max(0, (spark.until - this.tick) / 24)
      g.fillStyle = `rgba(255, 236, 160, ${0.9 * fade})`
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + this.tick / 6
        g.fillRect(
          spark.x + Math.cos(a) * 12 * (1 - fade / 2) - 1,
          spark.y + Math.sin(a) * 12 * (1 - fade / 2) - 1,
          3,
          3,
        )
      }
    }
    g.restore()
  }

  /** The paper kite on its ribbon, from her raised hand. */
  private renderKite(g: CanvasRenderingContext2D) {
    const round = this.kiteRound
    if (!round) return
    const handX = this.hero.x + 2
    const handY = this.hero.y - 2
    const x = this.hero.x - KITE_TRAIL
    const y = round.kiteY
    const sway = Math.sin(this.tick / 9) * 1.5
    g.save()
    g.strokeStyle = '#f7f1e3'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(handX, handY)
    g.quadraticCurveTo(handX - 4, (handY + y) / 2, x, y + 8)
    g.stroke()
    g.fillStyle = '#4fb0c6'
    g.beginPath()
    g.moveTo(x, y - 9 + sway)
    g.lineTo(x + 7, y)
    g.lineTo(x, y + 9 - sway)
    g.lineTo(x - 7, y)
    g.closePath()
    g.fill()
    g.fillStyle = '#f2c14e'
    g.beginPath()
    g.moveTo(x, y - 9 + sway)
    g.lineTo(x + 7, y)
    g.lineTo(x, y)
    g.closePath()
    g.fill()
    g.strokeStyle = '#e94f6a'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(x, y + 9 - sway)
    g.quadraticCurveTo(x + 6, y + 16, x + 1, y + 22 + sway)
    g.stroke()
    g.restore()
  }

  /** Admiral Gust (repaired) at the open east doors, blowing the breeze in. */
  private renderKiteHost(g: CanvasRenderingContext2D) {
    const x = 27 * TILE
    const floor = KITE_FLOOR_Y
    const name = 'Admiral Gust'
    const drawn = drawSprite(g, bossAnimation(name).still, x, floor, 44, {
      flipX: bossStillFlipX(name, -1),
    })
    if (!drawn) {
      g.fillStyle = '#c9d6e8'
      g.beginPath()
      g.arc(x - 6, floor - 20, 11, 0, Math.PI * 2)
      g.arc(x + 6, floor - 22, 13, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#2d3a5a'
      g.fillRect(x - 9, floor - 38, 18, 5)
    }
    this.text(g, 'ADMIRAL', x, floor - 48, 9, '#fff4dc')
  }

  private honeyIntro(): string {
    if (!this.honeyStocked) return 'THE HIVES ARE RESTING · CLEAR A NEW COURSE'
    if (this.toolRoll.length >= TOOL_ROLL_CAPACITY)
      return 'TOOL ROLL FULL · A PRACTICE ROUND'
    return `CATCH HONEY LANTERNS · 1-UP PER 5 · ${HONEY_STRONG} FOR A SPARE HEART`
  }

  private honeyBanner(): [string, string] {
    const outcome = this.honeyOutcome
    const caught = outcome?.caught ?? 0
    if (outcome?.result === 'full')
      return [
        `${caught} CAUGHT`,
        'Tool roll full: a practice round. Use an item, then come back.',
      ]
    if (outcome?.result !== 'paid')
      return [
        `${caught} CAUGHT`,
        'The hives are resting. Clear a new World 3 course to refill them.',
      ]
    const prizes = [
      ...(outcome.lives ? [`1-UP ×${outcome.lives}`] : []),
      ...(outcome.item ? ['SPARE HEART ADDED TO THE TOOL ROLL'] : []),
    ]
    return [
      `${caught} CAUGHT!`,
      prizes.length
        ? prizes.join(' · ')
        : 'Only sticky floorboards. Clear a new course to refill the hives.',
    ]
  }

  /**
   * The cottage's warm honey wash, the hive vents along the ceiling, the
   * lanterns falling from them and the splats of missed ones (code-drawn
   * until painted art arrives).
   */
  private renderHoneyCottage(g: CanvasRenderingContext2D) {
    const round = this.honeyRound
    g.save()
    g.fillStyle = 'rgba(122, 74, 22, 0.42)'
    g.fillRect(
      TILE,
      HONEY_CEILING_Y,
      28 * TILE,
      HONEY_FLOOR_Y - HONEY_CEILING_Y,
    )
    g.strokeStyle = 'rgba(255, 214, 120, 0.12)'
    g.lineWidth = 1
    for (let x = 2 * TILE; x < 29 * TILE; x += 2 * TILE) {
      g.beginPath()
      g.moveTo(x, HONEY_CEILING_Y)
      g.lineTo(x, HONEY_FLOOR_Y)
      g.stroke()
    }
    const next = round?.schedule[round.next]
    HONEY_VENT_X.forEach((x, vent) => {
      g.fillStyle = '#5a3a16'
      g.fillRect(x - 14, HONEY_CEILING_Y - 2, 28, 10)
      g.fillStyle = '#e8b04a'
      for (let i = 0; i < 3; i++) {
        const hx = x - 8 + i * 8
        g.beginPath()
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k
          const px = hx + Math.cos(a) * 3.5
          const py = HONEY_CEILING_Y + 3 + Math.sin(a) * 3.5
          if (k) g.lineTo(px, py)
          else g.moveTo(px, py)
        }
        g.closePath()
        g.fill()
      }
      const warning =
        round &&
        next?.vent === vent &&
        next.at - round.frame < 24 &&
        Math.floor(this.tick / 4) % 2 === 0
      if (warning) {
        g.fillStyle = 'rgba(255, 236, 160, 0.9)'
        g.fillRect(x - 2, HONEY_CEILING_Y + 9, 4, 4)
      }
    })
    for (const lantern of round?.falling ?? [])
      this.drawHoneyLantern(g, lantern.x, lantern.y)
    for (const splat of round?.splats ?? []) {
      const fade = Math.max(0, (splat.until - this.tick) / 40)
      g.fillStyle = `rgba(232, 168, 52, ${0.85 * fade})`
      g.beginPath()
      g.ellipse(splat.x, HONEY_FLOOR_Y - 1, 10, 3, 0, 0, Math.PI * 2)
      g.fill()
      g.fillRect(splat.x - 13, HONEY_FLOOR_Y - 4, 3, 3)
      g.fillRect(splat.x + 10, HONEY_FLOOR_Y - 5, 3, 3)
    }
    g.restore()
  }

  /** A honey lantern: a glowing amber drop in a little brass cage. */
  private drawHoneyLantern(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = 'rgba(255, 210, 110, 0.28)'
    g.beginPath()
    g.arc(x, y, 10, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#f2a93b'
    g.beginPath()
    g.ellipse(x, y + 1, 5, 6, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#fff1b8'
    g.fillRect(x - 2, y - 2, 2, 3)
    g.strokeStyle = '#7a5a1e'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(x - 5, y - 5)
    g.lineTo(x + 5, y - 5)
    g.moveTo(x, y - 5)
    g.lineTo(x, y - 8)
    g.stroke()
  }

  /** The jar she holds over her head for the whole round. */
  private renderHoneyJar(g: CanvasRenderingContext2D) {
    const x = this.hero.x
    const bottom = this.hero.y - 1
    const top = bottom - HONEY_JAR_TALL + 2
    const fill = Math.min(1, (this.honeyRound?.caught ?? 0) / HONEY_STRONG)
    g.save()
    g.fillStyle = 'rgba(214, 240, 248, 0.45)'
    g.fillRect(x - 9, top, 18, bottom - top)
    if (fill > 0) {
      const level = (bottom - top - 2) * fill
      g.fillStyle = '#f2a93b'
      g.fillRect(x - 8, bottom - 1 - level, 16, level)
    }
    g.strokeStyle = '#e9f6fa'
    g.lineWidth = 1.5
    g.strokeRect(x - 9, top, 18, bottom - top)
    g.fillStyle = '#9a6a2a'
    g.fillRect(x - 10, top - 2, 20, 2)
    g.restore()
  }

  private renderIntro(g: CanvasRenderingContext2D) {
    const vistaPath =
      !this.customLevel && !this.endless && !this.highContrast
        ? gen2VistaArt(this.stage.code)
        : null
    if (vistaPath) {
      const vista = stagePlate(vistaPath)
      if (vista) {
        const scale = Math.max(W / vista.naturalWidth, H / vista.naturalHeight)
        const width = vista.naturalWidth * scale
        const height = vista.naturalHeight * scale
        g.drawImage(vista, (W - width) / 2, (H - height) / 2, width, height)
      }
    }
    g.fillStyle = 'rgba(12, 40, 52, 0.72)'
    g.fillRect(0, 86, W, 96)
    this.text(
      g,
      this.endless
        ? 'ENDLESS RUN'
        : this.stage.code.startsWith('sky-')
          ? `UPSTREAM SKY ${this.stage.code.slice(4)}`
          : `WORLD ${this.stage.code}`,
      W / 2,
      118,
      18,
      '#ffd98a',
    )
    this.text(
      g,
      this.endless
        ? this.worldDef.name.toUpperCase()
        : this.stage.name.toUpperCase(),
      W / 2,
      150,
      28,
    )
    this.text(
      g,
      this.endless
        ? `${this.displayName}  ·  ONE LIFE  ·  HOW FAR CAN YOU RUN?`
        : this.fermentDoors
          ? 'FOLLOW THE CHIPPED CUP · DOWN AT A DOOR'
          : this.mazeRooms
            ? 'FOLLOW THE RISING DRIPS · DOWN AT A DOOR'
            : this.cottageRun
              ? this.cottageIntro()
              : this.honeyRun
                ? this.honeyIntro()
                : this.kiteRun
                  ? this.kiteIntro()
                  : this.chapelCacheRun
                    ? this.toolRoll.length < TOOL_ROLL_CAPACITY
                      ? `CACHE: 20 TOKENS, 1-UP, ${this.chapelCacheVial().toUpperCase()} VIAL`
                      : 'TOOL ROLL FULL · USE A VIAL ON THE MAP'
                    : chapelCourse(this.stage.code)
                      ? 'REACH THE VALVE TO SOLIDIFY SWITCH BLOCKS'
                      : `${this.displayName}  ×${this.lives}`,
      W / 2,
      172,
      12,
      '#d6f2ee',
    )
    if (this.honeyRun && this.honeyKeeper) {
      this.read(g, `BARON: ${this.honeyKeeperLine}`, W / 2, 196, 11, '#ffd98a')
    }
    if (this.kiteRun && this.kiteHost)
      this.read(g, `ADMIRAL: ${this.kiteHostLine}`, W / 2, 196, 11, '#ffd98a')
  }

  private renderBanner(
    g: CanvasRenderingContext2D,
    title: string,
    line: string,
  ) {
    if (this.trialBest !== null && this.mode !== 'play') return
    g.fillStyle = 'rgba(12, 40, 52, 0.66)'
    g.fillRect(0, 96, W, 78)
    this.text(g, title, W / 2, 136, 30, '#ffd98a')
    this.read(g, line, W / 2, 160, 12, '#d6f2ee')
  }

  private renderVictory(g: CanvasRenderingContext2D) {
    if (this.stageIndex + 1 >= CAMPAIGN.length) return this.renderFinale(g)
    const world = this.worldDef
    const next = PLUMBER_WORLDS[world.id]
    this.plate(g, this.stage.code, 1)
    g.fillStyle = 'rgba(12, 40, 52, 0.55)'
    g.fillRect(0, 0, W, H)
    this.text(g, `WORLD ${world.id} CLEAR!`, W / 2, 46, 30, '#ffd98a')
    const teo = drawSprite(g, PLUMBER_ART.cast('teo-helping'), 150, 230, 150)
    if (!teo) drawSprite(g, PLUMBER_ART.cast('teo-caged'), 150, 230, 150)
    this.drawHeroSprite(g, 320, 230, 'cheer', 2.2)
    this.read(
      g,
      `${world.boss.name} lets the river go.`,
      W / 2,
      74,
      13,
      '#fff4dc',
    )
    this.read(
      g,
      this.stageIndex + 1 < CAMPAIGN.length && next
        ? `Teo’s trail leads on to ${next.name}.`
        : 'Teo’s trail goes on. More worlds are on the way.',
      W / 2,
      92,
      13,
      '#d6f2ee',
    )
    this.text(
      g,
      `SCORE ${this.score}   ·   GOLDEN GEARS ${this.gears.size} / ${GEAR_COURSE_CODES.length}`,
      W / 2,
      256,
      13,
      '#ffd98a',
    )
  }

  /** The ending this run's finale shows (conductor save-the-plumber t-028). */
  get finaleEnding() {
    return plumberFinaleEnding({ gears: this.gears, secrets: this.secrets })
  }

  private renderFinale(g: CanvasRenderingContext2D) {
    const ending = PLUMBER_ENDING_COPY[this.finaleEnding]
    const art =
      this.cutsceneArt(ending.plate) ?? this.cutsceneArt('finale-reversal')
    if (art) g.drawImage(art, 0, 0, W, H)
    else {
      g.fillStyle = '#1c2946'
      g.fillRect(0, 0, W, H)
    }
    g.fillStyle = 'rgba(12, 24, 40, 0.45)'
    g.fillRect(0, 0, W, 118)
    g.fillRect(0, H - 34, W, 34)
    const line = (i: 0 | 1) =>
      ending.lines[i].replace('{name}', this.displayName)
    this.text(g, ending.title, W / 2, 40, 28, '#ffd98a')
    this.read(g, line(0), W / 2, 66, 12, '#fff4dc')
    this.read(g, line(1), W / 2, 84, 12, '#d6f2ee')
    // Her own epilogue: the finale adapts to the heroine who played it.
    this.read(g, this.member.epilogue, W / 2, 104, 10, '#f2c6a0')
    const teo = drawSprite(g, PLUMBER_ART.cast('teo-helping'), 160, 236, 120)
    if (!teo) drawSprite(g, PLUMBER_ART.cast('teo-caged'), 160, 236, 120)
    this.drawHeroSprite(g, 320, 236, 'cheer', 1.95)
    this.text(
      g,
      `FINAL SCORE ${this.score}   ·   GOLDEN GEARS ${this.gears.size} / ${GEAR_COURSE_CODES.length}`,
      W / 2,
      258,
      13,
      '#ffd98a',
    )
  }

  /**
   * Where each credit line sits at roll progress `t` (0..1). The roll scrolls
   * up over the credits vista; under calm motion it never moves, it shows one
   * still page of lines at a time instead.
   */
  creditsLayout(t: number): { line: PlumberCreditLine; y: number }[] {
    const lines = plumberCredits(this.displayName)
    const step = (line: PlumberCreditLine) => line.size + 9
    if (this.stillCamera) {
      const pages: PlumberCreditLine[][] = [[]]
      let used = 0
      for (const line of lines) {
        if (used + step(line) > H - 70 && pages[pages.length - 1]!.length) {
          pages.push([])
          used = 0
        }
        pages[pages.length - 1]!.push(line)
        used += step(line)
      }
      const page =
        pages[Math.min(pages.length - 1, Math.floor(t * pages.length))]!
      const height = page.reduce((sum, line) => sum + step(line), 0)
      let y = (H - height) / 2 + 12
      return page.map((line) => {
        const at = { line, y }
        y += step(line)
        return at
      })
    }
    const height = lines.reduce((sum, line) => sum + step(line), 0)
    let y = H + 16 - t * (H + height + 24)
    return lines.map((line) => {
      const at = { line, y }
      y += step(line)
      return at
    })
  }

  private renderCredits(g: CanvasRenderingContext2D) {
    const t = 1 - this.modeTimer / this.creditsTicks
    const art = this.cutsceneArt('credits-vista')
    if (art) {
      const shot = this.stillCamera ? 0.5 : t
      const zoom = 1.06
      g.drawImage(
        art,
        (W - W * zoom) * shot,
        (H - H * zoom) / 2,
        W * zoom,
        H * zoom,
      )
    } else {
      g.fillStyle = '#1c2946'
      g.fillRect(0, 0, W, H)
    }
    g.fillStyle = 'rgba(12, 24, 40, 0.55)'
    g.fillRect(0, 0, W, H)
    for (const { line, y } of this.creditsLayout(t)) {
      if (!line.words || y < -line.size || y > H + line.size) continue
      this.read(g, line.words, W / 2, y, line.size, line.color)
    }
    if (this.creditsTicks - this.modeTimer >= CREDITS_SKIP_GRACE)
      this.text(g, 'A / START · SKIP', W - 8, H - 8, 9, '#d6f2ee', 'right')
  }

  private renderSpaceBackdrop(g: CanvasRenderingContext2D) {
    const sky = g.createLinearGradient(0, 0, W, H)
    sky.addColorStop(0, '#08112a')
    sky.addColorStop(0.58, '#172755')
    sky.addColorStop(1, '#070c1b')
    g.fillStyle = sky
    g.fillRect(0, 0, W, H)
    g.save()
    g.globalAlpha = 0.3
    g.fillStyle = '#7a60b8'
    g.beginPath()
    g.ellipse(W * 0.75, H * 0.24, 110, 42, -0.45, 0, Math.PI * 2)
    g.fill()
    g.restore()
    const drift = this.camera * 0.13
    for (let i = 0; i < 85; i++) {
      const x = (((i * 137 - drift) % (W + 20)) + W + 20) % (W + 20)
      const y = (i * 79 + (i % 5) * 19) % H
      g.fillStyle =
        i % 7 === 0 ? '#ffe6bc' : i % 3 === 0 ? '#c4d8ff' : '#f2f7ff'
      g.globalAlpha = 0.45 + (Math.sin(i * 17 + this.tick * 0.025) + 1) * 0.25
      g.fillRect(x, y, i % 9 === 0 ? 3 : 1.5, i % 9 === 0 ? 3 : 1.5)
    }
    g.globalAlpha = 1
  }

  private renderSpaceFeatures(g: CanvasRenderingContext2D) {
    for (const dock of this.airDocks) {
      const pulse = Math.sin(this.tick * 0.07) * 0.15 + 0.8
      g.save()
      g.translate(dock.x, dock.y)
      g.strokeStyle = this.airDockActive ? '#ffe49a' : '#80f5fa'
      g.lineWidth = 3
      g.beginPath()
      g.arc(0, 0, 16, -1.3, 1.3)
      g.arc(0, 0, 16, Math.PI - 1.3, Math.PI + 1.3)
      g.stroke()
      g.fillStyle = `rgba(85, 186, 244, ${pulse})`
      g.fillRect(-9, -9, 18, 18)
      g.fillStyle = '#f0fbff'
      g.fillRect(-2, -6, 4, 12)
      g.fillRect(-6, -2, 12, 4)
      g.restore()
    }
    for (const canister of this.airCanisters) {
      if (canister.taken) continue
      const shimmer = 1 + Math.sin(this.tick / 15 + canister.x) * 0.12
      g.save()
      g.translate(canister.x, canister.y)
      g.scale(shimmer, shimmer)
      g.fillStyle = '#152a50'
      g.strokeStyle = '#85f1ff'
      g.lineWidth = 2
      g.fillRect(-7, -10, 14, 20)
      g.strokeRect(-7, -10, 14, 20)
      g.fillStyle = '#ffe5a7'
      g.fillRect(-4, -13, 8, 4)
      g.fillStyle = '#7ce2ed'
      g.fillRect(-3, -5, 6, 12)
      g.restore()
    }
    for (const well of this.gravityWells) {
      const phase = Math.sin(this.tick / 14) * 3
      g.strokeStyle = 'rgba(173, 136, 250, 0.6)'
      g.lineWidth = 2
      for (const radius of [20, 30, 42]) {
        g.beginPath()
        g.arc(
          well.x,
          well.y,
          radius + phase,
          this.tick / 40,
          this.tick / 40 + Math.PI * 1.5,
        )
        g.stroke()
      }
      g.fillStyle = '#47206f'
      g.beginPath()
      g.arc(well.x, well.y, 13, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#f5c0ff'
      g.beginPath()
      g.arc(well.x - 3, well.y - 4, 3, 0, Math.PI * 2)
      g.fill()
    }
    for (const debris of this.orbitingDebris) {
      const fragment = orbitingDebrisPosition(debris, this.tick)
      g.strokeStyle = 'rgba(141, 183, 218, 0.45)'
      g.lineWidth = 1
      g.beginPath()
      g.arc(debris.x, debris.y, 34, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = '#ffe6b1'
      g.fillRect(debris.x - 2, debris.y - 2, 4, 4)
      g.save()
      g.translate(fragment.x, fragment.y)
      g.rotate(this.tick * 0.04 + debris.offset)
      g.fillStyle = '#a985a6'
      g.strokeStyle = '#ffd89e'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(-10, -5)
      g.lineTo(-2, -11)
      g.lineTo(10, -6)
      g.lineTo(8, 5)
      g.lineTo(-1, 11)
      g.lineTo(-11, 5)
      g.closePath()
      g.fill()
      g.stroke()
      g.restore()
    }
    for (const gust of this.solarGusts) {
      const phase = solarGustPhase(gust, this.tick)
      const warning = phase >= SOLAR_WARNING && phase < SOLAR_BLAST
      const blast = phase >= SOLAR_BLAST && phase < SOLAR_BLAST + 17
      g.fillStyle = warning ? '#ffe3ae' : '#ec9a52'
      g.beginPath()
      g.arc(
        gust.x,
        gust.y,
        warning ? 10 + Math.sin(this.tick * 0.5) * 3 : 9,
        0,
        Math.PI * 2,
      )
      g.fill()
      g.strokeStyle = warning ? '#ffe4bd' : 'rgba(255, 183, 99, 0.65)'
      g.lineWidth = warning ? 3 : 2
      g.beginPath()
      g.arc(
        gust.x,
        gust.y,
        warning ? 16 + (phase - SOLAR_WARNING) / 2 : 14,
        0,
        Math.PI * 2,
      )
      g.stroke()
      if (blast) {
        g.strokeStyle = 'rgba(255, 217, 139, 0.6)'
        g.lineWidth = 4
        g.beginPath()
        g.arc(
          gust.x,
          gust.y,
          Math.min(SOLAR_RADIUS, 12 + (phase - SOLAR_BLAST) * 8),
          0,
          Math.PI * 2,
        )
        g.stroke()
      }
    }
    const aim = this.airAim
    const cx = this.hero.x
    const cy = this.hero.y + TALL / 2
    g.strokeStyle = 'rgba(194, 228, 255, 0.72)'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(cx + aim.x * 12, cy + aim.y * 12)
    g.lineTo(cx + aim.x * 25, cy + aim.y * 25)
    g.stroke()
    if (!this.airPlume) return
    g.save()
    g.translate(cx - aim.x * 10, cy - aim.y * 10)
    g.rotate(Math.atan2(-aim.y, -aim.x))
    g.fillStyle = 'rgba(153, 228, 255, 0.85)'
    g.beginPath()
    g.moveTo(0, -5)
    g.lineTo(26 + this.airPlume * 2, 0)
    g.lineTo(0, 5)
    g.closePath()
    g.fill()
    g.fillStyle = 'rgba(250, 255, 255, 0.9)'
    g.fillRect(8, -1, 10, 2)
    g.restore()
  }

  private renderStage(g: CanvasRenderingContext2D) {
    const max = Math.max(1, this.stage.cols * TILE - W)
    const painted = !this.customLevel && !this.endless && !this.highContrast
    const quartz = painted ? quartzKeepArt(this.stage.code) : null
    const geode = painted ? geodeFilterArt(this.stage.code) : null
    const filterBed =
      Math.abs((this.camera + W / 2) / TILE - GEODE_FILTER.checkpoint) < 30
    const strongman = painted
      ? strongmanBackdrops(this.stage.code, (this.camera + W / 2) / TILE)
      : null
    this.plate(
      g,
      this.customLevel ||
        optionalCourse(this.stage.code) ||
        this.cottageRun ||
        this.honeyRun ||
        this.kiteRun
        ? `${this.world}-1`
        : this.stage.code,
      this.camera / max,
      !this.customLevel && !this.endless && !this.highContrast
        ? (strongman?.base ??
            quartz?.halls ??
            (geode && (filterBed ? geode.bed : geode.backdrop)) ??
            longDropArt(this.stage.code)?.shaft ??
            laundryBackdropArt(this.stage.code, !!this.activePipeRoom) ??
            pagodaArt(this.stage.code)?.tiers ??
            pumpArchivesArt(this.stage.code)?.stacks ??
            windfallBackdropArt(this.stage.code) ??
            ropewayBackdropArt(this.stage.code) ??
            gondolaBackdropArt(this.stage.code) ??
            rodRunBackdropArt(this.stage.code) ??
            airshipBackdropArt(this.stage.code) ??
            innBackdropArt(this.stage.code) ??
            lamplightBackdropArt(this.stage.code) ??
            lighthouseInteriorArt(this.stage.code) ??
            calliopeBackdropArt(this.stage.code) ??
            clocktopBackdropArt(this.stage.code) ??
            clockSpireBackdropArt(
              this.stage.code,
              (this.camera + W / 2) / TILE,
              this.locked && !!this.boss,
            ) ??
            curatorsGalleryArt(this.stage.code)?.halls ??
            teahouseArt(this.stage.code)?.halls ??
            bluebellInteriorArt(this.stage.code) ??
            windmillBackdropArt(this.stage.code) ??
            (chapelCourse(this.stage.code)
              ? plumberStageArt(this.stage.code)
              : null))
        : null,
      // Exclude the painted walkway: only solid terrain should span a pit.
      quartz
        ? { top: 0, bottom: 0.76 }
        : geode
          ? { top: 0, bottom: filterBed ? 0.49 : 0.7 }
          : innBackdropBand(this.stage.code),
    )
    // The next act's backdrop fades in over the act boundary; Thunder
    // Station's storm sky over the splice into the station extension, and
    // Silica Steps' crystal cavern and Glowpipe Caverns' glowpipe cavern
    // over their inserts only.
    const fadeCol = (this.camera + W / 2) / TILE
    const fade =
      strongman?.over && strongman.alpha > 0
        ? strongman
        : painted
          ? (thunderSkyFade(this.stage.code, fadeCol) ??
            silicaCaveFade(this.stage.code, fadeCol) ??
            glowpipeCavernFade(this.stage.code, fadeCol) ??
            echoAqueductFade(this.stage.code, fadeCol) ??
            neonRooftopsFade(this.stage.code, fadeCol) ??
            chimneyRooftopsFade(this.stage.code, fadeCol) ??
            skySiphonInteriorFade(this.stage.code, fadeCol) ??
            curatorsStudioFade(this.stage.code, fadeCol) ??
            spillwayInteriorFade(this.stage.code) ??
            valveheartFade(
              this.stage.code,
              fadeCol,
              !!this.activePipeRoom && this.hero.x > TEO_CELL.left * TILE,
            ) ??
            orchardBackdropFade(this.stage.code) ??
            upperSkyBackdropFade(this.stage.code) ??
            bazaarLanternFade(this.stage.code, fadeCol) ??
            reservoirDamFade(this.stage.code, fadeCol) ??
            teahouseGardenFade(this.stage.code, fadeCol))
          : null
    if (fade?.over && fade.alpha > 0) {
      const next = stagePlate(fade.over)
      if (next) {
        const cover =
          Math.max(W / next.naturalWidth, H / next.naturalHeight) * 1.18
        const pw = next.naturalWidth * cover
        const ph = next.naturalHeight * cover
        g.save()
        g.globalAlpha *= fade.alpha
        g.drawImage(next, -(this.camera / max) * (pw - W), H - ph, pw, ph)
        g.restore()
      }
    }
    const skyPath =
      !this.customLevel && !this.endless && !this.highContrast
        ? bluebellSkyArt(this.stage.code)
        : null
    if (skyPath)
      drawBluebellFarSky(g, stagePlate(skyPath), this.camera / max, W, H)
    if (this.stage.space) this.renderSpaceBackdrop(g)
    if (this.downstream && !this.highContrast)
      drawDownstreamWash(g, downstreamWash(this.world), W, H)
    const wash = g.createLinearGradient(0, 0, 0, H)
    wash.addColorStop(0, 'rgba(214, 247, 236, 0.08)')
    wash.addColorStop(1, 'rgba(255, 236, 214, 0.22)')
    g.fillStyle = wash
    g.fillRect(0, 0, W, H)
    const night = painted ? lanternCometArt(this.stage.code) : null
    if (this.cometScroll && !(night && stagePlate(night.backdrop)))
      drawCometNight(g, W, H, this.camera, this.tick)
    if (this.highContrast) {
      g.fillStyle = 'rgba(0, 0, 0, 0.65)'
      g.fillRect(0, 0, W, H)
    }
    g.save()
    g.translate(-Math.round(this.camera), -Math.round(this.cameraY))
    if (this.stage.code === HEADWATER_NODE_ID) this.renderHeadwaterFalls(g)
    if (this.cottageRun) this.renderCottagePipes(g)
    if (this.cottageRun && this.cottageKeeper) this.renderCottageKeeper(g)
    if (this.honeyRun) {
      this.renderHoneyCottage(g)
      if (this.honeyKeeper) this.renderHoneyKeeper(g)
    }
    if (this.kiteRun) {
      this.renderKiteLoft(g)
      if (this.kiteHost) this.renderKiteHost(g)
    }
    if (this.stage.code === '2-1' && this.rainBarrel && !this.highContrast)
      drawSprite(
        g,
        PLUMBER_ART.prop('wharves-market-stall'),
        this.rainBarrel.x - 32,
        this.rainBarrel.y,
        64,
      )
    if (this.stage.code === '2-kelp' && !this.highContrast) {
      // The air bell's painted interior sits behind its dry pocket.
      const bell = stagePlate(KELPGLASS_ART.airBell)
      if (bell) {
        const { x, y, w, h } = kelpBellInterior()
        g.drawImage(bell, x, y, w, h)
      }
    }
    if (
      this.stage.code === '2-4' &&
      !this.customLevel &&
      !this.endless &&
      !this.highContrast
    ) {
      const cabin = stagePlate(DRYDOCK_ART.roll)
      if (cabin) {
        const { x, y, w, h } = drydockRollInterior()
        g.save()
        if (this.wildwaterActive && this.wildwater?.hullRoll) {
          g.translate(x + w / 2, y + h / 2)
          g.rotate(Math.PI)
          g.translate(-x - w / 2, -y - h / 2)
        }
        g.drawImage(cabin, x, y, w, h)
        g.restore()
      }
    }
    if (
      this.stage.code === COTTONGEAR_CODE &&
      !this.customLevel &&
      !this.endless &&
      !this.highContrast
    ) {
      // Painted backdrops only: the roof, rails, ledge and Gear stay authored.
      for (const [path, slot] of [
        [COTTONGEAR_ART.loop, cottongearLoopBackdrop()],
        [COTTONGEAR_ART.tunnel, cottongearTunnelInterior()],
      ] as const) {
        const plate = stagePlate(path)
        if (!plate) continue
        const { sx, sy, sw, sh } = coverCrop(
          plate.naturalWidth || plate.width,
          plate.naturalHeight || plate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(plate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
      }
    }
    if (this.stage.code === STRONGMAN_CODE && painted) {
      // Painted backdrops only: crates, deck, hatch and roof stay authored.
      const bigTop = stagePlate(STRONGMAN_ART.bigTop)
      if (bigTop) {
        const slot = strongmanBigTopBackdrop()
        const { sx, sy, sw, sh } = coverCrop(
          bigTop.naturalWidth || bigTop.width,
          bigTop.naturalHeight || bigTop.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(bigTop, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
      }
      const hall = stagePlate(STRONGMAN_ART.funhouse)
      if (hall) {
        for (const panel of strongmanFunhousePanels()) {
          const { sx, sy, sw, sh } = coverCrop(
            hall.naturalWidth || hall.width,
            hall.naturalHeight || hall.height,
            panel.w,
            panel.h,
          )
          if (sw <= 0 || sh <= 0) continue
          g.save()
          if (panel.flip) {
            g.translate(panel.x * 2 + panel.w, 0)
            g.scale(-1, 1)
          }
          g.drawImage(hall, sx, sy, sw, sh, panel.x, panel.y, panel.w, panel.h)
          g.restore()
        }
      }
      const tent = keyedSprite(STRONGMAN_ART.tent)
      if (tent) {
        const { x, y, w, h } = strongmanTentCanopy(tent.height / tent.width)
        g.drawImage(tent.canvas, x, y, w, h)
      }
    }
    const mirrorArt = painted ? mirrorHallArt(this.stage.code) : null
    if (mirrorArt) {
      // Painted backdrops only: ledges, doors, mirrors and walls stay authored.
      for (const [path, slot] of [
        [mirrorArt.chamber, mirrorHallBackdrop()],
        [mirrorArt.gallery, mirrorGalleryBackdrop()],
      ] as const) {
        const plate = stagePlate(path)
        if (!plate) continue
        const { sx, sy, sw, sh } = coverCrop(
          plate.naturalWidth || plate.width,
          plate.naturalHeight || plate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(plate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
      }
    }
    const innTower = painted ? innArt(this.stage.code)?.tower : null
    const towerPlate = innTower ? stagePlate(innTower) : null
    if (towerPlate) {
      // The painted tower room; its ledges, ladder and heart stay authored.
      const slot = innTowerBackdrop()
      const { sx, sy, sw, sh } = coverCrop(
        towerPlate.naturalWidth || towerPlate.width,
        towerPlate.naturalHeight || towerPlate.height,
        slot.w,
        slot.h,
      )
      if (sw > 0 && sh > 0)
        g.drawImage(towerPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
    }
    const windmillPlates = painted ? windmillArt(this.stage.code) : null
    if (windmillPlates) {
      // Painted rooms and tower only: walls, wheels, hub and decks stay authored.
      const plate = stagePlate(windmillPlates.gearRoom)
      if (plate)
        for (const slot of windmillRoomBackdrops()) {
          const { sx, sy, sw, sh } = coverCrop(
            plate.naturalWidth || plate.width,
            plate.naturalHeight || plate.height,
            slot.w,
            slot.h,
          )
          if (sw > 0 && sh > 0)
            g.drawImage(plate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
        }
      const tower = keyedSprite(windmillPlates.tower)
      if (tower) {
        const { x, y, w, h } = windmillTowerSprite(tower.height / tower.width)
        g.drawImage(tower.canvas, x, y, w, h)
      }
    }
    const riggingPlates = painted ? riggingArt(this.stage.code) : null
    if (riggingPlates) {
      // Painted backdrops only: tiers, pole ledges and doors stay authored.
      for (const [path, slot, shade] of [
        [riggingPlates.tent, riggingTentBackdrop(), 0],
        [riggingPlates.pole, riggingPoleBackdrop(), 0.35],
      ] as const) {
        const plate = stagePlate(path)
        if (!plate) continue
        const { sx, sy, sw, sh } = coverCrop(
          plate.naturalWidth || plate.width,
          plate.naturalHeight || plate.height,
          slot.w,
          slot.h,
        )
        if (sw <= 0 || sh <= 0) continue
        g.drawImage(plate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
        if (shade > 0) {
          // The pole's busy staves sit back so its ledges read on top.
          g.fillStyle = `rgba(28, 12, 30, ${shade})`
          g.fillRect(slot.x, slot.y, slot.w, slot.h)
        }
      }
    }
    const airshipHold = painted ? airshipArt(this.stage.code)?.hold : null
    const holdPlate = airshipHold ? stagePlate(airshipHold) : null
    if (holdPlate) {
      // The painted hold sits inside its walls; crate stacks stay authored.
      const slot = airshipHoldBackdrop()
      const { sx, sy, sw, sh } = coverCrop(
        holdPlate.naturalWidth || holdPlate.width,
        holdPlate.naturalHeight || holdPlate.height,
        slot.w,
        slot.h,
      )
      if (sw > 0 && sh > 0)
        g.drawImage(holdPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
    }
    const thunderPlates = painted ? thunderArt(this.stage.code) : null
    if (thunderPlates) {
      // The painted signal house room between its walls; walls, roof, step
      // and checkpoint stay authored.
      const housePlate = stagePlate(thunderPlates.house)
      if (housePlate) {
        const slot = thunderHouseBackdrop()
        const { sx, sy, sw, sh } = thunderHouseCrop(
          housePlate.naturalWidth || housePlate.width,
          housePlate.naturalHeight || housePlate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(
            housePlate,
            sx,
            sy,
            sw,
            sh,
            slot.x,
            slot.y,
            slot.w,
            slot.h,
          )
      }
      // The storm mast behind the authored ladder; its foot hides in the roof.
      const mast = keyedSprite(thunderPlates.mast)
      if (mast) {
        const slot = thunderMastSprite(mast.width / mast.height)
        g.drawImage(mast.canvas, slot.x, slot.y, slot.w, slot.h)
      }
    }
    const ropewayPlates = painted ? ropewayArt(this.stage.code) : null
    if (ropewayPlates) {
      // Painted rooms and booth only: walls, ledges, doors and deck stay authored.
      const plate = stagePlate(ropewayPlates.interior)
      if (plate)
        for (const slot of ropewayRoomBackdrops()) {
          const { sx, sy, sw, sh } = coverCrop(
            plate.naturalWidth || plate.width,
            plate.naturalHeight || plate.height,
            slot.w,
            slot.h,
          )
          if (sw > 0 && sh > 0)
            g.drawImage(plate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
        }
      const booth = keyedSprite(ropewayPlates.station)
      if (booth) {
        const { x, y, w, h } = ropewayStationBooth(booth.height / booth.width)
        g.drawImage(booth.canvas, x, y, w, h)
      }
    }
    // Gondola Keep's painted winch room inside its walls, under its ceiling;
    // the drum, well, gondola and doors stay authored.
    const winch = painted ? gondolaArt(this.stage.code)?.winch : null
    const winchPlate = winch ? stagePlate(winch) : null
    if (winchPlate) {
      const slot = gondolaWinchBackdrop()
      const { sx, sy, sw, sh } = gondolaWinchCrop(
        winchPlate.naturalWidth || winchPlate.width,
        winchPlate.naturalHeight || winchPlate.height,
        slot.w,
        slot.h,
      )
      if (sw > 0 && sh > 0)
        g.drawImage(winchPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
    }
    const rodPlates = painted ? rodRunArt(this.stage.code) : null
    if (rodPlates) {
      // The painted coil room inside its walls, cut from the render's framed
      // band; rods, coins and the exit stay authored.
      const coilPlate = stagePlate(rodPlates.coil)
      if (coilPlate) {
        const slot = rodRunCoilBackdrop()
        const { sx, sy, sw, sh } = rodRunCoilCrop(
          coilPlate.naturalWidth || coilPlate.width,
          coilPlate.naturalHeight || coilPlate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(coilPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
      }
      // The transformer that names the landing, west of its checkpoint.
      const transformer = this.rodRunSprite('transformer')
      if (transformer) {
        const box = rodRunTransformerSprite(
          transformer.width / transformer.height,
        )
        g.drawImage(transformer.canvas, box.x, box.y, box.w, box.h)
      }
    }
    const silicaPlates = painted ? silicaArt(this.stage.code) : null
    if (silicaPlates) {
      // The painted drip cave under the arch deck, cut from the render's
      // framed band; drips, coins, the heart and the exit stay authored.
      const dripPlate = stagePlate(silicaPlates.drip)
      if (dripPlate) {
        const slot = silicaDripBackdrop()
        const { sx, sy, sw, sh } = silicaDripCrop(
          dripPlate.naturalWidth || dripPlate.width,
          dripPlate.naturalHeight || dripPlate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(dripPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
      }
      // The quartz arch that names the mid checkpoint, over its flag.
      const arch = this.silicaSprite('arch')
      if (arch) {
        const box = silicaArchSprite(arch.width / arch.height)
        g.drawImage(arch.canvas, box.x, box.y, box.w, box.h)
      }
    }
    const glowPlates = painted ? glowpipeArt(this.stage.code) : null
    const lampPlate = glowPlates ? stagePlate(glowPlates.lamp) : null
    if (lampPlate) {
      // The miners' lamp room's painted interior; the lower mine reuses it,
      // cropped to its floor and dimmed. Lamps, the shelf, the glowstone,
      // the checkpoint, carts and the pipe doors stay authored.
      const iw = lampPlate.naturalWidth || lampPlate.width
      const ih = lampPlate.naturalHeight || lampPlate.height
      for (const [slot, focus, shade] of [
        [glowpipeLampBackdrop(), GLOWPIPE_LAMP_FOCUS, 0],
        [glowpipeMineBackdrop(), GLOWPIPE_MINE_FOCUS, GLOWPIPE_MINE_SHADE],
      ] as const) {
        const { sx, sy, sw, sh } = glowpipeLampCrop(
          iw,
          ih,
          slot.w,
          slot.h,
          focus,
        )
        if (sw <= 0 || sh <= 0) continue
        g.drawImage(lampPlate, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
        if (shade > 0) {
          g.fillStyle = `rgba(8, 6, 18, ${shade})`
          g.fillRect(slot.x, slot.y, slot.w, slot.h)
        }
      }
    }
    if (quartz) {
      const slot = quartzCuttingBackdrop()
      if (slot.x < this.camera + W && slot.x + slot.w > this.camera) {
        const room = stagePlate(quartz.cuttingRoom)
        if (room) {
          const { sx, sy, sw, sh } = coverCrop(
            room.naturalWidth,
            room.naturalHeight,
            slot.w,
            slot.h,
          )
          if (sw > 0 && sh > 0) {
            g.drawImage(room, sx, sy, sw, sh, slot.x, slot.y, slot.w, slot.h)
            g.fillStyle = 'rgba(23, 13, 50, 0.28)'
            g.fillRect(slot.x, slot.y, slot.w, slot.h)
          }
        }
      }
    }
    if (geode) {
      const alcove = stagePlate(geode.alcove)
      if (alcove) {
        const { x, y, w, h } = geodeFilterAlcoveSlot()
        g.drawImage(
          alcove,
          0,
          alcove.naturalHeight * 0.33,
          alcove.naturalWidth,
          alcove.naturalHeight * 0.45,
          x,
          y,
          w,
          h,
        )
      }
    }
    const dropArt = painted ? longDropArt(this.stage.code) : null
    if (dropArt) {
      const slot = longDropArtSlots()
      const cave = stagePlate(dropArt.cave)
      if (cave) {
        const { x, y, w, h } = slot.cave
        const { sx, sy, sw, sh } = coverCrop(
          cave.naturalWidth,
          cave.naturalHeight,
          w,
          h,
        )
        if (sw > 0 && sh > 0) g.drawImage(cave, sx, sy, sw, sh, x, y, w, h)
      }
      drawSprite(g, dropArt.vent, slot.vent.x, slot.vent.y, 24)
    }
    const pagoda = painted ? pagodaArt(this.stage.code) : null
    if (pagoda) {
      // The loft's painted chamber sits strictly inside the authored room.
      const loft = PAGODA_BELL_LOFT
      const x = loft.from * TILE
      const y = (loft.roof + 1) * TILE
      const w = (loft.to - loft.from + 1) * TILE
      const h = (loft.floor - loft.roof - 1) * TILE
      if (x < this.camera + W && x + w > this.camera) {
        const room = stagePlate(pagoda.loft)
        if (room) {
          const { sx, sy, sw, sh } = coverCrop(
            room.naturalWidth,
            room.naturalHeight,
            w,
            h,
          )
          if (sw > 0 && sh > 0) g.drawImage(room, sx, sy, sw, sh, x, y, w, h)
        }
      }
    }
    const neonArt = painted ? neonTilesArt(this.stage.code) : null
    if (neonArt) {
      // Neon Tiles: the attic laundries behind the Sub chamber, lantern
      // strings high over the signs, and the awning and water tank behind
      // their authored one-way ledges. Signs, blink and bands stay code-drawn.
      const slot = neonTilesArtSlots()
      const attic = stagePlate(neonArt.attic)
      if (attic) {
        const { x, y, w, h } = slot.attic
        const { sx, sy, sw, sh } = coverCrop(
          attic.naturalWidth,
          attic.naturalHeight,
          w,
          h,
        )
        if (sw > 0 && sh > 0) g.drawImage(attic, sx, sy, sw, sh, x, y, w, h)
      }
      const lanterns = keyedSprite(neonArt.lanterns)
      if (lanterns)
        for (const { x, y, w, h } of slot.lanterns)
          g.drawImage(lanterns.canvas, x, y, w, h)
      drawSprite(g, neonArt.awning, slot.awning.x, slot.awning.y, slot.awning.h)
      drawSprite(g, neonArt.tank, slot.tank.x, slot.tank.y, slot.tank.h)
    }
    const chimneyArt = painted ? chimneyChaseArt(this.stage.code) : null
    const teaArt = painted ? teahouseArt(this.stage.code) : null
    if (chimneyArt) {
      // Chimney Lantern Chase: the painted belfry stands on the bell roof
      // behind the respite flag. The bell pause stays code-owned.
      const slot = chimneyBellSlot()
      drawSprite(g, chimneyArt.bell, slot.x, slot.y, slot.h)
    }
    const siphonArt = painted ? skySiphonArt(this.stage.code) : null
    if (siphonArt) {
      // Sky Siphon: the halfway valve beside its flag and brass portholes
      // round the ceiling window and the Stalls hatch; collision stays tiles.
      const valve = skySiphonValveSlot()
      drawSprite(g, siphonArt.valve, valve.x, valve.y, valve.h)
      for (const ring of skySiphonWindowSlots())
        drawSprite(g, siphonArt.window, ring.x, ring.y, ring.h)
    }
    const galleryArt = painted ? curatorsGalleryArt(this.stage.code) : null
    if (galleryArt) {
      // Curator's Gallery: exhibit plinths flank the sculpture hall's
      // pennant, behind play; the hops and pumpbug cages stay tiles.
      for (const slot of curatorsPlinthSlots())
        drawSprite(g, galleryArt.plinth, slot.x, slot.y, slot.h, {
          alpha: 0.8,
        })
    }
    const bastionArt = painted ? spillwayBastionArt(this.stage.code) : null
    if (bastionArt) {
      // Spillway Bastion: the gatehouse arch over the Mid pennant.
      const arch = spillwayGatehouseSlot()
      drawSprite(g, bastionArt.gatehouse, arch.x, arch.y, arch.h)
    }
    const cloudArt = painted ? orchardUpdraftArt(this.stage.code) : null
    const cloud = cloudArt ? keyedSprite(cloudArt.cloud) : null
    if (cloud) {
      // Orchard Updraft: painted cloud caps on the lowest cloud's slab and
      // the moon field's pillar; their grass spans the authored tiles.
      for (const slot of orchardCloudSlots())
        g.drawImage(cloud.canvas, slot.x, slot.y, slot.w, slot.h)
    }
    const echoPlates = painted ? echoSluiceArt(this.stage.code) : null
    const floodedPlate = echoPlates ? stagePlate(echoPlates.gallery) : null
    if (floodedPlate) {
      // The flooded gallery's painted interior; its water, pillars, heart,
      // tokens and exit pipe stay authored and draw over it.
      const slot = echoGalleryBackdrop()
      const { sx, sy, sw, sh } = echoGalleryCrop(
        floodedPlate.naturalWidth || floodedPlate.width,
        floodedPlate.naturalHeight || floodedPlate.height,
      )
      if (sw > 0 && sh > 0)
        g.drawImage(
          floodedPlate,
          sx,
          sy,
          sw,
          sh,
          slot.x,
          slot.y,
          slot.w,
          slot.h,
        )
    }
    const humPlates = painted ? hallOfHumsArt(this.stage.code) : null
    if (humPlates) this.renderHallOfHumsBackdrops(g, humPlates)
    const bellows = painted ? calliopeArt(this.stage.code)?.bellows : null
    const bellowsPlate = bellows ? stagePlate(bellows) : null
    if (bellowsPlate)
      // Both pipe rooms get the bellows room; vents and ledges stay authored.
      for (const slot of calliopeRoomBackdrops()) {
        const { sx, sy, sw, sh } = coverCrop(
          bellowsPlate.naturalWidth || bellowsPlate.width,
          bellowsPlate.naturalHeight || bellowsPlate.height,
          slot.w,
          slot.h,
        )
        if (sw > 0 && sh > 0)
          g.drawImage(
            bellowsPlate,
            sx,
            sy,
            sw,
            sh,
            slot.x,
            slot.y,
            slot.w,
            slot.h,
          )
      }
    const gallery = painted ? clocktopArt(this.stage.code)?.gallery : null
    const galleryPlate = gallery ? stagePlate(gallery) : null
    if (galleryPlate) {
      // Every gallery bay gets the painted gallery, cut from its letterboxed
      // band; floors, ledges and belts stay authored.
      const nw = galleryPlate.naturalWidth || galleryPlate.width
      const nh = galleryPlate.naturalHeight || galleryPlate.height
      const top = nh * CLOCKTOP_GALLERY_BAND.top
      const band =
        nh * (CLOCKTOP_GALLERY_BAND.bottom - CLOCKTOP_GALLERY_BAND.top)
      for (const slot of clocktopGalleryBackdrops(this.stage.rows)) {
        if (slot.x > this.camera + W || slot.x + slot.w < this.camera) continue
        const { sx, sy, sw, sh } = coverCrop(nw, band, slot.w, slot.h)
        if (sw <= 0 || sh <= 0) continue
        g.save()
        g.translate(slot.flip ? slot.x + slot.w : slot.x, slot.y)
        if (slot.flip) g.scale(-1, 1)
        g.drawImage(galleryPlate, sx, top + sy, sw, sh, 0, 0, slot.w, slot.h)
        g.restore()
      }
    }
    const turn = this.greenhouseTurn
    const spin = turn?.spin ?? this.wildwater?.spin
    if (turn && spin) {
      // Greenhouse Spin: the room's quarter turn plays out around its middle.
      const cx = (spin.left + spin.size / 2) * TILE
      const cy = (spin.top + spin.size / 2) * TILE
      g.translate(cx, cy)
      g.rotate(-turn.dir * (turn.ticks / GREENHOUSE_TURN_TICKS) * (Math.PI / 2))
      g.translate(-cx, -cy)
    }
    this.renderSortingYard(g)
    this.renderSilicaPools(g)
    this.renderTiles(g)
    if (chimneyArt) {
      // The painted flue facade dresses the flue's brick walls and cap; its
      // keyed-open centre leaves the soot ledges and Gear in view.
      const flue = keyedSprite(chimneyArt.flue)
      const { x, y, w, h } = chimneyFlueSlot()
      if (flue) g.drawImage(flue.canvas, x, y, w, h)
    }
    if (teaArt) {
      // The painted shadow cabinet stands behind the hidden Gear, drawn
      // before the pickups so the Gear stays in view inside its recess.
      const slot = teahouseCabinetSlot()
      drawSprite(g, teaArt.cabinet, slot.x, slot.y, slot.h)
    }
    if (dropArt) {
      const ledge = keyedSprite(dropArt.ledge)
      const { x, y, w, h } = longDropArtSlots().ledge
      if (ledge) g.drawImage(ledge.canvas, x, y, w, h)
    }
    this.renderSilicaCrystals(g)
    this.renderRodRunGirders(g)
    this.renderWindmillCloud(g)
    this.renderLamplightGantries(g)
    this.renderRootcellar(g)
    this.renderGlowpipes(g)
    this.renderEcho(g)
    if (this.highContrast) this.renderContrastEdges(g)
    if (this.weightless) this.renderSpaceFeatures(g)
    this.renderPumpReadingRoom(g)
    this.renderPumpExhibits(g)
    this.renderPumpRouteBooths(g)
    this.renderPumpFinalBooths(g)
    this.renderBazaarProps(g)
    this.renderReservoirProps(g)
    this.renderThings(g)
    if (this.stage.code === '7-3') this.renderBazaarRoads(g)
    this.renderPresses(g)
    this.renderWildwater(g)
    this.renderCurrent(g)
    this.renderHushDoors(g)
    this.renderMirrorHall(g)
    this.renderWinterHazards(g)
    this.renderMiteRain(g)
    this.renderSootTide(g)
    this.renderLaundryLines(g)
    this.renderLaundryDragon(g)
    this.renderFoes(g)
    if (this.rainBarrel) this.drawRainBarrel(g, this.rainBarrel)
    if (this.waterspout) this.renderWaterspout(g, this.waterspout)
    if (this.gurgleWaiting) {
      const { x, y } = this.gurgleWaiting
      if (!drawSprite(g, PLUMBER_ART.cast('gurgle-idle'), x, y, 23))
        this.text(g, 'GURGLE', x, y - 4, 9, '#8bdfff')
      if (Math.floor(this.tick / 40) % 2 === 0)
        this.text(g, 'z', x + 9, y - 22, 9, '#8bdfff')
    }
    const gurgle = this.gurgle
    if (gurgle) {
      const x = this.mounted ? this.hero.x : gurgle.x
      const inBarrel =
        gurgle.state === 'parked' && this.rainBarrel?.hatched === false
      const feet = this.mounted
        ? this.hero.y + TALL
        : gurgle.y - (inBarrel ? 14 : 0)
      const pose = gurgle.state === 'puddle' ? 'puddle' : 'idle'
      if (
        !drawSprite(g, PLUMBER_ART.cast(`gurgle-${pose}`), x, feet, 23, {
          flipX: this.facing < 0,
        })
      )
        this.text(
          g,
          pose === 'puddle' ? 'GURGLE · RECOVER' : 'GURGLE',
          x,
          feet - 4,
          9,
          '#8bdfff',
        )
    }
    if (this.bulwarkShaft && !this.bulwarkShaft.done) {
      this.text(
        g,
        'UP · ESCAPE THE FLOOD',
        (BULWARK.shaft.ladder + 0.5) * TILE,
        BULWARK.shaft.top * TILE - 12,
        10,
        '#99f5ff',
      )
    }
    this.renderZiplines(g)
    if (this.stage.code === SPILLWAY_BASTION_NODE_ID) this.renderBastion(g)
    if (this.spigotDef) this.renderHeart(g)
    if (this.boss) this.renderBoss(g)
    this.renderSpecial(g, false)
    const blink = this.immune && Math.floor(this.tick / 5) % 2
    if (this.charged) {
      g.strokeStyle = `rgba(150, 220, 255, ${0.5 + 0.3 * Math.sin(this.tick * 0.5)})`
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(this.hero.x, this.hero.y + TALL / 2, 14, 0, Math.PI * 2)
      g.stroke()
    }
    if (this.upsideParlour || this.ceilingWalking) {
      const center = this.hero.y + TALL / 2
      g.save()
      g.translate(0, center * 2)
      g.scale(1, -1)
      this.drawHeroSprite(g, this.hero.x, this.hero.y + TALL, null)
      g.restore()
    } else if (this.ducking && this.mode === 'play' && !blink) {
      const feet = this.hero.y + TALL + 1
      g.save()
      g.translate(this.hero.x, feet)
      g.scale(1.1, (TALL - DUCK) / TALL)
      g.translate(-this.hero.x, -feet)
      this.drawHeroSprite(g, this.hero.x, feet, null)
      g.restore()
    } else if (!blink || this.mode === 'dying')
      this.drawHeroSprite(
        g,
        this.hero.x,
        this.hero.y + TALL + 1 - (this.mounted ? 8 : 0),
        this.mode === 'dying'
          ? 'dazed'
          : this.mode === 'clear'
            ? 'cheer'
            : null,
      )
    if (this.honeyRun) this.renderHoneyJar(g)
    if (this.kiteRun) this.renderKite(g)
    this.renderSpecial(g, true)
    g.restore()
    if (this.stage.snow) {
      g.fillStyle = 'rgba(209, 237, 250, 0.12)'
      g.fillRect(0, 0, W, H)
      g.fillStyle = 'rgba(245, 251, 255, 0.88)'
      for (let i = 0; i < 48; i++) {
        const x =
          ((i * 127 + this.tick * (0.35 + (i % 3) * 0.2)) % (W + 24)) - 12
        const y =
          ((i * 83 + this.tick * (0.65 + (i % 5) * 0.16)) % (H + 18)) - 9
        g.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2)
      }
    }
    if (this.storm && !this.inDarkZone()) this.renderRain(g)
    if (this.darknessActive) this.renderDark(g)
    this.renderPitchBlack(g)
    this.renderFireflies(g)
    this.renderRoomMask(g)
    this.renderScrollHazard(g)
    this.renderHud(g)
    if (this.reservoirTicks >= 0 && this.reservoir) {
      const opened = this.valves.filter((valve) => valve.open).length
      this.text(
        g,
        `RESERVOIR RISING · GATES ${opened}/3`,
        W / 2,
        H - 12,
        12,
        '#b6f1ff',
      )
    }
    const tide = this.tideLeft()
    if (tide !== null && this.tideLocks) {
      const open = this.tideLocks.locks.filter((lock) => lock.open).length
      this.text(
        g,
        `TIDE ${Math.ceil(tide / 60)}s · LOCKS ${open}/${this.tideLocks.locks.length}`,
        W / 2,
        H - 12,
        12,
        tide <= 300 && this.tick % 20 < 10 ? '#ffb3a8' : '#b6f1ff',
      )
    }
    if (this.weightless) {
      g.fillStyle = 'rgba(7, 14, 33, 0.84)'
      g.fillRect(8, H - 29, 265, 21)
      g.fillStyle = '#c7edff'
      g.font = 'bold 11px system-ui'
      g.textAlign = 'left'
      g.fillText('◁ △ ▷ ▽ AIM · C AIR · A BRAKE · ◉ REFILL', 15, H - 15)
      if (this.valves.length) {
        const opened = this.valves.filter((valve) => valve.open).length
        const allOpen = opened === this.valves.length
        g.fillStyle = 'rgba(7, 14, 33, 0.88)'
        g.fillRect(282, H - 29, 188, 21)
        g.fillStyle = allOpen
          ? '#a9ffd0'
          : this.airlockFlash > 0
            ? '#ffeba1'
            : '#c7edff'
        g.font = 'bold 11px system-ui'
        g.textAlign = 'left'
        g.fillText(
          allOpen
            ? 'AIRLOCK RELEASED'
            : 'AIRLOCK  ' +
                opened +
                '/' +
                this.valves.length +
                '  ·  EXHAUST → VALVES',
          290,
          H - 15,
        )
      }
      g.fillStyle = 'rgba(7, 14, 33, 0.88)'
      g.fillRect(W - 139, 10, 129, 43)
      g.fillStyle = '#e4f8ff'
      g.font = 'bold 11px system-ui'
      g.fillText('AIR  ' + Math.ceil(this.airPressure) + '%', W - 131, 26)
      g.fillStyle = '#21334c'
      g.fillRect(W - 131, 32, 113, 11)
      g.fillStyle = this.airDockActive
        ? '#ffe49a'
        : this.airPressure < 25
          ? '#f9aa6c'
          : '#7ce2ed'
      g.fillRect(
        W - 130,
        33,
        (111 * this.airPressure) / AIR_PRESSURE_CAPACITY,
        9,
      )
    }
  }

  /**
   * The Bellows Glider's pressure gauge beside the power badge: a brass tube
   * that fills with air, blue and marked WET while mite rain soaks the canvas,
   * and crossed out while a paper kite tangles the fins.
   */
  private renderBellowsGauge(g: CanvasRenderingContext2D) {
    const x = 405
    const top = 3
    const tall = 34
    g.fillStyle = 'rgba(28, 63, 82, 0.78)'
    g.fillRect(x - 1, top - 1, 8, tall + 2)
    g.strokeStyle = '#d9a95b'
    g.lineWidth = 1
    g.strokeRect(x - 0.5, top - 0.5, 7, tall + 1)
    const fill = Math.round(tall * this.bellowsPressure)
    g.fillStyle = this.bellowsSoaked
      ? '#5ec8ef'
      : this.bellowsPressure < BELLOWS_PUMP_COST
        ? '#f9aa6c'
        : '#ffe49a'
    g.fillRect(x, top + tall - fill, 6, fill)
    g.fillStyle = 'rgba(28, 63, 82, 0.9)'
    for (let k = 1; k < 3; k++)
      g.fillRect(x, top + tall - Math.round(tall * BELLOWS_PUMP_COST * k), 6, 1)
    if (this.bellowsSoaked)
      this.text(g, 'WET', x + 3, top + tall + 9, 7, '#8bdfff')
    else if (this.bellowsTangled) {
      g.strokeStyle = '#ff9a8a'
      g.beginPath()
      g.moveTo(x - 1, top + 4)
      g.lineTo(x + 7, top + tall - 4)
      g.moveTo(x + 7, top + 4)
      g.lineTo(x - 1, top + tall - 4)
      g.stroke()
    }
  }

  private renderScrollHazard(g: CanvasRenderingContext2D) {
    if (this.scrollRail === null || this.mode !== 'play') return
    if (this.heartFreed) {
      if (this.scrollWarned && this.tick % 20 < 13)
        this.text(g, 'RUN! »', 76, H - 18, 18, '#ffcf82')
      return
    }
    g.fillStyle = this.scrollWarned
      ? 'rgba(167, 38, 40, 0.92)'
      : 'rgba(28, 63, 82, 0.82)'
    const reverse = this.paradeReversing
    g.fillRect(reverse ? W - 12 : 0, 24, 12, H - 24)
    g.fillRect(reverse ? W - 134 : 8, H - 29, 126, 21)
    g.fillStyle = '#fff4d5'
    g.font = 'bold 11px system-ui'
    g.textAlign = reverse ? 'right' : 'left'
    const message = reverse
      ? this.scrollWarned
        ? 'MOVE LEFT! «'
        : 'KEEP PACE «'
      : this.scrollWarned
        ? '» MOVE RIGHT!'
        : '» KEEP PACE'
    g.fillText(message, reverse ? W - 15 : 15, H - 15)
  }

  /** Big Top Rigging prop art, only in the authored campaign stage. */
  private riggingProps() {
    return !this.highContrast && !this.customLevel && !this.endless
      ? riggingArt(this.stage.code)
      : null
  }

  private renderMirrorHall(g: CanvasRenderingContext2D) {
    const hall = this.mirrorHall
    if (!hall) return
    const ticketX = (MIRROR_TICKET_WINDOW.col + 0.5) * TILE
    const ticketY = (MIRROR_TICKET_WINDOW.row + 1) * TILE
    // A wall-mounted window above the pennant: decoration, never collision.
    g.fillStyle = '#273b56'
    g.fillRect(ticketX - 25, ticketY - 65, 50, 30)
    g.fillStyle = '#b1dfef'
    g.fillRect(ticketX - 22, ticketY - 62, 44, 20)
    g.fillStyle = '#ffd883'
    g.fillRect(ticketX - 25, ticketY - 40, 50, 5)
    this.text(g, 'TICKET WINDOW', ticketX, ticketY - 72, 10, '#ffd883')
    const crack = MIRROR_CRACK
    const x = crack.from * TILE
    const y = crack.row * TILE
    const w = (crack.to - crack.from + 1) * TILE
    const art =
      !this.customLevel && !this.endless && !this.highContrast
        ? mirrorHallArt(this.stage.code)
        : null
    if (!this.mirrorCracked) {
      const panel = art ? keyedSprite(art.floor) : null
      if (panel) g.drawImage(panel.canvas, x, y, w, TILE)
      else {
        g.fillStyle = '#8ad7ed'
        g.fillRect(x, y, w, TILE)
      }
      // The fracture stays code-drawn: the painted panel is unbroken glass.
      g.strokeStyle = '#273b56'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x + w / 2, y)
      g.lineTo(x + w / 2 - 5, y + 5)
      g.lineTo(x + w / 2 + 7, y + 10)
      g.lineTo(x + w / 2, y + TILE)
      g.stroke()
      this.text(g, 'BOOTS · JUMP + DOWN', x + w / 2, y - 38, 9)
    } else {
      this.text(g, 'MIRROR SIDE', x + w / 2, y - 38, 9)
    }
    const floor = hall.floor * TILE
    const center = ((hall.from + hall.to + 1) / 2) * TILE
    this.text(g, 'MIRROR TICKET HALL', center, floor - 120, 13)
    this.text(g, 'TURN AT ALTERNATING TICKET MIRRORS', center, floor - 102, 10)
    this.text(
      g,
      this.mirrorTestTurns === 6
        ? 'SIX TURNS · TAKE THE REFLECTED EXIT'
        : `TICKETS ${this.mirrorTestTurns}/6 · TURN ${this.mirrorTestTurns % 2 === 0 ? 'EAST' : 'WEST'}`,
      center,
      floor - 88,
      10,
      '#ffd883',
    )
    for (const col of [hall.from + 4, hall.to - 4]) {
      const x = (col + 0.5) * TILE
      const live = col === this.mirrorExitCol
      if (!art || !drawSprite(g, art.mirror, x, floor, 60)) {
        g.fillStyle = '#b1dfef'
        g.fillRect(x - 15, floor - 56, 30, 56)
        g.fillStyle = '#273b56'
        g.fillRect(x - 12, floor - 53, 24, 50)
        g.fillStyle = '#658aab'
        g.fillRect(x - 9, floor - 50, 4, 42)
      }
      if (live) {
        g.fillStyle = '#ffd883'
        g.fillRect(x - 4, floor - 40, 12, 32)
        g.fillStyle = '#273b56'
        g.fillRect(x - 1, floor - 24, 3, 3)
      }
      this.text(
        g,
        live && this.mirrorTestTurns === 6 ? '↓ REFLECTED EXIT' : 'TURN HERE',
        x,
        floor - 62,
        9,
      )
    }
  }

  private renderHushDoors(g: CanvasRenderingContext2D) {
    const cellar = this.hushCellar
    if (cellar && !this.upsideParlour) {
      const y = HUSH_FLOOR_ROW * TILE
      this.text(g, '↓ CELLAR GRATE', (cellar.entrance + 0.5) * TILE, y - 30, 10)
      this.text(g, '↓ RETURN', (cellar.exit + 0.5) * TILE, y - 30, 10)
      const center = ((cellar.first + cellar.last + 1) / 2) * TILE
      this.text(g, 'THE CELLAR', center, 9 * TILE, 13)
      this.text(
        g,
        'SHADES MOVE WHEN YOU STOP',
        center,
        11 * TILE,
        11,
        '#b6f1ff',
      )
    }
    for (const [index, room] of (this.mazeRooms ?? []).entries()) {
      const width = hushRoomWidth(room)
      const center =
        width > 24
          ? Math.max(
              (room.col + 12) * TILE,
              Math.min((room.col + width - 12) * TILE, this.camera + W / 2),
            )
          : (room.col + width / 2) * TILE
      this.text(g, room.name.toUpperCase(), center, 9 * TILE, 13)
      if (this.lighthouseLens) {
        const side = this.hushDripNow(index)
        const lensX = (room.col + LIGHTHOUSE_LENS_OFFSET + 0.5) * TILE
        const lensY = (HUSH_FLOOR_ROW - 0.5) * TILE
        const doorX = (room.col + hushDoorOffset(room, side) + 0.5) * TILE
        g.fillStyle = 'rgba(255, 226, 137, 0.22)'
        g.beginPath()
        g.moveTo(lensX, lensY)
        g.lineTo(doorX, lensY - 54)
        g.lineTo(doorX, lensY + 8)
        g.closePath()
        g.fill()
        const paintedLens =
          !this.highContrast &&
          drawSprite(g, LIGHTHOUSE_ART.lens, lensX, lensY + 8, 24)
        g.fillStyle = '#ffe289'
        g.beginPath()
        g.arc(lensX, lensY, paintedLens ? 3 : 6, 0, Math.PI * 2)
        g.fill()
        this.text(g, 'X: STORM THE LENS', center, 11 * TILE, 11, '#ffe289')
        if (this.lighthouseStair?.room === index) {
          const remaining = Math.max(0, this.lensStairUntil - this.tick)
          this.text(
            g,
            remaining
              ? `LIGHT STEPS · ${(remaining / 60).toFixed(1)}s`
              : 'LIGHT STEPS · STORM THE LENS',
            center,
            13 * TILE,
            10,
            '#ffe289',
          )
        }
        const hatch = this.lighthouseHatch
        if (hatch && hatch.room === index) {
          const turns =
            index === this.hushRoom ? Math.min(this.lensTurns, hatch.turns) : 0
          this.text(
            g,
            this.lighthouseHatchOpen
              ? '↑ HATCH OPEN'
              : `HATCH ${turns}/${hatch.turns}`,
            (hatch.col + 0.5) * TILE,
            (hatch.row + 2) * TILE,
            10,
            '#ffe289',
          )
        }
      } else if (this.stage.code === TEAHOUSE_NODE_ID) {
        this.renderTeaScreen(g, index, center)
      } else if (this.humHall) {
        this.renderHumCue(g, index, center)
      } else if (this.innWindows.length) {
        this.renderInnCue(g, index, center)
      } else if (this.fermentDoors) {
        this.renderCiderCue(g, index, center)
      } else if (this.galleryWorlds) {
        this.renderGalleryCue(g, index, center)
      } else
        this.text(
          g,
          this.hushDripNow(index) === 'left'
            ? '← RISING DRIPS'
            : 'RISING DRIPS →',
          center,
          11 * TILE,
          12,
          '#b6f1ff',
        )
      for (const flip of room.flips ?? []) {
        const crossed = index === this.hushRoom && this.hushCrossed.has(flip)
        const x = (room.col + flip) * TILE
        g.fillStyle = crossed ? 'rgba(28,74,104,0.2)' : 'rgba(28,74,104,0.6)'
        for (
          let y = (HUSH_CEILING_ROW + 1) * TILE;
          y < HUSH_FLOOR_ROW * TILE;
          y += 12
        )
          g.fillRect(x - 1, y, 2, 6)
        this.text(g, '⇄', x, 13 * TILE, 12, '#b6f1ff')
      }
      for (const side of ['left', 'right'] as const) {
        const x = (room.col + hushDoorOffset(room, side)) * TILE + TILE / 2
        const ceiling = this.upsideParlour
        const y = this.hushDoorRow(index, side) * TILE
        if (ceiling) {
          g.save()
          g.translate(0, y * 2)
          g.scale(1, -1)
        }
        if (this.humHall)
          this.drawHumDoorProp(g, x, y, this.humDoorNote(index, side))
        else if (this.galleryWorlds)
          this.drawGalleryPainting(g, x, y, index, side)
        else drawSprite(g, PLUMBER_ART.prop('goal-valve'), x, y, 48)
        if (ceiling) g.restore()
        // A gallery painting stands taller, so its door cue sits above it.
        const cue = ceiling ? 58 : this.galleryWorlds ? -86 : -52
        this.text(g, '↓ DOOR', x, y + cue, 11)
        if (this.innWindows.length)
          this.renderInnVane(g, x, y - 70, this.innVaneNow(index))
        if (this.humHall) this.renderHumDoor(g, x, y - 70, index, side)
        if (
          this.fermentDoors
            ? side === this.ciderLive(index)
            : this.lighthouseLens && side === this.hushDripNow(index)
        ) {
          g.fillStyle = '#f8c76f'
          g.fillRect(x - 12, y - 58, 24, 3)
        }
      }
    }
    if (this.fermentDoors) this.renderCiderHaunts(g)
    if (this.innWindows.length) this.renderInnWindows(g)
    if (this.humHall) this.renderHumHall(g)
  }

  private renderTeaScreen(
    g: CanvasRenderingContext2D,
    index: number,
    center: number,
  ) {
    const room = this.mazeRooms![index]!
    const open = index === this.hushRoom && this.teaScreenOpen
    const x = (room.col + TEAHOUSE_SCREEN_OFFSET + 0.5) * TILE
    const floor = HUSH_FLOOR_ROW * TILE
    const screen = x + (open ? 30 : 0)
    // The painted paper screen slides in place of the code panel once
    // delivered; the slide, timer and shadow door stay code-owned.
    const art =
      this.customLevel || this.endless || this.highContrast
        ? null
        : teahouseArt(this.stage.code)
    if (
      !art ||
      !drawSprite(g, art.screen, screen, floor - 2, TEAHOUSE_SCREEN_HEIGHT)
    ) {
      g.fillStyle = '#593e49'
      g.fillRect(screen - 24, floor - 102, 48, 100)
      g.fillStyle = '#f6d59f'
      g.fillRect(screen - 20, floor - 98, 40, 92)
      g.fillStyle = '#855a52'
      for (let y = floor - 78; y < floor - 7; y += 22)
        g.fillRect(screen - 20, y, 40, 2)
      g.fillRect(screen - 1, floor - 98, 2, 92)
    }
    if (art && index === this.mazeRooms!.length - 1) {
      // The whistle kettle sits by the final screen; its timer is the code
      // countdown below, so the art is only a cue.
      const kettle = teahouseKettleSlot()
      drawSprite(g, art.kettle, kettle.x, kettle.y, kettle.h)
    }
    const side = this.hushDripNow(index)
    this.text(g, side === 'left' ? '←' : '→', screen, floor - 45, 24, '#593e49')
    this.text(g, 'X · SLIDE SCREEN', x, floor - 112, 10)
    this.text(
      g,
      open
        ? side === 'left'
          ? '← SHADOW DOOR'
          : 'SHADOW DOOR →'
        : 'SLIDE TO REVEAL THE SHADOW',
      center,
      11 * TILE,
      12,
      '#f6d59f',
    )
    if (index === this.mazeRooms!.length - 1)
      this.text(
        g,
        open
          ? `KETTLE WHISTLE · ${((this.teaScreenUntil - this.tick) / 60).toFixed(1)}s`
          : 'KETTLE READY',
        center,
        13 * TILE,
        10,
        '#ffc88b',
      )
  }

  // --- 8-h Curator's Gallery drawing (t-084) ----------------------------------

  /** A gallery room's world and the reminder of what leads on. */
  private renderGalleryCue(
    g: CanvasRenderingContext2D,
    index: number,
    center: number,
  ) {
    const world = this.galleryWorlds![index]!
    this.text(
      g,
      `WORLD ${world} · ${worldMap(world).name.toUpperCase()}`,
      center,
      10.2 * TILE,
      10,
      '#f6d59f',
    )
    this.text(
      g,
      'THE PAINTING THAT MATCHES YOUR SAVE LEADS ON',
      center,
      11.4 * TILE,
      11,
      '#ffe2b8',
    )
    if (this.mazeRooms![index]!.flips?.length)
      this.text(
        g,
        'PASSING A ROPE REHANGS THE PAIR',
        center,
        12.6 * TILE,
        10,
        '#b6f1ff',
      )
  }

  /**
   * A gallery door: a gilt frame round the world's painted map plate, its
   * river streaming downhill or still running uphill.
   */
  private drawGalleryPainting(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    index: number,
    side: 'left' | 'right',
  ) {
    const world = this.galleryWorlds![index]!
    const downhill = this.galleryDownhill(index, side)
    const w = 60
    const h = 44
    const left = x - w / 2
    const frame =
      !this.highContrast && !this.customLevel && !this.endless
        ? keyedSprite(curatorsGalleryArt(this.stage.code)?.frame ?? '')
        : null
    const top = y - h - (frame ? 8 : 4)
    g.save()
    if (!frame) {
      g.fillStyle = '#8a5a22'
      g.fillRect(left - 5, top - 5, w + 10, h + 10)
      g.fillStyle = '#e0b04f'
      g.fillRect(left - 3, top - 3, w + 6, h + 6)
    }
    const plate = stagePlate(`/save-the-plumber/maps/world-${world}.webp`)
    if (plate && !this.highContrast) g.drawImage(plate, left, top, w, h)
    else {
      g.fillStyle = '#3d5b73'
      g.fillRect(left, top, w, h)
    }
    g.beginPath()
    g.rect(left, top, w, h)
    g.clip()
    g.strokeStyle = downhill
      ? 'rgba(150, 226, 255, 0.95)'
      : 'rgba(255, 170, 120, 0.95)'
    g.lineWidth = 3
    for (let k = 0; k < 3; k++) {
      const lane = left + 12 + k * 18
      const phase = ((this.tick * 0.8 + k * 9) % (h + 16)) - 8
      const head = downhill ? top + phase : top + h - phase
      g.beginPath()
      g.moveTo(lane, head - (downhill ? 10 : -10))
      g.lineTo(lane + 3, head)
      g.stroke()
    }
    g.restore()
    if (frame) this.drawGiltFrame(g, frame, left, top, w, h)
    this.text(
      g,
      downhill ? 'RIVER RUNS DOWN ↓' : 'RIVER RUNS UP ↑',
      x,
      top - 14,
      9,
      downhill ? '#b6f1ff' : '#ffb98a',
    )
  }

  /**
   * The painted gilt frame round a gallery painting, drawn in nine slices so
   * its carved corners keep their shape at any painting size.
   */
  private drawGiltFrame(
    g: CanvasRenderingContext2D,
    frame: { canvas: HTMLCanvasElement; width: number; height: number },
    left: number,
    top: number,
    w: number,
    h: number,
  ) {
    const o = CURATORS_FRAME_OPENING
    const sx = [0, o.left, 1 - o.right, 1].map((f) => f * frame.width)
    const sy = [0, o.top, 1 - o.bottom, 1].map((f) => f * frame.height)
    const edge = 7
    const dx = [left - edge, left, left + w, left + w + edge]
    const dy = [top - edge, top, top + h, top + h + edge]
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        if (i === 1 && j === 1) continue
        g.drawImage(
          frame.canvas,
          sx[i]!,
          sy[j]!,
          sx[i + 1]! - sx[i]!,
          sy[j + 1]! - sy[j]!,
          dx[i]!,
          dy[j]!,
          dx[i + 1]! - dx[i]!,
          dy[j + 1]! - dy[j]!,
        )
      }
  }

  /** Paint Runs: the flooding paint, its current and the drips off the frames. */
  private renderPaintRuns(g: CanvasRenderingContext2D) {
    const paint = this.wildwater?.paintRuns
    const surface = this.paintSurface()
    if (!paint || surface === null) return
    const left = paint.from * TILE
    const right = (paint.to + 1) * TILE
    const floor = (paint.bottom + 1) * TILE
    const bands = ['#d9486a', '#f0a63a', '#3f8fd8', '#6cc46a']
    const band = Math.max(1, (floor - surface) / bands.length)
    bands.forEach((color, i) => {
      g.fillStyle = color
      g.globalAlpha = 0.5
      g.fillRect(left, surface + i * band, right - left, band + 1)
    })
    g.globalAlpha = 1
    g.strokeStyle = 'rgba(255, 244, 220, 0.85)'
    g.lineWidth = 2
    const drift = (this.tick * paint.flow) % 24
    for (let x = left + drift; x < right; x += 24) {
      if (x < left) continue
      g.beginPath()
      g.moveTo(x, surface + 6)
      g.lineTo(x + 10 * Math.sign(paint.flow), surface + 6)
      g.stroke()
    }
    g.beginPath()
    for (let x = left; x <= right; x += 4) {
      const wave = surface + Math.sin(x / 7 + this.tick / 6) * 1.5
      if (x === left) g.moveTo(x, wave)
      else g.lineTo(x, wave)
    }
    g.stroke()
    for (let k = 0; k < 10; k++) {
      const x = left + ((k * 197) % (right - left))
      const fall = (this.tick * 2.2 + k * 31) % Math.max(1, surface - 8 * TILE)
      g.fillStyle = bands[k % bands.length]!
      g.fillRect(x, 8 * TILE + fall, 3, 6)
    }
    this.text(
      g,
      paint.flow < 0 ? '← PAINT RUNS · FLOAT UP' : 'PAINT RUNS → · FLOAT UP',
      (left + right) / 2,
      surface + 18,
      10,
      '#fff4dc',
    )
  }

  /** The restoration studio's easel: Valveheart's service lift, half restored. */
  private drawServiceLiftPainting(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
  ) {
    g.save()
    g.strokeStyle = '#6b4a2a'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(x - 14, y)
    g.lineTo(x - 4, y - 46)
    g.moveTo(x + 14, y)
    g.lineTo(x + 4, y - 46)
    g.stroke()
    g.fillStyle = '#e0b04f'
    g.fillRect(x - 17, y - 50, 34, 30)
    g.fillStyle = '#2b2440'
    g.fillRect(x - 14, y - 47, 28, 24)
    g.fillStyle = '#9a8fb5'
    g.fillRect(x - 6, y - 45, 12, 20)
    g.strokeStyle = '#ffe2b8'
    g.lineWidth = 1
    g.strokeRect(x - 6, y - 45, 12, 20)
    g.beginPath()
    g.moveTo(x, y - 45)
    g.lineTo(x, y - 25)
    g.stroke()
    g.fillStyle = 'rgba(240, 232, 214, 0.85)'
    g.fillRect(x + 2, y - 47, 12, 24)
    g.restore()
  }

  // --- 6-h Hall of Hums drawing (t-068) ---------------------------------------

  /** A hall room's cue line, and its quiet-floor reminder. */
  private renderHumCue(
    g: CanvasRenderingContext2D,
    index: number,
    center: number,
  ) {
    const hall = this.humHall!
    const test = hall.test.indexOf(index)
    const cue =
      test === 0
        ? 'REMEMBER THE CHIPPED HAUNT’S SONG · A SHADE STALKS YOU'
        : test > 0
          ? `THE DOOR THAT HUMS NOTE ${test + 1} OF THE SONG`
          : 'THE DOOR THAT ANSWERS THE CHIPPED HAUNT LEADS ON'
    this.text(g, cue, center, 11 * TILE, 11, '#e9d6ff')
    const room = this.mazeRooms![index]!
    const right = room.col + hushRoomWidth(room)
    if (
      hall.quietFloors.some((span) => span.from >= room.col && span.to < right)
    )
      this.text(
        g,
        'QUIET FLOORS · CROUCH-WALK',
        center,
        12.2 * TILE,
        10,
        '#b6f1ff',
      )
  }

  /** Separate the three stall silhouettes and draw behind pickups and labels. */
  private renderBazaarProps(g: CanvasRenderingContext2D) {
    if (this.customLevel || this.endless || this.highContrast) return
    const art = bazaarArt(this.stage.code)
    if (!art) return
    const stalls = keyedSprite(art.tradeStalls)
    if (stalls) {
      const sourceWidth = stalls.width / BAZAAR_ROADS.length
      const h = 2.5 * TILE
      const w = Math.min(4 * TILE, (sourceWidth / stalls.height) * h)
      BAZAAR_ROADS.forEach((road, index) => {
        const x = (road.vendor + 0.5) * TILE
        if (x + w < this.camera || x - w > this.camera + W) return
        g.drawImage(
          stalls.canvas,
          sourceWidth * index,
          0,
          sourceWidth,
          stalls.height,
          x - w / 2,
          BAZAAR_VENDOR_ROW * TILE - h,
          w,
          h,
        )
      })
    }
    // Never show an open drain after a route was paid for.
    if (this.bazaarRoad === null) {
      const { grate } = BAZAAR_DRAIN
      drawSprite(
        g,
        art.drainGrate,
        (grate.col + 0.5) * TILE,
        grate.row * TILE,
        TILE,
      )
    }
  }

  /** Reservoir Assault's painted grille, pump gallery wall and drained bed. */
  private renderReservoirProps(g: CanvasRenderingContext2D) {
    if (this.customLevel || this.endless || this.highContrast) return
    const art = reservoirArt(this.stage.code)
    if (!art) return
    const grille = RESERVOIR_INTAKE_GRILLE
    const gx = (grille.checkpoint.col + 0.5) * TILE
    if (gx + 6 * TILE > this.camera && gx - 6 * TILE < this.camera + W)
      drawSprite(
        g,
        art.intakeGrille,
        gx,
        21 * TILE,
        (21 - grille.lintel) * TILE,
      )
    const room = RESERVOIR_PUMP_GALLERY
    const rx = (room.left + 1) * TILE
    const rw = (room.right - room.left - 1) * TILE
    const ry = (room.ceiling + 1) * TILE
    const rh = (room.floor - room.ceiling - 1) * TILE
    const wall = rx + rw > this.camera && rx < this.camera + W
    const plate = wall ? stagePlate(art.pumpGallery) : null
    if (plate) {
      const tw = (plate.naturalWidth / plate.naturalHeight) * rh
      for (let x = 0; x < rw; x += tw) {
        const w = Math.min(tw, rw - x)
        g.drawImage(
          plate,
          0,
          0,
          (plate.naturalWidth * w) / tw,
          plate.naturalHeight,
          rx + x,
          ry,
          w,
          rh,
        )
      }
    }
    const drain = this.wildwaterActive ? this.wildwater?.drain : undefined
    if (drain) {
      const x = ((drain.from + drain.to + 1) / 2) * TILE
      drawSprite(g, art.beachedMachinery, x, drain.bed * TILE, 4 * TILE)
    }
  }

  private renderBazaarRoads(g: CanvasRenderingContext2D) {
    for (const road of BAZAAR_ROADS) {
      const label = (
        col: number,
        row: number,
        words: string,
        color: string,
      ) => {
        const x = (col + 0.5) * TILE
        const y = row * TILE
        g.fillStyle = color
        g.fillRect(x - 9, y - 4, 18, 4)
        this.text(g, words, x, y - 48, 8, color)
        this.text(g, '↓', x, y - 30, 12, color)
      }
      const color = this.bazaarRoad === road.id ? '#b4ff9d' : '#ffe0a2'
      label(road.vendor, BAZAAR_VENDOR_ROW, road.label, color)
      label(road.left + 3, BAZAAR_ROAD_FLOOR, 'BACK TO VENDOR', color)
      const finale = BAZAAR_FINALES.find((room) => room.id === road.id)!
      label(road.right - 3, BAZAAR_ROAD_FLOOR, finale.label, color)
      label(finale.left + 3, BAZAAR_ROAD_FLOOR, 'BACK', color)
      label(finale.right - 3, finale.exitRow, 'ROAD EXIT', color)
    }
    const { grate } = BAZAAR_DRAIN
    const sealed = this.bazaarRoad !== null
    const x = (grate.col + 0.5) * TILE
    const y = grate.row * TILE
    const color = sealed ? '#ff9d9d' : '#9de8ff'
    g.fillStyle = color
    g.fillRect(x - 9, y - 4, 18, 4)
    this.text(g, sealed ? 'GRATE SHUT' : 'REFUSED ALL', x, y - 48, 8, color)
    this.text(g, sealed ? '×' : '↓', x, y - 30, 12, color)
  }

  private renderHumNote(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    note: number,
    alpha = 1,
  ) {
    const each = HUM_NOTES[note]!
    const head = y - note * 3
    g.save()
    g.globalAlpha = alpha
    g.fillStyle = each.color
    g.beginPath()
    g.ellipse(x - 3, head, 5, 3.6, -0.4, 0, Math.PI * 2)
    g.fill()
    g.fillRect(x + 1, head - 16, 2, 16)
    g.restore()
    this.text(g, each.name, x, head + 14, 9, each.color)
  }

  /** The note a door hums, over it, with sound rings while she hears it. */
  private renderHumDoor(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    index: number,
    side: 'left' | 'right',
  ) {
    const note = this.humDoorNote(index, side)
    this.renderHumNote(g, x, y, note)
    const heard = this.humDoorHum
    if (
      heard.room !== index ||
      heard.side !== side ||
      this.tick - heard.at > 40
    )
      return
    g.save()
    g.strokeStyle = HUM_NOTES[note]!.color
    g.lineWidth = 1.5
    for (let k = 1; k <= 2; k++) {
      g.beginPath()
      g.arc(x, y - note * 3, 8 + k * 6, 0, Math.PI * 2)
      g.stroke()
    }
    g.restore()
  }

  /**
   * The hall's quiet floors and sleeping shades, the haunts singing in her
   * room and the echo off its walls, the Score Room's song sheet, the
   * whispering gallery, and Hush Breaks' circling choir.
   */
  private renderHumHall(g: CanvasRenderingContext2D) {
    const hall = this.humHall!
    const t = this.tick
    const floor = HUSH_FLOOR_ROW * TILE
    for (const span of hall.quietFloors) {
      const left = span.from * TILE
      const width = (span.to - span.from + 1) * TILE
      g.fillStyle = 'rgba(120, 88, 168, 0.75)'
      g.fillRect(left, floor - 3, width, 3)
      g.fillStyle = 'rgba(222, 204, 255, 0.5)'
      for (let x = left + 6; x < left + width; x += 12)
        g.fillRect(x, floor - 2, 4, 1)
      this.text(g, 'QUIET FLOOR', left + width / 2, floor + 11, 8, '#d9c8ff')
    }
    for (const foe of this.foes) {
      const shade = foe.humShade
      if (!shade || shade.awake || shade.parked) continue
      const drift = (t / 20 + foe.homeX) % 6
      this.text(g, 'z', foe.x + 9, foe.y - 24 - drift, 9, '#cfc4ff')
    }
    const pipe = this.stage.doors[0]
    if (this.stage.code === HALL_OF_HUMS_NODE_ID && pipe)
      this.text(
        g,
        '↓ WHISPERING GALLERY',
        (pipe.col + 0.5) * TILE,
        floor - 30,
        9,
      )
    const room = this.mazeRooms?.[this.humRoom]
    if (this.hushBreaking) this.renderHushBreaks(g)
    else if (room) this.renderHumHaunts(g, room)
    if (this.stage.code !== HALL_OF_HUMS_NODE_ID) return
    const dome = HUM.whisper
    const domeX = (dome.left + dome.width / 2) * TILE
    this.text(g, 'WHISPERING GALLERY', domeX, (dome.top + 2) * TILE, 12)
    this.text(
      g,
      'THE WALLS WHISPER: ONE OF US NEVER ECHOES',
      domeX,
      (dome.top + 3) * TILE,
      8,
      '#cfc4ff',
    )
  }

  /** Her room's haunts above her: the chipped one sings the true note. */
  private renderHumHaunts(g: CanvasRenderingContext2D, room: MazeRoom) {
    const hall = this.humHall!
    const index = this.humRoom
    const test = hall.test.indexOf(index)
    const t = this.tick
    const left = (room.col + 2) * TILE
    const right = (room.col + hushRoomWidth(room) - 2) * TILE
    const at = (dx: number) => Math.max(left, Math.min(right, this.hero.x + dx))
    const bob = Math.sin(t / 12) * 2
    if (test < 0) {
      const x = at(30)
      const y = 14 * TILE + bob
      this.drawHumTeacup(g, x, y, -1, 0.6)
      if (t - this.humDecoySang.at < 50)
        this.renderHumNote(g, x, y - 26, this.humDecoySang.note, 0.8)
    }
    if (test <= 0) {
      const x = at(-30)
      const y = 15.5 * TILE + bob
      this.drawHumTeacup(g, x, y, 1, 1, true)
      this.text(g, 'CHIPPED', x, y - 46, 8, '#f8c76f')
      if (t - this.humSang.at < 50) {
        this.renderHumNote(g, x, y - 26, this.humSang.note)
        this.renderHumEcho(g, room, index)
      }
    }
    if (test === 0) {
      const cx = (room.col + hushRoomWidth(room) / 2) * TILE
      const cy = 13 * TILE
      g.fillStyle = '#3b2a4f'
      g.fillRect(cx - 54, cy - 30, 108, 44)
      g.fillStyle = '#f3ead2'
      g.fillRect(cx - 50, cy - 26, 100, 36)
      g.fillStyle = '#8c7b66'
      for (let k = 0; k < 5; k++) g.fillRect(cx - 46, cy - 18 + k * 5, 92, 1)
      this.humPhrase.forEach((note, k) =>
        this.renderHumNote(g, cx - 28 + k * 28, cy, note),
      )
      this.text(g, 'THE SONG', cx, cy - 34, 9, '#f8c76f')
    }
  }

  /** Echo rings off a room's walls as the haunt sings; a silent wall gives none. */
  private renderHumEcho(
    g: CanvasRenderingContext2D,
    room: MazeRoom,
    index: number,
  ) {
    const y = 15 * TILE
    const walls = this.humEchoes(index).map((side): [number, number] =>
      side === 'left'
        ? [(room.col + 1) * TILE, 1]
        : [(room.col + hushRoomWidth(room) - 1) * TILE, -1],
    )
    g.save()
    g.strokeStyle = 'rgba(214, 200, 255, 0.7)'
    g.lineWidth = 1.5
    for (const [x, dir] of walls)
      for (let k = 1; k <= 3; k++) {
        g.beginPath()
        g.arc(
          x,
          y,
          k * 7,
          dir > 0 ? -0.9 : Math.PI - 0.9,
          dir > 0 ? 0.9 : Math.PI + 0.9,
        )
        g.stroke()
      }
    g.restore()
  }

  /** Hush Breaks: the house's haunts circle her, each singing its own note. */
  private renderHushBreaks(g: CanvasRenderingContext2D) {
    const t = this.tick
    const cx = this.hero.x
    const cy = this.hero.y - 6
    for (let k = 0; k < HUM_NOTES.length; k++) {
      const a = t / 24 + (k * Math.PI * 2) / HUM_NOTES.length
      const x = cx + Math.cos(a) * 54
      const y = cy + Math.sin(a) * 22
      this.drawHumTeacup(g, x, y, Math.cos(a) < 0 ? 1 : -1, 0.8)
      this.renderHumNote(g, x, y - 24, k, 0.9)
    }
    this.text(g, 'HUSH BREAKS · EVERY HAUNT SINGS', cx, cy - 58, 11, '#ffb3d9')
  }

  /** The Becalmed Inn's room cue: idle vanes, or vanes the draught points. */
  private renderInnCue(
    g: CanvasRenderingContext2D,
    index: number,
    center: number,
  ) {
    const vane = this.innVaneNow(index)
    this.text(
      g,
      vane === null
        ? 'BECALMED · X AT A WINDOW CORD'
        : vane === 'left'
          ? '← THE VANES POINT'
          : 'THE VANES POINT →',
      center,
      11 * TILE,
      11,
      vane === null ? '#c9d4e8' : '#bfe9ff',
    )
    if (index !== INN.rooms.relay) return
    const { relay } = INN
    const left = this.mazeRooms![index]!.col
    relay.names.forEach((name, i) =>
      this.text(
        g,
        name.toUpperCase(),
        (left + 12 + 24 * i) * TILE,
        19 * TILE,
        9,
      ),
    )
  }

  /** A keyed Becalmed Inn prop, or null until its art is delivered. */
  private innSprite(key: 'vane' | 'window' | 'furniture') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = innArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /**
   * A weathervane over a Hush House door: a brass arrow on a post that turns
   * to point the true route while a window is open, and hangs slack, nose
   * down, while the inn is becalmed.
   */
  private renderInnVane(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    point: 'left' | 'right' | null,
  ) {
    const vane = this.innSprite('vane')
    if (vane) {
      // Painted brass vane pivoting on its spindle: bright and set while it
      // points the route, dim and idly swaying while the inn is becalmed.
      const w = INN_VANE_WIDTH
      const h = (w * vane.height) / vane.width
      g.save()
      g.translate(x, y)
      if (point === null) {
        g.globalAlpha *= 0.55
        g.rotate(Math.sin(this.tick / 40) * 0.08)
      } else if (point === 'left') g.scale(-1, 1)
      g.drawImage(
        vane.canvas,
        -INN_VANE_PIVOT.x * w,
        -INN_VANE_PIVOT.y * h,
        w,
        h,
      )
      g.restore()
      return
    }
    g.fillStyle = '#5a4634'
    g.fillRect(x - 1, y, 2, 14)
    g.save()
    g.translate(x, y)
    if (point === null) g.rotate(Math.PI / 2 + Math.sin(this.tick / 40) * 0.08)
    else if (point === 'left') g.scale(-1, 1)
    g.fillStyle = point === null ? '#8c8478' : '#f2c14e'
    g.fillRect(-10, -1, 16, 3)
    g.beginPath()
    g.moveTo(10, 0.5)
    g.lineTo(4, -5)
    g.lineTo(4, 6)
    g.closePath()
    g.fill()
    g.fillRect(-12, -5, 4, 11)
    g.restore()
  }

  /**
   * The inn's windows on the back wall: shuttered while shut, flung open on
   * a strip of sky while open, with streaks of draught blowing through, and
   * each latch cord hanging down to where she pulls it. The bell tower's bell
   * hangs over its loft.
   */
  private renderInnWindows(g: CanvasRenderingContext2D) {
    const t = this.tick
    for (const [i, window] of this.innWindows.entries()) {
      const { col, row, latch, latchRow, draught } = window.def
      const open = this.innWindowOpen(i)
      const x = col * TILE
      const y = row * TILE
      const painted = open ? this.innSprite('window') : null
      if (painted) {
        // The painted window thrown open: sky shows through its keyed pane.
        const art = innWindowSprite(x, y, painted.height / painted.width)
        g.fillStyle = '#9fd4f2'
        g.fillRect(art.pane.x, art.pane.y, art.pane.w, art.pane.h)
        g.drawImage(painted.canvas, art.x, art.y, art.w, art.h)
      } else {
        g.fillStyle = '#4a3326'
        g.fillRect(x - 3, y - 3, 2 * TILE + 6, 2 * TILE + 6)
        g.fillStyle = open ? '#9fd4f2' : '#22303f'
        g.fillRect(x, y, 2 * TILE, 2 * TILE)
      }
      if (open) {
        if (!painted) {
          g.fillStyle = '#f4f8ff'
          g.fillRect(x + 4, y + 18, 12, 4)
          g.fillStyle = '#7a5236'
          g.fillRect(x - 10, y, 7, 2 * TILE)
          g.fillRect(x + 2 * TILE + 3, y, 7, 2 * TILE)
        }
        const left = draught.from * TILE
        const width = (draught.to - draught.from + 1) * TILE
        g.fillStyle = 'rgba(232, 246, 255, 0.5)'
        for (let k = 0; k < 6; k++) {
          const lane =
            draught.top + ((k * 5) % (draught.bottom - draught.top + 1))
          const run = (t * 3 * draught.push + k * 53) % width
          const dx = run < 0 ? run + width : run
          g.fillRect(left + dx, lane * TILE + 6, 14, 2)
        }
        const remaining = window.openUntil - t
        if (!this.innStorm && remaining > 0 && remaining < 90 && t % 20 < 10) {
          g.fillStyle = '#ffd36b'
          g.fillRect(x, y - 6, 2 * TILE, 2)
        }
      } else {
        g.fillStyle = '#7a5236'
        g.fillRect(x + 1, y + 1, TILE - 2, 2 * TILE - 2)
        g.fillRect(x + TILE + 1, y + 1, TILE - 2, 2 * TILE - 2)
        g.fillStyle = '#5a3c28'
        for (let k = 4; k < 2 * TILE; k += 6) {
          g.fillRect(x + 3, y + k, TILE - 6, 2)
          g.fillRect(x + TILE + 3, y + k, TILE - 6, 2)
        }
      }
      const cordX = (latch + 0.5) * TILE
      const cordTop =
        latch === col || latch === col + 1 ? y + 2 * TILE : y + TILE
      const tassel = latchRow * TILE - 22
      g.fillStyle = '#d9c7a0'
      g.fillRect(
        cordX - 1,
        Math.min(cordTop, tassel),
        2,
        Math.abs(tassel - cordTop),
      )
      g.fillStyle = open ? '#f2c14e' : '#c0533f'
      g.fillRect(cordX - 3, tassel, 6, 7)
      if (
        !open &&
        Math.abs(this.hero.x - cordX) < 3 * TILE &&
        Math.abs(this.hero.y + TALL - latchRow * TILE) < TILE
      )
        this.text(g, 'X', cordX, tassel - 6, 10, '#ffe2a0')
    }
    const { bell } = INN.tower
    const towerArt =
      this.highContrast || this.customLevel || this.endless
        ? null
        : innArt(this.stage.code)?.tower
    const paintedTower = !!(towerArt && stagePlate(towerArt))
    if (this.stage.code === BECALMED_INN_NODE_ID && !paintedTower) {
      const bx = (bell.col + 0.5) * TILE
      const by = bell.row * TILE
      g.fillStyle = '#5a4634'
      g.fillRect(bx - 1, by - 10, 2, 10)
      g.fillStyle = '#c99a3c'
      g.beginPath()
      g.moveTo(bx - 7, by)
      g.lineTo(bx + 7, by)
      g.lineTo(bx + 12, by + 22)
      g.lineTo(bx - 12, by + 22)
      g.closePath()
      g.fill()
      g.fillStyle = '#8a6424'
      g.fillRect(bx - 13, by + 20, 26, 4)
    }
  }

  /** Storm Indoors furniture: a chair, a dining table or a dresser in flight. */
  private renderInnFurniture(
    g: CanvasRenderingContext2D,
    p: Platform,
    flight: InnFlight,
  ) {
    const wobble = Math.sin((this.tick + p.x) / 9) * 1.5
    const sheet = this.innSprite('furniture')
    if (sheet) {
      // The matching painted piece; its seat or top is the flying deck.
      const art = innFurnitureSprite(flight.kind, p, sheet)
      g.drawImage(
        sheet.canvas,
        art.sx,
        art.sy,
        art.sw,
        art.sh,
        art.x,
        art.y + wobble,
        art.w,
        art.h,
      )
      // A warm edge keeps the standing line legible over the muted room.
      g.fillStyle = 'rgba(255, 222, 150, 0.85)'
      g.fillRect(p.x, p.y + wobble, p.w, 2)
      g.fillStyle = 'rgba(232, 246, 255, 0.45)'
      const streak = (this.tick * 2 + p.x) % 24
      g.fillRect(p.x - 10 - streak, p.y + 8, 8, 1)
      return
    }
    g.save()
    g.translate(p.x, p.y + wobble)
    g.fillStyle = '#8a5a36'
    g.fillRect(0, 0, p.w, 5)
    g.fillStyle = '#c48a55'
    g.fillRect(0, 0, p.w, 2)
    g.fillStyle = '#6b4329'
    if (flight.kind === 'chair') {
      g.fillRect(p.w - 5, -16, 4, 16)
      g.fillRect(2, 5, 3, 9)
      g.fillRect(p.w - 5, 5, 3, 9)
    } else if (flight.kind === 'table') {
      g.fillRect(3, 5, 3, 12)
      g.fillRect(p.w - 6, 5, 3, 12)
      g.fillStyle = '#efe6d2'
      g.fillRect(2, 5, p.w - 4, 4)
    } else {
      g.fillRect(1, 5, p.w - 2, 14)
      g.fillStyle = '#e1b55f'
      g.fillRect(p.w / 2 - 2, 9, 4, 2)
      g.fillRect(p.w / 2 - 2, 14, 4, 2)
    }
    g.restore()
    g.fillStyle = 'rgba(232, 246, 255, 0.45)'
    const streak = (this.tick * 2 + p.x) % 24
    g.fillRect(p.x - 10 - streak, p.y + 8, 8, 1)
  }

  private renderCiderCue(
    g: CanvasRenderingContext2D,
    index: number,
    center: number,
  ) {
    const room = this.mazeRooms![index]!
    const cue = room.chase
      ? 'CHASE THE CHIPPED CUP · BEAT THE DECOY'
      : room.sealed
        ? 'FOLLOW THE CHIPPED CUP · OUTRUN THE DECOY'
        : 'FOLLOW THE CHIPPED CUP'
    this.text(g, cue, center, 11 * TILE, 11, '#f8c76f')
    const detour = this.ciderDetour
    if (detour?.room === index)
      this.text(
        g,
        this.ciderHatchOpen ? '↓ ATTIC STILL · OPEN' : '↓ ATTIC STILL',
        (detour.hatch + 0.5) * TILE,
        19 * TILE,
        10,
        this.ciderHatchOpen ? '#f8c76f' : undefined,
      )
  }

  /** The two travelling cups; a chip in the golden rim marks the guide. */
  private renderCiderHaunts(g: CanvasRenderingContext2D) {
    const haunts = this.ciderHaunts
    if (!haunts) return
    const bob = Math.sin(this.tick / 12) * 2
    const facing = (haunt: CiderHaunt) =>
      haunt.goal && haunt.toX < haunt.x ? -1 : 1
    const decoy = haunts.decoy
    if (decoy.room >= 0)
      drawTeacup(g, decoy.x, decoy.y + bob, facing(decoy), this.tick, 0.55)
    const chipped = haunts.chipped
    if (chipped.room === CIDER_OUTSIDE) return
    let { x, y } = chipped
    if (chipped.room === CIDER_IN_ATTIC && !chipped.goal && this.gear) {
      x = this.gear.x + Math.cos(this.tick / 18) * 22
      y = this.gear.y - 14 + Math.sin(this.tick / 18) * 10
    }
    y += bob
    drawTeacup(g, x, y, facing(chipped), this.tick, 1)
    g.fillStyle = '#f8c76f'
    g.fillRect(x - 8, y - 15, 16, 2)
    g.fillStyle = '#3d3354'
    g.fillRect(x + 3, y - 15, 4, 3)
    this.text(g, 'CHIPPED CUP', x, y - 29, 9, '#f8c76f')
  }

  /** Hide the surrounding course while a sealed chamber has the camera. */
  private renderRoomMask(g: CanvasRenderingContext2D) {
    const room = this.activePipeRoom
    if (!room) return
    const left = Math.max(0, room.left - Math.round(this.camera))
    const right = Math.min(W, room.right - Math.round(this.camera))
    const top = Math.max(0, room.top - Math.round(this.cameraY))
    const bottom = Math.min(H, room.bottom - Math.round(this.cameraY))
    g.fillStyle = '#101626'
    g.fillRect(0, 0, W, top)
    g.fillRect(0, bottom, W, H - bottom)
    g.fillRect(0, top, left, bottom - top)
    g.fillRect(right, top, W - right, bottom - top)
  }

  /** Cues for running and the special: behind the heroine, then in front. */
  private renderSpecial(g: CanvasRenderingContext2D, front: boolean) {
    if (this.mode !== 'play') return
    const hero = this.hero
    const t = this.tick
    const kind = this.specialKind
    const active = this.specialTimer > 0
    const mid = hero.y + TALL / 2
    if (!front) {
      const streaking =
        active && (kind === 'dash' || kind === 'charge' || kind === 'roll')
      if (
        streaking ||
        (this.running && this.ground && Math.abs(hero.vx) > 3.3)
      ) {
        g.fillStyle = streaking
          ? 'rgba(255, 244, 220, 0.8)'
          : 'rgba(255, 244, 220, 0.45)'
        for (let k = 0; k < (streaking ? 4 : 2); k++) {
          const len = 8 + ((t * 3 + k * 5) % 8)
          const x = hero.x - this.facing * (HALF + 4 + k * 6)
          g.fillRect(
            Math.min(x, x - this.facing * len),
            hero.y + 5 + k * 5,
            len,
            2,
          )
        }
      }
      if (active && kind === 'pound')
        for (let k = 0; k < 3; k++) {
          g.fillStyle = 'rgba(255, 255, 255, 0.7)'
          g.fillRect(
            hero.x - 8 + k * 7,
            hero.y - 18 - ((t * 4 + k * 6) % 14),
            2,
            12,
          )
        }
      return
    }
    g.lineWidth = 2
    if (active && kind === 'spin') {
      g.strokeStyle = 'rgba(255, 217, 138, 0.9)'
      for (let k = 0; k < 3; k++) {
        const a = t / 2 + (k * Math.PI * 2) / 3
        g.beginPath()
        g.arc(hero.x, mid, 22, a, a + 1.1)
        g.stroke()
      }
    }
    if (active && kind === 'roll') {
      g.strokeStyle = 'rgba(200, 238, 255, 0.85)'
      g.beginPath()
      g.arc(hero.x, mid + 2, 15, t / 2, t / 2 + 4.2)
      g.stroke()
    }
    if (active && kind === 'charge') {
      g.strokeStyle = 'rgba(255, 159, 120, 0.9)'
      g.beginPath()
      g.arc(hero.x + this.facing * 6, mid, 16, -0.9, 0.9)
      if (this.facing < 0) {
        g.beginPath()
        g.arc(hero.x - 6, mid, 16, Math.PI - 0.9, Math.PI + 0.9)
      }
      g.stroke()
    }
    if (this.floating) {
      const top = hero.y - 26
      g.fillStyle = '#ef8fb4'
      g.beginPath()
      g.arc(hero.x, top + 6, 15, Math.PI, 0)
      g.closePath()
      g.fill()
      g.strokeStyle = '#7a3a55'
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(hero.x, top + 6)
      g.lineTo(hero.x, hero.y + 6)
      g.stroke()
    }
    if (
      kind === 'double-jump' &&
      this.airSpecial &&
      !this.ground &&
      hero.vy < -4
    ) {
      g.strokeStyle = 'rgba(255, 255, 255, 0.7)'
      g.beginPath()
      g.ellipse(hero.x, hero.y + TALL + 6, 12, 3, 0, 0, Math.PI * 2)
      g.stroke()
    }
  }

  get lampOutActive(): boolean {
    return this.wildwaterActive && !!this.wildwater?.lampOut
  }

  get darknessActive(): boolean {
    return (
      this.lampOutActive ||
      (this.stage.dark &&
        !(this.wildwaterActive && this.wildwater?.lightsOn)) ||
      this.inDarkZone()
    )
  }

  /** Cider barrels, root curtains and Roots Wake roots, in world space. */
  private renderRootcellar(g: CanvasRenderingContext2D) {
    const left = this.camera - TILE * 2
    const right = this.camera + W + TILE
    for (const barrel of this.ciderBarrels) {
      const x = barrel.col * TILE
      const y = barrel.row * TILE
      if (x < left || x > right) continue
      if (
        !drawSprite(
          g,
          PLUMBER_ART.prop('cider-barrel'),
          x + TILE,
          y + TILE * 2,
          TILE * 2,
        )
      )
        drawCiderBarrel(g, x, y)
    }
    for (const curtain of this.rootCurtains) {
      const x = curtain.col * TILE
      if (x < left || x > right) continue
      const rows = curtain.open ? [curtain.top] : []
      if (!curtain.open)
        for (let row = curtain.top; row <= curtain.bottom; row++) rows.push(row)
      for (const row of rows) {
        const y = row * TILE
        if (curtain.open) {
          g.fillStyle = '#6e4c2c'
          for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * 3.5, y, 2, 5)
          continue
        }
        if (
          !drawSprite(g, PLUMBER_ART.prop('root-curtain'), x + 8, y + TILE, 16)
        )
          drawRootCurtainCell(g, x, y, curtain.col + row, this.tick)
      }
    }
    const spans = this.wildwater?.rootsWake
    if (!spans) return
    const rootTexture =
      this.wildwaterActive &&
      !this.highContrast &&
      !this.customLevel &&
      !this.endless &&
      this.stage.code === '3-2'
        ? tilePattern(
            g,
            '/images/arcade/save-the-plumber/tiles/rootcellar-roots.webp',
            TILE,
          )
        : null
    for (const span of spans)
      for (let col = span.from; col <= span.to; col++) {
        const x = col * TILE
        if (x < left || x > right) continue
        const y = span.row * TILE
        const cell = span.row * this.stage.cols + col
        if (this.wildwaterActive && this.wildwaterCells.has(cell)) {
          if (rootTexture) {
            g.fillStyle = rootTexture
            g.fillRect(x, y, TILE, 5)
            g.fillStyle = '#b8e07a'
            g.fillRect(x, y, TILE, 2)
          } else if (
            !drawSprite(g, PLUMBER_ART.prop('wake-root'), x + 8, y + TILE, 16)
          )
            drawWakeRoot(g, x, y, col)
        } else if (this.wildwaterActive) {
          g.fillStyle = 'rgba(184, 224, 122, 0.25)'
          g.fillRect(x + 6, y + 1, 4, 2)
        }
      }
  }

  /**
   * The pitch-black alcove: no light shows inside it, only the faint ring of
   * the hare's thump and the glint of its eyes.
   */
  private renderPitchBlack(g: CanvasRenderingContext2D) {
    const alcove = this.hareAlcove
    if (!alcove) return
    const cam = Math.round(this.camera)
    const camY = Math.round(this.cameraY)
    const x = alcove.from * TILE - cam
    const y = alcove.top * TILE - camY
    const w = (alcove.to - alcove.from + 1) * TILE
    const h = (alcove.bottom - alcove.top + 1) * TILE
    if (x > W || x + w < 0 || y > H || y + h < 0) return
    g.save()
    g.fillStyle = 'rgb(4, 2, 9)'
    g.fillRect(x, y, w, h)
    const hareX = (alcove.hare.col + 0.5) * TILE - cam
    const hareY = (alcove.hare.row + 1) * TILE - camY
    const since = this.tick - this.hareThumpTick
    if (since < 36) {
      const k = since / 36
      g.strokeStyle = `rgba(200, 190, 255, ${0.55 * (1 - k)})`
      g.lineWidth = 1.5
      for (const scale of [1, 1.8]) {
        g.beginPath()
        g.ellipse(
          hareX,
          hareY - 1,
          6 + 30 * k * scale,
          2 + 6 * k * scale,
          0,
          0,
          Math.PI * 2,
        )
        g.stroke()
      }
    }
    if (Math.floor(this.tick / 50) % 5) {
      g.fillStyle = 'rgba(255, 222, 170, 0.75)'
      g.fillRect(hareX - 4, hareY - 9, 2, 2)
      g.fillRect(hareX + 1, hareY - 9, 2, 2)
    }
    g.restore()
  }

  private renderFireflies(g: CanvasRenderingContext2D) {
    if (!this.fireflies.length) return
    g.save()
    g.translate(-Math.round(this.camera), -Math.round(this.cameraY))
    this.fireflies.forEach((swarm, index) => {
      const at = this.fireflyGlide[index]!
      for (let i = 0; i < swarm.count; i++) {
        const x = at.x + (i - (swarm.count - 1) / 2) * 8
        const y = at.y + Math.sin(this.tick / 12 + i) * 3
        g.fillStyle = swarm.blue ? '#9be8ff' : '#fff4a6'
        g.shadowColor = swarm.blue ? '#40c8ff' : '#f2c647'
        g.shadowBlur = 10
        g.beginPath()
        g.arc(x, y, 2.5, 0, Math.PI * 2)
        g.fill()
      }
    })
    g.restore()
  }

  /** Zipline cables with a pulley handle waiting at the top (or riding). */
  private renderZiplines(g: CanvasRenderingContext2D) {
    this.ziplines.forEach((line, index) => {
      const x0 = (line.from.col + 0.5) * TILE
      const y0 = (line.from.row + 0.5) * TILE
      const x1 = (line.to.col + 0.5) * TILE
      const y1 = (line.to.row + 0.5) * TILE
      g.strokeStyle = '#3b2a1c'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x0, y0)
      g.lineTo(x1, y1)
      g.stroke()
      g.strokeStyle = '#c9b48a'
      g.lineWidth = 1
      g.stroke()
      for (const [x, y] of [
        [x0, y0],
        [x1, y1],
      ] as const) {
        g.fillStyle = '#6b4a2b'
        g.fillRect(x - 2, y - 4, 4, 8)
      }
      const riding = this.zip?.line === index
      const hx = riding ? this.hero.x : x0
      const hy = riding ? this.hero.y - 2 : y0
      g.fillStyle = '#d9a441'
      g.beginPath()
      g.arc(hx, hy - 1, 3, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#f1d38a'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(hx, hy + 1)
      g.lineTo(hx, hy + 6)
      g.moveTo(hx - 5, hy + 6)
      g.lineTo(hx + 5, hy + 6)
      g.stroke()
    })
  }

  private shade: HTMLCanvasElement | null = null

  private renderDark(g: CanvasRenderingContext2D) {
    if (typeof document === 'undefined') return
    this.shade ??= document.createElement('canvas')
    const shade = this.shade
    shade.width = W
    shade.height = H
    const s = shade.getContext('2d')
    if (!s) return
    s.fillStyle = 'rgba(10, 6, 24, 0.8)'
    s.fillRect(0, 0, W, H)
    s.globalCompositeOperation = 'destination-out'
    const cam = Math.round(this.camera)
    const camY = Math.round(this.cameraY)
    const light = (x: number, worldY: number, r: number, strength = 1) => {
      const y = worldY - camY
      const glow = s.createRadialGradient(x, y, 0, x, y, r)
      glow.addColorStop(0, `rgba(0, 0, 0, ${strength})`)
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      s.fillStyle = glow
      s.beginPath()
      s.arc(x, y, r, 0, Math.PI * 2)
      s.fill()
    }
    if (this.lampOutActive) {
      const x = this.hero.x - cam
      const y = this.hero.y + 6 - camY
      light(x, this.hero.y + 6, this.highContrast ? 92 : 66)
      g.drawImage(shade, 0, 0)
      g.save()
      g.strokeStyle = '#d1f5ff'
      g.lineWidth = 2
      for (const foe of this.foes) {
        if (!foe.wallpaperShade || foe.fade || foe.state === 'gone') continue
        g.beginPath()
        g.ellipse(foe.x - cam, foe.y - 10 - camY, 9, 12, 0, 0, Math.PI * 2)
        g.stroke()
      }
      g.shadowColor = '#ffc879'
      g.shadowBlur = 10
      g.strokeStyle = '#ffe2a1'
      g.beginPath()
      g.moveTo(x - 6, y)
      g.lineTo(x + 6, y + 2)
      g.stroke()
      g.restore()
      return
    }
    // Blackout Beat: her own light flares only on the score's pulse.
    const pulse = !this.blackoutActive || this.blackoutLit(this.tick)
    light(this.hero.x - cam, this.hero.y + 12, pulse ? 92 : 22)
    for (const pipe of this.glowpipes)
      if (this.glowpipeLit(pipe))
        light(
          (pipe.col + 0.5) * TILE - cam,
          ((pipe.top + pipe.bottom + 1) / 2) * TILE,
          pipe.dead ? 70 : 34,
          0.8,
        )
    for (const at of this.fireflyGlide) light(at.x - cam, at.y, 30, 0.8)
    for (const foe of this.foes)
      if (foe.kind === 'moss-lantern' && foe.state !== 'gone')
        light(foe.x - cam, foe.y - 12, foe.state === 'flat' ? 34 : 72, 0.95)
    for (const glow of this.lanternGlows()) {
      // Damp air: a burning lantern gutters faster and lower as it runs out.
      const gutter =
        glow.left < 1
          ? 0.55 +
            0.45 * glow.left +
            0.12 * Math.sin(this.tick * (0.3 + (1 - glow.left)))
          : 1
      light(glow.x - cam, glow.y, glow.r * Math.min(1, gutter), 1)
    }
    for (const sconce of this.mossSconces)
      light(
        (sconce.col + 0.5) * TILE - cam,
        sconce.row * TILE + 8,
        SCONCE_GLOW,
        0.95,
      )
    for (const token of this.tokensOnMap)
      if (!token.taken) light(token.x - cam, token.y, 16, 0.8)
    for (const flag of this.checkpoints)
      light(flag.x - cam, flag.y - 16, 30, 0.7)
    if (this.goal) light(this.goal.x - cam, this.goal.y - 20, 46, 0.8)
    if (this.bridgeLeft() || this.blackoutActive || this.neonRushActive) {
      const first = Math.max(0, Math.floor(cam / TILE))
      const last = Math.min(this.stage.cols - 1, first + Math.ceil(W / TILE))
      for (let row = 0; row < this.stage.rows; row++)
        for (let col = first; col <= last; col += 2)
          if (
            this.solid[row * this.stage.cols + col] === SOLID_BRIDGE &&
            this.bridgeLeftAt(col)
          )
            light(col * TILE + 8 - cam, this.poolRow(col, row) * TILE, 26, 0.6)
    }
    for (const foe of this.foes)
      if (foe.kind === 'siphon-sprite' && foe.state !== 'gone')
        light(foe.x - cam, foe.y - 10, 30, 0.6)
    g.drawImage(shade, 0, 0)
  }

  private renderLamplightGantries(g: CanvasRenderingContext2D) {
    if (this.highContrast || this.customLevel || this.endless) return
    const spans = lamplightGantrySpans(this.stage.code)
    if (!spans.length) return
    const sprite = keyedSprite(LAMPLIGHT_ART.gantry)
    if (!sprite) return
    const scale = Math.min(
      (2 * TILE) / sprite.width,
      (TILE - 2) / sprite.height,
    )
    const w = sprite.width * scale
    const h = sprite.height * scale
    for (const { col, row } of spans) {
      const x = col * TILE
      const y = row * TILE
      if (x + 2 * TILE < this.camera || x > this.camera + W) continue
      if (y + TILE < this.cameraY || y > this.cameraY + H) continue
      g.drawImage(sprite.canvas, x + TILE - w / 2, y + 2, w, h)
    }
  }

  /**
   * Silica Steps: each reflecting pool's still water, and in it the mirror
   * image of what hangs over it: the hidden stones (shown nowhere else), the
   * pool's ledges and blocks, the Gear and the heroine herself.
   */
  private renderSilicaPools(g: CanvasRenderingContext2D) {
    if (!this.silicaPools.length) return
    const left = this.camera - TILE
    const right = this.camera + W + TILE
    const bottom = this.stage.rows * TILE
    for (const pool of this.silicaPools) {
      const x0 = pool.from * TILE
      const x1 = (pool.to + 1) * TILE
      if (x1 < left || x0 > right) continue
      const y0 = pool.surface * TILE
      const water = g.createLinearGradient(0, y0, 0, bottom)
      water.addColorStop(0, '#2b5f7a')
      water.addColorStop(1, '#0d1d33')
      g.fillStyle = water
      g.fillRect(x0, y0, x1 - x0, bottom - y0)
      g.save()
      g.beginPath()
      g.rect(x0, y0, x1 - x0, bottom - y0)
      g.clip()
      g.translate(0, 2 * y0)
      g.scale(1, -1)
      g.globalAlpha = 0.85
      const top = Math.max(0, pool.surface - 9)
      for (let row = top; row < pool.surface; row++)
        for (let col = pool.from; col <= pool.to; col++) {
          const s = this.solidAt(col, row)
          if (!s) continue
          const x = col * TILE
          const y = row * TILE
          if (s === SOLID_LEDGE) {
            g.fillStyle = '#9fe8ff'
            g.fillRect(x, y, TILE, 6)
            g.fillStyle = '#e8fbff'
            g.fillRect(x + 2, y + 1, TILE - 4, 1)
          } else {
            g.fillStyle = '#5c7fa8'
            g.fillRect(x, y, TILE, TILE)
          }
        }
      this.renderGear(g, true)
      const hero = this.hero
      if (hero.x > x0 - TILE && hero.x < x1 + TILE) {
        g.globalAlpha = 0.5
        this.drawHeroSprite(g, hero.x, hero.y + TALL, null)
      }
      g.restore()
      g.fillStyle = 'rgba(214, 246, 255, 0.55)'
      g.fillRect(x0, y0, x1 - x0, 1)
      g.fillStyle = 'rgba(214, 246, 255, 0.16)'
      for (let k = 0; k < 6; k++) {
        const y = y0 + 6 + k * 19
        const drift = (this.tick * (0.3 + k * 0.07) + k * 37) % (x1 - x0)
        g.fillRect(x0 + drift, y, 14 + (k % 3) * 6, 1)
      }
    }
  }

  /**
   * Crystal faces, prisms (a lit one in a timed lock rings with its time
   * left) and the crystal doors of shut prism locks; Through the Pool tints
   * the cave the colour of the water.
   */
  private renderSilicaCrystals(g: CanvasRenderingContext2D) {
    const rain = prismRainArt(this.paintedCode)
    const paintedFace = rain
      ? keyedSprite(rain.face)
      : this.silicaSprite('face')
    const paintedPrism = this.silicaSprite('prism')
    for (const [cell, face] of this.crystalFaces) {
      const x = (cell % this.stage.cols) * TILE
      const y = Math.floor(cell / this.stage.cols) * TILE
      if (x < this.camera - TILE || x > this.camera + W) continue
      if (paintedFace) {
        // The painted slab leans like `/`; a `\` face is drawn mirrored. A
        // thin bright edge keeps the turning angle readable over it.
        // Prism Rain's shard is painted upright, so it is tipped over first.
        const h = rain ? 26 : SILICA_FACE_HEIGHT
        const w = (paintedFace.width / paintedFace.height) * h
        g.save()
        g.translate(x + TILE / 2, y + TILE / 2)
        if (face === '\\') g.scale(-1, 1)
        if (rain) g.rotate(Math.PI / 4)
        g.drawImage(paintedFace.canvas, -w / 2, -h / 2, w, h)
        g.restore()
      }
      g.strokeStyle = 'rgba(190, 240, 255, 0.35)'
      g.lineWidth = paintedFace ? 3 : 5
      g.beginPath()
      if (face === '/') {
        g.moveTo(x + 1, y + TILE - 1)
        g.lineTo(x + TILE - 1, y + 1)
      } else {
        g.moveTo(x + 1, y + 1)
        g.lineTo(x + TILE - 1, y + TILE - 1)
      }
      g.stroke()
      g.strokeStyle = '#e9fdff'
      g.lineWidth = 2
      g.stroke()
    }
    for (const lock of this.prismLocks) {
      const { door, hold } = lock.def
      if (!lock.open) {
        const x = door.col * TILE
        for (let row = door.top; row <= door.bottom; row++) {
          const y = row * TILE
          g.fillStyle = row % 2 ? '#8d6fc9' : '#a487dc'
          g.fillRect(x + 1, y, TILE - 2, TILE)
          g.fillStyle = 'rgba(244, 232, 255, 0.7)'
          g.fillRect(x + 4, y + 2, 3, TILE - 6)
        }
      }
      lock.def.prisms.forEach((prism, i) => {
        const cx = (prism.col + 0.5) * TILE
        const cy = (prism.row + 0.5) * TILE
        const at = lock.lit[i]!
        const lit = lock.open || at >= 0
        if (lit) {
          const glow = g.createRadialGradient(cx, cy, 0, cx, cy, 18)
          glow.addColorStop(0, 'rgba(255, 236, 160, 0.7)')
          glow.addColorStop(1, 'rgba(255, 236, 160, 0)')
          g.fillStyle = glow
          g.fillRect(cx - 18, cy - 18, 36, 36)
        }
        if (paintedPrism) {
          // The painted prism hangs from its crystal knob; a dark prism is
          // dimmed, a lit one glows (the glow above) at full strength.
          const h = SILICA_PRISM_HEIGHT
          const w = (paintedPrism.width / paintedPrism.height) * h
          g.save()
          if (!lit) g.globalAlpha *= 0.6
          g.drawImage(paintedPrism.canvas, cx - w / 2, cy - h / 2, w, h)
          g.restore()
        } else {
          g.fillStyle = lit ? '#fff3b8' : '#7c88b8'
          g.beginPath()
          g.moveTo(cx, cy - 7)
          g.lineTo(cx + 6, cy)
          g.lineTo(cx, cy + 7)
          g.lineTo(cx - 6, cy)
          g.closePath()
          g.fill()
          g.strokeStyle = lit ? '#ffffff' : '#c3cdf0'
          g.lineWidth = 1
          g.stroke()
        }
        if (hold && at >= 0 && !lock.open) {
          const left = 1 - (this.tick - at) / hold
          g.strokeStyle = left < 0.3 ? '#ff9f7a' : '#ffe08a'
          g.lineWidth = 2
          g.beginPath()
          g.arc(cx, cy, 10, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2)
          g.stroke()
        }
      })
    }
    if (this.wildwaterActive && this.wildwater?.throughPool) {
      g.fillStyle = 'rgba(96, 190, 236, 0.14)'
      g.fillRect(this.camera, this.cameraY, W, H)
    }
  }

  private renderTiles(g: CanvasRenderingContext2D) {
    const first = Math.max(0, Math.floor(this.camera / TILE))
    const last = Math.min(this.stage.cols - 1, first + Math.ceil(W / TILE) + 1)
    const world = this.world
    const ground = tilePattern(g, PLUMBER_ART.tile(world), 32)
    const block = tilePattern(
      g,
      `/images/arcade/save-the-plumber/tiles/world-${world}-block.webp`,
      32,
    )
    const ledge = tilePattern(
      g,
      `/images/arcade/save-the-plumber/tiles/world-${world}-ledge.webp`,
      32,
    )
    // Kelpglass painted textures; high contrast keeps the flat code fills.
    const kelpglass = this.highContrast
      ? null
      : tilePattern(g, KELPGLASS_ART.kelp, 32)
    const planks = this.highContrast
      ? null
      : tilePattern(g, KELPGLASS_ART.wreckPlanks, 32)
    const hull =
      !this.highContrast && this.stage.code === '2-2'
        ? tilePattern(g, BONEYARD_ART.hull, 32)
        : null
    const drydockHull =
      !this.highContrast &&
      !this.customLevel &&
      !this.endless &&
      this.stage.code === '2-4'
        ? tilePattern(g, DRYDOCK_ART.hull, 32)
        : null
    const canopyPlanks =
      !this.highContrast &&
      !this.customLevel &&
      !this.endless &&
      this.stage.code === '3-3'
        ? tilePattern(g, CANOPY_ART.planks, TILE)
        : null
    const culvert =
      !this.highContrast &&
      !this.customLevel &&
      !this.endless &&
      this.stage.code === 'sky-1'
        ? tilePattern(g, LAMPLIGHT_ART.culvert, LAMPLIGHT_CULVERT_TEXTURE)
        : null
    const moonpool =
      !this.highContrast && this.stage.code === '2-3'
        ? tilePattern(g, MOONPOOL_ART.masonry, 32)
        : null
    // Lightning Rod Run's painted girders replace the gallery's girder tiles.
    const rodGirders = this.rodRunSprite('girder') !== null
    const dropArt =
      !this.highContrast && !this.customLevel && !this.endless
        ? longDropArt(this.stage.code)
        : null
    const dropFloor = dropArt ? keyedSprite(dropArt.floor) : null
    const top = Math.max(0, Math.floor(this.cameraY / TILE))
    const bottom = Math.min(this.stage.rows - 1, top + Math.ceil(H / TILE) + 1)
    for (let row = top; row <= bottom; row++)
      for (let col = first; col <= last; col++) {
        const cell = row * this.stage.cols + col
        const s = this.solid[cell]!
        const x = col * TILE
        const y = row * TILE
        const chapel = this.inactiveSwitchBlocks.get(cell)
        if (chapel) {
          g.strokeStyle =
            chapel === '3-c'
              ? '#ffd263'
              : chapel === '4-c'
                ? '#73b8ff'
                : chapel === '6-c'
                  ? '#ff91c7'
                  : '#76e1ad'
          g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2)
        }
        if (!s) continue
        if (rodGirders && isRodRunGirderCell(col, row)) continue
        if (this.silicaHidden.has(cell)) continue
        const brittle =
          s === SOLID_BLOCK
            ? this.brittleFloors.find(
                (floor) =>
                  floor.row === row && col >= floor.from && col <= floor.to,
              )
            : undefined
        if (brittle) {
          g.fillStyle = this.highContrast ? '#ffffff' : '#c4b7ef'
          g.fillRect(x, y, TILE, TILE)
          g.strokeStyle = '#493568'
          g.beginPath()
          g.moveTo(x + 2, y)
          g.lineTo(x + 9, y + 7)
          g.lineTo(x + 5, y + 11)
          g.lineTo(x + 12, y + TILE)
          g.stroke()
          if (dropFloor) {
            const sw = dropFloor.width / (brittle.to - brittle.from + 1)
            g.drawImage(
              dropFloor.canvas,
              (col - brittle.from) * sw,
              0,
              sw,
              dropFloor.height,
              x,
              y,
              TILE,
              TILE,
            )
            g.fillStyle = '#d8cfff'
            g.fillRect(x, y, TILE, 2)
          }
          continue
        }
        if (this.crystalCells.has(cell)) {
          const above = this.solidAt(col, row - 1)
          drawGrownCrystal(g, x, y, col, row, above)
          const ledge = this.quartzProp('ledge')
          if (ledge) {
            // Keep the entire solid tile and the exposed landing edge legible.
            const rim = above ? 0 : 3
            g.drawImage(ledge.canvas, x, y + rim, TILE, TILE - rim)
          }
          continue
        }
        if (this.poweredRoseBlocks.has(cell)) {
          g.fillStyle = '#b94c88'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = '#ffb5dc'
          g.fillRect(x, y, TILE, 4)
          g.fillStyle = '#f7e3ff'
          g.fillRect(x + 3, y + 1, 5, 2)
          continue
        }
        const above = this.solidAt(col, row - 1)
        if (s === SOLID_WATER) {
          // A cider-barrel stage's vats hold cider, not seawater.
          const cider = this.ciderBarrels.length > 0
          g.fillStyle = cider
            ? 'rgba(196, 128, 46, 0.88)'
            : 'rgba(46, 128, 196, 0.86)'
          g.fillRect(x, y, TILE, TILE)
          if (above !== SOLID_WATER) {
            const wave = Math.sin(this.tick / 14 + col) * 1.5
            g.fillStyle = cider
              ? 'rgba(255, 226, 160, 0.85)'
              : 'rgba(200, 238, 255, 0.85)'
            g.fillRect(x, y + 1 + wave, TILE, 2)
            g.fillStyle = 'rgba(120, 200, 240, 0.6)'
            g.fillRect(x + ((this.tick / 3 + col * 5) % TILE), y + 5, 4, 1)
          }
          if (chapel) {
            g.strokeStyle = '#73b8ff'
            g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2)
          }
          continue
        }
        if (s === SOLID_SNOWBANK) {
          g.fillStyle = '#e9f5fc'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = '#b9d9eb'
          g.fillRect(x, y + 12, TILE, 4)
          g.fillStyle = '#fff'
          g.fillRect(x + 1, y + 2, TILE - 3, 4)
        } else if (s === SOLID_FRAGILE_ICE && this.crumblingRoots) {
          const cracks = this.fragileIce.get(row * this.stage.cols + col) ?? 0
          if (
            !drawSprite(
              g,
              PLUMBER_ART.prop('crumbling-root'),
              x + TILE / 2,
              y + TILE,
              TILE,
            )
          )
            drawCrumblingRoot(g, x, y, col)
          if (cracks) drawRootCracks(g, x, y, cracks / ROOT_CRUMBLE_TICKS)
        } else if (s === SOLID_FRAGILE_ICE) {
          const cracks = this.fragileIce.get(row * this.stage.cols + col) ?? 0
          g.fillStyle = cracks > 20 ? '#98b6d2' : '#b1e4f5'
          g.fillRect(x, y, TILE, TILE)
          g.strokeStyle = '#eaf9ff'
          g.beginPath()
          g.moveTo(x + 3, y + 1)
          g.lineTo(x + 9, y + 7)
          g.lineTo(x + 6, y + 13)
          if (cracks > 20) g.lineTo(x + 15, y + 15)
          g.stroke()
        } else if (
          s === SOLID_ICE &&
          this.stage.code === '7-1' &&
          !this.customLevel &&
          col >= NEON_ROOF_START
        ) {
          // Glazed rooftop tiles use the existing ice momentum, but read as
          // varnished night-market ceramics instead of snow-world ice.
          g.fillStyle = this.highContrast ? '#ffffff' : '#593877'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = this.highContrast ? '#202020' : '#ed91c8'
          g.fillRect(x, y, TILE, 3)
          g.fillStyle = '#2d193e'
          g.fillRect(x + TILE - 1, y + 3, 1, TILE - 3)
        } else if (s === SOLID_ICE) {
          g.fillStyle = '#89cbe2'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = '#d9f7ff'
          g.fillRect(x + 1, y + 1, TILE - 2, 3)
          g.fillStyle = 'rgba(51, 123, 174, 0.42)'
          g.fillRect(x + 2, y + 9, 5, 2)
          g.fillRect(x + 10, y + 12, 5, 2)
        } else if (isSlope(s)) {
          const leftY = y + slopeHeight(s, 0)
          const rightY = y + slopeHeight(s, TILE)
          g.fillStyle = ground ?? '#2f6f68'
          g.beginPath()
          g.moveTo(x, leftY)
          g.lineTo(x + TILE, rightY)
          g.lineTo(x + TILE, y + TILE)
          g.lineTo(x, y + TILE)
          g.closePath()
          g.fill()
          g.strokeStyle = '#f3e4a2'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(x, leftY)
          g.lineTo(x + TILE, rightY)
          g.stroke()
        } else if (s === SOLID_GROUND) {
          g.fillStyle =
            culvert && isLamplightCulvertCell(this.stage.code, col, row)
              ? culvert
              : (ground ?? '#2f6f68')
          g.fillRect(x, y, TILE, TILE)
          if (above !== SOLID_GROUND) {
            g.fillStyle = '#c7a473'
            g.fillRect(x, y, TILE, 5)
            g.fillStyle = '#f3e4a2'
            if (col % 3 === 0) g.fillRect(x + 5, y + 1, 5, 2)
          }
        } else if (s === SOLID_BLOCK && this.kelpCells.has(cell)) {
          const sway = Math.sin(this.tick / 30 + row * 0.7 + col) * 2
          if (kelpglass) {
            g.save()
            g.translate(sway, 0)
            g.fillStyle = kelpglass
            g.fillRect(x + 2, y, TILE - 4, TILE)
            g.restore()
          } else {
            g.fillStyle = 'rgba(64, 190, 150, 0.78)'
            g.fillRect(x + 3 + sway, y, TILE - 6, TILE)
            g.fillStyle = 'rgba(196, 255, 232, 0.7)'
            g.fillRect(x + 5 + sway, y + 2, 2, TILE - 4)
            g.fillStyle = 'rgba(40, 140, 110, 0.85)'
            g.fillRect(x + (row % 2 ? 9 : 1) + sway, y + 6, 6, 4)
          }
        } else if (
          s === SOLID_BLOCK &&
          planks &&
          isKelpWreckCell(this.stage.code, col, row)
        ) {
          g.fillStyle = planks
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = 'rgba(12, 40, 52, 0.28)'
          g.fillRect(x, y + TILE - 2, TILE, 2)
        } else if (
          s === SOLID_BLOCK &&
          hull &&
          isBoneyardHullCell(this.stage.code, col, row)
        ) {
          g.fillStyle = hull
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = 'rgba(12, 40, 52, 0.28)'
          g.fillRect(x, y + TILE - 2, TILE, 2)
        } else if (
          s === SOLID_BLOCK &&
          drydockHull &&
          isDrydockHullCell(this.stage.code, col, row)
        ) {
          g.fillStyle = drydockHull
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = 'rgba(12, 40, 52, 0.28)'
          g.fillRect(x, y + TILE - 2, TILE, 2)
        } else if (s === SOLID_BLOCK) {
          g.fillStyle = moonpool ?? block ?? ground ?? '#356b7b'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = 'rgba(12, 40, 52, 0.28)'
          g.fillRect(x, y + TILE - 2, TILE, 2)
          g.fillRect(x + TILE - 2, y, 2, TILE)
          if (!moonpool && !ground && !block) {
            g.fillStyle = '#5a93a0'
            g.fillRect(x + 2, y + 2, TILE - 4, 3)
          }
        } else if (s === SOLID_SLUICE) {
          if (this.echoGateSprite(col) && !this.sluiceOpenAt(col)) {
            // Echo Sluice's painted gate stands whole in renderEcho.
          } else if (this.sluiceOpenAt(col)) {
            g.fillStyle = 'rgba(92, 120, 140, 0.35)'
            g.fillRect(x + 1, y, TILE - 2, 3)
          } else if (
            !drawSprite(
              g,
              PLUMBER_ART.prop('sluice-gate'),
              x + TILE / 2,
              y + TILE,
              TILE,
            )
          ) {
            g.fillStyle = '#3f5868'
            g.fillRect(x, y, TILE, TILE)
            g.fillStyle = '#7fa3b8'
            g.fillRect(x + 3, y, 2, TILE)
            g.fillRect(x + TILE - 5, y, 2, TILE)
            g.fillStyle = '#26363f'
            g.fillRect(x, y + TILE - 2, TILE, 2)
          }
        } else if (s === SOLID_LOCK) {
          g.fillStyle = '#4a3b52'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = '#2a2033'
          g.fillRect(x, y + TILE - 2, TILE, 2)
          g.fillRect(x + TILE - 2, y, 2, TILE)
          g.fillStyle = '#d9a640'
          g.fillRect(x + 4, y + 5, TILE - 8, 8)
          g.strokeStyle = '#d9a640'
          g.lineWidth = 2
          g.strokeRect(x + 6, y + 2, TILE - 12, 4)
          g.fillStyle = '#2a2033'
          g.fillRect(x + 7, y + 7, 2, 4)
        } else if (s === SOLID_LADDER) {
          if (
            this.wildwater?.barnacles &&
            this.wildwaterCells.has(row * this.stage.cols + col)
          ) {
            if (
              this.stage.code === '2-f' &&
              !this.highContrast &&
              drawSprite(
                g,
                PLUMBER_ART.prop('bulwark-barnacle-holds'),
                x + TILE / 2,
                y + TILE,
                TILE,
              )
            )
              continue
            g.fillStyle = '#537e7a'
            g.fillRect(x + 3, y, TILE - 4, TILE)
            g.fillStyle = '#c0d4ad'
            g.fillRect(x + 2, y + 3, 7, 6)
            g.fillRect(x + 9, y + 10, 6, 5)
            g.fillStyle = '#42625f'
            g.fillRect(x + 4, y + 4, 3, 3)
            g.fillRect(x + 10, y + 11, 3, 2)
            continue
          }
          g.fillStyle = '#6b4a2b'
          g.fillRect(x + 2, y, 2, TILE)
          g.fillRect(x + TILE - 4, y, 2, TILE)
          g.fillStyle = '#d9b27a'
          g.fillRect(x + 3, y + 3, TILE - 6, 2)
          g.fillRect(x + 3, y + 11, TILE - 6, 2)
          if (above !== SOLID_LADDER) {
            g.fillStyle = '#f3e4a2'
            g.fillRect(x + 1, y, TILE - 2, 2)
          }
        } else if (s === SOLID_LEDGE) {
          if (this.cableWalks.length && this.cableWalkAt(col, row)) {
            // A haul cable: a taut braided line with a hanger every few tiles.
            g.fillStyle = '#3c3430'
            g.fillRect(x, y + 1, TILE, 3)
            g.fillStyle = '#9b8a72'
            g.fillRect(x + ((col * 5) % 8), y + 2, 4, 1)
            if (col % 6 === 0) {
              g.fillStyle = '#c9a35f'
              g.fillRect(x + 6, y - 3, 4, 4)
            }
            continue
          }
          if (this.wildwaterCells.has(row * this.stage.cols + col)) {
            if (this.stage.code === '8-2') {
              g.fillStyle = this.highContrast ? '#fff' : '#c6a36d'
              g.fillRect(x, y, TILE, 9)
              g.fillStyle = this.highContrast ? '#000' : '#614629'
              g.fillRect(x + 1, y + 2, TILE - 2, 6)
              g.fillStyle = this.highContrast ? '#fff' : '#f5dd9e'
              g.fillRect(x + 5, y + 4, 6, 2)
              continue
            }
            g.fillStyle = this.wildwater?.bloomPistons ? '#529c50' : '#8deeff'
            g.fillRect(x, y, TILE, 4)
            g.fillStyle = this.wildwater?.bloomPistons ? '#b6ed85' : '#e6fbff'
            g.fillRect(x + 2, y + 1, TILE - 4, 1)
            continue
          }
          g.fillStyle =
            (canopyPlanks && isCanopyPlankCell(this.stage.code, col, row)
              ? canopyPlanks
              : ledge) ?? '#c99a52'
          g.fillRect(x, y, TILE, 7)
          g.fillStyle = '#7a5a2f'
          g.fillRect(x, y + 6, TILE, 2)
          g.fillStyle = '#f3e4a2'
          g.fillRect(x + 3, y + 1, 3, 2)
        } else if (s === SOLID_BRIDGE) {
          const letter = this.customLevel
            ? undefined
            : this.stage.code === '7-1'
              ? neonSignLetter(col, row)
              : this.stage.code === LANTERN_COMET_NODE_ID
                ? lanternCometLetter(col, row)
                : undefined
          if (letter) {
            // The sign's lit and dark appearances share the actual collision
            // clock; a dim outline is never drawn as a solid standing surface.
            const left = this.bridgeLeftAt(col)
            g.strokeStyle = left ? '#ffe89f' : '#654b7a'
            g.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2)
            if (left) {
              g.fillStyle = this.highContrast ? '#fff' : '#b83e85'
              g.fillRect(x + 2, y + 2, TILE - 4, TILE - 4)
              g.fillStyle = '#fff7bf'
              g.fillRect(x, y, TILE, 2)
            }
            this.text(
              g,
              letter,
              x + TILE / 2,
              y + 13,
              10,
              left ? '#fff7bf' : '#917aa2',
            )
          } else if (!this.poolReflects(col, row))
            this.drawCrystalBridge(g, x, y, this.bridgeLeftAt(col))
        } else if (s === SOLID_BELT_LEFT || s === SOLID_BELT_RIGHT) {
          g.fillStyle = block ?? '#8e4a43'
          g.fillRect(x, y, TILE, TILE)
          g.fillStyle = '#3a2422'
          g.fillRect(x, y, TILE, 6)
          const dir = s === SOLID_BELT_RIGHT ? 1 : -1
          const run = (((this.tick * BELT * dir) % 8) + 8) % 8
          g.fillStyle = '#ffe08a'
          for (let k = -8; k < TILE; k += 8)
            g.fillRect(x + k + run, y + 2, 4, 2)
        } else if (s === SOLID_GATE) {
          g.fillStyle = 'rgba(94, 209, 195, 0.55)'
          g.fillRect(x + 2, y, TILE - 4, TILE)
          g.fillStyle = '#bdf0e6'
          g.fillRect(x + 4 + ((this.tick / 3 + row * 5) % 8), y, 2, TILE)
        } else if (s === SOLID_CRATE) {
          if (
            !drawSprite(
              g,
              PLUMBER_ART.prop('wooden-crate'),
              x + 8,
              y + TILE + 1,
              18,
            )
          ) {
            g.fillStyle = '#b07a3e'
            g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2)
            g.strokeStyle = '#6a4321'
            g.strokeRect(x + 2.5, y + 2.5, TILE - 5, TILE - 5)
          }
        } else if (s === SOLID_PIPE && above !== SOLID_PIPE) {
          let depth = 1
          while (this.solidAt(col, row + depth) === SOLID_PIPE) depth++
          const tall = depth * TILE
          if (
            !drawSprite(
              g,
              '/images/arcade/save-the-plumber/props/pipe-door.webp',
              x + 8,
              y + tall + 2,
              tall + 10,
            )
          ) {
            g.fillStyle = '#2f9a7f'
            g.fillRect(x - 2, y, TILE + 4, 6)
            g.fillRect(x, y + 6, TILE, tall - 6)
            g.fillStyle = '#1b5c4c'
            g.fillRect(x + 3, y + 1, TILE - 6, 3)
          }
          if (col === this.offbeatDoor?.col && row === this.offbeatDoor.row) {
            const open = this.offbeatDoorOpen
            g.fillStyle = open ? '#76e1ad' : '#d38a52'
            g.fillRect(x - 2, y - 3, TILE + 4, 3)
            this.text(
              g,
              open ? 'DOWN · OPEN' : 'OFF-BEAT',
              x + TILE / 2,
              y - 9,
              9,
              open ? '#76e1ad' : '#ffd98a',
            )
          }
        }
      }
  }

  private renderContrastEdges(g: CanvasRenderingContext2D) {
    const first = Math.max(0, Math.floor(this.camera / TILE))
    const last = Math.min(this.stage.cols, first + Math.ceil(W / TILE) + 2)
    const top = Math.max(0, Math.floor(this.cameraY / TILE))
    const bottom = Math.min(this.stage.rows, top + Math.ceil(H / TILE) + 2)
    g.save()
    for (let row = top; row < bottom; row++)
      for (let col = first; col < last; col++) {
        const solid = this.solidAt(col, row)
        if (isSlope(solid)) {
          g.strokeStyle = '#ffffff'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(col * TILE, row * TILE + slopeHeight(solid, 0))
          g.lineTo((col + 1) * TILE, row * TILE + slopeHeight(solid, TILE))
          g.stroke()
          continue
        }
        if (!isWall(solid) && solid !== SOLID_LEDGE && solid !== SOLID_WATER)
          continue
        const above = this.solidAt(col, row - 1)
        if (isWall(above) || above === solid) continue
        g.fillStyle = '#101820'
        g.fillRect(col * TILE, row * TILE, TILE, 4)
        g.fillStyle = solid === SOLID_WATER ? '#ffcf55' : '#ffffff'
        g.fillRect(col * TILE, row * TILE, TILE, 2)
      }
    g.restore()
  }

  /**
   * Airship Sorting Yard scenery behind the tiles: each ship's envelope and
   * its cords, the open hull under the crate deck (ribs and a keel, no
   * planking, so the drop shows through), the crane's lattice tower and jib,
   * and the sorting chute's guide rails. Code-drawn until the original art
   * for the yard is delivered.
   */
  private renderSortingYard(g: CanvasRenderingContext2D) {
    const yard = this.sortingYard
    if (!yard) return
    const left = this.camera - TILE * 4
    const right = this.camera + W + TILE * 4
    for (const ship of yard.ships) {
      const x0 = ship.from * TILE
      const x1 = (ship.to + 1) * TILE
      if (x1 < left || x0 > right) continue
      const deck = ship.deck * TILE
      const keel = deck + TILE * 4
      const mid = (x0 + x1) / 2
      const top = deck - TILE * 13
      const belly = deck - TILE * 8
      g.strokeStyle = 'rgba(60, 46, 38, 0.7)'
      g.lineWidth = 1
      g.beginPath()
      for (let k = 1; k < 6; k++) {
        const x = x0 + ((x1 - x0) * k) / 6
        g.moveTo(x, belly - 4)
        g.lineTo(x, deck)
      }
      g.stroke()
      g.fillStyle = '#b85c3c'
      g.beginPath()
      g.ellipse(
        mid,
        (top + belly) / 2,
        (x1 - x0) / 2,
        (belly - top) / 2,
        0,
        0,
        Math.PI * 2,
      )
      g.fill()
      g.fillStyle = '#e8c27a'
      for (let k = 1; k < 4; k++) {
        const x = x0 + ((x1 - x0) * k) / 4
        g.fillRect(x - 3, top + 6, 6, belly - top - 12)
      }
      this.text(
        g,
        ship.name,
        x0 + (x1 - x0) * 0.3,
        (top + belly) / 2 + 4,
        12,
        '#3c2a20',
      )
      g.strokeStyle = 'rgba(70, 48, 34, 0.75)'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x0 + TILE, deck + TILE)
      g.lineTo(x0 + TILE * 4, keel)
      g.lineTo(x1 - TILE * 4, keel)
      g.lineTo(x1 - TILE, deck + TILE)
      g.stroke()
      g.lineWidth = 2
      g.beginPath()
      for (let x = x0 + TILE * 3; x < x1 - TILE * 3; x += TILE * 3) {
        g.moveTo(x, deck + 2)
        g.quadraticCurveTo(x - 6, deck + TILE * 2.5, x, keel)
      }
      g.stroke()
      this.text(g, ship.name, x0 + TILE * 6, keel - 4, 9, '#f4d9a0')
    }
    const crane = yard.crane
    const towerX = (crane.col + 0.5) * TILE
    const hook = this.platforms.find((deck) => deck.trapeze)
    if (hook && towerX > left - TILE * 12 && towerX < right + TILE * 12) {
      const cab = crane.row * TILE
      const jib = hook.baseY - TILE
      g.strokeStyle = '#6b4a2e'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(towerX - 10, cab)
      g.lineTo(towerX - 10, jib)
      g.moveTo(towerX + 10, cab)
      g.lineTo(towerX + 10, jib)
      for (let y = cab; y > jib + 12; y -= 24) {
        g.moveTo(towerX - 10, y)
        g.lineTo(towerX + 10, y - 12)
        g.lineTo(towerX - 10, y - 24)
      }
      g.moveTo(towerX - TILE * 4, jib)
      g.lineTo(hook.baseX + 6, jib)
      g.moveTo(towerX - TILE * 4, jib + 8)
      g.lineTo(hook.baseX + 6, jib + 8)
      for (let x = towerX - TILE * 4; x < hook.baseX; x += 16) {
        g.moveTo(x, jib + 8)
        g.lineTo(x + 8, jib)
        g.lineTo(x + 16, jib + 8)
      }
      g.stroke()
      g.fillStyle = '#4a3a30'
      g.fillRect(towerX - TILE * 5, jib - 2, TILE * 1.5, 16)
      g.fillStyle = '#d4943f'
      g.fillRect(towerX - 14, cab - TILE * 2.5, 28, TILE * 1.5)
      g.fillStyle = '#9fd8e8'
      g.fillRect(towerX - 9, cab - TILE * 2.2, 18, 8)
      g.fillStyle = '#3c3430'
      g.fillRect(hook.baseX - 4, jib - 2, 8, 12)
    }
    const chute = yard.chute
    const c0 = chute.from * TILE
    const c1 = (chute.to + 1) * TILE
    if (c1 > left && c0 < right) {
      g.strokeStyle = 'rgba(96, 78, 60, 0.55)'
      g.lineWidth = 3
      g.beginPath()
      for (const lift of [0, TILE * 3]) {
        g.moveTo(c0, chute.top * TILE + lift)
        g.lineTo(c1, chute.bottom * TILE + lift - TILE * 3)
      }
      g.stroke()
      this.text(
        g,
        'SORTING CHUTE',
        (c0 + c1) / 2,
        chute.top * TILE + 12,
        10,
        '#ffd98a',
      )
    }
  }

  /** Ship two's sorting bay: a striped, stencilled deck where parcels land. */
  private renderSortingBay(g: CanvasRenderingContext2D) {
    const parcel = this.gearParcel
    if (!parcel) return
    const { bay } = parcel
    const x0 = bay.from * TILE
    const x1 = (bay.to + 1) * TILE
    if (x1 < this.camera - TILE || x0 > this.camera + W + TILE) return
    const y = bay.row * TILE
    for (let x = x0; x < x1; x += 8) {
      g.fillStyle = (x / 8) % 2 ? '#f2c14e' : '#2f2a26'
      g.fillRect(x, y, 8, 3)
    }
    if (!this.parcelDelivered)
      this.text(g, 'SORTING BAY', (x0 + x1) / 2, y + 12, 8, '#ffe8b0')
  }

  /**
   * A deck crate: a slatted crate two tiles wide. It shudders while it
   * creaks under her, and one falling upward trails rising streaks.
   */
  private renderSortingCrate(g: CanvasRenderingContext2D, p: Platform) {
    const crate = p.sorting
    if (!crate || crate.state === 'gone') return
    const shake =
      crate.state === 'creak' ? (Math.floor(this.tick / 2) % 2 ? 1 : -1) : 0
    const x = p.x + shake
    const painted = this.airshipSprite('crate')
    for (let k = 0; k < 2; k++)
      if (painted) g.drawImage(painted.canvas, x + k * TILE, p.y, TILE, TILE)
      else if (
        !drawSprite(
          g,
          PLUMBER_ART.prop('wooden-crate'),
          x + (k + 0.5) * TILE,
          p.y + TILE,
          TILE,
        )
      ) {
        g.fillStyle = '#a8743c'
        g.fillRect(x + k * TILE, p.y, TILE, TILE)
        g.fillStyle = '#6e4724'
        g.fillRect(x + k * TILE, p.y + 7, TILE, 2)
        g.fillRect(x + k * TILE, p.y, 2, TILE)
      }
    g.fillStyle = crate.state === 'creak' ? '#ff9a6a' : '#f6d9a0'
    g.fillRect(x, p.y, p.w, 2)
    if (crate.state === 'creak') {
      g.fillStyle = '#ffd98a'
      g.fillRect(x, p.y - 4, (p.w * crate.timer) / SORTING_CRATE_REST, 2)
    }
    if (crate.up && crate.state === 'fall') {
      g.fillStyle = 'rgba(141, 238, 255, 0.7)'
      for (let k = 0; k < 3; k++)
        g.fillRect(
          x + 4 + k * 11,
          p.y + TILE + 2 + ((this.tick + k * 5) % 12),
          2,
          8,
        )
    }
  }

  /**
   * The sorting crane's hook: twin cables from the jib tip to a hook block
   * over a crate pallet she rides. It glows as it reaches either end.
   */
  private renderCraneHook(g: CanvasRenderingContext2D, p: Platform) {
    const swing = p.trapeze!
    const nearEnd =
      Math.abs((this.tick % (swing.period / 2)) - swing.period / 4) <= 8
    const centre = p.x + p.w / 2
    const painted = this.airshipSprite('hook')
    if (painted) {
      const { x, y, w, h } = airshipHookSprite(
        p,
        painted.height / painted.width,
      )
      g.strokeStyle = nearEnd ? '#ffe498' : '#3c3430'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(p.baseX - 2, p.baseY)
      g.lineTo(centre - 2, y + 1)
      g.moveTo(p.baseX + 2, p.baseY)
      g.lineTo(centre + 2, y + 1)
      g.stroke()
      g.drawImage(painted.canvas, x, y, w, h)
      if (nearEnd) {
        g.fillStyle = 'rgba(255, 240, 163, 0.85)'
        g.fillRect(p.x, p.y, p.w, 2)
      }
      return
    }
    const blockY = p.y - 12
    g.strokeStyle = nearEnd ? '#ffe498' : '#3c3430'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(p.baseX - 2, p.baseY)
    g.lineTo(centre - 2, blockY)
    g.moveTo(p.baseX + 2, p.baseY)
    g.lineTo(centre + 2, blockY)
    g.moveTo(centre, blockY + 4)
    g.lineTo(p.x + 2, p.y)
    g.moveTo(centre, blockY + 4)
    g.lineTo(p.x + p.w - 2, p.y)
    g.stroke()
    g.fillStyle = '#d4943f'
    g.fillRect(centre - 5, blockY - 4, 10, 8)
    g.fillStyle = '#6b4a2e'
    g.fillRect(p.x, p.y, p.w, 5)
    g.fillStyle = nearEnd ? '#fff0a3' : '#e7ae62'
    g.fillRect(p.x, p.y, p.w, 2)
  }

  /** Thunder Station's art, unless painted art is off for this run. */
  private thunderArtHere() {
    if (this.highContrast || this.customLevel || this.endless) return null
    return thunderArt(this.stage.code)
  }

  /** A keyed Airship Sorting Yard prop, or null until its art is delivered. */
  private airshipSprite(key: 'crate' | 'parcel' | 'hook') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = airshipArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** The Gear's parcel: a crate stamped with a golden cog and tied with string. */
  private drawGearParcel(g: CanvasRenderingContext2D, x: number, y: number) {
    const parcel = this.airshipSprite('parcel')
      ? airshipArt(this.stage.code)
      : null
    if (parcel && drawSprite(g, parcel.parcel, x, y, 18)) return
    if (!drawSprite(g, PLUMBER_ART.prop('wooden-crate'), x, y, 18)) {
      g.fillStyle = '#b07a3e'
      g.fillRect(x - 9, y - 18, 18, 18)
    }
    g.fillStyle = '#d8c79a'
    g.fillRect(x - 1, y - 18, 2, 18)
    g.fillRect(x - 9, y - 10, 18, 2)
    this.drawCog(g, x, y - 9, 4, this.tick / 60, false)
  }

  /**
   * A cable car: a painted cabin hung from a pulley on its haul rope. She
   * rides on its flat roof, so the roof is the deck. Canvas-drawn until the
   * original Ropeway Home art is delivered.
   */
  private renderCableCar(g: CanvasRenderingContext2D, p: Platform) {
    const run = p.cable
    if (!run) return
    // Gondola Keep's painted basket hangs its rim (the deck) lower under the
    // pulley than the code-drawn cabin's roof, so the haul rope runs higher.
    const basket = this.gondolaSprite('gondola')
    const basketBox = basket
      ? gondolaBasketSprite(p, basket.height / basket.width)
      : null
    const rope = basketBox ? basketBox.rope : 30
    const half = p.w / 2
    g.strokeStyle = '#3c3430'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(run.fromX + half, run.fromY - rope)
    g.lineTo(run.toX + half, run.toY - rope)
    g.stroke()
    for (const [x, y] of [
      [run.fromX, run.fromY],
      [run.toX, run.toY],
    ] as const) {
      g.fillStyle = '#5b4636'
      g.fillRect(x + half - 6, y - rope - 6, 12, 8)
    }
    if (basket && basketBox) {
      g.drawImage(
        basket.canvas,
        basketBox.x,
        basketBox.y,
        basketBox.w,
        basketBox.h,
      )
      return
    }
    const carArt =
      !this.highContrast && !this.customLevel && !this.endless
        ? ropewayArt(this.stage.code)?.car
        : null
    const car = carArt ? keyedSprite(carArt) : null
    if (car) {
      // The painted roof plate is the standing line; pulley meets the cable.
      const { x, y, w, h } = ropewayCarSprite(p, car.height / car.width)
      g.drawImage(car.canvas, x, y, w, h)
      return
    }
    const cx = p.x + half
    g.fillStyle = '#c9a35f'
    g.beginPath()
    g.arc(cx, p.y - rope, 4, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#5b4636'
    g.fillRect(cx - 1, p.y - rope, 2, rope)
    // The roof she stands on, then the cabin hanging beneath it.
    g.fillStyle = '#d9604a'
    g.fillRect(p.x, p.y, p.w, 5)
    g.fillStyle = '#f0d9a8'
    g.fillRect(p.x + 3, p.y + 5, p.w - 6, 17)
    g.fillStyle = '#7fb8c9'
    for (let k = 0; k < 3; k++) g.fillRect(p.x + 7 + k * 13, p.y + 9, 9, 7)
    g.fillStyle = '#d9604a'
    g.fillRect(p.x + 3, p.y + 21, p.w - 6, 3)
  }

  /**
   * Lightning rods: an iron rod with a brass tip on its floor. While it hums
   * the tip glows and sparks and the floor it will strike lights up (amber
   * and wider for a heroine in Ballast Boots); the strike is a jagged bolt
   * down onto the tip, or bent onto her when the boots draw it.
   */
  private renderLightningRods(g: CanvasRenderingContext2D) {
    if (!this.lightningRods.length) return
    const hero = this.hero
    const booted = this.power === 'ballast'
    const painted = this.rodRunSprite('rod')
    for (const rod of this.lightningRods) {
      const x = (rod.col + 0.5) * TILE
      const base = rod.row * TILE
      if (x < this.camera - W * 0.2 || x > this.camera + W * 1.2) continue
      if (base < this.cameraY - TILE || base > this.cameraY + H + 6 * TILE)
        continue
      const tip = base - 38
      const state = lightningRodState(rod, this.tick)
      const at = lightningRodPhase(rod, this.tick)
      if (painted) {
        const h = ROD_RUN_ROD_HEIGHT
        const w = (painted.width / painted.height) * h
        g.drawImage(painted.canvas, x - w / 2, base - h, w, h)
      } else {
        g.fillStyle = '#3a3f4f'
        g.fillRect(x - 6, base - 3, 12, 3)
        g.fillRect(x - 1.5, tip, 3, base - tip)
      }
      if (state === 'hum') {
        const reach = booted ? ROD_PULL : ROD_REACH
        const pulse = 0.35 + 0.25 * Math.sin(this.tick * 0.6)
        g.fillStyle = booted
          ? `rgba(255, 176, 64, ${pulse + 0.2})`
          : `rgba(140, 210, 255, ${pulse + 0.2})`
        g.fillRect(x - reach, base - 4, reach * 2, 4)
        g.fillStyle = `rgba(190, 230, 255, ${pulse * 0.6})`
        g.beginPath()
        g.arc(x, tip, 9 + 3 * Math.sin(this.tick * 0.6), 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = `rgba(200, 236, 255, ${0.5 + pulse})`
        g.lineWidth = 1
        for (let k = 0; k < 3; k++) {
          const angle = this.tick * 0.31 + (k * Math.PI * 2) / 3
          g.beginPath()
          g.moveTo(x, tip)
          g.lineTo(x + Math.cos(angle) * 8, tip + Math.sin(angle) * 6)
          g.stroke()
        }
      }
      if (!painted || state !== 'idle') {
        // The painted cone is the idle tip; hum and strike still light it.
        g.fillStyle = state === 'idle' ? '#c99a4b' : '#fff6c8'
        g.beginPath()
        g.arc(x, tip, state === 'idle' ? 3 : 4, 0, Math.PI * 2)
        g.fill()
      }
      if (state !== 'strike') continue
      const feet = hero.y + TALL
      const drawn =
        booted &&
        Math.abs(hero.x - x) < ROD_PULL &&
        feet > base - ROD_HEIGHT * TILE + 1 &&
        feet <= base + 2
      const endX = drawn ? hero.x : x
      const endY = drawn ? hero.y + TALL / 2 : tip
      const top = Math.max(this.cameraY, base - (ROD_HEIGHT + 0.6) * TILE)
      const fade = 1 - (at - (rod.period - ROD_BOLT)) / ROD_BOLT
      g.fillStyle = `rgba(220, 240, 255, ${0.35 * fade})`
      g.fillRect(x - ROD_REACH, top, ROD_REACH * 2, base - top)
      for (const [width, colour] of [
        [7, `rgba(120, 190, 255, ${0.6 * fade})`],
        [2, `rgba(255, 255, 255, ${fade})`],
      ] as const) {
        g.strokeStyle = colour
        g.lineWidth = width
        g.beginPath()
        g.moveTo(x + 4, top)
        for (let k = 1; k < 6; k++) {
          const f = k / 6
          const jag = ((rod.col * 7 + k * 13 + this.tick) % 9) - 4
          g.lineTo(x + (endX - x) * f + jag, top + (endY - top) * f)
        }
        g.lineTo(endX, endY)
        g.stroke()
      }
    }
  }

  /** The code of the course when its painted props may draw, else ''. */
  private get paintedCode(): string {
    return this.highContrast || this.customLevel || this.endless
      ? ''
      : this.stage.code
  }

  /** Sky-6: water climbs behind the course until the source is turned. */
  private renderHeadwaterFalls(g: CanvasRenderingContext2D) {
    const rise = this.sourceTurned || this.downstream ? -1 : 1
    const seen = (from: number, to: number) =>
      (to + 1) * TILE > this.camera - 8 && from * TILE < this.camera + W + 8
    const art = headwaterArt(this.paintedCode)
    const sheet = art ? stagePlate(art.falls) : null
    for (const fall of HEADWATER_FALLS)
      if (seen(fall.from, fall.to))
        drawHeadwaterFall(g, fall, TILE, this.tick, rise, sheet)
    const { spring } = HEADWATER_SOURCE
    if (seen(spring.col - 5, spring.col + 5)) {
      const x = (spring.col + 0.5) * TILE
      const floor = spring.row * TILE
      if (!art || !drawSprite(g, art.spring, x, floor + 3, 52))
        drawHeadwaterSpring(g, x, floor, this.tick)
    }
  }

  /** The upper sky's painted props, over the terrain and behind play. */
  private renderUpperSkyArt(g: CanvasRenderingContext2D) {
    const code = this.paintedCode
    const cloudwell = cloudwellArt(code)
    if (cloudwell) {
      const bank = keyedSprite(cloudwell.bank)
      if (bank)
        for (const { x, y, w, h } of cloudwellBankSlots())
          g.drawImage(bank.canvas, x, y, w, h)
      for (const { x, y } of cloudwellVentSlots())
        drawSprite(g, cloudwell.vent, x - 8, y, 54)
      const rim = cloudwellRimSlot()
      drawSprite(g, cloudwell.rim, rim.x, rim.y, 44)
    }
    const headwater = headwaterArt(code)
    if (headwater) {
      const islet = keyedSprite(headwater.islet)
      if (islet)
        for (const { x, y, w, h } of headwaterIsletSlots())
          g.drawImage(islet.canvas, x, y, w, h)
    }
    const comet = lanternCometArt(code)
    if (comet) {
      const barge = keyedSprite(comet.barge)
      if (barge)
        for (const { x, y, w, h } of lanternBargeSlots())
          g.drawImage(barge.canvas, x, y, w, h)
      const crate = keyedSprite(comet.block)
      if (crate)
        for (const { x, y, w, h } of lanternCrateSlots())
          g.drawImage(crate.canvas, x, y, w, h)
    }
  }

  /** A comet with its lantern head at (`x`, `y`): painted, or drawn in code. */
  private drawComet(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    length: number,
  ) {
    const art = lanternCometArt(this.paintedCode)
    const sprite = art ? keyedSprite(art.comet) : null
    if (!sprite) return drawLanternComet(g, x, y, length, this.tick)
    const w = Math.min(length, 190) / LANTERN_COMET_HEAD.x
    const h = (sprite.height / sprite.width) * w
    const flicker = 1 + Math.sin(this.tick / 5) * 0.015
    g.drawImage(
      sprite.canvas,
      x - LANTERN_COMET_HEAD.x * w * flicker,
      y - LANTERN_COMET_HEAD.y * h,
      w * flicker,
      h,
    )
  }

  /** Lantern Comet: each pass over the signs, and the one that leads the Test. */
  private renderComets(g: CanvasRenderingContext2D) {
    const y = this.cameraY + 64
    for (const tail of this.cometTails) {
      const left = tail.from * TILE
      const right = (tail.to + 1) * TILE
      for (
        let head = left + ((tail.speed * this.tick) % tail.spacing);
        head < right + tail.length;
        head += tail.spacing
      )
        if (head > this.camera - 30 && head < this.camera + W + tail.length)
          this.drawComet(g, head, y, tail.length)
    }
    if (this.cometScroll && this.scrollRail !== null) {
      const { head, from } = COMET_SCROLL_LIT
      this.drawComet(g, this.scrollRail + head, y, head - from)
    }
  }

  /** A raindrop platform: the painted lens, tinted and lit in its lane's colour. */
  private drawRaindrop(g: CanvasRenderingContext2D, p: Platform) {
    const art = prismRainArt(this.paintedCode)
    const drop = art ? keyedSprite(art.drop) : null
    if (drop) {
      const h = (drop.height / drop.width) * p.w
      g.drawImage(drop.canvas, p.x, p.y, p.w, h)
    }
    drawPrismDrop(g, p.x, p.y, p.w, p.drop!.lane)
  }

  /** Updrafts: pale streaks rising through the column of air. */
  private renderUpdrafts(g: CanvasRenderingContext2D) {
    if (this.sourceTurned) return
    const t = this.tick
    g.strokeStyle = 'rgba(230, 246, 255, 0.6)'
    g.lineWidth = 1.5
    for (const draft of this.updrafts) {
      const top = draft.top * TILE
      const height = (draft.bottom + 1 - draft.top) * TILE
      for (let col = draft.from; col <= draft.to; col++)
        for (let k = 0; k < 3; k++) {
          const x = col * TILE + 4 + ((k * 5 + col * 3) % 9)
          const y = top + height - ((t * 2 + k * 41 + col * 23) % height)
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x, y - 10)
          g.stroke()
        }
    }
  }

  private quartzProp(key: 'warden' | 'ledge' | 'bell') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = quartzKeepArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** A keyed Echo Sluice prop, or null until its art is delivered. */
  private echoSluiceProp(key: 'gate' | 'hush' | 'control') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = echoSluiceArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** An Echo Sluice painted room plate, or null until it is delivered. */
  private echoSluicePlate(key: 'gallery') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = echoSluiceArt(this.stage.code)
    return art ? stagePlate(art[key]) : null
  }

  /** The painted plate for the echo gate in `col`, or null. */
  private echoGateSprite(col: number) {
    const gate = this.echoGateAt(col)
    if (!gate) return null
    return this.echoSluiceProp(gate.hush ? 'hush' : 'gate')
  }

  /** A keyed Glowpipe Caverns prop, or null until its art is delivered. */
  private glowpipeProp(key: 'pipe' | 'stone' | 'dead') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = glowpipeArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** A keyed Hall of Hums prop, or null until its art is delivered. */
  private hallOfHumsProp(key: 'door' | 'haunt') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = hallOfHumsArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /**
   * The hall's painted rooms: the damask door gallery tiled through every
   * room, the organ bays in the Organ Alcove (behind its loft and its
   * checkpoint) and the gallery again, darker, in the whispering gallery.
   * Walls, pipes, the loft, doors, haunts and shades stay authored.
   */
  private renderHallOfHumsBackdrops(
    g: CanvasRenderingContext2D,
    art: NonNullable<ReturnType<typeof hallOfHumsArt>>,
  ) {
    const left = this.camera - TILE
    const right = this.camera + W + TILE
    const visible = (slot: { x: number; w: number }) =>
      slot.x < right && slot.x + slot.w > left
    const gallery = stagePlate(art.gallery)
    if (gallery) {
      const iw = gallery.naturalWidth || gallery.width
      const ih = gallery.naturalHeight || gallery.height
      for (const slot of hallOfHumsRoomBackdrops()) {
        if (!visible(slot)) continue
        for (const piece of hallOfHumsGalleryTiles(iw, ih, slot))
          if (visible(piece))
            g.drawImage(
              gallery,
              piece.sx,
              piece.sy,
              piece.sw,
              piece.sh,
              piece.x,
              piece.y,
              piece.w,
              piece.h,
            )
        g.fillStyle = `rgba(14, 8, 24, ${HALL_OF_HUMS_ROOM_SHADE})`
        g.fillRect(slot.x, slot.y, slot.w, slot.h)
      }
      const dome = hallOfHumsWhisperBackdrop()
      if (visible(dome)) {
        const { sx, sy, sw, sh } = hallOfHumsWhisperCrop(iw, ih)
        if (sw > 0 && sh > 0) {
          g.drawImage(gallery, sx, sy, sw, sh, dome.x, dome.y, dome.w, dome.h)
          g.fillStyle = `rgba(8, 6, 18, ${HALL_OF_HUMS_WHISPER_SHADE})`
          g.fillRect(dome.x, dome.y, dome.w, dome.h)
        }
      }
    }
    const organ = stagePlate(art.organ)
    if (organ)
      for (const bay of hallOfHumsOrganBays(
        organ.naturalWidth || organ.width,
        organ.naturalHeight || organ.height,
      ))
        if (visible(bay))
          g.drawImage(
            organ,
            bay.sx,
            bay.sy,
            bay.sw,
            bay.sh,
            bay.x,
            bay.y,
            bay.w,
            bay.h,
          )
  }

  /**
   * A haunted teacup: the painted haunt once delivered (Hall of Hums only),
   * else the code-drawn cup. The chip mark, songs and labels stay drawn.
   */
  private drawHumTeacup(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: number,
    alpha: number,
    chipped = false,
  ) {
    const painted = this.hallOfHumsProp('haunt')
    if (!painted) {
      drawTeacup(g, x, y, dir, this.tick, alpha)
      if (chipped) {
        g.fillStyle = '#f8c76f'
        g.fillRect(x - 8, y - 15, 16, 2)
        g.fillStyle = '#3d3354'
        g.fillRect(x + 3, y - 15, 4, 3)
      }
      return
    }
    const box = hallOfHumsHauntSprite(x, y, dir, painted.width / painted.height)
    g.save()
    g.globalAlpha *= alpha
    g.translate(box.x + (box.flip ? box.w : 0), box.y)
    if (box.flip) g.scale(-1, 1)
    g.drawImage(painted.canvas, 0, 0, box.w, box.h)
    g.restore()
    if (!chipped) return
    // The chip: a dark bite out of the rim with a gold glint beside it, so
    // the chipped haunt still stands apart from the plain decoys.
    const { x: cx, y: cy } = box.chip
    g.fillStyle = '#f8c76f'
    g.fillRect(cx - 7, cy - 1, 4, 2)
    g.fillRect(cx + 3, cy - 1, 4, 2)
    g.fillStyle = '#3d3354'
    g.beginPath()
    g.moveTo(cx - 3, cy - 1)
    g.lineTo(cx + 3, cy - 1)
    g.lineTo(cx, cy + 4)
    g.closePath()
    g.fill()
  }

  /** The DO-RE-MI-SOL-LA door prop: painted (Hall of Hums), else the valve. */
  private drawHumDoorProp(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    note: number,
  ) {
    const painted = this.hallOfHumsProp('door')
    if (!painted) {
      drawSprite(g, PLUMBER_ART.prop('goal-valve'), x, y, 48)
      return
    }
    const door = hallOfHumsDoorSprite(x, y, painted.width / painted.height)
    g.drawImage(painted.canvas, door.x, door.y, door.w, door.h)
    // The note's colour tints the leaf and caps the lintel, so each door's
    // pitch reads without hearing it; the note cue still draws above.
    const color = HUM_NOTES[note]!.color
    g.save()
    g.globalAlpha *= 0.32
    g.fillStyle = color
    g.fillRect(door.leaf.x, door.leaf.y, door.leaf.w, door.leaf.h)
    g.restore()
    g.fillStyle = color
    g.fillRect(door.x, door.y - 1, door.w, 3)
  }

  /** A keyed Silica Steps prop, or null until its art is delivered. */
  private silicaSprite(key: 'face' | 'prism' | 'arch') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = silicaArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** A keyed Gondola Keep prop, or null until its art is delivered. */
  private gondolaSprite(key: 'weathercock' | 'gondola' | 'blade') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = gondolaArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /**
   * Echo bells: a quartz bell hung from a chain over its chamber. While it
   * tilts it rocks, and a band lights across the chamber at the height of
   * the coming ring with its answer (DUCK or JUMP); a ring's shockwaves
   * are bright arcs running along the floor.
   */
  private renderEchoBells(g: CanvasRenderingContext2D) {
    if (!this.echoBells.length) return
    for (const bell of this.echoBells) {
      const x = (bell.col + 0.5) * TILE
      const base = bell.row * TILE
      if (x < this.camera - W * 0.6 || x > this.camera + W * 1.6) continue
      const tilting = echoBellTilting(bell, this.tick)
      const at = echoBellPhase(bell, this.tick)
      const coming = echoBellPeal(bell, this.tick, 1)
      const top = base - 92
      if (tilting) {
        const pulse = 0.25 + 0.2 * Math.sin(this.tick * 0.7)
        const y =
          base - (coming === 'high' ? ECHO_BELL_HIGH : ECHO_BELL_LOW) - 3
        g.fillStyle =
          coming === 'high'
            ? `rgba(196, 164, 255, ${pulse})`
            : `rgba(150, 232, 255, ${pulse})`
        g.fillRect(bell.from * TILE, y, (bell.to + 1 - bell.from) * TILE, 6)
        this.text(
          g,
          coming === 'high' ? 'HIGH RING · DUCK' : 'LOW RING · JUMP',
          x,
          top - 6,
          9,
          coming === 'high' ? '#e4d5ff' : '#c8f4ff',
        )
      }
      const swing = tilting
        ? Math.sin(this.tick * 0.5) * 0.35
        : at < 24
          ? Math.sin(at * 0.5) * 0.25 * (1 - at / 24)
          : 0
      g.strokeStyle = '#6d6690'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, top)
      g.lineTo(x, top + 14)
      g.stroke()
      g.save()
      g.translate(x, top + 14)
      g.rotate(swing)
      const painted = this.quartzProp('bell')
      if (painted) {
        const h = 27
        const w = (h * painted.width) / painted.height
        if (at < 12) g.filter = 'brightness(1.4)'
        g.drawImage(painted.canvas, -w / 2, -2, w, h)
      } else {
        g.fillStyle = at < 12 ? '#f4eeff' : '#b9a8e8'
        g.strokeStyle = '#4b3f78'
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(-5, 0)
        g.lineTo(5, 0)
        g.lineTo(11, 18)
        g.lineTo(-11, 18)
        g.closePath()
        g.fill()
        g.stroke()
        g.fillStyle = '#4b3f78'
        g.beginPath()
        g.arc(0, 20, 3, 0, Math.PI * 2)
        g.fill()
      }
      g.restore()
      for (const wave of echoBellWaves(bell, this.tick)) {
        g.strokeStyle = wave.y < base - 10 ? '#e4d5ff' : '#c8f4ff'
        g.lineWidth = 3
        g.beginPath()
        g.arc(
          wave.x,
          wave.y,
          5,
          wave.dir > 0 ? -Math.PI / 2 : Math.PI / 2,
          wave.dir > 0 ? Math.PI / 2 : (Math.PI * 3) / 2,
        )
        g.stroke()
      }
    }
  }

  /** A keyed Lightning Rod Run prop, or null until its art is delivered. */
  private rodRunSprite(key: 'rod' | 'transformer' | 'girder') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = rodRunArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** The storm gallery's painted lattice girders over their girder tiles. */
  private renderRodRunGirders(g: CanvasRenderingContext2D) {
    const girder = this.rodRunSprite('girder')
    if (!girder) return
    for (const d of rodRunGirderDraws(girder.width, girder.height))
      g.drawImage(
        girder.canvas,
        d.sx,
        0,
        d.sw,
        girder.height,
        d.x,
        d.y,
        d.w,
        d.h,
      )
  }

  /** A keyed Windmill Platform prop, or null until its art is delivered. */
  private windmillSprite(key: 'sail' | 'cloud') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = windmillArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** The painted cloud island over Windmill Platform's cloud ledge. */
  private renderWindmillCloud(g: CanvasRenderingContext2D) {
    const cloud = this.windmillSprite('cloud')
    if (!cloud) return
    const { x, y, w, h } = windmillCloudSprite(cloud.height / cloud.width)
    g.drawImage(cloud.canvas, x, y, w, h)
  }

  /**
   * Windmill Platform's wheels: canvas sails from the hub to each sail deck,
   * or a toothed gear wheel with a tooth under each deck.
   */
  private renderMillWheels(g: CanvasRenderingContext2D) {
    for (const wheel of this.millWheels) {
      const x = wheel.col * TILE
      const y = wheel.row * TILE
      const decks = this.platforms.filter(
        (p) => p.mill && p.baseX === x && p.baseY === y,
      )
      if (wheel.look === 'sail') {
        const blade = this.windmillSprite('sail')
        const upright = blade ? null : this.gondolaSprite('blade')
        for (const deck of decks) {
          const tipX = deck.x + deck.w / 2
          const tipY = deck.y + 4
          const angle = Math.atan2(tipY - y, tipX - x)
          if (upright) {
            // Gondola Keep's painted blade stands upright in its render: its
            // spar runs from the hub (its foot) out to the sail deck.
            const length = Math.hypot(tipX - x, tipY - y)
            const width = (length * upright.width) / upright.height
            g.save()
            g.translate(x, y)
            g.rotate(angle + Math.PI / 2)
            g.drawImage(
              upright.canvas,
              -GONDOLA_BLADE_SPAR * width,
              -length,
              width,
              length,
            )
            g.restore()
            continue
          }
          if (blade) {
            // The painted blade's spar runs from the hub to its sail deck.
            const length = Math.hypot(tipX - x, tipY - y)
            const height = (length * blade.height) / blade.width
            g.save()
            g.translate(x, y)
            g.rotate(angle)
            g.drawImage(
              blade.canvas,
              0,
              -WINDMILL_SAIL_SPAR * height,
              length,
              height,
            )
            g.restore()
            continue
          }
          const nx = -Math.sin(angle) * 9
          const ny = Math.cos(angle) * 9
          g.fillStyle = 'rgba(246, 236, 210, 0.85)'
          g.strokeStyle = '#6b4a35'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(x + nx * 0.3, y + ny * 0.3)
          g.lineTo(tipX + nx, tipY + ny)
          g.lineTo(tipX - nx * 0.2, tipY - ny * 0.2)
          g.lineTo(x, y)
          g.closePath()
          g.fill()
          g.stroke()
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(tipX, tipY)
          g.stroke()
        }
        g.fillStyle = '#c99a4b'
        g.beginPath()
        g.arc(x, y, 12, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#6b4a35'
        g.beginPath()
        g.arc(x, y, 4, 0, Math.PI * 2)
        g.fill()
        continue
      }
      const radius = wheel.radius * TILE
      g.strokeStyle = '#8a5a34'
      g.lineWidth = 5
      g.beginPath()
      g.arc(x, y, radius - 6, 0, Math.PI * 2)
      g.stroke()
      g.lineWidth = 3
      for (const deck of decks) {
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(deck.x + deck.w / 2, deck.y + 4)
        g.stroke()
      }
      g.fillStyle = '#b07a43'
      g.beginPath()
      g.arc(x, y, 7, 0, Math.PI * 2)
      g.fill()
    }
  }

  /**
   * Cables Snap Loose: each loose cable turns over its step like a skipping
   * rope, low and bright as it sweeps her feet, thin and dim overhead.
   */
  private renderSkipRopes(g: CanvasRenderingContext2D) {
    const ropes = this.wildwaterActive ? this.wildwater?.skipRopes : undefined
    if (!ropes) return
    for (const rope of ropes) {
      const angle = this.skipRopeBeat(rope) * Math.PI * 2
      const left = rope.from * TILE - 4
      const right = (rope.to + 1) * TILE + 4
      const axis = rope.row * TILE - 18
      const sag = Math.cos(angle) * 36
      const front = Math.cos(angle) > 0
      g.fillStyle = '#5b4636'
      g.fillRect(left - 3, axis - 3, 6, 6)
      g.fillRect(right - 3, axis - 3, 6, 6)
      g.strokeStyle = front ? '#ffe2a0' : 'rgba(60, 52, 48, 0.55)'
      g.lineWidth = front ? 3 : 2
      g.beginPath()
      g.moveTo(left, axis)
      g.quadraticCurveTo((left + right) / 2, axis + sag, right, axis)
      g.stroke()
    }
  }

  /** Procedural reading alcove remains readable before its original art arrives. */
  private renderPumpReadingRoom(g: CanvasRenderingContext2D) {
    if (this.stage.code !== '8-2') return
    const room = PUMP_READING_ROOM
    const x = room.from * TILE
    const w = (room.to - room.from + 1) * TILE
    const floor = room.floor * TILE
    if (x + w < this.camera || x > this.camera + W) return
    const art = this.pumpArt()
    const plate = art ? stagePlate(art.reading) : null
    if (plate) {
      g.drawImage(plate, x, floor - 72, w, 72)
      this.text(g, 'READING ROOM', x + w / 2, floor - 80, 11, '#fff0bb')
      return
    }
    g.save()
    g.fillStyle = this.highContrast ? '#182432' : '#59434e'
    g.fillRect(x, floor - 72, w, 72)
    g.fillStyle = '#bd8a51'
    g.fillRect(x, floor - 72, w, 4)
    for (const offset of [4, w - 34]) {
      g.fillStyle = '#342b3a'
      g.fillRect(x + offset, floor - 57, 30, 50)
      for (const shelf of [0, 22]) {
        for (let book = 0; book < 5; book++) {
          g.fillStyle = ['#f0bf72', '#8cd1cb', '#da8997'][book % 3]!
          g.fillRect(x + offset + 3 + book * 5, floor - 54 + shelf, 3, 16)
        }
        g.fillStyle = '#bd8a51'
        g.fillRect(x + offset, floor - 36 + shelf, 30, 3)
      }
    }
    this.text(g, 'READING ROOM', x + w / 2, floor - 80, 11, '#fff0bb')
    g.restore()
  }

  /** The Pump Archives' painted plates and props, when they are in play. */
  private pumpArt() {
    return !this.customLevel && !this.endless && !this.highContrast
      ? pumpArchivesArt(this.stage.code)
      : null
  }

  /** The painted cabinet behind each on-route power booth of 8-2. */
  private renderPumpRouteBooths(g: CanvasRenderingContext2D) {
    const art = this.pumpArt()
    if (!art) return
    for (const pickup of this.pickups) {
      if (!pickup.booth || pickup.falling !== undefined) continue
      const col = Math.floor(pickup.x / TILE)
      if (PUMP_FINAL_BOOTHS.some((booth) => booth.col === col)) continue
      if (pickup.x + TILE < this.camera || pickup.x - TILE > this.camera + W)
        continue
      const floor = pickup.y + 8
      if (this.solidAt(col, Math.floor(floor / TILE)) === 0) continue
      drawSprite(g, art.booth, pickup.x, floor, 40, { alpha: 0.9 })
    }
  }

  /** Gilded frames on the three exhibit doors and around each exhibit room. */
  private renderPumpExhibits(g: CanvasRenderingContext2D) {
    if (this.stage.code !== '8-2') return
    g.save()
    for (const exhibit of PUMP_EXHIBITS) {
      const door = exhibit.door * TILE
      if (door + TILE * 2 > this.camera && door - TILE < this.camera + W) {
        const left = door - TILE + 3
        const top = 13 * TILE + 2
        const w = TILE * 3 - 6
        const h = 17 * TILE - top
        const art = this.pumpArt()
        if (!(art && drawSprite(g, art.frame, door + TILE / 2, 17 * TILE, h))) {
          g.strokeStyle = this.highContrast ? '#fff' : '#d9a845'
          g.lineWidth = 4
          g.strokeRect(left, top, w, h)
          g.strokeStyle = '#7a4f1d'
          g.lineWidth = 1
          g.strokeRect(left + 4, top + 4, w - 8, h - 4)
        }
        this.text(g, exhibit.course, door + TILE / 2, top - 4, 9, '#fff0bb')
      }
      const room = exhibit.room * TILE
      const width = PUMP_EXHIBIT_WIDTH * TILE
      if (room + width < this.camera || room > this.camera + W) continue
      const top = (PUMP_EXHIBIT_ROWS.top + 1) * TILE
      const bottom = PUMP_EXHIBIT_ROWS.bottom * TILE - TILE
      g.strokeStyle = this.highContrast ? '#fff' : '#d9a845'
      g.lineWidth = 3
      g.strokeRect(room + TILE + 2, top + 2, width - TILE * 2 - 4, bottom - top)
      this.text(
        g,
        `EXHIBIT ${exhibit.course} · ${exhibit.title}`,
        room + width / 2,
        top + 12,
        9,
        '#fff0bb',
      )
    }
    g.restore()
  }

  private renderPumpFinalBooths(g: CanvasRenderingContext2D) {
    if (this.stage.code !== '8-2') return
    const floor = (PUMP_FINAL_BOOTH_ROW + 1) * TILE
    for (const [index, booth] of PUMP_FINAL_BOOTHS.entries()) {
      const x = (booth.col + 0.5) * TILE
      if (x + TILE < this.camera || x - TILE > this.camera + W) continue
      const broken = booth.stock === null
      const art = this.pumpArt()
      if (!(art && drawSprite(g, art.booth, x, floor - 2, 55))) {
        g.fillStyle = this.highContrast ? '#111' : '#403648'
        g.fillRect(x - 14, floor - 57, 28, 55)
      }
      g.strokeStyle = broken ? '#ff9b8d' : '#f4d17c'
      g.lineWidth = 2
      g.strokeRect(x - 14, floor - 57, 28, 55)
      this.text(g, String(index + 1), x, floor - 43, 10)
      if (broken) {
        this.text(g, '×', x, floor - 18, 23, '#ff9b8d')
        this.text(g, 'BROKEN BELLOWS', x, floor - 70, 10, '#ffb7a8')
        this.text(g, 'BAY 4 HAS BELLOWS', x, floor - 83, 9, '#fff0bb')
      }
    }
  }

  private renderThings(g: CanvasRenderingContext2D) {
    const t = this.tick
    this.renderOrchardTrack(g)
    if (this.spigotDef) this.renderHeartGate(g)
    this.renderMillWheels(g)
    this.renderUpperSkyArt(g)
    this.renderComets(g)
    this.renderLightningRods(g)
    this.renderEchoBells(g)
    this.renderSkipRopes(g)
    this.renderSortingBay(g)
    if (this.clockWheel) {
      const wheel = this.clockWheel
      const x = (wheel.col + 0.5) * TILE
      const y = wheel.row * TILE
      const face = this.clocktopSprite('face')
      if (face) {
        // The painted great clock behind the wheel; spokes and hub turn over it.
        const dial = clocktopFaceSprite(face.height / face.width)
        g.drawImage(face.canvas, dial.x, dial.y, dial.w, dial.h)
      }
      g.strokeStyle = '#b58747'
      g.lineWidth = 4
      g.beginPath()
      g.ellipse(
        x,
        y,
        wheel.radiusX * TILE,
        wheel.radiusY * TILE,
        0,
        0,
        Math.PI * 2,
      )
      g.stroke()
      for (const deck of this.platforms) {
        if (deck.kind !== 'gondola' || deck.finaleOrbit) continue
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(deck.x + deck.w / 2, deck.y)
        g.stroke()
      }
      g.fillStyle = '#f6cf75'
      g.beginPath()
      g.arc(x, y, 10, 0, Math.PI * 2)
      g.fill()
    }
    const finale = this.platforms.find((deck) => deck.finaleOrbit)
    if (finale?.finaleOrbit) {
      const orbit = finale.finaleOrbit
      g.strokeStyle = '#e8a95b'
      g.lineWidth = 3
      g.beginPath()
      g.ellipse(
        finale.baseX,
        finale.baseY,
        orbit.radiusX,
        orbit.radiusY,
        0,
        0,
        Math.PI * 2,
      )
      g.stroke()
      for (const deck of this.platforms) {
        if (!deck.finaleOrbit) continue
        g.beginPath()
        g.moveTo(finale.baseX, finale.baseY)
        g.lineTo(deck.x + deck.w / 2, deck.y)
        g.stroke()
      }
      this.text(g, 'FREE WHEEL', finale.baseX, finale.baseY - 4, 10, '#ffd883')
    }
    for (const p of this.platforms) {
      if (p.echo) {
        this.drawRingWave(g, p)
        continue
      }
      if (p.stair) {
        drawBackflowStep(g, p.x, p.y, p.w, this.tick)
        continue
      }
      if (p.comet) {
        this.drawComet(g, p.x + p.w - 8, p.y + 12, p.w + 60)
        g.fillStyle = '#fff3c4'
        g.fillRect(p.x, p.y, p.w, 3)
        continue
      }
      if (p.drop) {
        // A drop is spent once it reaches the bank.
        if (p.y < (this.wildwater?.rainSplits?.bottom ?? 0) * TILE)
          this.drawRaindrop(g, p)
        continue
      }
      if (p.kind === 'frozen') {
        g.fillStyle = '#b3f1ff'
        g.fillRect(p.x, p.y, p.w, 4)
        g.strokeStyle = '#8fdce9'
        g.strokeRect(p.x, p.y, p.w, 24)
        continue
      }
      if (p.innFlight) {
        this.renderInnFurniture(g, p, p.innFlight)
        continue
      }
      if (p.kind === 'cable') {
        this.renderCableCar(g, p)
        continue
      }
      if (p.kind === 'crate') {
        this.renderSortingCrate(g, p)
        continue
      }
      if (p.trapeze && this.sortingYard) {
        this.renderCraneHook(g, p)
        continue
      }
      if (p.trapeze) {
        const nearChime =
          Math.abs(
            (this.tick % (p.trapeze.period / 2)) - p.trapeze.period / 4,
          ) <= 8
        g.strokeStyle = nearChime ? '#ffe498' : '#a96a4d'
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(p.baseX, p.baseY)
        g.lineTo(p.x + 3, p.y)
        g.moveTo(p.baseX, p.baseY)
        g.lineTo(p.x + p.w - 3, p.y)
        g.stroke()
        const barArt = this.riggingProps()?.trapeze
        const bar = barArt ? keyedSprite(barArt) : null
        if (bar) {
          // The painted bar spans the authored bar; its top is the standing line.
          g.drawImage(bar.canvas, p.x - 3, p.y - 1, p.w + 6, 9)
          if (nearChime) {
            g.fillStyle = 'rgba(255, 240, 163, 0.7)'
            g.fillRect(p.x, p.y, p.w, 2)
          }
        } else {
          g.fillStyle = '#773e64'
          g.fillRect(p.x, p.y, p.w, 7)
          g.fillStyle = nearChime ? '#fff0a3' : '#e7ae62'
          g.fillRect(p.x, p.y, p.w, 3)
        }
        this.text(
          g,
          nearChime ? 'CHIME!' : 'TRAPEZE',
          p.baseX,
          p.baseY - 7,
          9,
          '#ffe498',
        )
        continue
      }
      if (p.kind === 'mill') {
        g.fillStyle = '#6b4a35'
        g.fillRect(p.x, p.y, p.w, 8)
        g.fillStyle = p.w > 2 * TILE ? '#f3e6c4' : '#d49a55'
        g.fillRect(p.x, p.y, p.w, 3)
        continue
      }
      const gondola =
        p.kind === 'gondola' ? this.clocktopSprite('gondola') : null
      if (gondola) {
        // The painted cup's rim is the standing line.
        const { x, y, w, h } = clocktopGondolaSprite(
          p,
          gondola.height / gondola.width,
        )
        g.drawImage(gondola.canvas, x, y, w, h)
        continue
      }
      if (p.kind === 'gondola') {
        g.fillStyle = '#75485b'
        g.fillRect(p.x, p.y, p.w, 10)
        g.fillStyle = '#f6cf75'
        g.fillRect(p.x, p.y, p.w, 4)
        g.fillRect(p.x + 3, p.y - 10, 3, 10)
        g.fillRect(p.x + p.w - 6, p.y - 10, 3, 10)
        continue
      }
      if (p.kind === 'lantern' || p.kind === 'cargo') continue
      if (p.kind === 'cart') {
        this.renderOrchardCart(g, p)
        continue
      }
      if (p.kind === 'planter') {
        const fixed =
          this.turnedPlanters.has(p) ||
          (this.wildwaterActive &&
            this.wildwater?.greenhouseSpin &&
            !this.wildwater.spin)
        const center = p.x + p.w / 2
        const anchorX = p.baseX + p.w / 2
        const anchorY = p.baseY - PLANTER_CHAIN
        g.strokeStyle = '#e0c483'
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(anchorX, anchorY)
        g.lineTo(center, p.y)
        g.stroke()
        // The iron hook it hangs from.
        g.fillStyle = '#5d4a3a'
        g.fillRect(anchorX - 5, anchorY - 3, 10, 4)
        g.fillStyle = fixed ? '#e8bd63' : '#aa684a'
        g.fillRect(p.x, p.y, p.w, 8)
        g.fillStyle = '#75ab53'
        for (let col = 6; col < p.w; col += 12) {
          g.beginPath()
          g.ellipse(p.x + col, p.y - 4, 7, 5, -0.5, 0, Math.PI * 2)
          g.fill()
        }
        continue
      }
      if (p.kind === 'assembly') {
        for (let k = 0; k < 2; k++)
          drawSprite(
            g,
            PLUMBER_ART.prop('wooden-crate'),
            p.x + (k + 0.5) * TILE,
            p.y + TILE,
            TILE,
          )
        g.fillStyle = p.sign === 0 ? '#76e1ad' : '#ffd98a'
        g.fillRect(p.x, p.y, p.w, 3)
        if (p.sign !== 0) this.text(g, 'X · STACK', p.x + p.w / 2, p.y - 8, 9)
        continue
      }
      if (p.kind === 'pier') {
        // Weathered planks on two pilings; it shows how far it has settled.
        const sunk = p.y - p.baseY
        g.fillStyle = '#4b3220'
        g.fillRect(p.x + 4, p.y + 6, 4, TILE * 2)
        g.fillRect(p.x + p.w - 8, p.y + 6, 4, TILE * 2)
        g.fillStyle = sunk > PIER_DEPTH / 2 ? '#7d5634' : '#a9774a'
        g.fillRect(p.x, p.y, p.w, 6)
        g.fillStyle = '#d2a670'
        for (let k = 2; k < p.w; k += 8) g.fillRect(p.x + k, p.y + 1, 6, 1)
        if (sunk > 1) {
          g.fillStyle = '#cfefff'
          for (let k = 0; k < 3; k++) {
            const bob = (this.tick + k * 9) % 24
            g.fillRect(p.x + 6 + k * 9, p.y - bob / 3, 2, 2)
          }
        }
        continue
      }
      if (p.kind === 'drift') {
        this.renderDriftRaft(g, p)
        continue
      }
      if (p.kind === 'float') {
        if (p === this.paradeStilt) this.renderStiltWalker(g, p)
        else if (this.paradeBrass.includes(p)) {
          g.fillStyle = '#91612f'
          g.fillRect(p.x, p.y, p.w, 8)
          g.fillStyle = '#f6cf75'
          g.fillRect(p.x, p.y, p.w, 3)
          for (let x = p.x + 4; x < p.x + p.w - 2; x += 8)
            g.fillRect(x, p.y + 4, 2, 2)
        } else this.renderParadeFloat(g, p)
        continue
      }
      if (p.kind === 'ghost') {
        this.renderGhostShip(g, p)
        continue
      }
      if (p.kind === 'clock-hand') {
        g.strokeStyle = '#b48b50'
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(p.baseX, p.baseY)
        g.lineTo(p.x + p.w / 2, p.y + 4)
        g.stroke()
        const art =
          p.clockHand &&
          !this.customLevel &&
          !this.endless &&
          !this.highContrast
            ? clockSpireHandArt(this.stage.code, p.clockHand.radius)
            : null
        const sprite = art ? keyedSprite(art) : null
        if (sprite && p.clockHand) {
          const slot = clockSpireHandSlot(
            p.x + p.w / 2 - p.baseX,
            p.y + 4 - p.baseY,
            sprite.width / sprite.height,
            p.clockHand.radius,
          )
          g.save()
          g.translate(p.baseX, p.baseY)
          g.rotate(slot.angle)
          g.drawImage(sprite.canvas, slot.x, slot.y, slot.w, slot.h)
          g.restore()
        }
        g.fillStyle = '#f6cc83'
        g.fillRect(p.x, p.y, p.w, 6)
        g.fillStyle = '#624533'
        g.fillRect(p.x + 3, p.y + 3, p.w - 6, 3)
        g.beginPath()
        g.arc(p.baseX, p.baseY, 6, 0, Math.PI * 2)
        g.fill()
        continue
      }
      if (p.kind === 'cup') {
        this.renderTeaCup(g, p)
        continue
      }
      if (p.kind === 'spout') {
        this.drawDriftLog(g, p.x + p.w / 2, p.y + 4)
        continue
      }
      if (p.kind === 'raft') {
        g.fillStyle = '#9c6b3e'
        g.fillRect(p.x, p.y, p.w, 7)
        g.fillStyle = '#c9965c'
        for (let k = 2; k < p.w; k += 12) g.fillRect(p.x + k, p.y + 1, 9, 2)
        g.fillStyle = '#5c3b21'
        g.fillRect(p.x + 4, p.y + 6, p.w - 8, 2)
        continue
      }
      if (this.isBloom(p)) {
        const painted = drawSprite(
          g,
          PLUMBER_ART.prop('bluebell-bloom'),
          p.x + p.w / 2,
          p.y + TILE * 4,
          TILE * 4,
        )
        if (!painted) {
          g.fillStyle = '#529c50'
          g.fillRect(p.x + p.w / 2 - 3, p.y + 5, 6, TILE * 4)
        }
        g.fillStyle = '#79b8f8'
        g.fillRect(p.x, p.y, p.w, 5)
        continue
      }
      if (p.kind === 'piston') {
        const beat = this.beatPlatforms?.find(
          (zone) =>
            p.baseX / TILE + 1 >= zone.from && p.baseX / TILE + 1 <= zone.to,
        )
        if (beat) {
          const left = beat.period - (this.beatClock % beat.period)
          this.text(
            g,
            this.wildwaterActive && this.wildwater?.musicBox
              ? 'MUSIC BOX · MOVE'
              : beat.period === 24
                ? 'DOUBLE TIME'
                : 'ON THE BEAT',
            p.x + p.w / 2,
            p.y - 23,
            9,
            '#ffd883',
          )
          g.fillStyle = left <= 8 ? '#fff4ba' : '#a57752'
          g.fillRect(p.x, p.y - 7, (p.w * left) / beat.period, 3)
        }
        g.fillStyle = '#8f6a3a'
        g.fillRect(
          p.x + p.w / 2 - 4,
          p.y + 8,
          8,
          Math.max(0, this.stage.rows * TILE - p.y),
        )
      }
      const piston = p.kind === 'piston' ? this.calliopeSprite('piston') : null
      const siphonPath =
        p.kind === 'piston' &&
        !this.highContrast &&
        !this.customLevel &&
        !this.endless
          ? skySiphonArt(this.stage.code)?.piston
          : undefined
      const head = siphonPath ? keyedSprite(siphonPath) : null
      if (head) {
        // Sky Siphon: the painted head's level top is the standing line.
        g.drawImage(
          head.canvas,
          p.x,
          p.y,
          p.w,
          (p.w * head.height) / head.width,
        )
      } else if (piston) {
        // The painted striped deck is the standing line.
        const { x, y, w, h } = calliopePistonSprite(
          p,
          piston.height / piston.width,
        )
        g.drawImage(piston.canvas, x, y, w, h)
      } else if (
        !drawSprite(
          g,
          '/images/arcade/save-the-plumber/props/brass-lift.webp',
          p.x + p.w / 2,
          p.y + 14,
          20,
        )
      ) {
        g.fillStyle = '#d9a441'
        g.fillRect(p.x, p.y, p.w, 8)
        g.fillStyle = '#2f9a7f'
        g.fillRect(p.x, p.y + 6, p.w, 3)
      }
    }
    for (const token of this.tokensOnMap) {
      if (token.taken) continue
      const lift = Math.sin(t / 17 + token.x) * 2
      if (
        drawSprite(
          g,
          PLUMBER_ART.prop('brass-token'),
          token.x,
          token.y + 9 + lift,
          16,
        )
      )
        continue
      g.fillStyle = '#f7b83b'
      g.beginPath()
      g.ellipse(token.x, token.y + lift, 5, 7, 0, 0, Math.PI * 2)
      g.fill()
    }
    for (const spring of this.springs) {
      const squash = spring.squash ? 0.7 : 1
      const riggingProps = this.riggingProps()
      if (spring.canvasWidth) {
        const left = spring.x - spring.canvasWidth / 2
        const height = this.power === 'ballast' ? 4 : 10 * squash
        const sheet = riggingProps ? keyedSprite(riggingProps.canvas) : null
        if (sheet) {
          // Same footprint as the drawn sheet; it flattens under Ballast.
          const h = height + 6
          g.drawImage(sheet.canvas, left, spring.y - h, spring.canvasWidth, h)
        } else {
          g.fillStyle = '#a33d69'
          g.fillRect(left, spring.y - height, spring.canvasWidth, height)
          g.fillStyle = '#ffd883'
          for (let x = left; x < left + spring.canvasWidth; x += TILE)
            g.fillRect(x, spring.y - height, 3, height)
        }
        this.text(g, 'TENT COLLAPSE', spring.x, spring.y - 23, 9, '#ffd883')
        continue
      }
      if (spring.ballastSensitive) {
        const drum = riggingProps ? keyedSprite(riggingProps.drum) : null
        if (drum) {
          // The painted drum keeps the 26px bounce footprint and squash.
          const h = this.power === 'ballast' ? 7 : 13 * squash
          g.drawImage(drum.canvas, spring.x - 14, spring.y - h, 28, h)
        } else {
          g.fillStyle = '#d54875'
          g.fillRect(spring.x - 13, spring.y - 5, 26, 5)
          g.fillStyle = '#ffd883'
          g.fillRect(
            spring.x - 13,
            spring.y - (this.power === 'ballast' ? 6 : 11 * squash),
            26,
            3,
          )
        }
        this.text(
          g,
          this.power === 'ballast' ? 'TOO HEAVY' : 'BOUNCE',
          spring.x,
          spring.y - 22,
          9,
          '#ffd883',
        )
        continue
      }
      const sugarCloud =
        spring.sugar &&
        !this.highContrast &&
        !this.customLevel &&
        !this.endless &&
        this.stage.code === COTTONGEAR_CODE
          ? keyedSprite(COTTONGEAR_ART.cloud)
          : null
      if (sugarCloud) {
        // Same 38px bounce footprint as the code-drawn cloud; squash on bounce.
        const h = 22 * squash
        g.drawImage(sugarCloud.canvas, spring.x - 19, spring.y - h, 38, h)
        continue
      }
      if (spring.sail) {
        this.drawWashdaySail(g, spring.x, spring.y, squash)
        continue
      }
      if (spring.sugar) {
        g.fillStyle = '#f5b8df'
        g.beginPath()
        g.ellipse(
          spring.x,
          spring.y - 5 * squash,
          19,
          7 * squash,
          0,
          0,
          Math.PI * 2,
        )
        g.fill()
        g.fillStyle = '#fff1f9'
        for (const dx of [-11, 0, 11]) {
          g.beginPath()
          g.ellipse(
            spring.x + dx,
            spring.y - 11 * squash,
            9,
            8 * squash,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
        continue
      }
      if (spring.fish) {
        this.drawFloppingFish(g, spring.x, spring.y, squash)
        continue
      }
      if (spring.harvest !== undefined) {
        if (!this.drawSpringfruitArt(g, spring.x, spring.y, squash))
          drawSpringfruit(g, spring.x, spring.y, squash)
        continue
      }
      if (
        drawSprite(g, PLUMBER_ART.prop('springstep'), spring.x, spring.y, 20, {
          squash,
        })
      )
        continue
      g.fillStyle = '#d9a441'
      g.fillRect(spring.x - 9, spring.y - 10 * squash, 18, 10 * squash)
    }
    for (const moon of this.fruitMoonPositions()) {
      const squash = moon.squash ? 0.7 : 1
      if (!this.drawSpringfruitArt(g, moon.x, moon.y, squash))
        drawSpringfruit(g, moon.x, moon.y, squash)
    }
    const pagoda =
      !this.customLevel && !this.endless && !this.highContrast
        ? pagodaArt(this.stage.code)
        : null
    for (const vent of this.vents) {
      const state = this.ventActive(vent)
      if (
        !(pagoda && drawSprite(g, pagoda.vent, vent.x, vent.y, 16)) &&
        !drawSprite(
          g,
          '/images/arcade/save-the-plumber/props/steam-vent.webp',
          vent.x,
          vent.y,
          16,
        )
      ) {
        g.fillStyle = '#9b7a45'
        g.fillRect(vent.x - 9, vent.y - 5, 18, 5)
      }
      const crab = vent.crab
      if (crab && crab.state !== 'gone' && !crab.fade) {
        // The crab's cork: snug in the vent mouth, or hoisted in its claw
        // while the vent bursts.
        const [x, y] = state
          ? [crab.x + crab.dir * -2, crab.y - 24 - (state === 2 ? 2 : 0)]
          : [vent.x, vent.y - 7]
        g.fillStyle = '#b5834a'
        g.fillRect(x - 5, y, 10, 7)
        g.fillStyle = '#d9a86a'
        g.fillRect(x - 5, y, 10, 2)
        g.fillStyle = '#7d5530'
        g.fillRect(x - 3, y + 3, 2, 2)
        g.fillRect(x + 1, y + 5, 2, 1)
      }
      if (state) {
        const tall = state === 2 ? 60 : 14
        for (let i = 0; i < 6; i++) {
          const k = (t * 2 + i * 11) % tall
          g.fillStyle = `rgba(255, 255, 255, ${state === 2 ? 0.75 : 0.4})`
          g.beginPath()
          g.ellipse(
            vent.x + Math.sin(k / 6 + i) * 3,
            vent.y - 6 - k,
            6 + k / 8,
            5 + k / 10,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
      }
    }
    for (const plate of this.plates) {
      const sink = plate.down ? 2 : 0
      if (
        drawSprite(
          g,
          PLUMBER_ART.prop(plate.down ? 'scale-plate-down' : 'scale-plate-up'),
          plate.x,
          plate.y,
          8,
        )
      )
        continue
      g.fillStyle = '#2a3238'
      g.fillRect(plate.x - 8, plate.y - 2, 16, 2)
      g.fillStyle = plate.down ? '#8ad66b' : '#d9a640'
      g.fillRect(plate.x - 7, plate.y - 5 + sink, 14, 3)
    }
    const fairProps =
      !this.highContrast && !this.customLevel && !this.endless
        ? strongmanPropArt(this.stage.code)
        : null
    const plankArt = fairProps ? keyedSprite(fairProps.plank) : null
    const pivotArt = fairProps ? keyedSprite(fairProps.pivot) : null
    for (const seesaw of this.seesaws) {
      const ends = this.seesawEnds(seesaw)
      const x0 = ends.left.from * TILE
      const x1 = (ends.right.to + 1) * TILE
      const y0 = ends.left.row * TILE
      const y1 = ends.right.row * TILE
      const px = (seesaw.pivot + 0.5) * TILE
      const py = (y0 + y1) / 2
      const ground = (seesaw.row + 1) * TILE
      if (pivotArt) {
        // The painted support stands on the same footprint as the drawn one.
        const h = ground - py - 2
        const w = Math.min(
          28,
          Math.max(18, (h * pivotArt.width) / pivotArt.height),
        )
        g.drawImage(pivotArt.canvas, px - w / 2, py + 2, w, h)
      } else {
        g.fillStyle = '#3b2a4a'
        g.beginPath()
        g.moveTo(px, py + 2)
        g.lineTo(px - 9, ground)
        g.lineTo(px + 9, ground)
        g.closePath()
        g.fill()
      }
      if (plankArt) {
        // The painted plank follows the authored plank line, never its cells.
        g.save()
        g.translate((x0 + x1) / 2, (y0 + y1) / 2 + 2)
        g.rotate(Math.atan2(y1 - y0, x1 - x0))
        const length = Math.hypot(x1 - x0, y1 - y0)
        g.drawImage(plankArt.canvas, -length / 2, -4, length, 8)
        g.restore()
      } else {
        g.strokeStyle = '#c0392b'
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(x0, y0 + 3)
        g.lineTo(x1, y1 + 3)
        g.stroke()
        g.strokeStyle = '#f1e3c6'
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(x0, y0 + 1)
        g.lineTo(x1, y1 + 1)
        g.stroke()
      }
      g.lineWidth = 1
      g.fillStyle = '#d9a640'
      g.beginPath()
      g.arc(px, py + 2, 3, 0, Math.PI * 2)
      g.fill()
    }
    for (const striker of this.strikers) {
      const left = striker.pad.from * TILE
      const width = (striker.pad.to - striker.pad.from + 1) * TILE
      const base = striker.pad.row * TILE
      const mastX = (striker.bell.col + 0.5) * TILE
      const bellY = (striker.bell.row + 1) * TILE
      const since = striker.rang ? this.tick - striker.rang : -1
      g.fillStyle = '#3b2a4a'
      g.fillRect(left, base - 3, width, 3)
      g.fillStyle = striker.rang ? '#8ad66b' : '#e8705f'
      g.fillRect(left + 2, base - 5, width - 4, 2)
      const mastArt = fairProps ? keyedSprite(fairProps.mast) : null
      if (mastArt) {
        // The painted mast spans bell to pad; puck, bell and pad stay drawn.
        const h = base - 5 - (bellY - 8)
        const w = Math.min(
          16,
          Math.max(8, (h * mastArt.width) / mastArt.height),
        )
        g.drawImage(mastArt.canvas, mastX - w / 2, bellY - 8, w, h)
      } else {
        g.fillStyle = '#f1e3c6'
        g.fillRect(mastX - 2, bellY, 4, base - 5 - bellY)
        g.fillStyle = '#c0392b'
        for (let y = bellY + 6; y < base - 8; y += 12)
          g.fillRect(mastX - 2, y, 4, 5)
      }
      const rise = since < 0 ? 0 : Math.min(1, since / 18)
      const puckY = base - 10 - rise * (base - 16 - bellY)
      g.fillStyle = '#d9a640'
      g.fillRect(mastX - 4, puckY, 8, 4)
      const shake = since >= 18 && since < 60 ? Math.sin(since) * 2 : 0
      g.fillStyle = striker.rang ? '#ffd76a' : '#b8913a'
      g.beginPath()
      g.arc(mastX + shake, bellY, 6, Math.PI, 0)
      g.fill()
      g.fillRect(mastX - 7 + shake, bellY, 14, 2)
    }
    for (const valve of this.valves) {
      const turn = valve.open ? 0.8 : 0
      const pedestal = this.echoSluiceProp('control')
      if (pedestal) {
        // Echo Sluice's painted sluice control; its indicator shows the
        // east sluice's state (amber shut, green lifted).
        const box = echoControlSprite(pedestal.width / pedestal.height)
        if (Math.abs(box.x + box.w / 2 - valve.x) <= TILE) {
          g.drawImage(pedestal.canvas, box.x, box.y, box.w, box.h)
          g.fillStyle = valve.open ? '#8ad66b' : '#f0b45a'
          g.beginPath()
          g.arc(box.lamp.x, box.lamp.y, 1.6, 0, Math.PI * 2)
          g.fill()
          continue
        }
      }
      g.save()
      g.translate(valve.x, valve.y)
      if (
        !drawSprite(
          g,
          '/images/arcade/save-the-plumber/props/valve-switch.webp',
          0,
          0,
          24,
        )
      ) {
        g.fillStyle = '#2f9a7f'
        g.fillRect(-3, -14, 6, 14)
        g.rotate(turn)
        g.strokeStyle = valve.open ? '#8ad66b' : '#e8705f'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, -16, 7, 0, Math.PI * 2)
        g.stroke()
      }
      if (this.stage.space) {
        g.strokeStyle = valve.open ? '#99ffc0' : '#8ee6ff'
        g.lineWidth = valve.open ? 2 : 2.5
        g.beginPath()
        g.arc(0, -8, 17 + Math.sin(this.tick / 12) * 1.5, 0, Math.PI * 2)
        g.stroke()
        g.fillStyle = valve.open ? '#b0ffd3' : '#cde9ff'
        g.font = 'bold 9px system-ui'
        g.textAlign = 'center'
        g.fillText(valve.open ? 'ON' : 'AIR', 0, -30)
      }
      g.restore()
    }
    if (this.valveLock) {
      // Valve-lock wheels, each marked with its moon: crescent, half, full.
      const lock = this.valveLock
      lock.valves.forEach((valve, index) => {
        g.save()
        g.translate(valve.x, valve.y)
        if (!this.highContrast && this.stage.code === '2-3')
          drawSprite(g, MOONPOOL_ART.wheel, 0, -7, 22)
        g.fillStyle = valve.turned ? '#2f9a7f' : '#4a6a82'
        g.fillRect(-3, -14, 6, 14)
        g.rotate(valve.turned ? 0.8 : 0)
        g.strokeStyle = valve.turned ? '#8ad66b' : '#9fc4dd'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, -16, 7, 0, Math.PI * 2)
        g.stroke()
        g.rotate(valve.turned ? -0.8 : 0)
        // The moon plate above the wheel.
        const my = -32
        g.fillStyle = '#1b2a3a'
        g.beginPath()
        g.arc(0, my, 6, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = valve.turned ? '#fff4b8' : '#e4ecf4'
        g.beginPath()
        if (index >= lock.valves.length - 1) g.arc(0, my, 5, 0, Math.PI * 2)
        else if (index === 1) g.arc(0, my, 5, -Math.PI / 2, Math.PI / 2)
        else {
          g.arc(0, my, 5, -Math.PI / 2, Math.PI / 2)
          g.arc(-2.5, my, 4.4, Math.PI / 2, -Math.PI / 2, true)
        }
        g.fill()
        g.restore()
      })
    }
    if (this.tideLocks) {
      const flight = this.tideLocks
      const left = this.tideLeft()
      if (left !== null) {
        // The tide creeping up the flight as the clock runs down.
        const last = flight.locks[flight.locks.length - 1]!.gate.col
        const rise = (1 - left / flight.ticks) * TILE * 4
        const floor = this.stage.rows * TILE - TILE * 2
        g.fillStyle = 'rgba(70, 150, 210, 0.32)'
        g.fillRect(
          flight.start,
          floor - rise,
          (last + 1) * TILE - flight.start,
          rise,
        )
        g.fillStyle = 'rgba(200, 240, 255, 0.55)'
        g.fillRect(
          flight.start,
          floor - rise,
          (last + 1) * TILE - flight.start,
          2,
        )
      }
      flight.locks.forEach((lock, index) => {
        g.save()
        g.translate(lock.x, lock.y)
        if (!this.highContrast && this.stage.code === '2-3')
          drawSprite(g, MOONPOOL_ART.wheel, 0, -7, 22)
        g.fillStyle = lock.open ? '#2f9a7f' : '#4a6a82'
        g.fillRect(-3, -14, 6, 14)
        g.rotate(lock.open ? 0.8 : (this.tick % 40) / 400)
        g.strokeStyle = lock.open ? '#8ad66b' : '#9fc4dd'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, -16, 7, 0, Math.PI * 2)
        g.moveTo(-7, -16)
        g.lineTo(7, -16)
        g.stroke()
        g.restore()
        g.fillStyle = '#1b2a3a'
        g.fillRect(lock.x - 8, lock.y - 40, 16, 11)
        g.fillStyle = lock.open ? '#fff4b8' : '#e4ecf4'
        g.font = 'bold 9px system-ui'
        g.textAlign = 'center'
        g.fillText(
          ['I', 'II', 'III'][index] ?? `${index + 1}`,
          lock.x,
          lock.y - 31,
        )
      })
    }
    if (this.rustValve) {
      // The rusted valve: the same switch art, dulled until a roller turns it.
      const valve = this.rustValve
      g.save()
      g.translate(valve.x, valve.y)
      if (
        !drawSprite(
          g,
          '/images/arcade/save-the-plumber/props/valve-switch.webp',
          0,
          0,
          24,
        )
      ) {
        g.fillStyle = valve.open ? '#2f9a7f' : '#8a4b2a'
        g.fillRect(-3, -14, 6, 14)
        g.rotate(valve.open ? 0.8 : 0)
        g.strokeStyle = valve.open ? '#8ad66b' : '#b5653a'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, -16, 7, 0, Math.PI * 2)
        g.stroke()
      }
      if (!valve.open) {
        g.fillStyle = 'rgba(150, 78, 38, 0.5)'
        g.beginPath()
        g.arc(0, -14, 10, 0, Math.PI * 2)
        g.fill()
        this.text(g, 'RUSTED', 0, -30, 9, '#e8a46f')
      }
      g.restore()
    }
    for (const flag of this.checkpoints) {
      const drawn = drawSprite(
        g,
        PLUMBER_ART.prop('checkpoint-pennant'),
        flag.x,
        flag.y,
        flag.reached ? 34 : 28,
        {
          alpha: flag.reached ? 1 : 0.7,
        },
      )
      if (!drawn) {
        g.fillStyle = '#fff4dc'
        g.fillRect(flag.x - 1, flag.y - 30, 3, 30)
        g.fillStyle = flag.reached ? '#8ad66b' : '#e6798b'
        g.fillRect(flag.x + 2, flag.y - 30, 12, 8)
      }
    }
    if (this.stormPanel && !this.stormPanelOpen && !this.humHall) {
      const panel = this.stormPanel
      const x = (panel.col + 0.5) * TILE
      const y = panel.top * TILE
      this.text(g, 'STORM', x, y - 6, 10, '#b6f1ff')
    }
    if (this.secretGoal && this.stormPanelOpen && this.secretExitShown) {
      const { x, y } = this.secretGoal
      const skyValve =
        orchardUpdraftArt(this.paintedCode)?.valve ??
        prismRainArt(this.paintedCode)?.valve
      if (this.galleryWorlds) this.drawServiceLiftPainting(g, x, y)
      else if (!skyValve || !drawSprite(g, skyValve, x, y, 30))
        drawSprite(g, PLUMBER_ART.prop('goal-valve'), x, y, 30)
      const label = this.secretWheelRequired
        ? this.heldKey?.wheel
          ? '↓ FIT WHEEL'
          : 'FIND VALVE WHEEL'
        : '↓ SECRET EXIT'
      this.text(g, label, x, y - (this.galleryWorlds ? 58 : 34), 10, '#ff9fd6')
    }
    if (this.goal && this.stage.code === VALVEHEART_CODE && !this.customLevel)
      this.renderTeoWaiting(g, this.goal)
    else if (
      this.goal &&
      !this.mirrorHall &&
      !drawSprite(
        g,
        PLUMBER_ART.prop('goal-valve'),
        this.goal.x,
        this.goal.y,
        48,
      )
    ) {
      g.fillStyle = '#ffe5a6'
      g.fillRect(this.goal.x - 3, this.goal.y - 50, 6, 50)
      g.fillStyle = '#e6798b'
      g.fillRect(this.goal.x + 3, this.goal.y - 50, 20, 12)
    }
    if (this.stage.gate !== null) {
      const x = this.stage.gate * TILE + TILE / 2
      drawSprite(
        g,
        '/images/arcade/save-the-plumber/props/boss-gate.webp',
        x,
        this.arenaFloor * TILE,
        this.locked ? 60 : 44,
        {
          alpha: this.locked ? 1 : 0.85,
        },
      )
    }
    this.renderWindAndCargo(g)
    this.renderPowers(g)
    this.renderGear(g)
    for (const puff of this.soot) {
      g.fillStyle = 'rgba(52, 44, 66, 0.85)'
      g.beginPath()
      g.arc(puff.x, puff.y, 6, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(255, 159, 120, 0.7)'
      g.fillRect(puff.x - 1, puff.y - 1, 2, 2)
    }
    for (const wave of this.waves) {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = 'rgba(255, 255, 255, 0.8)'
        g.beginPath()
        g.ellipse(
          wave.x - wave.dir * i * 5,
          wave.y - 8 - i * 3,
          9 - i,
          8 - i,
          0,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
  }

  /** A gold cog: the painted prop once it is delivered, drawn teeth until then. */
  private drawCog(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    turn: number,
    ghost = false,
  ) {
    if (
      !ghost &&
      drawSprite(g, PLUMBER_ART.prop('golden-gear'), x, y + r, r * 2.2)
    )
      return
    g.save()
    g.translate(x, y)
    g.rotate(turn)
    g.beginPath()
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8
      const rad = k % 2 ? r : r * 1.28
      g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
    }
    g.closePath()
    g.fillStyle = ghost ? 'rgba(255, 217, 138, 0.25)' : '#f5c542'
    g.strokeStyle = ghost ? 'rgba(255, 244, 220, 0.45)' : '#8a5a12'
    g.lineWidth = 1.5
    g.fill()
    g.stroke()
    g.beginPath()
    g.arc(0, 0, r * 0.42, 0, Math.PI * 2)
    g.fillStyle = ghost ? 'rgba(27, 52, 64, 0.4)' : '#8a5a12'
    g.fill()
    g.restore()
  }

  /** Silt streaks drifting along each underwater river current. */
  private renderSeaCurrents(g: CanvasRenderingContext2D) {
    for (const river of this.seaCurrents) {
      const push = this.livePush(river)
      const left = river.from * TILE
      const span = (river.to - river.from + 1) * TILE
      const height = river.bottom - river.top + 1
      const flip = river.flip
      const remaining = flip ? flip.every - (this.tick % flip.every) : Infinity
      const warning = !!flip && remaining <= (flip.warn ?? 50)
      const blink = warning && Math.floor(remaining / 8) % 2 === 0
      g.fillStyle = blink
        ? 'rgba(255, 196, 92, 0.85)'
        : 'rgba(214, 244, 255, 0.55)'
      const streaks = Math.max(3, Math.round((span / TILE) * 0.6))
      for (let k = 0; k < streaks; k++) {
        const run = (k * 53 + this.tick * Math.abs(push)) % span
        const x = push > 0 ? left + run : left + span - run
        const row = river.top + (k % height)
        g.fillRect(x, row * TILE + 4 + (k % 3) * 4, 6, 1)
      }
      if (flip) this.renderSwitchArrows(g, river, push, warning, blink)
    }
  }

  /**
   * A switching current's telegraph: chevrons ride its surface pointing the
   * way it runs now; as a switch nears they flash amber and point the coming
   * way, so the flip is readable before it lands.
   */
  private renderSwitchArrows(
    g: CanvasRenderingContext2D,
    river: NonNullable<StageDef['currents']>[number],
    push: number,
    warning: boolean,
    blink: boolean,
  ) {
    const next = warning ? -Math.sign(push) : Math.sign(push)
    const y = (river.top + 1) * TILE - 3
    g.fillStyle = blink ? '#ffc45c' : warning ? '#ffe9b0' : '#e8f8ff'
    for (let col = river.from + 1; col < river.to; col += 4) {
      const x = col * TILE + TILE / 2
      g.beginPath()
      g.moveTo(x + next * 5, y)
      g.lineTo(x - next * 3, y - 4)
      g.lineTo(x - next * 3, y + 4)
      g.closePath()
      g.fill()
    }
  }

  /**
   * Glassboat Boneyard's ride raft: three lashed driftwood logs, a pole with
   * a torn sea-glass sail, and a foaming wake once it has cast off.
   */
  /**
   * Ghost Fleet Sails: a translucent refloated wreck, its hull glowing
   * sea-glass green under a tattered sail. It fades in while it refloats and
   * fades out as it sinks.
   */
  /** Steeping: a floating teacup boat, its rim the deck she stands on. */
  private renderTeaCup(g: CanvasRenderingContext2D, p: Platform) {
    const art =
      !this.customLevel && !this.endless && !this.highContrast
        ? pagodaArt(this.stage.code)
        : null
    const cup = art ? keyedSprite(art.cup) : null
    if (cup) {
      // The horizontal code-owned deck is the landing surface, not the art.
      g.drawImage(cup.canvas, p.x, p.y, p.w, 20)
      g.fillStyle = '#c9a15a'
      g.fillRect(p.x, p.y, p.w, 2)
      return
    }
    const bob = Math.sin(this.tick / 11 + p.baseX) * 0.8
    const y = p.y + bob
    g.fillStyle = '#f4ead8'
    g.beginPath()
    g.moveTo(p.x, y)
    g.lineTo(p.x + p.w, y)
    g.lineTo(p.x + p.w - 6, y + 14)
    g.lineTo(p.x + 6, y + 14)
    g.closePath()
    g.fill()
    g.fillStyle = '#3f7d6e'
    g.fillRect(p.x + 4, y + 5, p.w - 8, 3)
    g.fillStyle = '#c9a15a'
    g.fillRect(p.x, y, p.w, 2)
    g.strokeStyle = '#f4ead8'
    g.lineWidth = 2
    g.beginPath()
    g.arc(p.x + p.w + 1, y + 6, 4, -Math.PI / 2, Math.PI / 2)
    g.stroke()
  }

  private renderGhostShip(g: CanvasRenderingContext2D, p: Platform) {
    const fleet = this.wildwater?.fleet
    const rise = fleet ? Math.min(1, this.fleetTick / fleet.refloat) : 1
    const sunk = (p.y - p.baseY) / GHOST_SINK_DEPTH
    const alpha = Math.max(0, Math.min(rise, 1 - sunk)) * 0.85
    if (alpha <= 0) return
    const bob = Math.sin((this.tick + (p.phase ?? 0) * 37) / 18) * 1.5
    const x = p.x
    const y = p.y + bob
    g.save()
    g.globalAlpha = alpha
    // Hull: a shallow boat shape below the deck line.
    const ghostHull = this.highContrast
      ? null
      : tilePattern(g, BONEYARD_ART.ghostHull, 24)
    g.fillStyle = ghostHull ?? '#2e6a63'
    g.beginPath()
    g.moveTo(x - 6, y)
    g.lineTo(x + p.w + 6, y)
    g.lineTo(x + p.w - 4, y + 14)
    g.lineTo(x + 4, y + 14)
    g.closePath()
    g.fill()
    g.fillStyle = '#9ff2d6'
    g.fillRect(x - 4, y, p.w + 8, 3)
    g.fillStyle = '#1b403c'
    for (let k = 10; k < p.w - 4; k += 14) g.fillRect(x + k, y + 6, 4, 4)
    // Mast and a torn, glowing sail that billows east.
    const mast = x + p.w / 2
    g.fillStyle = '#c5fff0'
    g.fillRect(mast - 1, y - 40, 2, 40)
    g.fillStyle = 'rgba(214, 255, 244, 0.7)'
    g.beginPath()
    g.moveTo(mast + 2, y - 38)
    g.quadraticCurveTo(mast + 22 + bob * 2, y - 26, mast + 2, y - 10)
    g.lineTo(mast + 8, y - 18)
    g.lineTo(mast + 3, y - 24)
    g.closePath()
    g.fill()
    g.restore()
  }

  /**
   * Windfall Ridge's rails on their trestles (and the lower track), the
   * switch lever and fork sign, wall moss lanterns, storm snags and, while a
   * cart flies, the storm clouds. All code-drawn.
   */
  private renderOrchardTrack(g: CanvasRenderingContext2D) {
    if (!this.cartLines.length) return
    const left = this.camera - TILE * 2
    const right = this.camera + W + TILE * 2
    const floor = this.stage.rows * TILE
    for (const station of this.cartStations) {
      const x0 = station.from * TILE
      const x1 = (station.to + 1) * TILE
      if (x1 < left || x0 > right) continue
      const ground = station.row * TILE
      const eaves = ground - TILE * 4
      g.fillStyle = '#5a3d27'
      for (const x of [x0 + 4, x1 - 8]) g.fillRect(x, eaves, 4, ground - eaves)
      const canopyPath =
        !this.highContrast && !this.customLevel && !this.endless
          ? cottongearCanopyArt(this.stage.code, station.name)
          : null
      const canopy = canopyPath ? keyedSprite(canopyPath) : null
      if (canopy) {
        // The painted canopy sits on the posts, above the platform and sign.
        const w = x1 - x0 + 16
        const h = Math.min(TILE * 3, (w * canopy.height) / canopy.width)
        g.drawImage(canopy.canvas, x0 - 8, eaves + 2 - h, w, h)
      } else {
        g.fillStyle = '#8c3b2e'
        g.beginPath()
        g.moveTo(x0 - 8, eaves)
        g.lineTo((x0 + x1) / 2, eaves - 18)
        g.lineTo(x1 + 8, eaves)
        g.closePath()
        g.fill()
        g.fillStyle = '#b4553f'
        g.fillRect(x0 - 8, eaves - 2, x1 - x0 + 16, 4)
      }
      this.text(g, station.name, (x0 + x1) / 2, eaves + 16, 10, '#ffe2a1')
      g.fillStyle = '#9b573d'
      g.fillRect(x0 + 12, ground - 10, 14, 10)
      g.fillStyle = '#c0392b'
      for (const dx of [16, 22]) {
        g.beginPath()
        g.arc(x0 + dx, ground - 11, 3, 0, Math.PI * 2)
        g.fill()
      }
    }
    const drawRails = (rails: CartLine['rails'], color: string) => {
      g.strokeStyle = '#4a3423'
      g.lineWidth = 3
      for (let col = rails[0]!.col; col < rails[rails.length - 1]!.col; col++) {
        const x = col * TILE + TILE / 2
        if (x < left || x > right) continue
        const y = railRowAt(rails, col + 0.5) * TILE + TILE
        if (col % 3 === 0) {
          let bottom = y
          while (
            bottom < floor &&
            !this.solidAt(col, Math.floor(bottom / TILE))
          )
            bottom += TILE
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x, Math.min(floor, bottom))
          g.stroke()
        }
        g.fillStyle = '#6d4c33'
        g.fillRect(x - 5, y, 10, 3)
      }
      g.strokeStyle = color
      g.lineWidth = 2
      g.beginPath()
      rails.forEach((point, i) => {
        const y = point.row * TILE + TILE
        if (i === 0) g.moveTo(point.col * TILE, y)
        else g.lineTo(point.col * TILE, y)
      })
      g.stroke()
    }
    this.cartLines.forEach((line, index) => {
      if (index === this.spunSugarLine) return
      drawRails(line.rails, '#d9b27a')
      line.forks?.forEach((fork, i) => {
        drawRails(fork.rails, '#9fc7a2')
        // The fork sign points at the clear track: a snag lies on the other.
        const clearLow = !this.snags.some(
          (snag) => snag.line === index && snag.fork === i,
        )
        const route = this.orchardCarts[index]?.forkRoutes[i] ?? null
        const start = fork.rails[0]!
        const fx = start.col * TILE
        const fy = start.row * TILE - 30
        if (fx < left || fx > right) return
        g.fillStyle = '#5a3d27'
        g.fillRect(fx - 1, fy, 2, 30)
        g.fillStyle = route === null ? '#ffe2a1' : '#9fc7a2'
        g.fillRect(fx - 9, fy - 14, 18, 14)
        this.text(
          g,
          clearLow ? '▼' : '▲',
          fx,
          fy - 2,
          12,
          route === null ? '#5a3d27' : '#2f4d33',
        )
        if (route === null && i === 0)
          this.text(g, 'SIT HEAVY ▼ · JUMP LIGHT ▲', fx, fy - 18, 9, '#ffe2a1')
      })
      const branch = line.switch
      if (!branch) return
      drawRails(branch.rails, '#9fc7a2')
      const cart = this.orchardCarts[index]
      if (!branch.lever) {
        const heavy = cart ? (cart.lower ?? this.weighsCart(cart)) : false
        const fork = branch.rails[0]!
        const fx = fork.col * TILE
        const fy = fork.row * TILE - 30
        g.fillStyle = '#5a3d27'
        g.fillRect(fx - 1, fy, 2, 30)
        this.text(g, heavy ? '▼' : '▲', fx, fy - 1, 12, '#ffe2a1')
        if (!cart || cart.lower === null)
          this.text(g, 'BOOTS ▼ · LIGHT ▲', fx, fy - 14, 9, '#ffe2a1')
        return
      }
      const thrown = cart ? (cart.lower ?? cart.switched) : false
      const lever = branch.lever
      const lx = lever.col * TILE + TILE / 2
      const ly = lever.row * TILE
      const base = railRowAt(line.rails, lever.col + 0.5) * TILE + TILE
      g.strokeStyle = '#3c3544'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(lx - 10, base)
      g.lineTo(lx - 10, ly - 4)
      g.lineTo(lx, ly - 4)
      g.lineTo(lx, ly + 2)
      g.stroke()
      g.fillStyle = thrown ? '#7fd38f' : '#e2574c'
      g.beginPath()
      g.moveTo(lx - 6, ly + 2)
      g.lineTo(lx + 6, ly + 2)
      g.lineTo(lx + (thrown ? -2 : 2), ly + 14)
      g.closePath()
      g.fill()
      g.fillStyle = '#fff4d5'
      g.fillRect(lx - 1, ly + 4, 2, 6)
      const fork = branch.rails[0]!
      const fx = fork.col * TILE
      const fy = fork.row * TILE - 30
      g.fillStyle = '#5a3d27'
      g.fillRect(fx - 1, fy, 2, 30)
      this.text(g, thrown ? '▼' : '▶', fx, fy - 1, 12, '#ffe2a1')
      if (!cart || cart.lower === null)
        this.text(g, 'JUMP · LOWER TRACK', lx, ly - 10, 9, '#ffe2a1')
    })
    for (const sconce of this.mossSconces) {
      const x = sconce.col * TILE + TILE / 2
      if (x < left || x > right) continue
      const y = sconce.row * TILE + 8
      g.fillStyle = '#2d2a33'
      g.fillRect(x - 1, y + 4, 2, 7)
      g.fillRect(x - 5, y + 10, 10, 2)
      g.fillStyle = 'rgba(152, 238, 122, 0.35)'
      g.beginPath()
      g.arc(x, y, 9, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#b9f48a'
      g.beginPath()
      g.ellipse(x, y, 4, 5, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#4c8a3c'
      g.fillRect(x - 4, y - 6, 8, 2)
    }
    for (const snag of this.snags) {
      if (snag.line === this.spunSugarLine) continue
      const box = this.snagBox(snag)
      if (box.x1 < left || box.x0 > right) continue
      const cx = (box.x0 + box.x1) / 2
      if (snag.kind === 'bough') {
        g.fillStyle = '#6b4329'
        g.fillRect(box.x0 - 4, box.y0 + 2, box.x1 - box.x0 + 8, 7)
        g.fillStyle = '#a0704a'
        g.fillRect(box.x0 - 4, box.y0 + 2, box.x1 - box.x0 + 8, 2)
        g.fillStyle = '#58913f'
        for (const dx of [-7, 0, 7]) {
          g.beginPath()
          g.ellipse(cx + dx, box.y0 + 1, 4, 3, dx / 10, 0, Math.PI * 2)
          g.fill()
        }
      } else {
        g.strokeStyle = '#6b4329'
        g.lineWidth = 3
        g.beginPath()
        g.moveTo(cx - 8, box.y0 - 18)
        g.quadraticCurveTo(cx + 4, box.y0, cx, box.y1 - 4)
        g.stroke()
        g.fillStyle = '#58913f'
        for (const dy of [0, 7, 13]) {
          g.beginPath()
          g.ellipse(
            cx + (dy % 2 ? 4 : -4),
            box.y0 + dy,
            5,
            3,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
      }
    }
    for (const cloud of this.stormClouds) {
      const x = cloud.col * TILE
      const y = cloud.top * TILE
      const w = TILE * 2
      const h = (cloud.bottom + 1 - cloud.top) * TILE
      g.fillStyle = 'rgba(62, 58, 84, 0.92)'
      for (const [dx, dy, r] of [
        [0.3, 0.45, 0.42],
        [0.7, 0.4, 0.45],
        [0.5, 0.7, 0.4],
      ] as const) {
        g.beginPath()
        g.ellipse(x + w * dx, y + h * dy, w * r, h * 0.38, 0, 0, Math.PI * 2)
        g.fill()
      }
      g.strokeStyle = this.tick % 30 < 15 ? '#ffe36b' : '#c9b04f'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x + w * 0.55, y + h * 0.5)
      g.lineTo(x + w * 0.4, y + h * 0.75)
      g.lineTo(x + w * 0.55, y + h * 0.75)
      g.lineTo(x + w * 0.42, y + h)
      g.stroke()
    }
  }

  /** An orchard cart: a fruit bin on two wheels, seed sails up in flight. */
  private renderOrchardCart(g: CanvasRenderingContext2D, p: Platform) {
    const cart = this.orchardCarts.find((c) => c.deck === p)
    if (cart?.flying) {
      const mast = p.x + p.w / 2
      g.strokeStyle = '#6d4c33'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(mast, p.y)
      g.lineTo(mast, p.y - 44)
      g.stroke()
      const sway = Math.sin(this.tick / 14) * 3
      g.fillStyle = 'rgba(246, 240, 214, 0.85)'
      for (const side of [-1, 1]) {
        g.beginPath()
        g.ellipse(
          mast + side * 14 + sway,
          p.y - 44,
          16,
          9,
          side * 0.3,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
      g.strokeStyle = 'rgba(246, 240, 214, 0.9)'
      g.lineWidth = 1
      for (let k = -3; k <= 3; k++) {
        g.beginPath()
        g.moveTo(mast, p.y - 30)
        g.lineTo(mast + k * 9 + sway, p.y - 52)
        g.stroke()
      }
    }
    const paintedPath =
      !this.highContrast && !this.customLevel && !this.endless
        ? this.stage.code === '3-windfall'
          ? WINDFALL_ART.cart
          : cart
            ? cottongearCarArt(
                this.stage.code,
                this.cartLines.indexOf(cart.line),
              )
            : null
        : null
    const painted = paintedPath ? keyedSprite(paintedPath) : null
    if (painted) {
      const height = Math.min(24, (p.w * painted.height) / painted.width)
      g.drawImage(painted.canvas, p.x, p.y + 17 - height, p.w, height)
      // The visible contact line stays aligned with the actual ride surface.
      g.fillStyle = '#e3ae62'
      g.fillRect(p.x, p.y, p.w, 2)
      return
    }
    g.fillStyle = '#c0392b'
    for (const [dx, dy] of [
      [6, -3],
      [12, -5],
      [18, -3],
    ] as const) {
      g.beginPath()
      g.arc(p.x + dx, p.y + dy, 3.5, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#9b573d'
    g.fillRect(p.x, p.y, p.w, 10)
    g.fillStyle = '#e3ae62'
    g.fillRect(p.x, p.y, p.w, 3)
    g.fillStyle = '#6e3a28'
    for (let k = 8; k < p.w; k += 10) g.fillRect(p.x + k, p.y + 3, 2, 7)
    for (const offset of [9, p.w - 9]) {
      g.fillStyle = '#3c3544'
      g.beginPath()
      g.arc(p.x + offset, p.y + 12, 5, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#e3ae62'
      g.lineWidth = 1
      const spin = p.x / 5
      g.beginPath()
      g.moveTo(p.x + offset - Math.cos(spin) * 4, p.y + 12 - Math.sin(spin) * 4)
      g.lineTo(p.x + offset + Math.cos(spin) * 4, p.y + 12 + Math.sin(spin) * 4)
      g.stroke()
    }
  }

  /** Wind-driven rain over a storm course (screen space). */
  private renderRain(g: CanvasRenderingContext2D) {
    g.fillStyle = 'rgba(36, 44, 72, 0.26)'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(190, 214, 236, 0.45)'
    g.lineWidth = 1
    g.beginPath()
    for (let i = 0; i < 60; i++) {
      const x = ((i * 97 + this.tick * 5) % (W + 40)) - 20
      const y = ((i * 61 + this.tick * 9) % (H + 20)) - 10
      g.moveTo(x, y)
      g.lineTo(x - 4, y + 9)
    }
    g.stroke()
  }

  /**
   * A parade float: a striped conveyor deck that runs while the parade
   * rolls, a scalloped bunting skirt, and wheels turning with its travel.
   */
  /**
   * The stilt-walker: striped stilts down to the street, a coat in parade
   * colours and a flat top hat whose brim is the perch she hops from.
   */
  private renderStiltWalker(g: CanvasRenderingContext2D, p: Platform) {
    const cx = p.x + p.w / 2
    const stride = this.paradeRolling
      ? Math.sin((this.paradeRolled * Math.PI) / STILT_STRIDE)
      : 0
    const hip = p.y + 34
    const street = H + 64
    for (const side of [-1, 1]) {
      const foot = cx + side * (5 + stride * side * 6)
      g.strokeStyle = '#6b4a2f'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(cx + side * 3, hip)
      g.lineTo(foot, street)
      g.stroke()
      g.fillStyle = '#f3e6c4'
      for (let y = hip + 10; y < street; y += 18) {
        const t = (y - hip) / (street - hip)
        g.fillRect(cx + side * 3 + (foot - cx - side * 3) * t - 2, y, 4, 4)
      }
    }
    const upper =
      !this.highContrast &&
      !this.customLevel &&
      !this.endless &&
      this.stage.code === '4-1'
        ? keyedSprite(PARADE_ART.stilt)
        : null
    if (upper) {
      // Keep the painted body below the authoritative hat perch.
      const scale = Math.min(30 / upper.width, 34 / upper.height)
      const w = upper.width * scale
      const h = upper.height * scale
      g.drawImage(upper.canvas, cx - w / 2, hip - h, w, h)
    } else {
      // Coat and arms waving the parade on.
      g.fillStyle = '#5b7fd6'
      g.fillRect(cx - 7, p.y + 14, 14, 22)
      g.fillStyle = '#f6cf75'
      g.fillRect(cx - 7, p.y + 22, 14, 3)
      g.strokeStyle = '#5b7fd6'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(cx - 7, p.y + 17)
      g.lineTo(cx - 14, p.y + 8 - stride * 3)
      g.moveTo(cx + 7, p.y + 17)
      g.lineTo(cx + 14, p.y + 8 + stride * 3)
      g.stroke()
      // Face under the brim.
      g.fillStyle = '#f0c39a'
      g.fillRect(cx - 5, p.y + 5, 10, 9)
      g.fillStyle = '#2b2233'
      g.fillRect(cx - 3, p.y + 8, 2, 2)
      g.fillRect(cx + 2, p.y + 8, 2, 2)
    }
    // Hat brim: the perch.
    g.fillStyle = '#2b2233'
    g.fillRect(p.x, p.y, p.w, 5)
    g.fillStyle = '#e0566b'
    g.fillRect(p.x + 4, p.y + 1, p.w - 8, 2)
    if (!this.gear?.taken) this.text(g, 'STILTS', cx, p.y - 8, 9, '#fff4dc')
  }

  private renderParadeFloat(g: CanvasRenderingContext2D, p: Platform) {
    const index = Math.max(0, this.paradeFloats.indexOf(p))
    const colors = ['#e0566b', '#f2b33d', '#4fb0c6', '#8c6bd6', '#5fbf73']
    const color = colors[index % colors.length]!
    // Bunting skirt down to the wheels.
    g.fillStyle = color
    g.fillRect(p.x, p.y + 6, p.w, 14)
    g.fillStyle = '#fff3d6'
    for (let k = 0; k + 8 <= p.w; k += 8) {
      g.beginPath()
      g.moveTo(p.x + k, p.y + 6)
      g.lineTo(p.x + k + 8, p.y + 6)
      g.lineTo(p.x + k + 4, p.y + 12)
      g.closePath()
      g.fill()
    }
    const hullPath =
      !this.highContrast && !this.customLevel && !this.endless
        ? paradeFloatHullArt(this.stage.code, index)
        : null
    const hull = hullPath ? keyedSprite(hullPath) : null
    if (hull) g.drawImage(hull.canvas, p.x, p.y + 6, p.w, 20)
    // Conveyor deck: treads slide along while the parade is moving.
    g.fillStyle = '#3d3a4a'
    g.fillRect(p.x, p.y, p.w, 6)
    g.fillStyle = '#9a96ad'
    const run = this.paradeRolling ? Math.floor(this.paradeRolled * 2) % 6 : 0
    for (let k = 1 + run; k < p.w - 2; k += 6)
      g.fillRect(p.x + k, p.y + 1, 3, 3)
    g.fillStyle = '#f7e2a1'
    g.fillRect(p.x, p.y, p.w, 1)
    for (const offset of [10, p.w - 10]) {
      g.fillStyle = '#2c2833'
      g.beginPath()
      g.arc(p.x + offset, p.y + 22, 6, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#f7e2a1'
      g.lineWidth = 1
      const spin = p.x / 6
      g.beginPath()
      g.moveTo(p.x + offset - Math.cos(spin) * 4, p.y + 22 - Math.sin(spin) * 4)
      g.lineTo(p.x + offset + Math.cos(spin) * 4, p.y + 22 + Math.sin(spin) * 4)
      g.stroke()
    }
    // A pennant pole at the float's tail.
    const pole = p.x + 4
    g.fillStyle = '#5a4632'
    g.fillRect(pole, p.y - 24, 2, 24)
    const flap = this.paradeRolling ? Math.sin(this.tick / 5) * 2 : 0
    g.fillStyle = color
    g.beginPath()
    g.moveTo(pole + 2, p.y - 24)
    g.lineTo(pole + 14 + flap, p.y - 20)
    g.lineTo(pole + 2, p.y - 16)
    g.closePath()
    g.fill()
    if (!this.autopilot && this.paradeDef?.interiors?.includes(index)) {
      const x = p.x + p.w / 2
      g.fillStyle = '#5b3829'
      g.fillRect(x - 10, p.y - 4, 20, 4)
      if (this.paradeInterior?.index === index) {
        g.fillStyle = '#38283d'
        g.fillRect(p.x, p.y + 6, p.w, 38)
        const panel =
          !this.highContrast &&
          !this.customLevel &&
          !this.endless &&
          this.stage.code === '4-1'
            ? stagePlate(PARADE_ART.interior)
            : null
        if (panel) g.drawImage(panel, p.x, p.y + 6, p.w, 34)
        g.fillStyle = '#d7aa64'
        g.fillRect(p.x, p.y + 40, p.w, 4)
        g.fillRect(x - 7, p.y + 6, 2, 34)
        g.fillRect(x + 5, p.y + 6, 2, 34)
        for (let y = p.y + 12; y < p.y + 40; y += 6) g.fillRect(x - 5, y, 10, 2)
        for (const [i, offset] of [16, p.w - 16].entries()) {
          if (this.paradeInteriorLoot.has(index * 2 + i)) continue
          g.fillStyle = '#ffdc70'
          g.fillRect(p.x + offset - 4, p.y + 24, 8, 10)
        }
        this.text(g, '↑ DECK', x, p.y - 8, 9)
      } else {
        this.text(g, '↓ HATCH', x, p.y - 8, 9)
      }
    }
    const balloon = this.paradeDef?.balloon
    if (!this.autopilot && balloon?.float === index) {
      const x = p.x + p.w / 2
      const y = p.y - 144
      g.strokeStyle = '#b88d55'
      g.lineWidth = 1
      for (const offset of [-22, 22]) {
        g.beginPath()
        g.moveTo(x + offset, y + 14)
        g.lineTo(x + offset / 2, p.y)
        g.stroke()
      }
      g.fillStyle = '#ec8bb1'
      g.beginPath()
      g.ellipse(x, y, 28, 20, 0, 0, Math.PI * 2)
      g.fill()
      this.text(g, 'BALLOON', x, y - 26, 9, '#fff4dc')
    }
    if (p === this.bandstandFloat) {
      const x = p.x + p.w / 2
      const reached = this.paradeCheckpoint !== null
      const drawn = drawSprite(
        g,
        PLUMBER_ART.prop('checkpoint-pennant'),
        x,
        p.y,
        reached ? 34 : 28,
        { alpha: reached ? 1 : 0.7 },
      )
      if (!drawn) {
        g.fillStyle = '#fff4dc'
        g.fillRect(x - 1, p.y - 30, 3, 30)
        g.fillStyle = reached ? '#8ad66b' : '#e6798b'
        g.fillRect(x + 2, p.y - 30, 12, 8)
      }
      this.text(g, 'BANDSTAND', x, p.y - 35, 9, '#fff4dc')
    }
  }

  private renderDriftRaft(g: CanvasRenderingContext2D, p: Platform) {
    const ride = this.raftRides.find((r) => r.raft === p)
    const moving = !!ride && ride.launched && p.x < ride.endX
    if (ride && ride.cartEndY !== undefined) {
      // Rails and wheels show the direction of descent even in the dark.
      g.strokeStyle = '#bc9164'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(p.baseX, p.baseY + 12)
      g.lineTo(ride.endX + p.w, ride.cartEndY + 12)
      g.stroke()
      g.fillStyle = '#9b573d'
      g.fillRect(p.x, p.y, p.w, 8)
      g.fillStyle = '#e3ae62'
      g.fillRect(p.x, p.y, p.w, 3)
      for (const offset of [9, p.w - 9]) {
        g.fillStyle = '#3c3544'
        g.beginPath()
        g.arc(p.x + offset, p.y + 10, 6, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#e3ae62'
        g.lineWidth = 1
        const spin = p.x / 6
        g.beginPath()
        g.moveTo(
          p.x + offset - Math.cos(spin) * 4,
          p.y + 10 - Math.sin(spin) * 4,
        )
        g.lineTo(
          p.x + offset + Math.cos(spin) * 4,
          p.y + 10 + Math.sin(spin) * 4,
        )
        g.stroke()
      }
      return
    }
    if (moving) {
      g.fillStyle = 'rgba(232, 248, 255, 0.75)'
      for (let k = 0; k < 4; k++) {
        const trail = (this.tick * 0.9 + k * 7) % 28
        g.fillRect(p.x - 4 - trail, p.y + 8 + (k % 2) * 3, 6 - k, 1)
      }
    }
    g.fillStyle = '#5a3d27'
    g.fillRect(p.x + 1, p.y + 2, p.w - 2, 8)
    g.fillStyle = '#8a6544'
    for (let k = 0; k < 3; k++) g.fillRect(p.x + 2, p.y + 1 + k * 3, p.w - 4, 2)
    g.fillStyle = '#b48a5c'
    for (let k = 6; k < p.w - 4; k += 10) g.fillRect(p.x + k, p.y + 1, 4, 1)
    g.fillStyle = '#3b2617'
    g.fillRect(p.x + 8, p.y, 2, 10)
    g.fillRect(p.x + p.w - 10, p.y, 2, 10)
    // The pole and its sail, a torn pane of green sea glass.
    const mast = p.x + p.w - 14
    g.fillStyle = '#4b3220'
    g.fillRect(mast, p.y - 26, 2, 26)
    const flap = moving ? Math.sin(this.tick / 6) * 2 : 0
    g.fillStyle = 'rgba(126, 214, 186, 0.8)'
    g.beginPath()
    g.moveTo(mast - 1, p.y - 25)
    g.lineTo(mast - 15 + flap, p.y - 14)
    g.lineTo(mast - 11 + flap, p.y - 9)
    g.lineTo(mast - 1, p.y - 6)
    g.closePath()
    g.fill()
  }

  /** Foam streaks racing west across the wharf channel's surface. */
  private renderCurrent(g: CanvasRenderingContext2D) {
    this.renderSeaCurrents(g)
    for (const current of this.pierCurrents) {
      const left = current.from * TILE
      const span = (current.to - current.from + 1) * TILE
      g.fillStyle = 'rgba(214, 244, 255, 0.7)'
      const streaks = Math.max(9, Math.round(span / 46))
      for (let k = 0; k < streaks; k++) {
        const run = (k * 41 + this.tick * Math.abs(current.push) * 2) % span
        const x = current.push < 0 ? left + span - run : left + run
        const row = current.row + (k % 3)
        g.fillRect(x, row * TILE + 3 + (k % 2) * 5, 7, 1)
      }
    }
  }

  /**
   * A Low Tide fish stranded on the bed: a silver-blue body that arcs and
   * flips its tail on a beat, squashed flat for a moment when she bounces.
   */
  private drawFloppingFish(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    squash: number,
  ) {
    const beat = Math.sin(this.tick / 6 + x / 40)
    const lift = Math.max(0, beat) * 3 * squash
    const h = 5 * squash
    const cy = y - h - lift
    g.save()
    g.translate(x, cy)
    g.rotate(beat * 0.18)
    g.fillStyle = '#7fb8d8'
    g.beginPath()
    g.ellipse(0, 0, 9, h, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#cfeaf7'
    g.beginPath()
    g.ellipse(1, h * 0.35, 6, h * 0.45, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#3f7fa8'
    g.beginPath()
    g.moveTo(-8, 0)
    g.lineTo(-14, -4 - beat * 2)
    g.lineTo(-14, 4 - beat * 2)
    g.closePath()
    g.fill()
    g.fillStyle = '#16304a'
    g.fillRect(5, -2, 2, 2)
    g.restore()
  }

  /**
   * A Washday Wind sail: a sheet off the laundry line, bellied out by the
   * wind, pegged at both top corners. `y` is its spring base, 10 px under
   * the bounce edge; it flattens for a moment when she bounces.
   */
  private drawWashdaySail(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    squash: number,
  ) {
    const top = y - 10
    const art =
      !this.customLevel && !this.endless && !this.highContrast
        ? laundryArt(this.stage.code)
        : null
    const sail = art ? keyedSprite(art.sail) : null
    if (sail) {
      g.drawImage(sail.canvas, x - 18, top, 36, 20 * squash)
      g.fillStyle = '#e7e2d4'
      g.fillRect(x - 18, top - 1, 36, 2)
      return
    }
    const belly = (7 + Math.sin(this.tick / 9 + x / 30) * 2) * squash
    const sheets = ['#f4efe2', '#9fd4e8', '#f2c46b', '#e99aa8']
    g.fillStyle = sheets[Math.floor(x / TILE) % sheets.length]!
    g.beginPath()
    g.moveTo(x - 18, top)
    g.lineTo(x + 18, top)
    g.quadraticCurveTo(x + 22, top + belly + 4, x + 14, top + belly + 10)
    g.quadraticCurveTo(x, top + belly + 14, x - 14, top + belly + 10)
    g.quadraticCurveTo(x - 22, top + belly + 4, x - 18, top)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(40, 52, 70, 0.45)'
    g.lineWidth = 1
    g.stroke()
    g.fillStyle = '#7a5a3a'
    g.fillRect(x - 19, top - 3, 3, 5)
    g.fillRect(x + 16, top - 3, 3, 5)
    g.fillStyle = '#e7e2d4'
    g.fillRect(x - 18, top - 1, 36, 2)
  }

  private renderWildwater(g: CanvasRenderingContext2D) {
    const wild = this.wildwater
    if (!wild || this.wildwaterSpent) return
    if (!this.wildwaterActive) {
      if (wild.teosTap) return
      const x = wild.tap.col * TILE + TILE / 2
      const y = wild.tap.row * TILE
      // Thunder Station's tap is its painted storm gauge.
      const gauge = wild.eyeOfStorm ? this.thunderArtHere()?.gauge : null
      const tall =
        gauge && drawSprite(g, gauge, x, y, THUNDER_GAUGE_HEIGHT)
          ? THUNDER_GAUGE_HEIGHT
          : 24
      if (tall === 24) drawSprite(g, PLUMBER_ART.prop('valve-switch'), x, y, 24)
      this.text(g, 'WILD TAP · X', x, y - tall - 6, 10, '#99f5ff')
      return
    }
    if (this.stage.code === TEAHOUSE_NODE_ID) {
      g.save()
      g.fillStyle = '#3b284d'
      for (const step of wild.steps) {
        g.fillRect(
          step.from * TILE,
          step.row * TILE,
          (step.to - step.from + 1) * TILE,
          4,
        )
      }
      g.restore()
    }
    if (wild.sourceTurns)
      for (const step of wild.steps)
        if (
          (step.to + 1) * TILE > this.camera - 8 &&
          step.from * TILE < this.camera + W + 8
        )
          drawHeadwaterReach(g, step, TILE, this.tick)
    const eye = wild.eyeOfStorm
    if (eye) {
      // The calm: a still, pale column of sky over the eye.
      g.fillStyle = 'rgba(214, 240, 255, 0.16)'
      g.fillRect(
        eye.from * TILE,
        0,
        (eye.to + 1 - eye.from) * TILE,
        this.stage.rows * TILE,
      )
      this.text(
        g,
        'EYE OF THE STORM · X JETS',
        ((eye.from + eye.to + 1) * TILE) / 2,
        3 * TILE,
        10,
        '#d6f0ff',
      )
    }
    const split = wild.prismSplit
    if (split) {
      for (const bridge of split.bridges) {
        const lit = this.prismBridgeLit(bridge)
        const plateX = bridge.plate.col * TILE
        const plateY = bridge.plate.row * TILE
        g.save()
        g.fillStyle = bridge.color
        g.fillRect(plateX, plateY - 3, TILE, 3)
        const art =
          !this.highContrast && !this.customLevel && !this.endless
            ? geodeFilterArt(this.stage.code)
            : null
        const segment = art && lit ? keyedSprite(art.bridge) : null
        if (segment) {
          for (let col = bridge.from; col <= bridge.to; col += 4) {
            const width = Math.min(4, bridge.to - col + 1) * TILE
            g.drawImage(
              segment.canvas,
              col * TILE,
              bridge.row * TILE,
              width,
              12,
            )
          }
        }
        g.globalAlpha *= lit ? 0.85 : 0.25
        g.fillRect(
          bridge.from * TILE,
          bridge.row * TILE,
          (bridge.to - bridge.from + 1) * TILE,
          4,
        )
        g.restore()
      }
      for (const copy of this.prismCopies) {
        g.save()
        if (copy.offset) {
          g.globalAlpha *= 0.55
          this.drawHeroSprite(g, copy.x, this.hero.y + TALL + 1, null)
        }
        g.strokeStyle = copy.color
        g.lineWidth = 2
        g.beginPath()
        g.arc(copy.x, this.hero.y + TALL / 2, 14, 0, Math.PI * 2)
        g.stroke()
        g.restore()
      }
      const next = split.bridges.find((bridge) => !this.prismBridgeLit(bridge))
      if (next)
        this.text(
          g,
          'ALIGN THE MATCHING REFLECTION',
          (next.plate.col + 0.5) * TILE,
          next.plate.row * TILE - 30,
          10,
          next.color,
        )
      if (next) return
    }
    const pair = wild.mirrorPair
    if (pair) {
      const twin = this.mirrorTwinX
      const ready = this.mirrorPairTicks >= pair.hold
      const floor = pair.row * TILE
      g.fillStyle = ready ? '#90e59f' : '#8ad7ed'
      for (const col of [pair.left, pair.right])
        g.fillRect(col * TILE, floor - 3, TILE, 3)
      const center = ((pair.left + pair.right + 1) * TILE) / 2
      this.text(
        g,
        ready ? 'TWO PLATES · PEARL OPEN' : 'STAND TOGETHER · HOLD',
        center,
        floor - 56,
        10,
        '#99f5ff',
      )
      g.fillStyle = '#273b56'
      g.fillRect(center - 24, floor - 43, 48, 4)
      g.fillStyle = '#99f5ff'
      g.fillRect(
        center - 24,
        floor - 43,
        (48 * this.mirrorPairTicks) / pair.hold,
        4,
      )
      if (twin !== null) {
        g.save()
        g.globalAlpha *= 0.65
        g.translate(twin + this.hero.x, 0)
        g.scale(-1, 1)
        this.drawHeroSprite(g, this.hero.x, this.hero.y + TALL + 1, null)
        g.restore()
      }
      if (!ready) return
    }
    const juice = this.juiceSurface()
    if (wild.juiceFlood && juice !== null) {
      const { from, to, bottom } = wild.juiceFlood
      const left = from * TILE
      const right = (to + 1) * TILE
      const floor = (bottom + 1) * TILE
      g.fillStyle = 'rgba(214, 112, 44, 0.5)'
      g.fillRect(left, juice, right - left, floor - juice)
      g.fillStyle = 'rgba(255, 196, 120, 0.7)'
      for (let k = 0; k < 18; k++) {
        const span = Math.max(1, floor - juice)
        const sink = (k * 37 + this.tick * 0.5) % span
        const bx = left + ((k * 61) % (right - left))
        g.fillRect(bx, juice + sink, 3, 3)
      }
      g.strokeStyle = '#ffc27a'
      g.lineWidth = 3
      g.beginPath()
      for (let x = left; x <= right; x += 4) {
        const wave = juice + Math.sin(x / 9 + this.tick / 14) * 1.2
        if (x === left) g.moveTo(x, wave)
        else g.lineTo(x, wave)
      }
      g.stroke()
      if (this.clinging) {
        g.fillStyle = 'rgba(255, 196, 120, 0.8)'
        g.fillRect(this.hero.x - HALF - 2, this.hero.y + 4, 4, TALL - 6)
        g.fillRect(this.hero.x + HALF - 2, this.hero.y + 4, 4, TALL - 6)
      }
      this.text(
        g,
        'STICKY JUICE · CLING TO WALLS',
        (left + right) / 2,
        Math.max(juice + 16, floor - 48),
        10,
        '#ffd59a',
      )
    }
    if (wild.inversion) {
      const { from, to, top, depth } = wild.inversion
      const y = (top + depth) * TILE
      g.strokeStyle = '#a2eeff'
      g.lineWidth = 2
      g.beginPath()
      for (let x = from * TILE; x <= (to + 1) * TILE; x += 4) {
        const wave = y + Math.sin(x / 7 + this.tick / 9) * 2
        if (x === from * TILE) g.moveTo(x, wave)
        else g.lineTo(x, wave)
      }
      g.stroke()
      this.text(
        g,
        'SWIM UP TO THE PEARL',
        ((from + to + 1) / 2) * TILE,
        y + 18,
        10,
        '#99f5ff',
      )
    }
    const swimmable =
      wild.siphonStalls ??
      (wild.wellFills && {
        ...wild.wellFills,
        top: this.wellSurfaceRow ?? wild.wellFills.bottom,
      })
    if (swimmable) {
      const { from, to, top, bottom } = swimmable
      const left = from * TILE
      const width = (to + 1 - from) * TILE
      const height = (bottom + 1 - top) * TILE
      g.fillStyle = 'rgba(150, 230, 255, 0.35)'
      for (let k = 0; k < 8; k++) {
        const rise = (k * 53 + this.tick * 1.3) % Math.max(1, height)
        g.fillRect(left + ((k * 19) % width), (bottom + 1) * TILE - rise, 3, 3)
      }
      g.strokeStyle = '#a2eeff'
      g.lineWidth = 2
      g.beginPath()
      for (let x = left; x <= left + width; x += 4) {
        const wave = top * TILE + Math.sin(x / 6 + this.tick / 8) * 1.5
        if (x === left) g.moveTo(x, wave)
        else g.lineTo(x, wave)
      }
      g.stroke()
      this.text(
        g,
        'SWIM UP TO THE PEARL',
        left + width / 2,
        (bottom - 3) * TILE,
        10,
        '#99f5ff',
      )
    }
    if (wild.fruitMoons) {
      const { from, to } = wild.fruitMoons
      const left = from * TILE
      const width = (to + 1 - from) * TILE
      g.fillStyle = 'rgba(255, 240, 200, 0.5)'
      for (let k = 0; k < 14; k++) {
        const drift = (k * 71 + this.tick * 0.35) % width
        const twinkle = (this.tick + k * 9) % 40 < 20 ? 2 : 1
        g.fillRect(left + drift, 24 + ((k * 37) % 150), twinkle, twinkle)
      }
      this.text(
        g,
        'FALL ONTO A MOON TO BOUNCE',
        left + width / 2,
        9 * TILE,
        10,
        '#ffe7a8',
      )
    }
    const tea = this.teaSurface()
    if (wild.steeping && tea !== null) {
      const { from, to, bottom } = wild.steeping
      const left = from * TILE
      const right = (to + 1) * TILE
      const floor = (bottom + 1) * TILE
      g.fillStyle = 'rgba(150, 92, 40, 0.6)'
      g.fillRect(left, tea, right - left, floor - tea)
      g.fillStyle = 'rgba(255, 244, 222, 0.35)'
      for (let k = 0; k < 6; k++) {
        const wisp = (k * 41 + this.tick * 0.7) % 28
        const wx = left + ((k * 67) % (right - left))
        g.fillRect(wx, tea - wisp, 2, 6)
      }
      g.strokeStyle = '#e8c48a'
      g.lineWidth = 2
      g.beginPath()
      for (let x = left; x <= right; x += 4) {
        const wave = tea + Math.sin(x / 8 + this.tick / 10) * 1.2
        if (x === left) g.moveTo(x, wave)
        else g.lineTo(x, wave)
      }
      g.stroke()
      this.text(
        g,
        'STEEPING · RIDE A CUP',
        (left + right) / 2,
        tea + 18,
        10,
        '#ffe0a2',
      )
    }
    this.renderPaintRuns(g)
    const surface = this.ciderSurface()
    if (wild.bubbling && surface !== null) {
      const { from, to, bottom } = wild.bubbling
      const left = from * TILE
      const right = (to + 1) * TILE
      const floor = (bottom + 1) * TILE
      g.fillStyle = 'rgba(232, 150, 46, 0.55)'
      g.fillRect(left, surface, right - left, floor - surface)
      g.fillStyle = 'rgba(255, 228, 160, 0.8)'
      for (let k = 0; k < 14; k++) {
        const span = Math.max(1, floor - surface)
        const rise = (k * 29 + this.tick * 1.6) % span
        const bx = left + ((k * 53) % (right - left))
        g.beginPath()
        g.arc(bx, floor - rise, 1.5 + (k % 3), 0, Math.PI * 2)
        g.fill()
      }
      g.strokeStyle = '#ffe2a0'
      g.lineWidth = 2
      g.beginPath()
      for (let x = left; x <= right; x += 4) {
        const wave = surface + Math.sin(x / 6 + this.tick / 7) * 1.5
        if (x === left) g.moveTo(x, wave)
        else g.lineTo(x, wave)
      }
      g.stroke()
      this.text(
        g,
        'JUMP FROM THE CIDER',
        (left + right) / 2,
        surface + 18,
        10,
        '#ffe2a0',
      )
    }
    for (const swarm of wild.lanternsFly ?? []) {
      const sx = swarm.col * TILE
      const sy = swarm.top * TILE
      const w = swarm.width * TILE
      const h = (swarm.bottom + 1 - swarm.top) * TILE
      g.fillStyle = 'rgba(255, 196, 110, 0.16)'
      g.fillRect(sx, sy, w, h)
      const colors = ['#ffcf5a', '#ff6fb5', '#5ee3d6']
      // The painted rising lantern replaces the code dots once delivered;
      // the lift itself stays the code-owned swarm sheet.
      const art =
        this.customLevel || this.endless || this.highContrast
          ? null
          : chimneyChaseArt(this.stage.code)
      for (let k = 0; k < h; k += 14) {
        const rise = (k + this.tick * ESCALATOR_RISE) % h
        const lx = sx + 5 + ((k / 14) % 3) * ((w - 10) / 2)
        const ly = sy + h - rise
        if (
          art &&
          drawSprite(
            g,
            art.lantern,
            lx,
            ly + CHIMNEY_LANTERN_HEIGHT / 2,
            CHIMNEY_LANTERN_HEIGHT,
          )
        )
          continue
        g.fillStyle = colors[(k / 14) % 3]!
        g.beginPath()
        g.ellipse(lx, ly, 4, 5, 0, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = '#7a4b1c'
        g.fillRect(lx - 2, ly - 6, 4, 1)
      }
    }
    const folds = wild.marketFolds
    if (folds) {
      // The folded stalls: one striped canvas tower with its awnings as decks.
      const fx = folds.from * TILE
      const fw = (folds.to + 1 - folds.from) * TILE
      const fy = folds.top * TILE
      const fh = (folds.bottom + 1 - folds.top) * TILE
      g.fillStyle = 'rgba(58, 30, 74, 0.55)'
      g.fillRect(fx, fy, fw, fh)
      const stripes = ['#ff6fb5', '#ffcf5a', '#5ee3d6']
      const art =
        !this.customLevel && !this.endless && !this.highContrast
          ? bazaarArt(this.stage.code)
          : null
      const awning = art ? keyedSprite(art.foldedStall) : null
      for (const step of wild.steps) {
        const sx = step.from * TILE
        const sw = (step.to + 1 - step.from) * TILE
        if (awning) {
          g.drawImage(awning.canvas, sx, step.row * TILE, sw, TILE)
        }
        for (let k = 0; k * 8 < sw; k++) {
          g.fillStyle = stripes[k % 3]!
          g.fillRect(sx + k * 8, step.row * TILE, Math.min(8, sw - k * 8), 5)
        }
      }
      this.text(g, 'MARKET FOLDS UP', fx + fw / 2, fy - 26, 10, '#ffe0a2')
    }
    for (const sheet of wild.escalators ?? []) {
      const sx = sheet.col * TILE
      const sy = sheet.top * TILE
      const w = sheet.width * TILE
      const h = (sheet.bottom + 1 - sheet.top) * TILE
      g.fillStyle = 'rgba(110, 214, 255, 0.34)'
      g.fillRect(sx, sy, w, h)
      g.fillStyle = 'rgba(230, 251, 255, 0.75)'
      for (let k = 0; k < h; k += 11) {
        const rise = (k + this.tick * ESCALATOR_RISE) % h
        g.fillRect(sx + 3 + ((k / 11) % 3) * 9, sy + h - rise, 2, 6)
      }
      g.fillRect(sx, sy, w, 2)
    }
    if (wild.ceilingLoop && !this.ceilingLoopComplete) return
    if (wild.assembly && !this.assemblyReady) return
    if (wild.harvestWind && !this.harvestBounces) return
    const x = wild.pearl.col * TILE + TILE / 2
    const y = wild.pearl.row * TILE - 10
    g.fillStyle = '#e8fbff'
    g.beginPath()
    g.arc(x, y, 6, 0, Math.PI * 2)
    g.fill()
    this.text(g, 'WILD PEARL', x, y - 13, 10, '#99f5ff')
  }

  /**
   * A mooring chain hung from a wharf crane far overhead, its red-and-white
   * buoy riding just under the Golden Gear it holds.
   */
  private drawBuoyChain(g: CanvasRenderingContext2D, x: number, y: number) {
    const sway = Math.sin(this.tick / 47) * 1.5
    for (let link = 0; link < 24; link++) {
      const ly = y - 18 - link * 6
      g.fillStyle = link % 2 ? '#a88a55' : '#6f5a3a'
      g.fillRect(x + (sway * link) / 24 - 1.5, ly - 4, 3, 4)
    }
    g.fillStyle = '#d94b3d'
    g.beginPath()
    g.ellipse(x, y - 13, 6, 4, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#f4efe2'
    g.fillRect(x - 6, y - 14, 12, 2)
  }

  /** A driftwood log lying on its side, centered on (x, y). */
  private drawDriftLog(g: CanvasRenderingContext2D, x: number, y: number) {
    g.fillStyle = '#7d5a3a'
    g.fillRect(x - 14, y - 4, 28, 8)
    g.fillStyle = '#a7835c'
    g.fillRect(x - 12, y - 3, 22, 2)
    g.fillStyle = '#5a3f27'
    g.fillRect(x - 10, y + 2, 18, 1)
    g.fillStyle = '#d8c3a0'
    g.beginPath()
    g.ellipse(x + 13, y, 2.5, 4, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#8f6a45'
    g.fillRect(x + 12.5, y - 1, 1, 2)
  }

  /**
   * The lagoon waterspout: a churning plume at the surface that towers up
   * under the log deck while it rides, the wreck's leaning mast and the
   * crow's-nest basket around the Gear ledge, and the log washed ashore.
   */
  private renderWaterspout(g: CanvasRenderingContext2D, spout: Waterspout) {
    const t = this.tick
    const { nest } = spout
    const mastX = nest.right - TILE / 2
    g.fillStyle = '#5b4330'
    g.fillRect(mastX - 2, nest.y + 4, 4, spout.surface - nest.y - 4)
    g.fillStyle = '#7a5b40'
    g.fillRect(mastX - 1, nest.y + 4, 1, spout.surface - nest.y - 4)
    const wicker = this.highContrast
      ? null
      : tilePattern(g, BONEYARD_ART.nest, 16)
    if (wicker) {
      g.fillStyle = wicker
      g.fillRect(nest.left, nest.y - 10, nest.right - nest.left, 10)
    }
    g.fillStyle = '#6b4c33'
    g.fillRect(nest.left, nest.y - 10, nest.right - nest.left, 2)
    for (let x = nest.left; x <= nest.right; x += 10)
      g.fillRect(x - 1, nest.y - 10, 2, 10)
    const deck = spout.deck
    const top = deck ? Math.min(spout.surface - 10, deck.y + 6) : 0
    const plume = deck ? spout.surface - top : 14 + Math.sin(t / 7) * 3
    const cx = (spout.left + spout.right) / 2
    const half = (spout.right - spout.left) / 2
    g.fillStyle = 'rgba(139, 223, 255, 0.45)'
    g.fillRect(cx - half + 4, spout.surface - plume, half * 2 - 8, plume)
    g.fillStyle = 'rgba(228, 248, 255, 0.75)'
    for (let k = 0; k < 6; k++) {
      const y = spout.surface - ((t * 2 + k * 23) % Math.max(12, plume))
      const x = cx + Math.sin((t + k * 31) / 6) * (half - 8)
      g.fillRect(x - 1, y, 2, 3)
    }
    g.fillStyle = 'rgba(228, 248, 255, 0.85)'
    g.fillRect(cx - half, spout.surface - 3, half * 2, 3)
    if (spout.log.state === 'rest')
      this.drawDriftLog(g, spout.log.x, spout.log.y)
  }

  /**
   * The fish-market rain barrel: staved wood with iron hoops and a brimming
   * rain line while Gurgle is inside; dry and tipped open once he hatches.
   */
  private drawRainBarrel(
    g: CanvasRenderingContext2D,
    barrel: { x: number; y: number; hatched: boolean },
  ) {
    const { x, y } = barrel
    if (
      drawSprite(
        g,
        PLUMBER_ART.prop(
          barrel.hatched
            ? 'wharves-rain-barrel-empty'
            : 'wharves-rain-barrel-full',
        ),
        x,
        y,
        22,
        // The empty render paints its spigot on the right; mirror it so the
        // spigot stays put on the left when the barrel swaps on hatch.
        { flipX: barrel.hatched },
      )
    ) {
      if (!barrel.hatched && this.tick % 60 < 12) {
        g.fillStyle = 'rgba(139, 223, 255, 0.8)'
        g.fillRect(x - 1, y - 26 - ((this.tick % 60) >> 2), 2, 2)
      }
      return
    }
    g.fillStyle = '#7a5532'
    g.fillRect(x - 8, y - 20, 16, 20)
    g.fillStyle = '#946a40'
    g.fillRect(x - 4, y - 20, 3, 20)
    g.fillRect(x + 3, y - 20, 2, 20)
    g.fillStyle = '#3f4246'
    g.fillRect(x - 9, y - 17, 18, 2)
    g.fillRect(x - 9, y - 6, 18, 2)
    if (barrel.hatched) {
      g.fillStyle = '#2b1d12'
      g.fillRect(x - 7, y - 21, 14, 2)
      return
    }
    const ripple = Math.sin(this.tick / 9) * 0.8
    g.fillStyle = '#8bdfff'
    g.fillRect(x - 7, y - 21 + ripple, 14, 2)
    if (this.tick % 60 < 12) {
      g.fillStyle = 'rgba(139, 223, 255, 0.8)'
      g.fillRect(x - 1, y - 26 - ((this.tick % 60) >> 2), 2, 2)
    }
  }

  /**
   * Fruit presses: an iron plate on a screw that retracts into its housing.
   * While a slam gathers, juice beads and drips under the plate (the tell).
   */
  private renderPresses(g: CanvasRenderingContext2D) {
    this.presses.forEach((press, index) => {
      const plate = pressPlate(press, this.tick)
      const bottom = this.pressBottoms[index] ?? plate.bottom
      const left = press.col * TILE
      const width = press.width * TILE
      const rest = press.top * TILE
      const mid = left + width / 2
      g.fillStyle = 'rgba(120, 52, 30, 0.45)'
      g.fillRect(left + 2, press.bed * TILE - 3, width - 4, 3)
      g.fillStyle = '#5b4636'
      g.fillRect(mid - 4, rest - TILE, 8, bottom - rest + TILE - 10)
      g.fillStyle = '#8d877d'
      for (let y = rest - TILE + 4; y < bottom - 12; y += 6)
        g.fillRect(mid - 4, y, 8, 2)
      const warm = plate.state === 'tell' || plate.state === 'slam'
      g.fillStyle = warm ? '#b0603a' : '#6e6a64'
      g.fillRect(left + 1, bottom - 12, width - 2, 12)
      g.fillStyle = '#3d3a37'
      g.fillRect(left + 1, bottom - 2, width - 2, 2)
      g.fillStyle = '#c7b9a4'
      for (let x = left + 6; x < left + width - 4; x += 10)
        g.fillRect(x, bottom - 9, 3, 3)
      if (plate.state !== 'tell') return
      const cycle =
        (((this.tick + (press.phase ?? 0)) % press.period) + press.period) %
        press.period
      const gather = (cycle - (press.period - PRESS_CYCLE)) / PRESS_TELL
      g.fillStyle = '#f4bb61'
      for (let x = left + 5; x < left + width - 3; x += 9) {
        g.beginPath()
        g.arc(x, bottom + 2, 1.5 + gather * 2, 0, Math.PI * 2)
        g.fill()
        const fall =
          (this.tick * 3 + x * 7) % Math.max(12, press.bed * TILE - bottom)
        g.fillRect(x - 1, bottom + 4 + fall, 2, 5)
      }
    })
  }

  private renderGear(g: CanvasRenderingContext2D, mirrored = false) {
    const gear = this.gear
    if (!gear) return
    if (this.gearInPool && !mirrored) return
    const t = this.tick
    const bob = Math.sin(t / 18) * 2
    if (gear.buoy) this.drawBuoyChain(g, gear.x, gear.y + bob)
    if (gear.taken) {
      this.drawCog(g, gear.x, gear.y + bob, 7, t / 40, true)
      return
    }
    if (this.gearPress) {
      const open = this.gearPressOpen
      const remaining =
        this.gearPress.period - (this.tick % this.gearPress.period)
      if (!open) {
        drawSprite(g, PLUMBER_ART.prop('wooden-crate'), gear.x, gear.y + 8, 20)
        this.text(g, 'PRESS', gear.x, gear.y - 15, 9, '#ffd98a')
        return
      }
      this.text(g, 'OPEN', gear.x, gear.y - 15, 9, '#76e1ad')
      g.fillStyle = '#76e1ad'
      g.fillRect(
        gear.x - 10,
        gear.y - 10,
        (20 * remaining) / this.gearPress.open,
        2,
      )
    }
    const glow = g.createRadialGradient(gear.x, gear.y, 0, gear.x, gear.y, 20)
    glow.addColorStop(0, 'rgba(255, 224, 138, 0.55)')
    glow.addColorStop(1, 'rgba(255, 224, 138, 0)')
    g.fillStyle = glow
    g.fillRect(gear.x - 20, gear.y - 20, 40, 40)
    this.drawCog(g, gear.x, gear.y + bob, 8, t / 30)
    if (t % 40 < 8) {
      g.fillStyle = '#fffbe8'
      g.fillRect(gear.x + 6, gear.y - 10 + bob, 2, 2)
    }
  }

  private renderPowers(g: CanvasRenderingContext2D) {
    const t = this.tick
    for (const pickup of this.pickups) {
      if (this.stage.code === '8-2' && pickup.kind !== 'heart') {
        const x = pickup.x - 13
        const y = pickup.y - 23
        // The painted booth stands behind a delivered 8-2 pickup; the boxed
        // stand is only the fallback, since it would hide the painting.
        const art = this.pumpArt()
        if (!(art && keyedSprite(art.booth))) {
          g.fillStyle = this.highContrast ? '#000' : '#59483d'
          g.fillRect(x, y, 26, 32)
          g.strokeStyle = this.highContrast ? '#fff' : '#d5b77b'
          g.lineWidth = 2
          g.strokeRect(x, y, 26, 32)
        }
        g.fillStyle = pickup.taken ? '#837f78' : '#9bf4ba'
        g.fillRect(x + 3, y + 3, 5, 3)
        this.text(g, 'POWER', pickup.x, y - 3, 8, '#f5dd9e')
      }
      if (pickup.taken) continue
      const bob = Math.sin(t / 15 + pickup.x) * 2
      const key = pickup.kind === 'heart' ? 'water-heart' : pickup.kind
      g.fillStyle = 'rgba(255, 244, 220, 0.35)'
      g.beginPath()
      g.arc(pickup.x, pickup.y + bob - 4, 12, 0, Math.PI * 2)
      g.fill()
      if (
        !drawSprite(g, PLUMBER_ART.prop(key), pickup.x, pickup.y + 6 + bob, 20)
      ) {
        if (pickup.kind === 'sailwing')
          this.text(g, 'SAIL', pickup.x, pickup.y + bob, 9, '#8ff5e5')
        else if (pickup.kind === 'ballast')
          this.text(g, 'IRON', pickup.x, pickup.y + bob, 9, '#c9b8ff')
        else if (pickup.kind === 'tidecoat')
          this.text(g, 'TIDE', pickup.x, pickup.y + bob, 9, '#8bdfff')
        else if (pickup.kind === 'bellows')
          this.text(g, 'GLIDE', pickup.x, pickup.y + bob, 9, '#ffcf8f')
        else {
          g.fillStyle = pickup.kind === 'heart' ? '#5ec8ef' : '#ffd98a'
          g.fillRect(pickup.x - 6, pickup.y - 10 + bob, 12, 12)
        }
      }
    }
    for (const gust of this.gusts) {
      g.strokeStyle = 'rgba(200, 238, 255, 0.85)'
      g.lineWidth = 2
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        g.arc(
          gust.x - gust.dir * k * 6,
          gust.y,
          7 - k * 2,
          t / 3 + k,
          t / 3 + k + 4,
        )
        g.stroke()
      }
    }
    const crate = (x: number, y: number) => {
      if (!drawSprite(g, PLUMBER_ART.prop('wooden-crate'), x, y + 9, 18)) {
        g.fillStyle = '#b07a3e'
        g.fillRect(x - 8, y - 8, TILE, TILE)
      }
    }
    for (const thrown of this.thrown)
      if (thrown.log) this.drawDriftLog(g, thrown.x, thrown.y + 4)
      else crate(thrown.x, thrown.y)
    for (const fruit of this.fruits) {
      if (fruit.state === 'held' && this.mode !== 'play') continue
      if (fruit.parcel) {
        this.drawGearParcel(g, fruit.x, fruit.y)
        continue
      }
      if (fruit.lantern && this.glowstones) {
        this.drawGlowstone(g, fruit.x, fruit.y)
        continue
      }
      if (fruit.lantern) {
        const left = this.lanternBurnLeft(fruit)
        if (
          !drawSprite(
            g,
            PLUMBER_ART.prop('carry-lantern'),
            fruit.x,
            fruit.y,
            20,
          )
        )
          drawCarryLantern(g, fruit.x, fruit.y, this.tick, left > 0 ? 1 : 0)
        if (left < 1) {
          // The burn left, as a shrinking arc over the cage.
          g.strokeStyle = left > 0.3 ? '#ffe2a1' : '#ff9a7a'
          g.lineWidth = 2
          g.beginPath()
          g.arc(
            fruit.x,
            fruit.y - 9,
            10,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * left,
          )
          g.stroke()
        }
        continue
      }
      const squash = fruit.pressed ? 0.55 : fruit.squash ? 0.72 : 1
      if (fruit.pressed) {
        const pulse = 0.35 + Math.sin(t / 5) * 0.15
        g.fillStyle = `rgba(255, 196, 92, ${pulse})`
        g.beginPath()
        g.ellipse(fruit.x, fruit.y - 5, 16, 9, 0, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#ffd56b'
        g.lineWidth = 2
        g.beginPath()
        g.arc(
          fruit.x,
          fruit.y - 6,
          13,
          -Math.PI / 2,
          -Math.PI / 2 + (Math.PI * 2 * fruit.pressed) / PRESS_CHARGE,
        )
        g.stroke()
      }
      if (!this.drawSpringfruitArt(g, fruit.x, fruit.y, squash))
        drawSpringfruit(g, fruit.x, fruit.y, squash)
    }
    if (this.carrying && this.mode === 'play') {
      if (this.waterspout?.log.state === 'carried')
        this.drawDriftLog(g, this.hero.x, this.hero.y - 6)
      else crate(this.hero.x, this.hero.y - 8)
    }
    for (const key of this.keys) {
      if (key.state === 'used') continue
      if (key.state === 'held' && this.mode !== 'play') continue
      const bob = key.state === 'waiting' ? Math.sin(t / 14 + key.x) * 2 : 0
      if (key.wheel) {
        if (
          !drawSprite(
            g,
            PLUMBER_ART.prop('goal-valve'),
            key.x,
            key.y + bob + 10,
            24,
          )
        )
          drawBrassKey(g, key.x, key.y + bob)
      } else drawBrassKey(g, key.x, key.y + bob)
    }
  }

  /** The first solid surface under a point, for drop shadows. */
  private floorBelow(x: number, y: number): number {
    const col = Math.floor(x / TILE)
    for (
      let row = Math.max(0, Math.floor(y / TILE));
      row < this.stage.rows;
      row++
    ) {
      const s = this.solidAt(col, row)
      if (isWall(s) || s === SOLID_LEDGE) return row * TILE
    }
    return this.stage.rows * TILE
  }

  private renderWindAndCargo(g: CanvasRenderingContext2D) {
    const t = this.tick
    this.renderUpdrafts(g)
    // Streaks show each column's wind: its way, and gold when it is strong
    // (Tailwind, the walkway gale, the Weathercock's spin).
    const first = Math.max(0, Math.floor(this.camera / TILE))
    const last = Math.min(this.stage.cols - 1, first + Math.ceil(W / TILE) + 1)
    g.lineWidth = 1.5
    for (let col = first; col <= last; col++) {
      if (!this.windy[col]) continue
      const wind = this.windAt((col + 0.5) * TILE, t)
      if (!wind) continue
      const strong = Math.abs(wind) > GUST
      g.strokeStyle = strong
        ? 'rgba(255, 214, 120, 0.7)'
        : 'rgba(255, 255, 255, 0.55)'
      for (let k = 0; k < 3; k++) {
        const y = this.cameraY + 30 + ((col * 37 + k * 71) % 180)
        const drift = (t * (strong ? 5 : 3) + k * 9 + col * 5) % TILE
        const x = wind > 0 ? col * TILE + drift - 10 : col * TILE + TILE - drift
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + 10, y)
        g.stroke()
      }
    }
    for (const cargo of this.cargo) {
      if (cargo.state === 'wait') {
        if (this.cargoPhase(cargo) > 170) {
          g.fillStyle = 'rgba(30, 20, 40, 0.25)'
          g.beginPath()
          g.ellipse(
            cargo.x,
            this.floorBelow(cargo.x, cargo.top) - 1,
            10,
            3,
            0,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
        continue
      }
      const alpha =
        cargo.state === 'landed' && cargo.timer < 60 && t % 8 < 4 ? 0.5 : 1
      if (
        drawSprite(
          g,
          PLUMBER_ART.prop('wooden-crate'),
          cargo.x,
          cargo.y + TILE + 1,
          18,
          { alpha },
        )
      )
        continue
      g.fillStyle = '#b07a3e'
      g.fillRect(cargo.x - 8, cargo.y, TILE, TILE)
    }
  }

  private foeFrame(foe: Foe): number {
    const anim = ENEMY_ANIMATIONS[FOE_ANIMATION[foe.kind]]!
    if (foe.wallpaperShade && !foe.fade && !foe.vx) return anim.loop[0]!
    const cycle = (n = 8) =>
      anim.loop[Math.floor(this.tick / n + foe.homeX / 40) % anim.loop.length]!
    switch (foe.kind) {
      case 'pumpbug':
        return foe.fade ? (foe.flipped ? 5 : 4) : cycle()
      case 'rivet-roller':
        return foe.state === 'stunned' || foe.fade
          ? 4
          : foe.state === 'idle'
            ? 0
            : Math.floor(this.tick / 4) % 2
      case 'minnow':
        return foe.fade ? 5 : foe.vy < -2 ? 2 : foe.vy > 2 ? 4 : 3
      case 'cork-crab':
        return foe.fade ? 5 : cycle(10)
      case 'glass-gull':
        return foe.fade
          ? 5
          : foe.state === 'swoop'
            ? 2
            : foe.carry
              ? 4
              : cycle(10)
      case 'moss-lantern':
        return foe.state === 'flat' ? 4 : foe.fade ? 5 : cycle(14)
      case 'gasket-golem':
        return foe.fade
          ? 5
          : foe.state === 'stunned'
            ? 4
            : Math.abs(foe.x - this.hero.x) < 40
              ? 3
              : 1 + (Math.floor(this.tick / 14 + foe.homeX / 40) % 2)
      case 'paper-kite':
        return foe.fade ? 4 : cycle(10)
      case 'umbrella-mite':
        return foe.fade
          ? 5
          : foe.vy > 0.5
            ? 0
            : 1 + (Math.floor(this.tick / 12 + foe.homeX / 40) % 2)
      case 'puddle-mimic':
        return foe.fade
          ? 4
          : foe.state === 'idle'
            ? Math.abs(foe.x - this.hero.x) < 120
              ? 1
              : 0
            : foe.timer > 95
              ? 2
              : 3
      case 'siphon-sprite':
        return foe.fade ? 4 : cycle(9)
      case 'chimney-spirit':
        return foe.fade
          ? 4
          : foe.timer % 200 > 160
            ? 2
            : foe.timer % 200 < 14
              ? 3
              : cycle(16)
      case 'tea-kettle-knight':
        return foe.fade
          ? 4
          : foe.state === 'stunned'
            ? 2
            : foe.state === 'swoop'
              ? 3
              : cycle(12)
      case 'spring-hare':
        return foe.fade || foe.state === 'stunned'
          ? 5
          : foe.vy === 0
            ? 0
            : foe.vy < -2
              ? 1
              : foe.vy > 2
                ? 3
                : 2
    }
  }

  private renderWinterHazards(g: CanvasRenderingContext2D) {
    for (const icicle of this.icicles) {
      if (icicle.state === 'gone') continue
      const wiggle =
        icicle.state === 'warning' ? Math.sin(this.tick * 2) * 2 : 0
      g.fillStyle = icicle.state === 'warning' ? '#ffe4ae' : '#d0f4ff'
      g.beginPath()
      g.moveTo(icicle.x - 7 + wiggle, icicle.y - 22)
      g.lineTo(icicle.x + 7 + wiggle, icicle.y - 22)
      g.lineTo(icicle.x + wiggle, icicle.y + 1)
      g.closePath()
      g.fill()
      g.strokeStyle = '#77bcd9'
      g.stroke()
    }
    for (const ball of this.snowballs) {
      if (ball.gone) continue
      g.fillStyle = '#f6fcff'
      g.beginPath()
      g.arc(ball.x, ball.y - 10, 10, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#86bdda'
      g.lineWidth = 2
      g.stroke()
      g.beginPath()
      g.arc(ball.x - 2, ball.y - 10, 5, this.tick / 8, this.tick / 8 + 3)
      g.stroke()
    }
  }

  /**
   * While she wears the Bellows Glider, each umbrella mite floating down
   * shows the rain column under it that would soak her canvas.
   */
  private renderMiteRain(g: CanvasRenderingContext2D) {
    if (this.power !== 'bellows') return
    g.strokeStyle = 'rgba(139, 223, 255, 0.55)'
    g.lineWidth = 1
    for (const foe of this.foes) {
      if (foe.kind !== 'umbrella-mite' || foe.state === 'gone') continue
      if (foe.fade || foe.vy <= 0) continue
      g.beginPath()
      for (let k = 0; k < 6; k++) {
        const dx = (k - 2.5) * 4
        const fall = (this.tick * 3 + k * 23) % MITE_RAIN_DEPTH
        g.moveTo(foe.x + dx, foe.y + fall)
        g.lineTo(foe.x + dx - 1, foe.y + fall + 6)
      }
      g.stroke()
    }
  }

  private renderFoes(g: CanvasRenderingContext2D) {
    const sizes: Record<FoeKind, number> = {
      pumpbug: 22,
      'rivet-roller': 24,
      minnow: 22,
      'cork-crab': 24,
      'glass-gull': 26,
      'moss-lantern': 26,
      'spring-hare': 34,
      'gasket-golem': 32,
      'paper-kite': 28,
      'umbrella-mite': 26,
      'puddle-mimic': 24,
      'siphon-sprite': 24,
      'chimney-spirit': 34,
      'tea-kettle-knight': 34,
    }
    const held = this.heldRoller
    const visibleFoes =
      held && this.mode === 'play'
        ? [...this.foes, { ...held, x: this.hero.x, y: this.hero.y - 4 }]
        : this.foes
    for (const foe of visibleFoes) {
      if (foe.state === 'gone') continue
      if (this.lampOutActive && foe.wallpaperShade) continue
      if (foe.kind === 'minnow' && foe.y >= foe.homeY && !foe.fade) {
        g.fillStyle = 'rgba(220, 245, 255, 0.7)'
        g.fillRect(
          foe.x - 6 + Math.sin(this.tick / 6) * 2,
          foe.homeY - 14,
          12,
          2,
        )
        continue
      }
      if (foe.humShade?.parked) continue
      const alpha =
        (foe.fade ? Math.min(1, foe.fade / 12) : 1) *
        (foe.humShade && !foe.humShade.awake ? 0.45 : 1)
      if (foe.teacup) {
        if (
          !drawSprite(g, PLUMBER_ART.enemy('teacup-haunt'), foe.x, foe.y, 24, {
            flipX: foe.dir < 0,
            alpha,
          })
        )
          drawTeacup(g, foe.x, foe.y, foe.dir, this.tick, alpha)
        continue
      }
      if (
        foe.wallpaperShade &&
        drawSprite(
          g,
          PLUMBER_ART.enemy('wallpaper-shade'),
          foe.x,
          foe.y + 2,
          sizes[foe.kind],
          { flipX: foe.dir < 0, alpha },
        )
      )
        continue
      const anim = ENEMY_ANIMATIONS[FOE_ANIMATION[foe.kind]]!
      const frame = this.foeFrame(foe)
      const tall = sizes[foe.kind] * (foe.giant ? 2 : 1)
      const flipX = foe.dir < 0
      const hop = foe.glad
        ? Math.abs(Math.sin((foe.glad / TAME_HOP) * Math.PI * 2)) * 9
        : 0
      if (!foe.fade && this.tame(foe))
        drawTameHeart(g, foe.x, foe.y - tall - 5 - hop, !!foe.glad)
      if (
        drawSheetFrame(
          g,
          anim.src,
          anim.frames,
          frame,
          foe.x,
          foe.y + 2 - hop,
          tall,
          { flipX, alpha },
        )
      )
        continue
      if (
        drawSprite(g, anim.still, foe.x, foe.y + 2 - hop, tall, {
          flipX,
          alpha,
        })
      )
        continue
      g.globalAlpha = alpha
      g.fillStyle = foe.kind === 'pumpbug' ? '#d65a7d' : '#7d8a96'
      g.beginPath()
      g.arc(
        foe.x,
        foe.y - (foe.giant ? 18 : 9),
        foe.giant ? 18 : 9,
        0,
        Math.PI * 2,
      )
      g.fill()
      g.globalAlpha = 1
    }
  }

  /** The Baron's arena, drawn in code: stem, sprouts, seeds and juice. */
  private renderBaronArena(g: CanvasRenderingContext2D, boss: Boss) {
    const arena = BARON_ARENA
    const floor = arena.floorRow * TILE
    const labels = [
      'BELLY-SLAM',
      'BELLY-SLAM',
      'SEEDS · SPROUTS',
      'SOFT · STEM',
    ]
    this.text(
      g,
      labels[this.baronPhase] ?? 'BELLY-SLAM',
      boss.home,
      floor - 150,
      10,
      '#ffd98a',
    )
    const stemX = (arena.stem.col + 0.5) * TILE
    const tip = (arena.stem.row + 1) * TILE
    const ripe = this.baronPhase === 3
    g.strokeStyle = ripe ? '#9be36a' : '#5f8a3c'
    g.lineWidth = ripe ? 5 : 4
    g.beginPath()
    g.moveTo(stemX, (arena.stem.row - 1) * TILE)
    g.quadraticCurveTo(stemX + 6, tip - 12, stemX, tip)
    g.stroke()
    if (ripe) {
      const glow = 0.45 + 0.35 * Math.sin(this.tick / 6)
      g.fillStyle = `rgba(255, 236, 140, ${glow})`
      g.beginPath()
      g.arc(stemX, tip, 9, 0, Math.PI * 2)
      g.fill()
      this.text(g, 'STEM', stemX, tip + 18, 9, '#fff1a8')
    }
    this.baronSprouts.forEach((grown, spot) => {
      if (!grown) return
      const col = arena.sprouts[spot]!
      const x = (col + 0.5) * TILE
      const top = arena.highLeaf * TILE
      const height = (floor - top) * Math.min(1, grown / BARON_SPROUT_TICKS)
      g.strokeStyle = '#4f9a3a'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x, floor)
      g.lineTo(x, floor - height)
      g.stroke()
      if (grown <= BARON_SPROUT_TICKS) return
      g.fillStyle = '#78c850'
      for (const leaf of this.baronLeaves(spot)) {
        g.beginPath()
        g.ellipse(
          (leaf.col + 0.5) * TILE,
          leaf.row * TILE + 3,
          10,
          4,
          leaf.col < col ? -0.25 : 0.25,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    })
    g.fillStyle = '#7a4a26'
    for (const seed of this.baronSeeds) {
      g.beginPath()
      g.ellipse(seed.x, seed.y, 4, 3, seed.vx * 0.3, 0, Math.PI * 2)
      g.fill()
    }
    const juiceWarning = this.baronPhase === 2 && boss.state === 'tell'
    if (this.baronJuice > 0 || juiceWarning) {
      const left = (arena.gate + 1) * TILE
      const right = (this.stage.cols - 1) * TILE
      const depth = this.baronJuice > 0 ? 9 : 2
      g.fillStyle =
        this.baronJuice > 0
          ? 'rgba(255, 150, 60, 0.7)'
          : 'rgba(255, 150, 60, 0.4)'
      g.fillRect(left, floor - depth, right - left, depth)
      if (juiceWarning)
        this.text(g, 'JUICE · CLIMB A SPROUT', boss.home, floor - 132, 9)
    }
  }

  private renderEchoWarden(g: CanvasRenderingContext2D, boss: Boss) {
    if (boss.state === 'defeat' && this.tick % 8 < 4) return
    g.save()
    g.translate(boss.x, boss.floor - 25)
    if (boss.state === 'tell') g.rotate(Math.sin(this.tick / 5) * 0.28)
    if (boss.state === 'hurt' && this.tick % 6 < 3) g.globalAlpha = 0.5
    const painted = this.quartzProp('warden')
    if (painted) {
      const h = 48
      const w = (h * painted.width) / painted.height
      if (this.hero.x < boss.x) g.scale(-1, 1)
      g.drawImage(painted.canvas, -w / 2, 25 - h, w, h)
    } else {
      g.fillStyle = '#b9a7e5'
      g.strokeStyle = '#42305d'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(-16, 17)
      g.lineTo(-10, -15)
      g.lineTo(0, -22)
      g.lineTo(10, -15)
      g.lineTo(16, 17)
      g.closePath()
      g.fill()
      g.stroke()
      g.fillStyle = '#c18f53'
      g.fillRect(-20, 15, 40, 6)
      g.fillRect(-9, 21, 6, 4)
      g.fillRect(3, 21, 6, 4)
      g.fillStyle = '#42305d'
      g.fillRect(-4, -5, 8, 5)
    }
    g.restore()
    for (const wave of this.echoWaves) {
      g.strokeStyle = '#e4d5ff'
      g.lineWidth = 3
      g.beginPath()
      g.arc(wave.x, wave.y, 5, -Math.PI / 2, Math.PI / 2)
      g.stroke()
    }
    this.text(
      g,
      boss.state === 'tell'
        ? 'TILT · ECHO COMING'
        : boss.state === 'hurt'
          ? 'DISCORD!'
          : 'VARY YOUR LAST THREE MOVES',
      boss.x,
      boss.floor - 58,
      9,
      '#e4d5ff',
    )
  }

  private renderBoss(g: CanvasRenderingContext2D) {
    const boss = this.boss!
    if (this.pulpjawDef) return this.renderPulpjaw(g, boss)
    if (this.calliopeArena) return this.renderCalliope(g, boss)
    if (this.weathercockDef) return this.renderWeathercock(g, boss)
    if (this.echoWardenDef) return this.renderEchoWarden(g, boss)
    if (this.ewerDef) return this.renderEwer(g, boss)
    if (this.spigotDef) this.renderSpigotActs(g, boss)
    if (this.stage.code === '7-4' && boss.hp > 0 && this.locked) {
      if (boss.hp === 1) {
        const left = Math.max(
          ((this.stage.gate ?? 0) + 3) * TILE + 24,
          boss.home - 144,
        )
        const right = Math.min(
          (this.stage.cols - 2) * TILE - 30,
          boss.home + 104,
        )
        g.strokeStyle = '#a17b49'
        g.lineWidth = 3
        for (let x = left; x <= right; x += 24) {
          g.beginPath()
          g.moveTo(x, boss.floor - 176)
          g.lineTo(x, boss.floor)
          g.stroke()
        }
        g.fillStyle = '#d7ad6b'
        g.fillRect(left, boss.floor - 176, right - left, 5)
      }
      if (this.dragonRainX !== null) {
        const x = this.dragonRainX
        g.fillStyle =
          boss.state === 'tell'
            ? 'rgba(255, 209, 140, 0.2)'
            : 'rgba(127, 209, 255, 0.35)'
        g.fillRect(x - 27, boss.floor - 176, 54, 176)
        if (boss.state === 'burst') {
          g.strokeStyle = '#b9ebff'
          g.lineWidth = 2
          for (let k = 0; k < 7; k++) {
            const y = boss.floor - 176 + ((this.tick * 7 + k * 27) % 176)
            g.beginPath()
            g.moveTo(x - 22 + k * 7, y - 10)
            g.lineTo(x - 22 + k * 7, y)
            g.stroke()
          }
        }
      }
      this.text(
        g,
        boss.state === 'recover'
          ? 'CANOPY OPEN · STRIKE'
          : boss.hp === 2
            ? 'RAIN · CLEAR THE MARKED LANE'
            : boss.hp === 1
              ? 'BELL CAGE · QUICK DIVE'
              : 'CANOPY CLOSING · JUMP',
        boss.home,
        boss.floor - 190,
        10,
        '#ffe08a',
      )
    }
    if (this.stage.code === '7-f' && boss.hp > 0) {
      if (this.steepwellBoiling) {
        g.fillStyle = 'rgba(255, 172, 88, 0.7)'
        for (const col of STEEPWELL_ARENA.boil) {
          g.fillRect(col * TILE - 2, boss.floor - 12, TILE + 4, 12)
        }
      }
      this.text(
        g,
        boss.state === 'tell'
          ? 'WHISTLE · JUMP'
          : boss.state === 'recover'
            ? 'STEAM OFF · STRIKE'
            : this.steepwellBoiling
              ? 'BOILING FLOOR'
              : 'SIR STEEPWELL',
        boss.x,
        boss.y - 96,
        10,
        '#ffe08a',
      )
    }
    if (this.baronArena && boss.hp > 0) this.renderBaronArena(g, boss)
    if (this.duchessArena && boss.hp > 0) {
      const telling = boss.state === 'tell' || boss.state === 'burst'
      const count = telling ? this.duchessChimes : 0
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i < count ? '#ffd883' : '#775762'
        g.beginPath()
        g.arc(boss.x - 24 + i * 16, boss.y - 82, 5, 0, Math.PI * 2)
        g.fill()
      }
      this.text(
        g,
        boss.state === 'burst'
          ? 'FOURTH CHIME · SWING'
          : boss.hp === 2
            ? 'REWIND ON THREE'
            : boss.hp === 1
              ? 'FREE WHEEL · RIDE HIGH'
              : 'WATCH THE CHIMES',
        boss.x,
        boss.y - 96,
        10,
        '#ffd883',
      )
    }
    if (this.bosunArena && boss.state === 'recover') {
      this.text(g, 'PLUGGED DRAIN', boss.home, boss.floor - 86, 10, '#99f5ff')
      this.text(
        g,
        'LIFT / THROW · X',
        (BOSUN_DRAIN.supply + 0.5) * TILE,
        boss.floor - 46,
        10,
        '#ffd790',
      )
    }
    if (this.captainArena && boss.hp > 0) {
      const arena = CAPTAIN_ARENA
      const labels = ['ANCHOR', 'ANCHOR', 'TILTED DECK · ←', 'FLOOD · ←']
      this.text(
        g,
        labels[this.captainPhase] ?? 'ANCHOR',
        boss.home,
        boss.floor - 106,
        10,
        '#99f5ff',
      )
      if (boss.state === 'tell') {
        g.strokeStyle = '#ffe08a'
        g.lineWidth = 3
        g.beginPath()
        g.arc(boss.x + boss.dir * 28, boss.y - 32, 16, 0, Math.PI * 2)
        g.stroke()
      }
      if (this.captainPhase === 3)
        this.text(
          g,
          'TIDECOAT',
          (arena.refill + 0.5) * TILE,
          boss.floor - 24,
          10,
          '#99f5ff',
        )
    }
    if (this.pressureCastle && this.locked && boss.hp > 0) {
      const warning = boss.state === 'tell'
      if (boss.hp === 2) {
        for (const x of this.pressureVentXs()) {
          g.fillStyle = warning ? '#f5ad42' : '#69878c'
          g.fillRect(x - 16, boss.floor - 5, 32, 5)
          if (boss.state === 'burst') {
            g.fillStyle = 'rgba(180, 239, 255, 0.46)'
            g.fillRect(x - 14, boss.floor - 82, 28, 77)
            g.strokeStyle = '#e9ffff'
            g.lineWidth = 2
            for (let k = 0; k < 3; k++) {
              const y = boss.floor - 10 - ((this.tick * 2 + k * 24) % 72)
              g.beginPath()
              g.moveTo(x - 7, y)
              g.lineTo(x, y - 7)
              g.lineTo(x + 7, y)
              g.stroke()
            }
          }
        }
      }
      if (boss.hp === 1) {
        g.save()
        g.textAlign = 'center'
        g.font = 'bold 10px monospace'
        this.pressureValveXs().forEach((x, i) => {
          const open = i < this.pressureRelief
          const next = i === this.pressureRelief
          g.fillStyle = open ? '#72e3b1' : next ? '#ffe08a' : '#ad7159'
          g.beginPath()
          g.arc(x, boss.floor - 8, 8, 0, Math.PI * 2)
          g.fill()
          g.fillStyle = '#142536'
          g.fillText(String(i + 1), x, boss.floor - 5)
          if (next) {
            g.fillStyle = '#ffe08a'
            g.fillText('STORM', x, boss.floor - 23)
          }
        })
        g.fillStyle = '#a0dfe9'
        g.fillText('REFILL', this.pressureRefillX, boss.floor - 24)
        g.restore()
      }
    }
    const anim = bossAnimation(boss.name)
    const frame = {
      wait: 0,
      walk: 0,
      tell: 1,
      burst: 2,
      recover: 3,
      hurt: 4,
      defeat: 5,
    }[boss.state]
    const shake =
      boss.state === 'tell' && !this.stillCamera ? Math.sin(this.tick) * 1.5 : 0
    const tall =
      boss.kind === 'flange' && boss.hp <= 1
        ? 92
        : boss.kind === 'slam' || boss.kind === 'dive'
          ? 80
          : boss.kind === 'gale'
            ? 78
            : 72
    if (boss.kind === 'burrow' && boss.state === 'tell') {
      const art =
        !this.highContrast && !this.customLevel && !this.endless
          ? geodeFilterArt(this.stage.code)
          : null
      if (art) drawSprite(g, art.burrow, boss.x, boss.y, 20)
      const glow = 0.4 + 0.4 * Math.sin(this.tick / 3)
      g.fillStyle = `rgba(201, 182, 255, ${glow})`
      g.beginPath()
      g.ellipse(boss.x, boss.y - 2, 26, 6, 0, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = 'rgba(241, 234, 255, 0.6)'
      g.lineWidth = 2
      const offsets =
        this.stage.code === '6-4'
          ? prismMoleTiming(boss.hp).offsets
          : [-30, 0, 30]
      for (const offset of offsets) {
        g.beginPath()
        // Each shaft bends toward a marked eruption lane, rather than
        // drawing an unrelated decorative beam.
        g.moveTo(boss.x + offset * 1.7, boss.y - 120)
        g.quadraticCurveTo(
          boss.x + offset * 1.4,
          boss.y - 60,
          boss.x + offset,
          boss.y - 6,
        )
        g.stroke()
        g.fillStyle = '#f1eaff'
        g.fillRect(boss.x + offset - 5, boss.y - 3, 10, 3)
      }
      return
    }
    if (
      (this.stage.code === '3-f' || this.stage.code === '3-4') &&
      boss.state === 'tell'
    ) {
      g.fillStyle = '#f4bb61'
      for (let i = 0; i < 5; i++) {
        const x = boss.x - 22 + i * 11
        const y = boss.y - 64 + ((this.tick * 3 + i * 13) % 60)
        g.fillRect(x, y, 3, 6)
      }
    }
    const pagoda =
      !this.customLevel && !this.endless && !this.highContrast
        ? pagodaArt(this.stage.code)
        : null
    const paintedSteepwell =
      pagoda &&
      drawSprite(g, pagoda.steepwell, boss.x + shake, boss.y + 2, tall, {
        flipX: boss.dir < 0,
        alpha: boss.state === 'hurt' && this.tick % 6 < 3 ? 0.5 : 1,
      })
    const ok =
      paintedSteepwell ||
      drawSheetFrame(
        g,
        anim.src,
        anim.frames,
        frame,
        boss.x + shake,
        boss.y + 2,
        tall,
        {
          flipX: boss.dir < 0,
          alpha: boss.state === 'hurt' && this.tick % 6 < 3 ? 0.5 : 1,
        },
      )
    if (paintedSteepwell && boss.state === 'tell') {
      // A code-owned steam cue preserves the established whistle tell while
      // the matching source-edit pose is still being reviewed.
      for (let k = 0; k < 3; k++) {
        const rise = (this.tick + k * 8) % 24
        g.fillStyle = `rgba(255, 245, 216, ${0.9 - rise / 32})`
        g.beginPath()
        g.arc(
          boss.x + boss.dir * (28 + rise / 4),
          boss.y - 55 - rise,
          3 + rise / 8,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
    if (!ok) {
      const pose =
        boss.state === 'tell' || boss.state === 'burst' ? 'tell' : 'idle'
      const still = anim.still.replace('-idle.webp', `-${pose}.webp`)
      if (
        !drawSprite(g, still, boss.x + shake, boss.y + 2, tall, {
          flipX: bossStillFlipX(boss.name, boss.dir),
          alpha: boss.state === 'hurt' && this.tick % 6 < 3 ? 0.5 : 1,
        })
      ) {
        if (boss.kind === 'flange') {
          drawSprite(
            g,
            PLUMBER_ART.enemy('rivet-roller'),
            boss.x,
            boss.y,
            tall,
            {
              flipX: boss.dir < 0,
            },
          )
        } else {
          g.fillStyle = '#b8743a'
          g.fillRect(boss.x - 18, boss.y - 66, 36, 66)
          g.fillStyle = boss.state === 'tell' ? '#e8705f' : '#8ad66b'
          g.beginPath()
          g.arc(boss.x, boss.y - 56, 12, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
    if (boss.state === 'burst' && boss.kind === 'anchor') {
      g.strokeStyle = 'rgba(140, 240, 230, 0.75)'
      g.lineWidth = 4
      g.beginPath()
      const sweep = 1 - boss.timer / 40
      g.arc(
        boss.x,
        boss.y - 34,
        70,
        boss.dir > 0 ? -1.2 + sweep * 1.6 : Math.PI + 1.2 - sweep * 1.6,
        boss.dir > 0 ? -0.6 + sweep * 1.6 : Math.PI + 0.6 - sweep * 1.6,
        boss.dir < 0,
      )
      g.stroke()
    }
    if (boss.state === 'burst' && boss.kind === 'chime') {
      const swing = Math.sin((1 - boss.timer / 36) * Math.PI * 2) * 1.1
      g.strokeStyle = 'rgba(255, 224, 138, 0.85)'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(boss.x, boss.y - 60)
      g.lineTo(
        boss.x + Math.sin(swing) * 80,
        boss.y - 60 + Math.cos(swing) * 56,
      )
      g.stroke()
      g.fillStyle = '#ffe08a'
      g.beginPath()
      g.arc(
        boss.x + Math.sin(swing) * 80,
        boss.y - 60 + Math.cos(swing) * 56,
        9,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
    if (boss.state === 'tell' && boss.kind === 'chime') {
      const chimes = 4 - Math.floor(boss.timer / 20)
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i < chimes ? '#ffe08a' : 'rgba(255,255,255,0.3)'
        g.fillRect(boss.x - 15 + i * 8, boss.y - 92, 5, 5)
      }
    }
    if (boss.kind === 'spigot' && !this.spigotDef && boss.state === 'tell') {
      for (let k = 0; k < 4; k++) {
        const rise = (this.tick * 1.5 + k * 9) % 30
        g.fillStyle = `rgba(255, 255, 255, ${0.7 - rise / 50})`
        g.beginPath()
        g.arc(
          boss.x + boss.dir * (20 + rise / 3),
          boss.y - 40 - rise,
          4 + rise / 6,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
    if (boss.kind === 'spigot' && !this.spigotDef && boss.state === 'burst') {
      const from = boss.x + boss.dir * 16
      const wobble = Math.sin(this.tick / 2) * 3
      g.fillStyle = 'rgba(120, 214, 255, 0.55)'
      g.fillRect(Math.min(from, from + boss.dir * JET), boss.y - 70, JET, 70)
      g.fillStyle = 'rgba(230, 250, 255, 0.8)'
      for (let k = 0; k < 6; k++) {
        const x = from + boss.dir * ((this.tick * 6 + k * 23) % JET)
        g.fillRect(x, boss.y - 60 + k * 9 + wobble, 10, 3)
      }
    }
    if (boss.state === 'burst' && boss.kind === 'gale') {
      g.strokeStyle = 'rgba(255, 255, 255, 0.6)'
      g.lineWidth = 2
      for (let k = 0; k < 6; k++) {
        const y = boss.y - 10 - k * 12
        const x = boss.x + boss.dir * (30 + ((this.tick * 5 + k * 23) % 160))
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + boss.dir * 16, y)
        g.stroke()
      }
    }
    if (this.pressureCastle && this.locked && boss.hp > 0) {
      const x = boss.x
      const y = boss.y - 48
      const hot = boss.state === 'tell' || boss.state === 'burst'
      g.fillStyle = '#182c35'
      g.beginPath()
      g.arc(x, y, 9, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = hot ? '#ff705b' : '#8ad66b'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + (hot ? 6 : -6), y - 5)
      g.stroke()
    }
    if (this.locked && boss.state !== 'defeat') {
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i < boss.hp ? '#e8705f' : 'rgba(255,255,255,0.35)'
        g.beginPath()
        g.arc(boss.x - 12 + i * 12, boss.y - 80, 4, 0, Math.PI * 2)
        g.fill()
      }
    }
  }

  private drawHeroSprite(
    g: CanvasRenderingContext2D,
    x: number,
    feet: number,
    special: 'cheer' | 'dazed' | null,
    zoom = 1,
  ) {
    // The world map also draws her sprite before any stage is loaded.
    if (
      this.wildwaterActive &&
      this.stage?.code === TEAHOUSE_NODE_ID &&
      !this.highContrast
    ) {
      // Shadow Play: keep the same collision body and motion, but project her
      // animated figure as a dark silhouette onto the paper screens.
      g.save()
      g.filter = 'brightness(0.15) saturate(0)'
      this.drawHeroFigure(g, x, feet, special, zoom)
      g.restore()
      return
    }
    this.drawHeroFigure(g, x, feet, special, zoom)
    if (!this.mods.bigHead) return
    // Big Head is drawing only: the head is redrawn larger about her neck,
    // and her body, hitbox and physics never change.
    const height = HERO_SPRITE * this.member.scale * zoom
    const neck = feet - height * BIG_HEAD_NECK
    g.save()
    g.translate(x, neck)
    g.scale(BIG_HEAD_SCALE, BIG_HEAD_SCALE)
    g.translate(-x, -neck)
    g.beginPath()
    g.rect(x - height, neck - height, height * 2, height)
    g.clip()
    this.drawHeroFigure(g, x, feet, special, zoom)
    g.restore()
  }

  private drawHeroFigure(
    g: CanvasRenderingContext2D,
    x: number,
    feet: number,
    special: 'cheer' | 'dazed' | null,
    zoom = 1,
  ) {
    const member = this.member
    const poses = actionPoses(member)
    const moves = PLUMBER_ART.anim(`heroine-${member.key}-moves`)
    const height = HERO_SPRITE * member.scale * zoom
    const flipX = this.facing < 0
    if (special) {
      if (
        drawSheetFrame(
          g,
          moves,
          6,
          special === 'cheer' ? 4 : 5,
          x,
          feet,
          height,
          { flipX },
        )
      )
        return
      if (
        drawSheetFrame(
          g,
          member.actions,
          6,
          special === 'cheer' ? poses.rise : 5,
          x,
          feet,
          height,
          { flipX },
        )
      )
        return
    }
    if (this.swing && !special) {
      if (
        drawSheetFrame(g, moves, 6, this.swing > 8 ? 0 : 1, x, feet, height, {
          flipX,
        })
      ) {
        this.drawSplash(g, x, feet)
        return
      }
    }
    if (
      isMotionHeroine(member.key) &&
      !special &&
      !this.swing &&
      !this.ducking &&
      !this.mounted &&
      !this.carrying &&
      !this.specialTimer &&
      drawHeroineMotion(
        member.key,
        g,
        {
          tick: this.tick,
          climbing: this.climbing,
          grounded: this.ground,
          vx: this.hero.vx,
          vy: this.hero.vy,
          landed: this.landed,
          climbStride: this.climbStride,
          skid: this.skidAge,
          hurt: this.hurtAge,
        },
        x,
        feet,
        height,
        flipX,
      )
    )
      return
    const runReady = keyedSheet(member.run, 6) !== null
    if (keyedSheet(member.actions, 6) !== null) {
      const running = this.ground && Math.abs(this.hero.vx) > 0.4
      const bob =
        running && !runReady ? Math.abs(Math.sin(this.stride / 2)) * 3 : 0
      const pose = this.climbing
        ? {
            src: member.actions,
            frame:
              Math.floor(this.climbStride / 8) % 2 ? poses.rise : poses.fall,
          }
        : !this.ground
          ? {
              src: member.actions,
              frame: this.hero.vy < 0 ? poses.rise : poses.fall,
            }
          : this.landed
            ? { src: member.actions, frame: poses.land }
            : running && runReady
              ? { src: member.run, frame: Math.floor(this.stride / 1.8) % 6 }
              : running
                ? {
                    src: member.actions,
                    frame:
                      Math.floor(this.stride / 3) % 2 ? poses.rise : poses.fall,
                  }
                : { src: member.actions, frame: poses.idle }
      drawSheetFrame(g, pose.src, 6, pose.frame, x, feet - bob, height, {
        flipX,
      })
      if (this.swing) this.drawSplash(g, x, feet)
      return
    }
    if (typeof Path2D !== 'undefined')
      drawHeroine(g, rosterHeroine(this.heroineSeed), x, feet, 29 * zoom, {
        stride: this.stride,
        run: Math.min(1, Math.abs(this.hero.vx) / 2.2),
        airborne: !this.ground,
        rising: this.hero.vy < 0,
        facing: this.facing,
        tick: this.tick,
      })
    if (this.swing) this.drawSplash(g, x, feet)
  }

  private drawSplash(g: CanvasRenderingContext2D, x: number, feet: number) {
    const reach = 14 - this.swing
    for (let i = 0; i < 5; i++) {
      g.fillStyle = 'rgba(158, 225, 245, 0.85)'
      g.beginPath()
      g.arc(
        x + this.facing * (14 + reach * 2 + i * 4),
        feet - 14 - Math.sin(i + reach) * 4,
        3 - i * 0.3,
        0,
        Math.PI * 2,
      )
      g.fill()
    }
  }

  /** A keyed Clocktop Big Wheel prop, or null until its art is delivered. */
  private clocktopSprite(key: 'gondola' | 'face') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = clocktopArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** A keyed Calliope Keep prop, or null until its art is delivered. */
  private calliopeSprite(key: 'organ' | 'piston') {
    if (this.highContrast || this.customLevel || this.endless) return null
    const art = calliopeArt(this.stage.code)
    return art ? keyedSprite(art[key]) : null
  }

  /** The Calliope: a steam organ whose pipes light, its keys and notes. */
  private renderCalliope(g: CanvasRenderingContext2D, boss: Boss) {
    const arena = this.calliopeArena!
    if (boss.state === 'defeat' && this.tick % 8 < 4) return
    const organ = this.calliopeSprite('organ')
    if (organ) {
      // Painted organ; each lit pipe glows over its painted pipe.
      const { x, y, w, h } = calliopeOrganSprite(
        boss.x,
        boss.floor,
        organ.height / organ.width,
      )
      g.drawImage(organ.canvas, x, y, w, h)
      g.fillStyle = 'rgba(255, 228, 152, 0.6)'
      for (const [i, pipe] of CALLIOPE_ORGAN_PIPES.entries())
        if (i < this.calliopePipes)
          g.fillRect(
            x + pipe.left * w,
            y + pipe.top * h,
            (pipe.right - pipe.left) * w,
            (CALLIOPE_ORGAN_PIPE_BOTTOM - pipe.top) * h,
          )
    } else {
      g.fillStyle = '#713e63'
      g.fillRect(boss.x - 24, boss.floor - 58, 48, 58)
      for (let i = 0; i < 3; i++) {
        const x = boss.x - 20 + i * 16
        const height = 64 + i * 8
        g.fillStyle = i < this.calliopePipes ? '#ffe498' : '#ad8258'
        g.fillRect(x, boss.floor - height, 12, height - 22)
        g.fillStyle = '#614057'
        g.fillRect(x + 2, boss.floor - height + 4, 8, 4)
      }
    }
    for (const col of arena.keys) {
      g.fillStyle = '#f7dfad'
      g.fillRect(col * TILE, arena.keyRow * TILE, TILE, 5)
      g.fillStyle = '#65415e'
      g.fillRect(col * TILE + 2, arena.keyRow * TILE + 4, TILE - 4, 3)
    }
    for (const note of this.calliopeNotes) {
      g.fillStyle = note.returning ? '#9df6cc' : '#f5bf83'
      g.beginPath()
      g.ellipse(note.x, note.y, 6, 4, -0.3, 0, Math.PI * 2)
      g.fill()
      g.fillRect(note.x + 4, note.y - 11, 2, 10)
      g.fillRect(note.x + 4, note.y - 11, 6, 3)
    }
    this.text(
      g,
      boss.state === 'tell' ? 'WATCH THE PIPES' : 'STOMP A KEY',
      boss.x - 16,
      boss.floor - 96,
      10,
      '#ffe498',
    )
  }

  /**
   * The Weathercock: a brass rooster on a pivot pole over its island. Its
   * tail shakes while it rattles, it spins edge-on to face-on while it
   * turns, and jammed it droops nose-down on its pivot.
   */
  private renderWeathercock(g: CanvasRenderingContext2D, boss: Boss) {
    if (boss.state === 'defeat' && this.tick % 8 < 4) return
    const t = this.tick
    const pivot = boss.floor - 14
    const spin = boss.state === 'burst'
    const jammed = boss.state === 'recover'
    const face = spin ? Math.cos(t * 0.6) : boss.dir
    const shake = boss.state === 'tell' ? Math.sin(t * 2.2) * 3 : 0
    const painted = this.gondolaSprite('weathercock')
    if (painted) {
      // The painted rooster on its compass cross and pole: it shivers while
      // its tail rattles, spins edge-on to face-on and droops when jammed.
      // Its cut-off pole foot stands in the code-drawn base plate.
      const box = gondolaWeathercockSprite(painted.width / painted.height)
      const hinge = boss.floor - 2 - box.h - box.y
      g.save()
      g.translate(boss.x, hinge)
      if (jammed) g.rotate(0.45 * boss.dir)
      else if (shake) g.rotate(shake * 0.02)
      g.scale(Math.abs(face) < 0.15 ? 0.15 : face, 1)
      if (boss.state === 'hurt' && t % 6 < 3) g.globalAlpha = 0.5
      g.drawImage(painted.canvas, box.x, box.y, box.w, box.h)
      g.restore()
      g.fillStyle = '#8f7a5c'
      g.fillRect(boss.x - 8, boss.floor - 4, 16, 4)
    } else this.renderWeathercockBody(g, boss, pivot, face, shake, jammed)
    if (boss.state === 'tell')
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = 'rgba(255, 228, 152, 0.8)'
        g.beginPath()
        g.arc(boss.x - 18 * boss.dir, pivot - 22, 6 + i * 4, 0, Math.PI / 2)
        g.stroke()
      }
    const label =
      boss.state === 'tell'
        ? 'TAIL RATTLES'
        : spin
          ? this.weathercockDir > 0
            ? 'WIND SWINGS EAST'
            : 'WIND SWINGS WEST'
          : jammed
            ? 'PIVOT JAMMED · STOMP'
            : 'BOOTS HOLD · STORM JAMS'
    this.text(g, label, boss.x, boss.floor - 70, 9, '#ffe498')
  }

  /** The code-drawn Weathercock, until its painted body is delivered. */
  private renderWeathercockBody(
    g: CanvasRenderingContext2D,
    boss: Boss,
    pivot: number,
    face: number,
    shake: number,
    jammed: boolean,
  ) {
    const t = this.tick
    g.fillStyle = '#5b4a3a'
    g.fillRect(boss.x - 2, pivot, 4, 14)
    g.fillStyle = '#8f7a5c'
    g.fillRect(boss.x - 8, boss.floor - 4, 16, 4)
    // The compass arms under the bird: N, S, E, W.
    g.fillStyle = '#c9a25a'
    g.fillRect(boss.x - 14, pivot + 4, 28, 2)
    g.save()
    g.translate(boss.x, pivot)
    if (jammed) g.rotate(0.45 * boss.dir)
    g.scale(Math.abs(face) < 0.15 ? 0.15 : face, 1)
    const hurt = boss.state === 'hurt' && t % 6 < 3
    // Tail feathers (the rattling part), body, neck, head, comb and beak.
    g.fillStyle = hurt ? '#fff4d2' : '#b8862f'
    g.beginPath()
    g.moveTo(-6, -10)
    g.lineTo(-20, -26 + shake)
    g.lineTo(-18, -12 + shake)
    g.lineTo(-22, -6 + shake)
    g.closePath()
    g.fill()
    g.fillStyle = hurt ? '#fff4d2' : '#d9a441'
    g.beginPath()
    g.ellipse(0, -10, 10, 7, 0, 0, Math.PI * 2)
    g.fill()
    g.fillRect(5, -26, 5, 14)
    g.beginPath()
    g.arc(9, -28, 5, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#c4473a'
    g.fillRect(7, -36, 6, 4)
    g.fillStyle = '#7a5a22'
    g.beginPath()
    g.moveTo(13, -29)
    g.lineTo(19, -27)
    g.lineTo(13, -25)
    g.closePath()
    g.fill()
    g.fillStyle = '#2e2018'
    g.fillRect(10, -30, 2, 2)
    g.restore()
  }

  private renderPulpjaw(g: CanvasRenderingContext2D, boss: Boss) {
    if (boss.state === 'defeat' && this.tick % 8 < 4) return
    const half = (this.pulpjawDef!.width * TILE) / 2
    const crown = boss.y - PULPJAW_HEAD
    const blink = boss.state === 'hurt' && this.tick % 6 < 3
    g.fillStyle = '#4a3a2c'
    g.fillRect(boss.x - 5, 0, 10, crown)
    g.fillStyle = '#9b927f'
    for (
      let y = (this.tick * (boss.state === 'burst' ? 6 : 1)) % 8;
      y < crown;
      y += 8
    )
      g.fillRect(boss.x - 5, y, 10, 2)
    if (boss.state === 'tell') {
      const gather = 1 - boss.timer / PULPJAW_TELL
      g.fillStyle = 'rgba(214, 112, 44, 0.55)'
      g.beginPath()
      g.ellipse(
        boss.x,
        boss.floor - 1,
        half * gather,
        3 + gather * 2,
        0,
        0,
        Math.PI * 2,
      )
      g.fill()
      g.fillStyle = '#f4bb61'
      for (let i = 0; i < 6; i++) {
        const x = boss.x - half + 6 + (i * (half * 2 - 12)) / 5
        g.beginPath()
        g.arc(x, boss.y + 2, 1.5 + gather * 2.5, 0, Math.PI * 2)
        g.fill()
        const fall =
          (this.tick * 4 + i * 23) % Math.max(10, boss.floor - boss.y)
        g.fillRect(x - 1, boss.y + 4 + fall, 2, 6)
      }
    }
    g.globalAlpha = blink ? 0.5 : 1
    if (
      !drawSprite(
        g,
        PLUMBER_ART.boss(
          'old-pulpjaw',
          boss.state === 'tell' ? 'tell' : 'idle',
        ),
        boss.x,
        boss.y - 10,
        PULPJAW_HEAD + 6,
        { flipX: boss.dir < 0 },
      )
    ) {
      g.fillStyle = '#8a5a34'
      g.fillRect(boss.x - half + 6, crown, half * 2 - 12, PULPJAW_HEAD - 10)
      g.fillStyle = '#5c3b22'
      g.fillRect(boss.x - half + 6, crown + 8, half * 2 - 12, 3)
      g.fillRect(boss.x - half + 6, crown + 20, half * 2 - 12, 3)
      g.fillStyle = boss.state === 'tell' ? '#ffcf6b' : '#f3ead2'
      g.fillRect(boss.x - 14, crown + 12, 7, 6)
      g.fillRect(boss.x + 7, crown + 12, 7, 6)
      g.fillStyle = '#2a1a10'
      g.fillRect(boss.x - 12 + boss.dir * 2, crown + 14, 3, 3)
      g.fillRect(boss.x + 9 + boss.dir * 2, crown + 14, 3, 3)
      g.fillStyle = '#3b2414'
      g.fillRect(boss.x - 12, crown + 24, 24, 4)
    }
    g.fillStyle = '#5f5b55'
    g.fillRect(boss.x - half, boss.y - 10, half * 2, 10)
    g.fillStyle = '#2f2c29'
    g.fillRect(boss.x - half, boss.y - 2, half * 2, 2)
    g.globalAlpha = 1
    const ready = this.rebounding
    g.strokeStyle = ready ? '#7cf0b4' : '#e2574a'
    g.lineWidth = 3
    g.beginPath()
    g.arc(boss.x, crown - 4, 7, 0, Math.PI * 2)
    g.stroke()
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 2) + this.tick / 20
      g.beginPath()
      g.moveTo(boss.x, crown - 4)
      g.lineTo(boss.x + Math.cos(a) * 7, crown - 4 + Math.sin(a) * 7)
      g.stroke()
    }
    if (boss.hp > 0 && this.locked)
      this.text(
        g,
        'RELEASE VALVE',
        boss.x,
        crown - 18,
        9,
        ready ? '#7cf0b4' : '#ffd59a',
      )
  }

  private renderHud(g: CanvasRenderingContext2D) {
    g.fillStyle = 'rgba(28, 63, 82, 0.82)'
    g.fillRect(0, 0, W, 24)
    // Long stage names shrink to stay clear of the hearts.
    const title = this.endless
      ? `ZONE ${this.zone + 1}  ${this.worldDef.name.toUpperCase()}`
      : this.customLevel
        ? this.stage.name.toUpperCase()
        : `${this.stage.code}  ${this.stage.name.toUpperCase()}`
    g.font = '900 12px "Lilita One", system-ui, sans-serif'
    const wide = g.measureText(title).width
    const size = wide > 172 ? Math.max(8, (12 * 172) / wide) : 12
    this.text(g, title, 10, 17, size, '#fff1ce', 'left')
    for (let i = 0; i < this.heartCapacity; i++) {
      const x = 196 + i * (this.heartCapacity > HEARTS ? 12 : 16)
      g.fillStyle = i < this.hearts ? '#ef5d7a' : 'rgba(255,255,255,0.25)'
      g.beginPath()
      g.moveTo(x, 9)
      g.bezierCurveTo(x - 7, 2, x - 9, 12, x, 18)
      g.bezierCurveTo(x + 9, 12, x + 7, 2, x, 9)
      g.fill()
    }
    this.text(g, `◎ ${this.tokens}`, 256, 17, 12, '#ffd98a', 'left')
    this.text(
      g,
      this.endless
        ? `BEST ${Math.max(this.endlessBest, this.distance)}`
        : this.trialBest !== null
          ? this.trialBest
            ? `BEST ${formatMakerTime(this.trialBest)}`
            : 'TIME TRIAL'
          : `${this.displayName} ×${this.lives}`,
      316,
      17,
      this.endless || this.trialBest !== null ? 10 : 12,
      '#fff1ce',
      'left',
    )
    // Endless zones hide no Golden Gear.
    if (!this.endless) this.drawCog(g, 244, 12, 6, 0, !this.gear?.taken)
    if (this.gearFlash) this.text(g, 'GOLDEN GEAR!', W / 2, 46, 18, '#ffd98a')
    else if (this.honeyRound && this.mode === 'play')
      this.text(
        g,
        `HONEY ${this.honeyRound.caught}  ·  ${Math.max(0, Math.ceil((HONEY_ROUND_FRAMES - this.honeyRound.frame) / 60))}s`,
        W / 2,
        46,
        15,
        '#ffd98a',
      )
    else if (this.kiteRound && this.mode === 'play')
      this.text(
        g,
        `RINGS ${this.kiteRound.threaded}  ·  ${Math.max(0, Math.ceil((KITE_ROUND_FRAMES - this.kiteRound.frame) / 60))}s`,
        W / 2,
        46,
        15,
        '#ffd98a',
      )
    else if (this.wildwaterActive && this.wildwater)
      this.text(g, this.wildwater.name.toUpperCase(), W / 2, 46, 15, '#99f5ff')
    if (this.bossLine && this.boss) {
      // The boss's line: a dark speech plate below the bar, under any gear flash.
      const top = this.gearFlash ? 56 : 30
      g.fillStyle = 'rgba(28, 63, 82, 0.78)'
      // Large text gets a taller plate so the line clears the name.
      const tall = this.largeText ? 4 : 0
      g.fillRect(W / 2 - 170, top, 340, 34 + tall)
      this.text(g, this.boss.name.toUpperCase(), W / 2, top + 12, 9, '#ffb59e')
      this.read(
        g,
        `“${this.bossLine.words}”`,
        W / 2,
        top + 28 + tall,
        13,
        '#fff1ce',
        332,
      )
    }
    if (this.power) {
      g.fillStyle = 'rgba(255, 244, 220, 0.25)'
      g.beginPath()
      g.arc(392, 12, 10, 0, Math.PI * 2)
      g.fill()
      if (!drawSprite(g, PLUMBER_ART.prop(this.power), 392, 21, 18)) {
        if (this.power === 'sailwing')
          this.text(g, 'SAIL', 392, 16, 9, '#8ff5e5')
        else if (this.power === 'ballast')
          this.text(g, 'IRON', 392, 16, 9, '#c9b8ff')
        else if (this.power === 'tidecoat')
          this.text(g, 'TIDE', 392, 16, 9, '#8bdfff')
        else if (this.power === 'bellows')
          this.text(g, 'GLIDE', 392, 16, 9, '#ffcf8f')
      }
      if (this.power === 'bellows') this.renderBellowsGauge(g)
    }
    if (this.reserve) {
      // The reserve box: a small framed spare under the power badge.
      g.strokeStyle = 'rgba(255, 241, 206, 0.8)'
      g.lineWidth = 1
      g.strokeRect(385, 25, 14, 14)
      if (!drawSprite(g, PLUMBER_ART.prop(this.reserve), 392, 38, 12)) {
        if (this.reserve === 'sailwing')
          this.text(g, 'S', 392, 36, 9, '#8ff5e5')
        else if (this.reserve === 'ballast')
          this.text(g, 'I', 392, 36, 9, '#c9b8ff')
        else if (this.reserve === 'tidecoat')
          this.text(g, 'T', 392, 36, 9, '#8bdfff')
        else if (this.reserve === 'bellows')
          this.text(g, 'G', 392, 36, 9, '#ffcf8f')
      }
    }
    this.text(
      g,
      this.endless
        ? `${this.distance} m`
        : this.trialBest !== null
          ? formatMakerTime(this.stageFrames)
          : `${this.score}`,
      W - 10,
      17,
      12,
      '#fff1ce',
      'right',
    )
  }
}

export function createSavePlumberPreview(
  options: ArcadeGameOptions,
  run: PlumberRunOptions = {},
): PlumberRun {
  return new PlumberRun(options, run)
}

const module: ArcadeGameModule = {
  create: (options) => createSavePlumberPreview(options),
}
export default module
export const create = createSavePlumberPreview

/** A Crystal Growth cell: rose quartz, its facets catching the light. */
function drawGrownCrystal(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: number,
  row: number,
  above: number,
) {
  g.fillStyle = '#c98bd8'
  g.fillRect(x, y, TILE, TILE)
  g.fillStyle = '#9a5fb2'
  g.fillRect(x, y + TILE - 3, TILE, 3)
  g.fillStyle = 'rgba(255, 230, 255, 0.55)'
  const flip = (col + row) % 2 === 0
  g.beginPath()
  g.moveTo(x + (flip ? 3 : 12), y + 3)
  g.lineTo(x + (flip ? 8 : 7), y + 12)
  g.lineTo(x + (flip ? 5 : 10), y + 13)
  g.closePath()
  g.fill()
  if (!above) {
    g.fillStyle = '#f5d7ff'
    g.fillRect(x, y, TILE, 3)
  }
}
