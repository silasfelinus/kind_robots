import { loadedImage } from '../ghostTrail/bake'
import { PLUMBER_WORLDS } from './savePlumberWorlds'
import {
  COTTONGEAR_LOOP,
  LAUNDRY_LINE_LEAP,
  BAZAAR_SPINE,
  RESERVOIR_SPINE_END,
  LAUNDRY,
  COTTONGEAR_TUNNEL,
  DRYDOCK_KEEL,
  DRYDOCK_ROLL,
  KELP_BELL,
  KELP_WRECK,
  KELPGLASS_SHALLOWS,
  CANOPY_TREEHOUSES,
  LANTERN_BRIDGE,
  LAMPLIGHT_FLUME,
  LAMPLIGHT_NODE_ID,
  LAMPLIGHT_UPPER,
  MIRROR_HALL,
  ROD_RUN,
  GONDOLA,
  SILICA_ARCH,
  SILICA_INSERT,
  SILICA_SPLICE,
  GLOW_FLOOR,
  GLOW_INSERT,
  GLOW_LAMP,
  GLOW_MINE,
  GLOW_SPLICE,
  QUARTZ,
  QUARTZ_NODE_ID,
  LONG_DROP,
  GEODE_FILTER,
  LONG_DROP_COURSE,
  CHIMNEY_CHASE,
  CHIMNEY_FLUE,
  CHIMNEY_DISTRICT_START,
  chimneyRoofRow,
  TEAHOUSE_NODE_ID,
  TEAHOUSE_ROOMS,
  TEAHOUSE_ROOM_WIDTH,
  TEAHOUSE_SCREEN_OFFSET,
  NEON_ATTIC,
  NEON_HIGH_ROAD,
  NEON_NOODLE_AWNING,
  NEON_ROOF_END,
  NEON_ROOF_ROW,
  NEON_ROOF_START,
  NEON_SIGNS,
  ECHO_CONTROL,
  ECHO_GALLERY,
  ECHO_INSERT,
  ECHO_SPLICE,
  HALL_OF_HUMS_NODE_ID,
  HUM,
  HUM_ROOMS,
  HUSH_CEILING_ROW,
  HUSH_FLOOR_ROW,
  hushRoomWidth,
  WINDMILL,
  MIRROR_LOOP,
  ROPEWAY,
  AIRSHIP,
  THUNDER_HOUSE,
  THUNDER_SPLICE,
  RIGGING_POLE,
  RIGGING_TIERS,
  INN,
  BECALMED_INN_NODE_ID,
  CALLIOPE_BELLOWS,
  CALLIOPE_OFFBEAT,
  CLOCK_SPIRE_HANDS,
  CLOCKTOP_BAY_WIDTH,
  CLOCKTOP_LOWER_BAYS,
  CLOCKTOP_SPLICE,
  CLOCKTOP_UPPER_BAYS,
  CLOCKTOP_WHEEL,
  PARADE_FLOATS,
  STRONGMAN_BIG_TOP,
  STRONGMAN_FINALE,
  STRONGMAN_SIDESHOW_START,
  STRONGMAN_TENT,
  TILE,
  chapelCourse,
} from './savePlumberLevels'
import {
  SIPHON_CHAMBERS,
  SIPHON_HALFWAY_VALVE,
  SIPHON_STALLS,
  SIPHON_SUMMIT,
  SIPHON_WINDOW,
} from './savePlumberSkySiphon'
import {
  CURATORS_GALLERY_NODE_ID,
  CURATORS_GALLERY_ROOMS,
  GALLERY,
  GALLERY_FLOOR,
} from './savePlumberCuratorsGallery'
import {
  BASTION_GATEHOUSE,
  SPILLWAY_BASTION_NODE_ID,
} from './savePlumberSpillwayBastion'
import {
  HEART_ESCAPE,
  HEART_GATE,
  VALVEHEART_CODE,
} from './savePlumberValveheart'
import {
  ORCHARD_LOWEST_CLOUD,
  ORCHARD_MOONS,
  ORCHARD_UPDRAFT_NODE_ID,
} from './savePlumberOrchardUpdraft'
import {
  CLOUDWELL_BAFFLES,
  CLOUDWELL_FILL,
  CLOUDWELL_NODE_ID,
  CLOUDWELL_UPDRAFTS,
} from './savePlumberCloudwell'
import { PRISM_RAIN_NODE_ID } from './savePlumberPrismRain'
import {
  LANTERN_COMET_BANKS,
  LANTERN_COMET_NODE_ID,
  LANTERN_COMET_RIDE,
  LANTERN_COMET_TEST,
} from './savePlumberLanternComet'
import { HEADWATER_NODE_ID, HEADWATER_PERCHES } from './savePlumberHeadwater'
import {
  DEFAULT_HEROINE_SEED,
  createHeroine,
  type Heroine,
} from './savePlumberHeroine'
import {
  BLUEBELL_GEN2_ART,
  LAUNDRY_DELIVERY_CANDIDATES,
  BAZAAR_DELIVERY_CANDIDATES,
  RESERVOIR_DELIVERY_CANDIDATES,
  PAGODA_DELIVERY_CANDIDATES,
  SKY_SIPHON_DELIVERY_CANDIDATES,
  CURATORS_GALLERY_DELIVERY_CANDIDATES,
  SPILLWAY_BASTION_DELIVERY_CANDIDATES,
  SPILLWAY_EWER_DELIVERY_CANDIDATES,
  VALVEHEART_DELIVERY_CANDIDATES,
  POWER_UP_DELIVERY_CANDIDATES,
  ORCHARD_UPDRAFT_DELIVERY_CANDIDATES,
  CLOUDWELL_DELIVERY_CANDIDATES,
  PRISM_RAIN_DELIVERY_CANDIDATES,
  LANTERN_COMET_DELIVERY_CANDIDATES,
  HEADWATER_DELIVERY_CANDIDATES,
  PUMP_ARCHIVES_DELIVERY_CANDIDATES,
  COTTONGEAR_DELIVERY_CANDIDATES,
  FOREMAN_DELIVERY_CANDIDATES,
  GONDOLA_DELIVERY_CANDIDATES,
  LAMPLIGHT_DELIVERY_CANDIDATES,
  MIRROR_HALL_DELIVERY_CANDIDATES,
  ROD_RUN_DELIVERY_CANDIDATES,
  SILICA_DELIVERY_CANDIDATES,
  GLOWPIPE_DELIVERY_CANDIDATES,
  QUARTZ_KEEP_DELIVERY_CANDIDATES,
  LONG_DROP_DELIVERY_CANDIDATES,
  GEODE_FILTER_DELIVERY_CANDIDATES,
  NEON_TILES_DELIVERY_CANDIDATES,
  CHIMNEY_CHASE_DELIVERY_CANDIDATES,
  TEAHOUSE_DELIVERY_CANDIDATES,
  ECHO_SLUICE_DELIVERY_CANDIDATES,
  HALL_OF_HUMS_DELIVERY_CANDIDATES,
  WINDMILL_DELIVERY_CANDIDATES,
  ROPEWAY_DELIVERY_CANDIDATES,
  AIRSHIP_DELIVERY_CANDIDATES,
  THUNDER_DELIVERY_CANDIDATES,
  RIGGING_DELIVERY_CANDIDATES,
  INN_DELIVERY_CANDIDATES,
  CALLIOPE_DELIVERY_CANDIDATES,
  CLOCKTOP_DELIVERY_CANDIDATES,
  CLOCK_SPIRE_DELIVERY_CANDIDATES,
  PARADE_DELIVERY_CANDIDATES,
  STRONGMAN_DELIVERY_CANDIDATES,
} from './savePlumberArtDelivery'

const ROOT = '/images/arcade/save-the-plumber'

export const PLUMBER_ART = {
  stage: (code: string, slug: string) => `${ROOT}/stages/${code}-${slug}.webp`,
  tile: (world: number) => `${ROOT}/tiles/world-${world}-ground.webp`,
  enemy: (key: string) => `${ROOT}/enemies/${key}.webp`,
  boss: (key: string, pose: 'idle' | 'tell') =>
    `${ROOT}/bosses/${key}-${pose}.webp`,
  prop: (key: string) => `${ROOT}/props/${key}.webp`,
  cast: (key: string) => `${ROOT}/cast/${key}.webp`,
  cutscene: (key: string) => `${ROOT}/cutscenes/${key}.webp`,
  anim: (key: string) => `${ROOT}/anim/${key}.webp`,
}

// Approved GEN2-ROUND-1 keepers live in savePlumberArtDelivery.ts so the
// admin delivery route can share the pinned paths without loading the game.
export { BLUEBELL_GEN2_ART }

export const CLOCK_SPIRE_ART = {
  face: CLOCK_SPIRE_DELIVERY_CANDIDATES.clockSpireFace.path,
  minute: CLOCK_SPIRE_DELIVERY_CANDIDATES.clockSpireMinute.path,
  hour: CLOCK_SPIRE_DELIVERY_CANDIDATES.clockSpireHour.path,
  cage: CLOCK_SPIRE_DELIVERY_CANDIDATES.clockSpireCage.path,
} as const

export function clockSpireArt(code: string) {
  return code === '7-4' ? CLOCK_SPIRE_ART : null
}

/** Only the clock chamber and the locked dragon arena change their plates. */
export function clockSpireBackdropArt(
  code: string,
  col: number,
  arena: boolean,
) {
  const art = clockSpireArt(code)
  if (!art) return null
  if (arena) return art.cage
  return Math.abs(col - CLOCK_SPIRE_HANDS.col) <= 24 ? art.face : null
}

export function clockSpireHandArt(code: string, radius: number) {
  const art = clockSpireArt(code)
  if (!art) return null
  if (radius === CLOCK_SPIRE_HANDS.hands[0]!.radius) return art.minute
  if (radius === CLOCK_SPIRE_HANDS.hands[1]!.radius) return art.hour
  return null
}

/** The keyed image extends slightly behind the pivot; the tip stays at the
 * code-owned platform centre. The horizontal landing deck is drawn separately. */
export function clockSpireHandSlot(
  dx: number,
  dy: number,
  aspect: number,
  radius: number,
) {
  const length = Math.hypot(dx, dy)
  const pivot = radius === CLOCK_SPIRE_HANDS.hands[0]!.radius ? 0.13 : 0.2
  const w = length / (1 - pivot)
  const h = Math.min(28, w / Math.max(1, aspect))
  return { angle: Math.atan2(dy, dx), x: -w * pivot, y: -h / 2, w, h }
}

export const PAGODA_ART = {
  tiers: PAGODA_DELIVERY_CANDIDATES.pagodaTiers.path,
  vent: PAGODA_DELIVERY_CANDIDATES.pagodaKettleVent.path,
  loft: PAGODA_DELIVERY_CANDIDATES.pagodaBellLoft.path,
  cup: PAGODA_DELIVERY_CANDIDATES.pagodaFloatingTeacup.path,
  steepwell: PAGODA_DELIVERY_CANDIDATES.pagodaSteepwellIdle.path,
} as const

export function pagodaArt(code: string) {
  return code === '7-f' ? PAGODA_ART : null
}

export const SKY_SIPHON_ART = {
  interior: SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonInterior.path,
  valve: SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonHalfwayValve.path,
  piston: SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonPistonHead.path,
  window: SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonWindow.path,
} as const

export function skySiphonArt(code: string) {
  return code === '8-3' ? SKY_SIPHON_ART : null
}

/** The siphon interior fades in over the twelve chambers and out at the
 * open summit; the Gen-1 spine keeps the World 8 sky. Its riveted walls
 * fill the frame, so it never fully covers the sky behind the play band. */
export const SKY_SIPHON_INTERIOR_FADE = 12
export const SKY_SIPHON_INTERIOR_ALPHA = 0.75

export function skySiphonInteriorFade(code: string, col: number) {
  if (code !== '8-3') return null
  const rise = (col - SIPHON_CHAMBERS[0]!.from) / SKY_SIPHON_INTERIOR_FADE
  const fall = (SIPHON_SUMMIT.from - col) / SKY_SIPHON_INTERIOR_FADE
  const alpha = Math.max(0, Math.min(SKY_SIPHON_INTERIOR_ALPHA, rise, fall))
  return alpha > 0 ? { over: SKY_SIPHON_ART.interior, alpha } : null
}

/** The halfway valve stands on the valve hall floor beside its flag. */
export function skySiphonValveSlot() {
  return {
    x: (SIPHON_HALFWAY_VALVE.col + 2.5) * TILE,
    y: SIPHON_HALFWAY_VALVE.row * TILE,
    h: 2 * TILE,
  }
}

/** Brass porthole frames ring the window in the ceiling and the Stalls hatch. */
export function skySiphonWindowSlots() {
  const ring = (from: number, to: number, row: number) => {
    const h = (to - from + 1) * TILE
    return { x: ((from + to + 1) / 2) * TILE, y: (row + 1) * TILE + h / 2, h }
  }
  const valve = SIPHON_CHAMBERS.find((room) => room.kind === 'valve')!
  const window = SIPHON_CHAMBERS[SIPHON_WINDOW.room]!
  return [
    ring(SIPHON_WINDOW.from, SIPHON_WINDOW.to, window.floor - 21),
    ring(SIPHON_STALLS.column.from, SIPHON_STALLS.column.to, valve.floor - 21),
  ]
}

export const CURATORS_GALLERY_ART = {
  halls: CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryHalls.path,
  frame: CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryDoorFrame.path,
  plinth: CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryPlinth.path,
  studio: CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryStudio.path,
} as const

export function curatorsGalleryArt(code: string) {
  return code === CURATORS_GALLERY_NODE_ID ? CURATORS_GALLERY_ART : null
}

/** The gilt frame's opening, as fractions of its keyed sprite. */
export const CURATORS_FRAME_OPENING = {
  left: 0.214,
  top: 0.192,
  right: 0.214,
  bottom: 0.188,
} as const

/** The restoration studio fades in over the gallery halls; its painted
 * ladder and easels stay a backdrop behind the authored ledges. */
export const CURATORS_STUDIO_ALPHA = 0.55

export function curatorsStudioFade(code: string, col: number) {
  if (code !== CURATORS_GALLERY_NODE_ID) return null
  const alpha = Math.max(
    0,
    Math.min(CURATORS_STUDIO_ALPHA, (col - GALLERY.studio.left) / 6),
  )
  return alpha > 0 ? { over: CURATORS_GALLERY_ART.studio, alpha } : null
}

/** Two exhibit plinths flank the sculpture hall's pennant, behind play. */
export function curatorsPlinthSlots() {
  const hall = CURATORS_GALLERY_ROOMS.find(
    (room) => room.name === 'Sculpture Hall',
  )!
  const pennant = hall.col + (hall.entry ?? 0)
  return [pennant - 8, pennant + 8].map((col) => ({
    x: (col + 0.5) * TILE,
    y: GALLERY_FLOOR * TILE,
    h: 2.6 * TILE,
  }))
}

export const SPILLWAY_BASTION_ART = {
  interior: SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionInterior.path,
  gatehouse: SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionGatehouse.path,
  curtain: SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionCurtain.path,
  ewerBow: SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerBow.path,
  ewerIdle: SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerIdle.path,
} as const

export function spillwayBastionArt(code: string) {
  return code === SPILLWAY_BASTION_NODE_ID ? SPILLWAY_BASTION_ART : null
}

/** The bastion interior draws faded over the World 8 sky so its painted
 * ledge and weir steps never read as platforms. */
export const SPILLWAY_INTERIOR_ALPHA = 0.6

export function spillwayInteriorFade(code: string) {
  return code === SPILLWAY_BASTION_NODE_ID
    ? { over: SPILLWAY_BASTION_ART.interior, alpha: SPILLWAY_INTERIOR_ALPHA }
    : null
}

/** The gatehouse arch stands over the Mid pennant on the crest floor. */
export function spillwayGatehouseSlot() {
  return {
    x: (BASTION_GATEHOUSE.checkpoint + 0.5) * TILE,
    y: BASTION_GATEHOUSE.floor * TILE,
    h: 6 * TILE,
  }
}

export const VALVEHEART_ART = {
  interior: VALVEHEART_DELIVERY_CANDIDATES.valveheartInterior.path,
  gateFrame: VALVEHEART_DELIVERY_CANDIDATES.valveheartGateFrame.path,
  gateDoor: VALVEHEART_DELIVERY_CANDIDATES.valveheartGateDoor.path,
  valve: VALVEHEART_DELIVERY_CANDIDATES.valveheartValve.path,
  cell: VALVEHEART_DELIVERY_CANDIDATES.valveheartTeoCell.path,
  outflow: VALVEHEART_DELIVERY_CANDIDATES.valveheartOutflow.path,
} as const

export function valveheartArt(code: string) {
  return code === VALVEHEART_CODE ? VALVEHEART_ART : null
}

/** The heart's interior fades in at the gate and gives way to the dawn over
 * the last terraces; Teo's cell has its own room. */
export const VALVEHEART_INTERIOR_ALPHA = 0.75
const VALVEHEART_FADE = 14

export function valveheartFade(code: string, col: number, inCell: boolean) {
  if (code !== VALVEHEART_CODE) return null
  if (inCell) return { over: VALVEHEART_ART.cell, alpha: 0.75 }
  const dawn = HEART_ESCAPE.terraces.at(-2)!.from
  if (col >= dawn)
    return {
      over: VALVEHEART_ART.outflow,
      alpha: Math.min(1, (col - dawn) / VALVEHEART_FADE),
    }
  const alpha = Math.min(
    VALVEHEART_INTERIOR_ALPHA,
    (col - HEART_GATE.from) / VALVEHEART_FADE,
    (dawn - col) / VALVEHEART_FADE,
  )
  return alpha > 0 ? { over: VALVEHEART_ART.interior, alpha } : null
}

export const ORCHARD_UPDRAFT_ART = {
  backdrop: ORCHARD_UPDRAFT_DELIVERY_CANDIDATES.orchardUpdraftBackdrop.path,
  springfruit:
    ORCHARD_UPDRAFT_DELIVERY_CANDIDATES.orchardUpdraftSpringfruit.path,
  cloud: ORCHARD_UPDRAFT_DELIVERY_CANDIDATES.orchardUpdraftCloudIsland.path,
  valve: ORCHARD_UPDRAFT_DELIVERY_CANDIDATES.orchardUpdraftBypassValve.path,
} as const

export function orchardUpdraftArt(code: string) {
  return code === ORCHARD_UPDRAFT_NODE_ID ? ORCHARD_UPDRAFT_ART : null
}

/** The sky orchard draws faded over the host world plate, so its distant
 * cloud islands stay scenery behind the authored ones. */
export const ORCHARD_BACKDROP_ALPHA = 0.75

export function orchardBackdropFade(code: string) {
  return code === ORCHARD_UPDRAFT_NODE_ID
    ? { over: ORCHARD_UPDRAFT_ART.backdrop, alpha: ORCHARD_BACKDROP_ALPHA }
    : null
}

/**
 * Painted cloud caps: the lowest cloud's slab over the Bypass Valve and the
 * top of the moon field's hanging pillar. Each is the slab's top edge in
 * pixels, with the painted grass spanning exactly its columns.
 */
export function orchardCloudSlots() {
  const slab = ORCHARD_LOWEST_CLOUD.slab
  const pillar = ORCHARD_MOONS.pillar
  return [
    { from: slab.from, to: slab.to, row: slab.top, h: 2.9 * TILE },
    { from: pillar.from, to: pillar.to, row: pillar.top, h: 2.4 * TILE },
  ].map(({ from, to, row, h }) => {
    const grass = (to - from + 1) * TILE
    const w = grass / ORCHARD_CLOUD_GRASS.width
    return {
      x: from * TILE - ORCHARD_CLOUD_GRASS.left * w,
      y: row * TILE,
      w,
      h,
    }
  })
}

/** The painted cloud island's grass top, as fractions of its keyed sprite. */
export const ORCHARD_CLOUD_GRASS = { left: 0.086, width: 0.85 } as const

export const CLOUDWELL_ART = {
  backdrop: CLOUDWELL_DELIVERY_CANDIDATES.cloudwellBackdrop.path,
  bank: CLOUDWELL_DELIVERY_CANDIDATES.cloudwellCloudBank.path,
  vent: CLOUDWELL_DELIVERY_CANDIDATES.cloudwellDraughtVent.path,
  rim: CLOUDWELL_DELIVERY_CANDIDATES.cloudwellWellRim.path,
} as const

export const PRISM_RAIN_ART = {
  backdrop: PRISM_RAIN_DELIVERY_CANDIDATES.prismRainBackdrop.path,
  drop: PRISM_RAIN_DELIVERY_CANDIDATES.prismRainDrop.path,
  face: PRISM_RAIN_DELIVERY_CANDIDATES.prismRainCrystalFace.path,
  valve: PRISM_RAIN_DELIVERY_CANDIDATES.prismRainBypassValve.path,
} as const

export const LANTERN_COMET_ART = {
  backdrop: LANTERN_COMET_DELIVERY_CANDIDATES.lanternCometBackdrop.path,
  comet: LANTERN_COMET_DELIVERY_CANDIDATES.lanternCometComet.path,
  barge: LANTERN_COMET_DELIVERY_CANDIDATES.lanternCometBarge.path,
  block: LANTERN_COMET_DELIVERY_CANDIDATES.lanternCometBlock.path,
} as const

export const HEADWATER_ART = {
  backdrop: HEADWATER_DELIVERY_CANDIDATES.headwaterBackdrop.path,
  falls: HEADWATER_DELIVERY_CANDIDATES.headwaterFalls.path,
  spring: HEADWATER_DELIVERY_CANDIDATES.headwaterSpring.path,
  islet: HEADWATER_DELIVERY_CANDIDATES.headwaterIslet.path,
  coda: HEADWATER_DELIVERY_CANDIDATES.headwaterDownstreamCoda.path,
} as const

export function headwaterArt(code: string) {
  return code === HEADWATER_NODE_ID ? HEADWATER_ART : null
}

export function cloudwellArt(code: string) {
  return code === CLOUDWELL_NODE_ID ? CLOUDWELL_ART : null
}

export function prismRainArt(code: string) {
  return code === PRISM_RAIN_NODE_ID ? PRISM_RAIN_ART : null
}

export function lanternCometArt(code: string) {
  return code === LANTERN_COMET_NODE_ID ? LANTERN_COMET_ART : null
}

/** Cloudwell and Prism Rain draw faded over the host world plate; Lantern
 * Comet's night and The Headwater's cliffs replace it. */
export function upperSkyBackdropFade(code: string) {
  const over =
    cloudwellArt(code)?.backdrop ??
    prismRainArt(code)?.backdrop ??
    lanternCometArt(code)?.backdrop ??
    headwaterArt(code)?.backdrop
  const whole = code === LANTERN_COMET_NODE_ID || code === HEADWATER_NODE_ID
  return over ? { over, alpha: whole ? 1 : 0.8 } : null
}

type Slot = { x: number; y: number; w: number; h: number }

/** A keyed sprite whose flat top, `left` and `width` of its own width, spans
 * columns `from` to `to` with its top edge on `row`. */
function deckSlot(
  span: { from: number; to: number; row: number },
  flat: { left: number; width: number },
  h: number,
): Slot {
  const w = ((span.to - span.from + 1) * TILE) / flat.width
  return { x: span.from * TILE - flat.left * w, y: span.row * TILE, w, h }
}

/** Painted clouds over the baffles of the wells and of the dry chimney. */
export function cloudwellBankSlots(): Slot[] {
  return [...CLOUDWELL_BAFFLES, ...CLOUDWELL_FILL.baffles].map(
    ({ from, to, top }) =>
      deckSlot({ from, to, row: top }, { left: 0.035, width: 0.925 }, 40),
  )
}

/** A brass vent at the foot of every draught that rises from solid floor. */
export function cloudwellVentSlots() {
  const drafts = CLOUDWELL_UPDRAFTS
  return [
    drafts.first[0],
    drafts.baffles[0],
    drafts.cloud[0],
    drafts.gear[0],
    drafts.cross[0],
  ].map(({ from, to, bottom }) => ({
    x: ((from + to + 1) / 2) * TILE,
    y: (bottom + 1) * TILE,
  }))
}

/** The stone rim behind the tap at the foot of the Cloudwell. */
export function cloudwellRimSlot() {
  const { col, row } = CLOUDWELL_FILL.tap
  return { x: (col + 0.5) * TILE, y: row * TILE }
}

/** Short barges take the painted hull; the long islands keep their tiles. */
export function lanternBargeSlots(): Slot[] {
  return LANTERN_COMET_BANKS.filter(({ from, to }) => to - from < 14).map(
    (bank) => {
      const slot = deckSlot(bank, { left: 0.05, width: 0.9 }, 0)
      return { ...slot, h: slot.w * 0.37 }
    },
  )
}

/** The painted islets the Test's perches stand on. */
export function headwaterIsletSlots(): Slot[] {
  return HEADWATER_PERCHES.map((perch) => {
    const slot = deckSlot(perch, { left: 0.05, width: 0.9 }, 0)
    return { ...slot, h: slot.w * 0.62 }
  })
}

/** The single lantern crates she hops on the ride and in the Test. The
 * painted lid sits on the tile's top edge and the rope loop rises over it. */
export function lanternCrateSlots(): Slot[] {
  const h = TILE / (1 - CRATE_ROPE)
  return [...LANTERN_COMET_RIDE.hops, ...LANTERN_COMET_TEST.blocks].map(
    ({ col, row }) => ({
      x: col * TILE - 1,
      y: row * TILE - h * CRATE_ROPE,
      w: TILE + 2,
      h,
    }),
  )
}
const CRATE_ROPE = 0.2

/** The comet's lantern head, as fractions of its keyed sprite. */
export const LANTERN_COMET_HEAD = { x: 0.865, y: 0.506 } as const

export const PUMP_ARCHIVES_ART = {
  stacks: PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesStacks.path,
  booth: PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesPowerBooth.path,
  frame: PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesExhibitFrame.path,
  reading: PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesReadingRoom.path,
} as const

export function pumpArchivesArt(code: string) {
  return code === '8-2' ? PUMP_ARCHIVES_ART : null
}

export const BAZAAR_ART = {
  lanternRow: BAZAAR_DELIVERY_CANDIDATES.bazaarLanternRow.path,
  tradeStalls: BAZAAR_DELIVERY_CANDIDATES.bazaarTradeStalls.path,
  drainGrate: BAZAAR_DELIVERY_CANDIDATES.bazaarDrainGrate.path,
  foldedStall: BAZAAR_DELIVERY_CANDIDATES.bazaarFoldedStall.path,
} as const

export function bazaarArt(code: string) {
  return code === '7-3' ? BAZAAR_ART : null
}

/** Only the Lantern Row approach receives the market skyline. */
export function bazaarLanternFade(code: string, col: number) {
  if (code !== '7-3') return null
  const alpha = Math.max(0, Math.min(0.8, (BAZAAR_SPINE - col) / 12))
  return alpha > 0 ? { over: BAZAAR_ART.lanternRow, alpha } : null
}

export const RESERVOIR_ART = {
  damWalk: RESERVOIR_DELIVERY_CANDIDATES.reservoirDamWalk.path,
  intakeGrille: RESERVOIR_DELIVERY_CANDIDATES.reservoirIntakeGrille.path,
  pumpGallery: RESERVOIR_DELIVERY_CANDIDATES.reservoirPumpGallery.path,
  beachedMachinery:
    RESERVOIR_DELIVERY_CANDIDATES.reservoirBeachedMachinery.path,
} as const

export function reservoirArt(code: string) {
  return code === '8-1' ? RESERVOIR_ART : null
}

/** The dam walk skyline fades in once she leaves the inherited basin. */
export function reservoirDamFade(code: string, col: number) {
  if (code !== '8-1') return null
  const alpha = Math.max(0, Math.min(0.8, (col - RESERVOIR_SPINE_END) / 12))
  return alpha > 0 ? { over: RESERVOIR_ART.damWalk, alpha } : null
}

export const LAUNDRY_ART = {
  roofs: LAUNDRY_DELIVERY_CANDIDATES.laundryRooftops.path,
  loft: LAUNDRY_DELIVERY_CANDIDATES.laundryDryingLoft.path,
  line: LAUNDRY_DELIVERY_CANDIDATES.laundryWashingLine.path,
  sail: LAUNDRY_DELIVERY_CANDIDATES.laundryFloatingSail.path,
} as const

export function laundryArt(code: string) {
  return code === LAUNDRY_LINE_LEAP.code ? LAUNDRY_ART : null
}

export function laundryBackdropArt(code: string, inLoft: boolean) {
  const art = laundryArt(code)
  return art ? (inLoft ? art.loft : art.roofs) : null
}

/** Decorative strips sit below the original code-owned landing edges. */
export function laundryLineSlots(inLoft: boolean) {
  const lines = inLoft
    ? LAUNDRY.loft.lines
    : [...LAUNDRY.lines, LAUNDRY.testLine]
  return lines.map(({ from, to, row }) => ({
    x: from * TILE,
    y: row * TILE + 2,
    w: (to - from + 1) * TILE,
    h: TILE,
  }))
}

export const WINDFALL_ART = {
  storm: PLUMBER_ART.prop('windfall-ridge-storm'),
  cart: PLUMBER_ART.prop('windfall-fruit-cart'),
} as const

export function windfallBackdropArt(code: string): string | null {
  return code === '3-windfall' ? WINDFALL_ART.storm : null
}

export const PARADE_ART = {
  hull: PARADE_DELIVERY_CANDIDATES.paradeFloatHull.path,
  bandstand: PARADE_DELIVERY_CANDIDATES.paradeBandstandHull.path,
  balloon: PARADE_DELIVERY_CANDIDATES.paradeBalloonHull.path,
  stilt: PARADE_DELIVERY_CANDIDATES.paradeStiltUpper.path,
  interior: PARADE_DELIVERY_CANDIDATES.paradeInterior.path,
} as const

/** Art follows the authored float index; it never changes a collision deck. */
export function paradeFloatHullArt(code: string, index: number): string | null {
  if (code !== '4-1' || !Number.isInteger(index) || !PARADE_FLOATS.decks[index])
    return null
  if (index === PARADE_FLOATS.bandstand) return PARADE_ART.bandstand
  if (index === PARADE_FLOATS.balloon?.float) return PARADE_ART.balloon
  return PARADE_ART.hull
}

export const COTTONGEAR_ART = {
  cottonCar: COTTONGEAR_DELIVERY_CANDIDATES.cottongearCottonCar.path,
  sugarCar: COTTONGEAR_DELIVERY_CANDIDATES.cottongearSugarCar.path,
  tunnel: COTTONGEAR_DELIVERY_CANDIDATES.cottongearTunnel.path,
  loop: COTTONGEAR_DELIVERY_CANDIDATES.cottongearBrokenLoop.path,
  canopy: COTTONGEAR_DELIVERY_CANDIDATES.cottongearStationCanopy.path,
  cloud: COTTONGEAR_DELIVERY_CANDIDATES.cottongearSpunSugarCloud.path,
} as const

/** Cottongear Coaster is stage code 4-2 (map node 4-3). */
export const COTTONGEAR_CODE = '4-2'

/** Car hull art by cart line: the Cotton Line, then the Sugar Line. */
export function cottongearCarArt(code: string, line: number): string | null {
  if (code !== COTTONGEAR_CODE) return null
  if (line === 0) return COTTONGEAR_ART.cottonCar
  if (line === 1) return COTTONGEAR_ART.sugarCar
  return null
}

/**
 * The maintenance tunnel's painted wall, in stage pixels: below the authored
 * roof and above the lower track's floor, never over a collision cell.
 */
export function cottongearTunnelInterior() {
  const roof = Math.max(...COTTONGEAR_TUNNEL.roof)
  return {
    x: COTTONGEAR_TUNNEL.from * TILE,
    y: (roof + 1) * TILE,
    w: (COTTONGEAR_TUNNEL.to + 1 - COTTONGEAR_TUNNEL.from) * TILE,
    h: (20 - roof) * TILE,
  }
}

/**
 * The broken loop's distant framework, in stage pixels: a backdrop behind the
 * apex and the snapped upper rail. The rail, ledge and Gear stay code-drawn.
 */
export function cottongearLoopBackdrop() {
  const { window, ledge } = COTTONGEAR_LOOP
  const from = window.from - 6
  const to = window.to + 10
  return {
    x: from * TILE,
    y: Math.max(0, ledge.row - 3) * TILE,
    w: (to - from) * TILE,
    h: 16 * TILE,
  }
}

/**
 * The centered source rectangle of an image that covers a w x h slot without
 * stretching (object-fit: cover), so a painted plate never distorts.
 */
export function coverCrop(iw: number, ih: number, w: number, h: number) {
  if (iw <= 0 || ih <= 0 || w <= 0 || h <= 0)
    return { sx: 0, sy: 0, sw: 0, sh: 0 }
  if (iw / ih > w / h) {
    const sw = (ih * w) / h
    return { sx: (iw - sw) / 2, sy: 0, sw, sh: ih }
  }
  const sh = (iw * h) / w
  return { sx: 0, sy: (ih - sh) / 2, sw: iw, sh }
}

/** Station canopy art spans the authored station roof, not its platform. */
export function cottongearCanopyArt(code: string, name: string): string | null {
  return code === COTTONGEAR_CODE && name === 'COTTONGEAR STATION'
    ? COTTONGEAR_ART.canopy
    : null
}

export const STRONGMAN_ART = {
  backdrop: STRONGMAN_DELIVERY_CANDIDATES.strongmanBackdrop.path,
  mast: STRONGMAN_DELIVERY_CANDIDATES.strongmanStrikerMast.path,
  plank: STRONGMAN_DELIVERY_CANDIDATES.strongmanSeesawPlank.path,
  pivot: STRONGMAN_DELIVERY_CANDIDATES.strongmanSeesawPivot.path,
  tent: STRONGMAN_DELIVERY_CANDIDATES.strongmanWeighInTent.path,
  bigTop: STRONGMAN_DELIVERY_CANDIDATES.strongmanBigTop.path,
  finale: STRONGMAN_DELIVERY_CANDIDATES.strongmanFinale.path,
  funhouse: STRONGMAN_DELIVERY_CANDIDATES.strongmanFunhouse.path,
  encore: STRONGMAN_DELIVERY_CANDIDATES.strongmanEncore.path,
} as const

/** Strongman Alley is stage code 4-alley (map node 4-2). */
export const STRONGMAN_CODE = '4-alley'

/** Columns over which one Strongman backdrop crossfades into the next. */
export const STRONGMAN_BACKDROP_BLEND = 12

/**
 * The far backdrop at the camera's centre column: the strength-test midway,
 * then the ring-toss and Ferris finale, then the sideshow encore, each
 * crossfading into the next across STRONGMAN_BACKDROP_BLEND columns at the
 * act boundary. `over` is drawn on top of `base` at `alpha`.
 */
export function strongmanBackdrops(
  code: string,
  col: number,
): { base: string; over: string | null; alpha: number } | null {
  if (code !== STRONGMAN_CODE || !Number.isFinite(col)) return null
  const half = STRONGMAN_BACKDROP_BLEND / 2
  const zones = [
    [STRONGMAN_FINALE.start, STRONGMAN_ART.backdrop, STRONGMAN_ART.finale],
    [STRONGMAN_SIDESHOW_START, STRONGMAN_ART.finale, STRONGMAN_ART.encore],
  ] as const
  for (const [edge, before, after] of zones) {
    if (col < edge - half) return { base: before, over: null, alpha: 0 }
    if (col < edge + half)
      return {
        base: before,
        over: after,
        alpha: (col - (edge - half)) / STRONGMAN_BACKDROP_BLEND,
      }
  }
  return { base: STRONGMAN_ART.encore, over: null, alpha: 0 }
}

/**
 * The Big Top Gravity backdrop, in stage pixels: behind the fresh boots, the
 * Wild Tap, the crate wall and the Pearl's cage. Crates stay code-drawn.
 */
export function strongmanBigTopBackdrop() {
  const from = STRONGMAN_BIG_TOP.boots - 1
  const to = STRONGMAN_BIG_TOP.cage.to + 2
  const top = 9
  return {
    x: from * TILE,
    y: top * TILE,
    w: (to + 1 - from) * TILE,
    h: (STRONGMAN_BIG_TOP.tap.row - top) * TILE,
  }
}

/**
 * The Funhouse mirror hall's painted panels, in stage pixels: the open hall
 * under the cracked deck split into near-16:9 panels, every other one
 * mirrored, so one plate fills the long, low hall without stretching. The
 * deck, stairs, hatch and tokens stay authored.
 */
export function strongmanFunhousePanels() {
  const { hall } = STRONGMAN_FINALE.funhouse
  const x = hall.from * TILE
  const y = hall.top * TILE
  const w = (hall.to + 1 - hall.from) * TILE
  const h = (hall.bottom + 1 - hall.top) * TILE
  const count = Math.max(1, Math.round(w / ((h * 16) / 9)))
  return Array.from({ length: count }, (_, i) => {
    const left = Math.round((i * w) / count)
    const right = Math.round(((i + 1) * w) / count)
    return { x: x + left, y, w: right - left, h, flip: i % 2 === 1 }
  })
}

/**
 * The weigh-in tent canopy, in stage pixels: across the authored roof with
 * its valance hanging just below it, drawn behind the roof blocks.
 * `aspect` is the keyed sprite's height / width.
 */
export function strongmanTentCanopy(aspect: number) {
  const x = STRONGMAN_TENT.from * TILE - 4
  const w = (STRONGMAN_TENT.to + 1 - STRONGMAN_TENT.from) * TILE + 8
  const h = Math.min(
    TILE * 3,
    w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.5),
  )
  const bottom = (STRONGMAN_TENT.roof + 1) * TILE + Math.round(TILE * 0.6)
  return { x, y: bottom - h, w, h }
}

/** Strongman prop art (mast, plank, pivot) only on Strongman Alley. */
export function strongmanPropArt(code: string) {
  return code === STRONGMAN_CODE ? STRONGMAN_ART : null
}

export const MIRROR_HALL_ART = {
  chamber: MIRROR_HALL_DELIVERY_CANDIDATES.mirrorReflectionHall.path,
  floor: MIRROR_HALL_DELIVERY_CANDIDATES.mirrorCrackedFloor.path,
  gallery: MIRROR_HALL_DELIVERY_CANDIDATES.mirrorGalleryLoop.path,
  mirror: MIRROR_HALL_DELIVERY_CANDIDATES.mirrorStandingFrame.path,
} as const

/** Mirror Ticket Hall is stage code 4-3 (map node 4-h). */
export const MIRROR_HALL_CODE = '4-3'

/** Painted rows above the hall floor; twelve rows clear both ledges. */
export const MIRROR_HALL_BACKDROP_ROWS = 12

/**
 * The reflection chamber's painted backdrop, in stage pixels: the full width
 * of the final hall, from MIRROR_HALL_BACKDROP_ROWS above the floor down to
 * it. Ledges, turn mirrors, the exit and the twin stay code-drawn on top.
 */
export function mirrorHallBackdrop() {
  const top = MIRROR_HALL.floor - MIRROR_HALL_BACKDROP_ROWS
  return {
    x: MIRROR_HALL.from * TILE,
    y: top * TILE,
    w: (MIRROR_HALL.to + 1 - MIRROR_HALL.from) * TILE,
    h: (MIRROR_HALL.floor - top) * TILE,
  }
}

/**
 * The sealed mirror gallery's painted backdrop, in stage pixels: exactly the
 * open interior inside the gallery's walls, roof and floor.
 */
export function mirrorGalleryBackdrop() {
  const { start, width, top, floor } = MIRROR_LOOP
  return {
    x: (start + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

export const WINDMILL_ART = {
  country: WINDMILL_DELIVERY_CANDIDATES.windmillCountryBackdrop.path,
  gearRoom: WINDMILL_DELIVERY_CANDIDATES.windmillGearRoomInterior.path,
  tower: WINDMILL_DELIVERY_CANDIDATES.windmillTower.path,
  sail: WINDMILL_DELIVERY_CANDIDATES.windmillSail.path,
  cloud: WINDMILL_DELIVERY_CANDIDATES.cloudIsland.path,
} as const

/** Windmill Platform is stage code 5-windmill (map node 5-2). */
export const WINDMILL_CODE = '5-windmill'

/** Windmill Platform art only on stage 5-windmill. */
export function windmillArt(code: string) {
  return code === WINDMILL_CODE ? WINDMILL_ART : null
}

/** Windmill country is Windmill Platform's far backdrop. */
export function windmillBackdropArt(code: string): string | null {
  return code === WINDMILL_CODE ? WINDMILL_ART.country : null
}

/**
 * The two windmill rooms' painted interiors, in stage pixels: exactly the
 * open space inside each room's walls, roof and floor.
 */
export function windmillRoomBackdrops() {
  return WINDMILL.rooms.map(({ left, top, floor, width }) => ({
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }))
}

/** The stone base's share of the keyed tower sprite's width. */
export const WINDMILL_TOWER_BASE = 388 / 410

/**
 * The painted tower, in stage pixels: its stone base spans the mill's tile
 * tower and stands on the yard floor, centred on the sail hub, so its cap
 * rises to the hub. Drawn behind the tiles. `aspect` is height / width.
 */
export function windmillTowerSprite(aspect: number) {
  const { tower, sails, floor } = WINDMILL
  const w = ((tower.to - tower.from + 1) * TILE) / WINDMILL_TOWER_BASE
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 2.5)
  return { x: sails.col * TILE - w / 2, y: floor * TILE - h, w, h }
}

/** Where the blade's straight spar runs in the keyed sail sprite. */
export const WINDMILL_SAIL_SPAR = 0.93

/** Where the flat top she stands on sits in the keyed cloud island sprite. */
export const WINDMILL_CLOUD_TOP = 0.03

/**
 * The painted cloud island over the cloud ledge, in stage pixels: its flat
 * top is the ledge's standing line and spans the ledge.
 */
export function windmillCloudSprite(aspect: number) {
  const { cloud } = WINDMILL
  const w = (cloud.to - cloud.from + 1) * TILE
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.35)
  return {
    x: cloud.from * TILE,
    y: cloud.row * TILE - WINDMILL_CLOUD_TOP * h,
    w,
    h,
  }
}

/** Mirror Ticket Hall art only on stage 4-3. */
export function mirrorHallArt(code: string) {
  return code === MIRROR_HALL_CODE ? MIRROR_HALL_ART : null
}

export const RIGGING_ART = {
  tent: RIGGING_DELIVERY_CANDIDATES.riggingBigTopInterior.path,
  pole: RIGGING_DELIVERY_CANDIDATES.riggingTentPoleInterior.path,
  trapeze: RIGGING_DELIVERY_CANDIDATES.riggingTrapezeBar.path,
  drum: RIGGING_DELIVERY_CANDIDATES.riggingTrampolineDrum.path,
  canvas: RIGGING_DELIVERY_CANDIDATES.riggingCollapseCanvas.path,
} as const

/** Big Top Rigging is stage code 4-rigging (map node 4-4). */
export const RIGGING_CODE = '4-rigging'

/**
 * The big top's painted interior, in stage pixels: behind the five opening
 * tiers, from the top of the stage down to the sawdust floor. Tiers,
 * trampolines, the trapeze and the high wire stay code-drawn on top.
 */
export function riggingTentBackdrop() {
  const first = RIGGING_TIERS[0]!
  const last = RIGGING_TIERS.at(-1)!
  return {
    x: first.from * TILE,
    y: 0,
    w: (last.to + 1 - first.from) * TILE,
    h: first.floor * TILE,
  }
}

/**
 * The hollow tent pole's painted interior, in stage pixels: exactly the open
 * shaft inside the pole's walls, roof and floor.
 */
export function riggingPoleBackdrop() {
  const { start, width, top, floor } = RIGGING_POLE
  return {
    x: (start + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

/** Big Top Rigging art only on stage 4-rigging. */
export function riggingArt(code: string) {
  return code === RIGGING_CODE ? RIGGING_ART : null
}

export const INN_ART = {
  interior: INN_DELIVERY_CANDIDATES.becalmedInnInterior.path,
  tower: INN_DELIVERY_CANDIDATES.becalmedInnBellTower.path,
  vane: INN_DELIVERY_CANDIDATES.becalmedInnWeathervane.path,
  window: INN_DELIVERY_CANDIDATES.becalmedInnOpenWindow.path,
  furniture: INN_DELIVERY_CANDIDATES.becalmedInnFlyingFurniture.path,
} as const

/** The Becalmed Inn art only on its Hush House, map node and stage 5-h. */
export function innArt(code: string) {
  return code === BECALMED_INN_NODE_ID ? INN_ART : null
}

/** The inn's dining room is the Hush House's far backdrop. */
export function innBackdropArt(code: string): string | null {
  return code === BECALMED_INN_NODE_ID ? INN_ART.interior : null
}

/**
 * The dining room render came back letterboxed: only this band of its
 * height (as fractions) is painted, so the backdrop draws from it alone.
 */
export const INN_INTERIOR_BAND = { top: 0.15, bottom: 0.81 }

/** The painted band of the inn's backdrop, or null on every other stage. */
export function innBackdropBand(code: string) {
  return code === BECALMED_INN_NODE_ID ? INN_INTERIOR_BAND : null
}

/** The bell tower's painted interior: exactly the tower room's open space. */
export function innTowerBackdrop() {
  const { left, width, top, floor } = INN.tower
  return {
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

/**
 * The weathervane sprite's pivot: the spindle (x) and the arrow's shaft (y),
 * as fractions of the keyed crop; drawn this many pixels wide.
 */
export const INN_VANE_PIVOT = { x: 0.51, y: 0.29 }
export const INN_VANE_WIDTH = 30

/** The open window's pane inside its keyed crop, as fractions. */
export const INN_WINDOW_PANE = {
  left: 0.305,
  right: 0.695,
  top: 0.119,
  bottom: 0.743,
}
/** The painted pane's width in stage pixels, centred on the two-tile window. */
export const INN_WINDOW_PANE_WIDTH = 28

/**
 * The thrown-open window over a two-tile window at (x, y), in stage pixels:
 * its pane centred on the window, and the pane itself (where the sky shows).
 */
export function innWindowSprite(x: number, y: number, aspect: number) {
  const pane = INN_WINDOW_PANE
  const w = INN_WINDOW_PANE_WIDTH / (pane.right - pane.left)
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.88)
  const cx = x + TILE
  const cy = y + TILE
  const sx = cx - ((pane.left + pane.right) / 2) * w
  const sy = cy - ((pane.top + pane.bottom) / 2) * h
  return {
    x: sx,
    y: sy,
    w,
    h,
    pane: {
      x: sx + pane.left * w,
      y: sy + pane.top * h,
      w: (pane.right - pane.left) * w,
      h: (pane.bottom - pane.top) * h,
    },
  }
}

/**
 * The Storm Indoors furniture sheet holds three pieces side by side: each
 * piece's source rectangle (fractions of the keyed crop) and where its
 * standing surface sits in that piece (the chair's seat, the table's and
 * the dresser's tops).
 */
export const INN_FURNITURE_PIECES = {
  chair: { left: 0, right: 0.2, top: 0, bottom: 1, stand: 0.56 },
  table: { left: 0.29, right: 0.57, top: 0.36, bottom: 1, stand: 0.01 },
  dresser: { left: 0.64, right: 1, top: 0.355, bottom: 1, stand: 0.01 },
} as const

/**
 * Where a furniture piece draws over its flying deck, in stage pixels: the
 * piece spans the deck's width and its standing surface is the deck's top.
 * `sheet` is the keyed sheet's width and height.
 */
export function innFurnitureSprite(
  kind: keyof typeof INN_FURNITURE_PIECES,
  deck: { x: number; y: number; w: number },
  sheet: { width: number; height: number },
) {
  const piece = INN_FURNITURE_PIECES[kind]
  const sx = piece.left * sheet.width
  const sy = piece.top * sheet.height
  const sw = (piece.right - piece.left) * sheet.width
  const sh = (piece.bottom - piece.top) * sheet.height
  const w = deck.w
  const h = sw > 0 ? (w * sh) / sw : w
  return { sx, sy, sw, sh, x: deck.x, y: deck.y - piece.stand * h, w, h }
}

export const CALLIOPE_ART = {
  loft: CALLIOPE_DELIVERY_CANDIDATES.calliopeOrganLoft.path,
  bellows: CALLIOPE_DELIVERY_CANDIDATES.calliopeBellowsRoom.path,
  organ: CALLIOPE_DELIVERY_CANDIDATES.calliopeOrganFront.path,
  piston: CALLIOPE_DELIVERY_CANDIDATES.calliopeBeatPiston.path,
} as const

/** Calliope Keep is stage code 4-f (map node 4-f). */
export const CALLIOPE_CODE = '4-f'

/** Calliope Keep art only on stage 4-f. */
export function calliopeArt(code: string) {
  return code === CALLIOPE_CODE ? CALLIOPE_ART : null
}

/** The organ loft is the keep's far backdrop. */
export function calliopeBackdropArt(code: string): string | null {
  return code === CALLIOPE_CODE ? CALLIOPE_ART.loft : null
}

/**
 * The bellows and offbeat pipe rooms' painted interiors, in stage pixels:
 * exactly the open space inside each room's walls, roof and floor.
 */
export function calliopeRoomBackdrops() {
  return [CALLIOPE_BELLOWS, CALLIOPE_OFFBEAT].map(
    ({ start, top, floor, width }) => ({
      x: (start + 1) * TILE,
      y: (top + 1) * TILE,
      w: (width - 2) * TILE,
      h: (floor - top - 1) * TILE,
    }),
  )
}

/** The painted organ's height in stage pixels, standing on the boss floor. */
export const CALLIOPE_ORGAN_HEIGHT = 96

/**
 * The organ's three pipes in its keyed sprite, left (shortest) to right, as
 * fractions of the sprite: each lights as The Calliope's code pipes do.
 */
export const CALLIOPE_ORGAN_PIPES = [
  { left: 0.24, right: 0.34, top: 0.29 },
  { left: 0.43, right: 0.54, top: 0.16 },
  { left: 0.63, right: 0.77, top: 0.05 },
] as const
export const CALLIOPE_ORGAN_PIPE_BOTTOM = 0.48

/**
 * The painted steam organ in stage pixels: standing on the boss floor,
 * centred on The Calliope. `aspect` is the keyed sprite's height / width.
 */
export function calliopeOrganSprite(cx: number, floor: number, aspect: number) {
  const h = CALLIOPE_ORGAN_HEIGHT
  const w = h / (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.6)
  return { x: cx - w / 2, y: floor - h, w, h }
}

/** Where the striped deck she stands on sits in the keyed piston sprite. */
export const CALLIOPE_PISTON_DECK = { top: 0.02 }

/**
 * The painted beat piston over a piston platform, in stage pixels: its
 * striped deck spans the platform and its top is the standing line, so the
 * brass body and gear hang below.
 */
export function calliopePistonSprite(
  platform: { x: number; y: number; w: number },
  aspect: number,
) {
  const w = platform.w
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.4)
  return { x: platform.x, y: platform.y - CALLIOPE_PISTON_DECK.top * h, w, h }
}

export const CLOCKTOP_ART = {
  interior: CLOCKTOP_DELIVERY_CANDIDATES.clocktopWheelInterior.path,
  gallery: CLOCKTOP_DELIVERY_CANDIDATES.clocktopClockworkGallery.path,
  gondola: CLOCKTOP_DELIVERY_CANDIDATES.clocktopGondola.path,
  face: CLOCKTOP_DELIVERY_CANDIDATES.clocktopClockFace.path,
} as const

/** Clocktop Big Wheel is stage code 4-4 (map node 4-castle). */
export const CLOCKTOP_CODE = '4-4'

/** Clocktop Big Wheel art only on stage 4-4. */
export function clocktopArt(code: string) {
  return code === CLOCKTOP_CODE ? CLOCKTOP_ART : null
}

/** The big-wheel chamber interior is the castle's far backdrop. */
export function clocktopBackdropArt(code: string): string | null {
  return code === CLOCKTOP_CODE ? CLOCKTOP_ART.interior : null
}

/**
 * The gallery render is letterboxed: its painted band, as fractions of the
 * source height, between the flat dark bars above and below.
 */
export const CLOCKTOP_GALLERY_BAND = { top: 0.105, bottom: 0.9 }

/**
 * One clockwork gallery plate behind each gallery bay, in stage pixels: the
 * full bay width and the stage's height, alternate bays mirrored so the
 * repeat meets itself at every seam. The wheel chamber between the lower and
 * upper galleries keeps the far backdrop.
 */
export function clocktopGalleryBackdrops(rows: number) {
  const upper = CLOCKTOP_WHEEL.insert + CLOCKTOP_WHEEL.width
  const bays = [
    ...CLOCKTOP_LOWER_BAYS.map(
      (_, i) => CLOCKTOP_SPLICE + i * CLOCKTOP_BAY_WIDTH,
    ),
    ...CLOCKTOP_UPPER_BAYS.map((_, i) => upper + i * CLOCKTOP_BAY_WIDTH),
  ]
  return bays.map((start, index) => ({
    x: start * TILE,
    y: 0,
    w: CLOCKTOP_BAY_WIDTH * TILE,
    h: rows * TILE,
    flip: index % 2 === 1,
  }))
}

/** Where the cup's rim, the standing line, sits in the keyed gondola sprite. */
export const CLOCKTOP_GONDOLA_RIM = { top: 0.46 }

/**
 * The painted gondola over a wheel gondola, in stage pixels: the cup's rim
 * spans the platform and is its standing line, so the canopy rises above
 * and the stem and foot hang below.
 */
export function clocktopGondolaSprite(
  platform: { x: number; y: number; w: number },
  aspect: number,
) {
  const w = platform.w
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.6)
  return { x: platform.x, y: platform.y - CLOCKTOP_GONDOLA_RIM.top * h, w, h }
}

/** The painted dial's width in stage pixels, inside the gondolas' orbit. */
export const CLOCKTOP_FACE_WIDTH = Math.round(
  CLOCKTOP_WHEEL.radiusX * TILE * 1.6,
)

/** The dial's centre in the keyed clock face, below its crest. */
export const CLOCKTOP_FACE_HUB = { x: 0.5, y: 0.56 }

/**
 * The great clock face behind the wheel, in stage pixels: its dial centred
 * on the wheel hub, so the code-drawn spokes and hub turn over it.
 */
export function clocktopFaceSprite(aspect: number) {
  const w = CLOCKTOP_FACE_WIDTH
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.15)
  const cx = (CLOCKTOP_WHEEL.col + 0.5) * TILE
  const cy = CLOCKTOP_WHEEL.row * TILE
  return {
    x: cx - CLOCKTOP_FACE_HUB.x * w,
    y: cy - CLOCKTOP_FACE_HUB.y * h,
    w,
    h,
  }
}

export const ROPEWAY_ART = {
  cliff: ROPEWAY_DELIVERY_CANDIDATES.ropewayCliffHomes.path,
  interior: ROPEWAY_DELIVERY_CANDIDATES.ropewayHomeInterior.path,
  car: ROPEWAY_DELIVERY_CANDIDATES.ropewayCableCar.path,
  station: ROPEWAY_DELIVERY_CANDIDATES.ropewayCableStation.path,
} as const

/** Ropeway Home is stage code 5-ropeway (map node 5-1). */
export const ROPEWAY_CODE = '5-ropeway'

/** Ropeway Home art only on stage 5-ropeway. */
export function ropewayArt(code: string) {
  return code === ROPEWAY_CODE ? ROPEWAY_ART : null
}

/** The cliff of hanging homes is Ropeway Home's far backdrop. */
export function ropewayBackdropArt(code: string): string | null {
  return code === ROPEWAY_CODE ? ROPEWAY_ART.cliff : null
}

/**
 * The two front-door rooms' painted interiors, in stage pixels: exactly the
 * open space inside each room's walls, roof and floor.
 */
export function ropewayRoomBackdrops() {
  return ROPEWAY.rooms.map(({ left, top, floor, width }) => ({
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }))
}

/** Columns the cable station booth spans, centred on the station deck. */
export const ROPEWAY_STATION_BOOTH_COLS = 9

/**
 * The cable station booth, in stage pixels: standing on the station deck,
 * centred on it, drawn behind the deck, flag and door. `aspect` is the
 * keyed sprite's height / width.
 */
export function ropewayStationBooth(aspect: number) {
  const { from, to, row } = ROPEWAY.station
  const w = ROPEWAY_STATION_BOOTH_COLS * TILE
  const h = Math.min(
    TILE * 6,
    w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.55),
  )
  const x = ((from + to + 1) / 2) * TILE - w / 2
  return { x, y: row * TILE - h, w, h }
}

/** Where the painted car's roof plate sits in its keyed sprite. */
export const ROPEWAY_CAR_ROOF = { top: 0.42, width: 0.84 }

/**
 * The painted cable car over a moving car platform, in stage pixels: its
 * roof plate lies on the platform's standing line and spans its width, so
 * the hanger and pulley rise to the cable and the cabin hangs below.
 */
export function ropewayCarSprite(
  platform: { x: number; y: number; w: number },
  aspect: number,
) {
  const w = platform.w / ROPEWAY_CAR_ROOF.width
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.45)
  return {
    x: platform.x + platform.w / 2 - w / 2,
    y: platform.y - ROPEWAY_CAR_ROOF.top * h,
    w,
    h,
  }
}

export const THUNDER_ART = {
  sky: THUNDER_DELIVERY_CANDIDATES.thunderStationStormSky.path,
  house: THUNDER_DELIVERY_CANDIDATES.thunderSignalHouseInterior.path,
  mast: THUNDER_DELIVERY_CANDIDATES.thunderStormMast.path,
  gauge: THUNDER_DELIVERY_CANDIDATES.thunderStormGauge.path,
} as const

/** Thunder Station is Gen-1 stage code 5-4 (map node 5-castle). */
export const THUNDER_CODE = '5-4'

/** Thunder Station art only on stage 5-4. */
export function thunderArt(code: string) {
  return code === THUNDER_CODE ? THUNDER_ART : null
}

/** Columns over which the storm sky fades in, ending at the splice. */
export const THUNDER_SKY_FADE = 16

/**
 * The storm sky over the station extension: it fades in over the Gen-1
 * approach's last columns (camera centre `col`) and holds from the splice
 * on, through the galleries, the signal house, the eye and the arena.
 */
export function thunderSkyFade(code: string, col: number) {
  if (code !== THUNDER_CODE) return null
  const alpha = Math.max(
    0,
    Math.min(1, (col - (THUNDER_SPLICE - THUNDER_SKY_FADE)) / THUNDER_SKY_FADE),
  )
  return alpha > 0 ? { over: THUNDER_ART.sky, alpha } : null
}

/**
 * The signal house's painted interior, in stage pixels: the open room
 * between its inner walls, from under the roof down to the floor.
 */
export function thunderHouseBackdrop() {
  const { walls, roof } = THUNDER_HOUSE
  const left = walls[1]! + 1
  const right = walls[2]!
  return {
    x: left * TILE,
    y: (roof.row + 1) * TILE,
    w: (right - left) * TILE,
    h: (21 - roof.row - 1) * TILE,
  }
}

/**
 * The interior render is taller than the room: crop from this fraction of
 * its spare height (0 top, 1 bottom) so the windows and lever frame show.
 */
export const THUNDER_HOUSE_FOCUS = 0.72

/** Cover crop of a plate into a slot, biased vertically by `focus`. */
export function thunderHouseCrop(iw: number, ih: number, w: number, h: number) {
  const crop = coverCrop(iw, ih, w, h)
  if (crop.sh < ih) crop.sy = (ih - crop.sh) * THUNDER_HOUSE_FOCUS
  return crop
}

/**
 * The storm mast stands on the signal house roof behind the authored ladder,
 * centred on the mast column: its cut-off lattice foot sinks half a tile into
 * the roof tiles and its lightning tip reaches the stage's top row, so the
 * whole mast shows and the Gear hangs by its storm lantern.
 */
export const THUNDER_MAST_TIP = 4

/** The painted mast's rectangle in stage pixels; `aspect` is width/height. */
export function thunderMastSprite(aspect: number) {
  const { mast, roof } = THUNDER_HOUSE
  const foot = roof.row * TILE + TILE / 2
  const h = foot - THUNDER_MAST_TIP
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.18)
  return { x: (mast.col + 0.5) * TILE - w / 2, y: foot - h, w, h }
}

/** The storm gauge stands on the Wildwater tap's floor tile, this tall. */
export const THUNDER_GAUGE_HEIGHT = 40

export const AIRSHIP_ART = {
  sky: AIRSHIP_DELIVERY_CANDIDATES.airshipYardSky.path,
  hold: AIRSHIP_DELIVERY_CANDIDATES.airshipCargoHold.path,
  crate: AIRSHIP_DELIVERY_CANDIDATES.airshipSortingCrate.path,
  parcel: AIRSHIP_DELIVERY_CANDIDATES.airshipGearParcel.path,
  hook: AIRSHIP_DELIVERY_CANDIDATES.airshipCraneHook.path,
} as const

/** Airship Sorting Yard is stage code 5-airship (map node 5-3). */
export const AIRSHIP_CODE = '5-airship'

/** Airship Sorting Yard art only on stage 5-airship. */
export function airshipArt(code: string) {
  return code === AIRSHIP_CODE ? AIRSHIP_ART : null
}

/** The moored airships over the clouds are the yard's far backdrop. */
export function airshipBackdropArt(code: string): string | null {
  return code === AIRSHIP_CODE ? AIRSHIP_ART.sky : null
}

/**
 * The cargo hold's painted interior, in stage pixels: exactly the open space
 * inside the hold's walls, roof and floor (crate stacks stay authored).
 */
export function airshipHoldBackdrop() {
  const { left, top, floor, width } = AIRSHIP.hold
  return {
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

/** Where the plank she stands on sits in the keyed crane hook sprite. */
export const AIRSHIP_HOOK_PLANK = { top: 0.83 }

/**
 * The painted crane hook over its swinging pallet, in stage pixels: the
 * plank spans the pallet's width and its top is the standing line, so the
 * block and chain rise toward the jib and the hook's tip hangs below.
 */
export function airshipHookSprite(
  platform: { x: number; y: number; w: number },
  aspect: number,
) {
  const w = platform.w
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 2)
  return { x: platform.x, y: platform.y - AIRSHIP_HOOK_PLANK.top * h, w, h }
}

export const SILICA_ART = {
  cave: SILICA_DELIVERY_CANDIDATES.silicaCaveBackdrop.path,
  drip: SILICA_DELIVERY_CANDIDATES.silicaDripCave.path,
  face: SILICA_DELIVERY_CANDIDATES.silicaCrystalFace.path,
  prism: SILICA_DELIVERY_CANDIDATES.silicaPrism.path,
  arch: SILICA_DELIVERY_CANDIDATES.silicaQuartzArch.path,
} as const

/** Silica Steps is Gen-1 stage code 6-1 (map node 6-1). */
export const SILICA_CODE = '6-1'

/** Silica Steps art only on stage 6-1. */
export function silicaArt(code: string) {
  return code === SILICA_CODE ? SILICA_ART : null
}

/** Columns over which the crystal cavern fades in and out. */
export const SILICA_CAVE_FADE = 16

/**
 * The crystal cavern over the Silica insert only: it fades in over the Gen-1
 * course's last columns before the splice (camera centre `col`), holds
 * through the bays, the arch, the mirror pool and the Test, and fades out
 * again into the Gen-1 finish.
 */
export function silicaCaveFade(code: string, col: number) {
  if (code !== SILICA_CODE) return null
  const end = SILICA_SPLICE + SILICA_INSERT
  const rise = (col - (SILICA_SPLICE - SILICA_CAVE_FADE)) / SILICA_CAVE_FADE
  const fall = (end + SILICA_CAVE_FADE - col) / SILICA_CAVE_FADE
  const alpha = Math.max(0, Math.min(1, rise, fall))
  return alpha > 0 ? { over: SILICA_ART.cave, alpha } : null
}

/**
 * The drip cave's painted interior, in stage pixels: the open space under the
 * arch deck, between its legs and above the cave floor (drips, coins, the
 * heart and the exit stay authored).
 */
export function silicaDripBackdrop() {
  const { deck, cave } = SILICA_ARCH
  return {
    x: cave.from * TILE,
    y: (deck.row + 1) * TILE,
    w: (cave.to - cave.from + 1) * TILE,
    h: (cave.floor - deck.row - 1) * TILE,
  }
}

/**
 * A dark frame rings the drip cave render: only this band of it (as
 * fractions) is the painted grotto. The slot is far wider than the band, so
 * the crop sits low in it (0 top, 1 bottom) to keep the sparkling floor pools.
 */
export const SILICA_DRIP_BAND = {
  left: 0.05,
  right: 0.96,
  top: 0.06,
  bottom: 0.95,
}
export const SILICA_DRIP_FOCUS = 0.8

/** Cover crop of the drip cave's painted band into a slot `w` x `h`. */
export function silicaDripCrop(iw: number, ih: number, w: number, h: number) {
  const band = SILICA_DRIP_BAND
  const bx = iw * band.left
  const by = ih * band.top
  const crop = coverCrop(
    iw * (band.right - band.left),
    ih * (band.bottom - band.top),
    w,
    h,
  )
  const spare = ih * (band.bottom - band.top) - crop.sh
  return {
    sx: bx + crop.sx,
    sy: by + (spare > 0 ? spare * SILICA_DRIP_FOCUS : crop.sy),
    sw: crop.sw,
    sh: crop.sh,
  }
}

/**
 * A painted crystal face, centred on its tile, this tall. The slab is
 * painted leaning like `/`; a `\` face draws it mirrored.
 */
export const SILICA_FACE_HEIGHT = 22

/** The painted prism, centred where the code-drawn prism sat, this tall. */
export const SILICA_PRISM_HEIGHT = 18

/**
 * The quartz arch stands on the arch deck over the mid checkpoint flag, this
 * tall in stage pixels, so she walks through it to the checkpoint.
 */
export const SILICA_ARCH_HEIGHT = 56

/** The painted quartz arch's rectangle; `aspect` is width / height. */
export function silicaArchSprite(aspect: number) {
  const h = SILICA_ARCH_HEIGHT
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.3)
  return {
    x: (SILICA_ARCH.checkpoint + 0.5) * TILE - w / 2,
    y: SILICA_ARCH.deck.row * TILE - h,
    w,
    h,
  }
}

/**
 * Rose Chapel's crystal nave (Conductor art-prompts
 * save-the-plumber-stage-6-c-rose-chapel), reviewed 2026-12-14 and served at
 * its stage path: the backdrop of the chapel and its cache, off in high
 * contrast, custom levels and endless, which keep the World 6 plate.
 */
export const ROSE_CHAPEL_ART = {
  plate: PLUMBER_ART.stage('6-c', 'rose-chapel'),
  job: 79710,
  image: 283049,
} as const

export const GLOWPIPE_ART = {
  cavern: GLOWPIPE_DELIVERY_CANDIDATES.glowpipeCavernsBackdrop.path,
  lamp: GLOWPIPE_DELIVERY_CANDIDATES.glowpipeLampRoom.path,
  pipe: GLOWPIPE_DELIVERY_CANDIDATES.glowpipeGlowpipe.path,
  stone: GLOWPIPE_DELIVERY_CANDIDATES.glowpipeGlowstone.path,
  dead: GLOWPIPE_DELIVERY_CANDIDATES.glowpipeDeadGlowpipe.path,
} as const

/** Glowpipe Caverns is Gen-1 stage code 6-2 (map node 6-2). */
export const GLOWPIPE_CODE = '6-2'

/** Glowpipe Caverns art only on stage 6-2. */
export function glowpipeArt(code: string) {
  return code === GLOWPIPE_CODE ? GLOWPIPE_ART : null
}

/** Columns over which the glowpipe cavern fades in and out. */
export const GLOWPIPE_CAVERN_FADE = 16

/**
 * The glowpipe cavern over the 6-2 insert only: it fades in over the Gen-1
 * caverns' last columns before the splice (camera centre `col`), holds through
 * the galleries, the lamp room, the spur, the Blackout Beat bay and the Test,
 * and fades out again into the Gen-1 finish.
 */
export function glowpipeCavernFade(code: string, col: number) {
  if (code !== GLOWPIPE_CODE) return null
  const end = GLOW_SPLICE + GLOW_INSERT
  const rise =
    (col - (GLOW_SPLICE - GLOWPIPE_CAVERN_FADE)) / GLOWPIPE_CAVERN_FADE
  const fall = (end + GLOWPIPE_CAVERN_FADE - col) / GLOWPIPE_CAVERN_FADE
  const alpha = Math.max(0, Math.min(1, rise, fall))
  return alpha > 0 ? { over: GLOWPIPE_ART.cavern, alpha } : null
}

/**
 * The lamp room's painted interior in stage pixels: under its roof, between
 * its outer walls, down to the floor (lamps, the shelf, the checkpoint and
 * the pipe door stay authored and draw over it).
 */
export function glowpipeLampBackdrop() {
  const lamp = GLOW_LAMP
  return {
    x: lamp.roof.from * TILE,
    y: (lamp.roof.row + 1) * TILE,
    w: (lamp.roof.to - lamp.roof.from + 1) * TILE,
    h: (GLOW_FLOOR - lamp.roof.row - 1) * TILE,
  }
}

/** The lower mine's interior in stage pixels, inside its walls and ceiling. */
export function glowpipeMineBackdrop() {
  const mine = GLOW_MINE
  return {
    x: (mine.left + 1) * TILE,
    y: (mine.top + 1) * TILE,
    w: (mine.width - 2) * TILE,
    h: (mine.floor - mine.top - 1) * TILE,
  }
}

/**
 * Where the lamp room's crop sits in the render's spare height (0 top, 1
 * bottom): the lamp room keeps both lantern racks and the glowstone shelves;
 * the lower mine, reusing the same render dimmed, keeps its floor.
 */
export const GLOWPIPE_LAMP_FOCUS = 0.5
export const GLOWPIPE_MINE_FOCUS = 0.9
/** How dark the lower mine's reuse of the lamp room is laid over (0-1). */
export const GLOWPIPE_MINE_SHADE = 0.5

/** Cover crop of the lamp room render into a slot `w` x `h` at `focus`. */
export function glowpipeLampCrop(
  iw: number,
  ih: number,
  w: number,
  h: number,
  focus: number,
) {
  const crop = coverCrop(iw, ih, w, h)
  const spare = ih - crop.sh
  return { ...crop, sy: spare > 0 ? spare * focus : crop.sy }
}

/**
 * A painted glowpipe fills its pipe's rows, centred on its column; `aspect`
 * is the keyed sprite's width / height.
 */
export function glowpipePipeBox(
  pipe: { col: number; top: number; bottom: number },
  aspect: number,
) {
  const h = (pipe.bottom + 1 - pipe.top) * TILE
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.3)
  return { x: (pipe.col + 0.5) * TILE - w / 2, y: pipe.top * TILE, w, h }
}

/** The painted glowstone stands on her carry point, this tall. */
export const GLOWPIPE_STONE_HEIGHT = 16

export const QUARTZ_KEEP_ART = {
  halls: QUARTZ_KEEP_DELIVERY_CANDIDATES.quartzKeepBackdrop.path,
  cuttingRoom: QUARTZ_KEEP_DELIVERY_CANDIDATES.quartzKeepCuttingRoom.path,
  warden: QUARTZ_KEEP_DELIVERY_CANDIDATES.quartzKeepWarden.path,
  ledge: QUARTZ_KEEP_DELIVERY_CANDIDATES.quartzKeepLedge.path,
  bell: QUARTZ_KEEP_DELIVERY_CANDIDATES.quartzKeepBell.path,
} as const

export function quartzKeepArt(code: string) {
  return code === QUARTZ_NODE_ID ? QUARTZ_KEEP_ART : null
}

// Inside the lintel and above the floor. Leave the geode vault untouched.
export function quartzCuttingBackdrop() {
  const { from, wall, ceiling } = QUARTZ.cutting
  return {
    x: (from + 1) * TILE,
    y: (ceiling + 1) * TILE,
    w: (wall - from - 1) * TILE,
    h: (QUARTZ.floor - ceiling - 1) * TILE,
  }
}

export const GEODE_FILTER_ART = {
  backdrop: GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterBackdrop.path,
  bed: GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterBed.path,
  alcove: GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterAlcove.path,
  bridge: GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterBridge.path,
  burrow: GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterBurrow.path,
} as const

export function geodeFilterArt(code: string) {
  return code === '6-4' ? GEODE_FILTER_ART : null
}

export function geodeFilterAlcoveSlot() {
  const { left, right, top, floor } = GEODE_FILTER.alcove
  return {
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (right - left - 1) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

export const LONG_DROP_ART = {
  shaft: LONG_DROP_DELIVERY_CANDIDATES.longDropShaft.path,
  cave: LONG_DROP_DELIVERY_CANDIDATES.longDropSideCave.path,
  floor: LONG_DROP_DELIVERY_CANDIDATES.longDropCrystalFloor.path,
  vent: LONG_DROP_DELIVERY_CANDIDATES.longDropWindVent.path,
  ledge: LONG_DROP_DELIVERY_CANDIDATES.longDropMidLedge.path,
} as const

export function longDropArt(code: string) {
  return code === LONG_DROP_COURSE.code ? LONG_DROP_ART : null
}

export function longDropArtSlots() {
  const { cave, checkpoint } = LONG_DROP
  return {
    cave: {
      x: cave.from * TILE,
      y: (cave.row - 9) * TILE,
      w: (cave.to - cave.from + 1) * TILE,
      h: 9 * TILE,
    },
    vent: { x: (cave.to - 2) * TILE, y: (cave.row - 3) * TILE },
    ledge: {
      x: (checkpoint.col - 2) * TILE,
      y: checkpoint.row * TILE,
      w: 5 * TILE,
      h: TILE,
    },
  }
}

export const NEON_TILES_CODE = '7-1'
export const NEON_TILES_ART = {
  rooftops: NEON_TILES_DELIVERY_CANDIDATES.neonTilesRooftopsBackdrop.path,
  attic: NEON_TILES_DELIVERY_CANDIDATES.neonTilesAtticLaundries.path,
  awning: NEON_TILES_DELIVERY_CANDIDATES.neonTilesNoodleAwning.path,
  tank: NEON_TILES_DELIVERY_CANDIDATES.neonTilesWaterTank.path,
  lanterns: NEON_TILES_DELIVERY_CANDIDATES.neonTilesLanternString.path,
} as const

export function neonTilesArt(code: string) {
  return code === NEON_TILES_CODE ? NEON_TILES_ART : null
}

/** Columns over which the night-market rooftops fade in and out at each end
 * of the 7-1 rooftop extension; the Gen-1 spine keeps the World 7 plates. */
export const NEON_ROOFTOPS_FADE = 12
/** The rooftops plate's near roofs fill its lower half, so it never fully
 * covers the World 7 sky behind the play band. */
export const NEON_ROOFTOPS_ALPHA = 0.8

export function neonRooftopsFade(code: string, col: number) {
  if (code !== NEON_TILES_CODE) return null
  const rise = (col - NEON_ROOF_START) / NEON_ROOFTOPS_FADE
  const fall = (NEON_ROOF_END - col) / NEON_ROOFTOPS_FADE
  const alpha = Math.max(0, Math.min(NEON_ROOFTOPS_ALPHA, rise, fall))
  return alpha > 0 ? { over: NEON_TILES_ART.rooftops, alpha } : null
}

export const CHIMNEY_CHASE_CODE = '7-2'
export const CHIMNEY_CHASE_ART = {
  rooftops: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseRooftopBackdrop.path,
  bell: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseBellRoof.path,
  soot: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseSootCrest.path,
  lantern: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseRisingLantern.path,
  flue: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseFlueFacade.path,
} as const

/** The painted belfry stands on the bell roof behind the respite flag. */
export const CHIMNEY_BELL_HEIGHT = 3 * TILE
/** The painted soot crest rides the tide line; the code fill stays below. */
export const CHIMNEY_SOOT_CREST_HEIGHT = 18
/** Each rising lantern in a Lanterns Fly swarm, this tall. */
export const CHIMNEY_LANTERN_HEIGHT = 12

/** Where the bell belfry stands: centred on the bell column, on its roof. */
export function chimneyBellSlot() {
  return {
    x: (CHIMNEY_CHASE.bell + 0.5) * TILE,
    y: chimneyRoofRow(CHIMNEY_CHASE.bell) * TILE,
    h: CHIMNEY_BELL_HEIGHT,
  }
}

/** The painted flue facade covers the flue's brick walls and capped crown,
 * from the cap row to the hearth opening. Its centre is keyed open, so the
 * soot ledges and Gear inside stay visible; collision stays the tiles. */
export function chimneyFlueSlot() {
  const f = CHIMNEY_FLUE
  return {
    x: f.left * TILE,
    y: f.cap * TILE,
    w: (f.right - f.left + 1) * TILE,
    h: (f.wallBottom - f.cap + 1) * TILE,
  }
}

export function chimneyChaseArt(code: string) {
  return code === CHIMNEY_CHASE_CODE ? CHIMNEY_CHASE_ART : null
}

/** The chimney skyline fades in over the 7-2 chimney district and stays
 * through the soot chase, then fades out after the final roof; the Gen-1
 * spine before the district keeps the World 7 plates. */
export const CHIMNEY_ROOFTOPS_FADE = 12
/** Its near roofs and stacks fill the lower half, so it never fully covers
 * the World 7 sky behind the play band or the code-drawn soot tide. */
export const CHIMNEY_ROOFTOPS_ALPHA = 0.8

export function chimneyRooftopsFade(code: string, col: number) {
  if (code !== CHIMNEY_CHASE_CODE) return null
  const rise = (col - CHIMNEY_DISTRICT_START) / CHIMNEY_ROOFTOPS_FADE
  const fall = (CHIMNEY_CHASE.to + 1 - col) / CHIMNEY_ROOFTOPS_FADE
  const alpha = Math.max(0, Math.min(CHIMNEY_ROOFTOPS_ALPHA, rise, fall))
  return alpha > 0 ? { over: CHIMNEY_CHASE_ART.rooftops, alpha } : null
}

export const TEAHOUSE_ART = {
  halls: TEAHOUSE_DELIVERY_CANDIDATES.teahousePaperHalls.path,
  screen: TEAHOUSE_DELIVERY_CANDIDATES.teahouseSlidingScreen.path,
  garden: TEAHOUSE_DELIVERY_CANDIDATES.teahouseGardenPavilion.path,
  cabinet: TEAHOUSE_DELIVERY_CANDIDATES.teahouseShadowCabinet.path,
  kettle: TEAHOUSE_DELIVERY_CANDIDATES.teahouseWhistleKettle.path,
} as const

export function teahouseArt(code: string) {
  return code === TEAHOUSE_NODE_ID ? TEAHOUSE_ART : null
}

/** The painted sliding screen is this tall, standing on the hush floor
 * where the code-drawn screen panel stands. */
export const TEAHOUSE_SCREEN_HEIGHT = 100
/** The shadow cabinet stands behind the hidden Gear, tall enough that the
 * Gear sits inside its open recess. */
export const TEAHOUSE_CABINET_HEIGHT = 4 * TILE
/** The whistle kettle sits on the floor beside the final screen. */
export const TEAHOUSE_KETTLE_HEIGHT = 2 * TILE
/** How far left of the final sliding screen the kettle sits, in tiles. */
export const TEAHOUSE_KETTLE_OFFSET = 4

function teahouseRoomCol(name: string) {
  const index = TEAHOUSE_ROOMS.findIndex((room) => room.name === name)
  return index * TEAHOUSE_ROOM_WIDTH
}

/** Where the shadow cabinet stands: centred on the Shadow Cabinet Gear. */
export function teahouseCabinetSlot() {
  return {
    x:
      (teahouseRoomCol('Shadow Cabinet') + TEAHOUSE_SCREEN_OFFSET + 8.5) * TILE,
    y: HUSH_FLOOR_ROW * TILE,
    h: TEAHOUSE_CABINET_HEIGHT,
  }
}

/** Where the whistle kettle sits: on the floor by the Whistling Screen. */
export function teahouseKettleSlot() {
  return {
    x:
      (teahouseRoomCol('Whistling Screen') +
        TEAHOUSE_SCREEN_OFFSET -
        TEAHOUSE_KETTLE_OFFSET +
        0.5) *
      TILE,
    y: HUSH_FLOOR_ROW * TILE,
    h: TEAHOUSE_KETTLE_HEIGHT,
  }
}

/** The garden pavilion fades over the reviewed paper halls base plate
 * only within the Garden Pavilion room. */
export const TEAHOUSE_GARDEN_FADE = 12
/** Its stepping stones fill the lower band, so it never fully covers the
 * World 7 plate behind the folding screens and token shelves. */
export const TEAHOUSE_GARDEN_ALPHA = 0.8

export function teahouseGardenFade(code: string, col: number) {
  if (code !== TEAHOUSE_NODE_ID) return null
  const from = teahouseRoomCol('Garden Pavilion')
  const rise = (col - from) / TEAHOUSE_GARDEN_FADE
  const fall = (from + TEAHOUSE_ROOM_WIDTH - col) / TEAHOUSE_GARDEN_FADE
  const alpha = Math.max(0, Math.min(TEAHOUSE_GARDEN_ALPHA, rise, fall))
  return alpha > 0 ? { over: TEAHOUSE_ART.garden, alpha } : null
}

/**
 * Neon Tiles art in stage pixels. The attic laundries fill the Sub chamber
 * inside its brass walls; the awning stands on the NOODLE roof under the
 * one-way awning ledge and the water tank on the MARKET roof under the
 * pipe ledge, both drawn behind the authored tiles so collision still reads.
 * Lantern strings hang well above the signs, behind play, and skip the
 * LANTERN module so nothing decorative sits in the Gear long-jump gap.
 */
export function neonTilesArtSlots() {
  const roof = NEON_ROOF_ROW * TILE
  const a = NEON_ATTIC
  const awning = NEON_NOODLE_AWNING
  const tank = a.tank
  const gearFrom = NEON_HIGH_ROAD.road.from
  const gearTo = NEON_HIGH_ROAD.perch.to
  return {
    attic: {
      x: (a.left + 1) * TILE,
      y: (a.top + 1) * TILE,
      w: (a.right - a.left - 1) * TILE,
      h: (a.bottom - a.top - 1) * TILE,
    },
    awning: {
      x: ((awning.from + awning.to + 1) / 2) * TILE,
      y: roof,
      h: (NEON_ROOF_ROW - awning.row) * TILE,
    },
    tank: {
      x: ((tank.from + tank.to + 1) / 2) * TILE,
      y: roof,
      h: (NEON_ROOF_ROW - tank.row) * TILE,
    },
    lanterns: NEON_SIGNS.filter((s) => s.to < gearFrom || s.from > gearTo).map(
      (s) => ({
        x: (s.from - 2) * TILE,
        y: (NEON_ROOF_ROW - 8) * TILE,
        w: (s.to - s.from + 5) * TILE,
        h: 2 * TILE,
      }),
    ),
  }
}

export const ECHO_SLUICE_ART = {
  aqueduct: ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceBackdrop.path,
  gallery: ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceFloodedGallery.path,
  gate: ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceNoiseGate.path,
  hush: ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceHushGate.path,
  control: ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceControl.path,
} as const

/** Echo Sluice is Gen-1 stage code 6-3 (map node 6-3). */
export const ECHO_SLUICE_CODE = '6-3'

/** Echo Sluice art only on stage 6-3. */
export function echoSluiceArt(code: string) {
  return code === ECHO_SLUICE_CODE ? ECHO_SLUICE_ART : null
}

/** Columns over which the crystal aqueduct fades in and out. */
export const ECHO_AQUEDUCT_FADE = 16

/**
 * The crystal aqueduct over the 6-3 insert only: it fades in over the Gen-1
 * sluice's last columns before the splice (camera centre `col`), holds from
 * the bell yard through the Test, and fades out into the Gen-1 finish.
 */
export function echoAqueductFade(code: string, col: number) {
  if (code !== ECHO_SLUICE_CODE) return null
  const end = ECHO_SPLICE + ECHO_INSERT
  const rise = (col - (ECHO_SPLICE - ECHO_AQUEDUCT_FADE)) / ECHO_AQUEDUCT_FADE
  const fall = (end + ECHO_AQUEDUCT_FADE - col) / ECHO_AQUEDUCT_FADE
  const alpha = Math.max(0, Math.min(1, rise, fall))
  return alpha > 0 ? { over: ECHO_SLUICE_ART.aqueduct, alpha } : null
}

/**
 * The flooded gallery's painted interior in stage pixels: inside its walls,
 * under its roof, down to its floor (water, pillars, the heart, tokens and
 * the exit pipe stay authored and draw over it).
 */
export function echoGalleryBackdrop() {
  const gallery = ECHO_GALLERY
  return {
    x: (gallery.left + 1) * TILE,
    y: (gallery.top + 1) * TILE,
    w: (gallery.width - 2) * TILE,
    h: (gallery.floor - gallery.top - 1) * TILE,
  }
}

/**
 * Where the gallery's crop sits in the render's spare height (0 top, 1
 * bottom): low, so the paved floor ledge and crystal beds stay in the room.
 */
export const ECHO_GALLERY_FOCUS = 0.8

/** How strongly the gallery plate shows through its water cells (0-1). */
export const ECHO_GALLERY_WATER_ALPHA = 0.6

/** Cover crop of the gallery render into its room, at ECHO_GALLERY_FOCUS. */
export function echoGalleryCrop(iw: number, ih: number) {
  const slot = echoGalleryBackdrop()
  const crop = coverCrop(iw, ih, slot.w, slot.h)
  const spare = ih - crop.sh
  return { ...crop, sy: spare > 0 ? spare * ECHO_GALLERY_FOCUS : crop.sy }
}

/**
 * A keyed gate's repeating body band, as fractions of its height: the noise
 * gate's ribs above its resonator, and the whole padded hush plate (stacked
 * panel on panel, so the quiet gate reads as quilted).
 */
export const ECHO_GATE_BAND = { top: 0.08, bottom: 0.32 }
export const ECHO_HUSH_BAND = { top: 0, bottom: 1 }

/**
 * A painted gate filling its column (`top`..`bottom` rows) one tile wide:
 * the whole keyed plate (resonator and base) stands at the bottom where the
 * noise lands, and the body band repeats up to the gate's top (the last
 * piece is cut there). `aspect` is the keyed sprite's width / height.
 */
export function echoGatePieces(
  gate: { col: number; top: number; bottom: number },
  aspect: number,
  band: { top: number; bottom: number },
) {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 0.85
  const x = gate.col * TILE
  const top = gate.top * TILE
  const bottom = (gate.bottom + 1) * TILE
  if (bottom <= top) return []
  const plate = Math.min(TILE / a, bottom - top)
  const pieces = [
    {
      st: 1 - plate / (TILE / a),
      sb: 1,
      x,
      y: bottom - plate,
      w: TILE,
      h: plate,
    },
  ]
  const step = ((band.bottom - band.top) * TILE) / a
  if (step <= 0) return pieces
  for (let y = bottom - plate; y > top + 1e-6; y -= step) {
    const h = Math.min(step, y - top)
    pieces.push({
      st: band.bottom - ((band.bottom - band.top) * h) / step,
      sb: band.bottom,
      x,
      y: y - h,
      w: TILE,
      h,
    })
  }
  return pieces
}

/**
 * The painted lever pedestal over the sluice control's wheel, this tall,
 * standing on the floor at the wheel's column.
 */
export const ECHO_CONTROL_HEIGHT = 18
/** Where the turquoise indicator sits in the keyed pedestal (fractions). */
export const ECHO_CONTROL_LAMP = { x: 0.37, y: 0.5 }

/** The painted pedestal's rectangle and indicator; `aspect` is w / h. */
export function echoControlSprite(aspect: number) {
  const h = ECHO_CONTROL_HEIGHT
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.65)
  const { wheel } = ECHO_CONTROL
  const x = (wheel.col + 0.5) * TILE - w / 2
  const y = (wheel.row + 1) * TILE - h
  return {
    x,
    y,
    w,
    h,
    lamp: {
      x: x + ECHO_CONTROL_LAMP.x * w,
      y: y + ECHO_CONTROL_LAMP.y * h,
    },
  }
}

export const HALL_OF_HUMS_ART = {
  gallery: HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsGallery.path,
  organ: HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsOrganAlcove.path,
  door: HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsHummingDoor.path,
  haunt: HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsChippedHaunt.path,
} as const

/** Hall of Hums art only on its Hush House, map node and stage 6-h. */
export function hallOfHumsArt(code: string) {
  return code === HALL_OF_HUMS_NODE_ID ? HALL_OF_HUMS_ART : null
}

/**
 * Every hall room's painted interior in stage pixels: wall to wall, under
 * the ceiling, down to the floor (doors, haunts, shades, quiet floors and
 * the organ pipes stay authored and draw over it).
 */
export function hallOfHumsRoomBackdrops() {
  return HUM_ROOMS.map((room) => ({
    x: (room.col + 1) * TILE,
    y: HUSH_CEILING_ROW * TILE,
    w: (hushRoomWidth(room) - 2) * TILE,
    h: (HUSH_FLOOR_ROW - HUSH_CEILING_ROW) * TILE,
  }))
}

/** The whispering gallery's interior, inside its walls, dome and floor. */
export function hallOfHumsWhisperBackdrop() {
  const dome = HUM.whisper
  return {
    x: (dome.left + 1) * TILE,
    y: (dome.top + 1) * TILE,
    w: (dome.width - 2) * TILE,
    h: (dome.floor - dome.top - 1) * TILE,
  }
}

/**
 * The gallery render repeats between these fractions of its width: sconce
 * centre to sconce centre, three doors, so the long rooms run one unbroken
 * row of doors and sconces.
 */
export const HALL_OF_HUMS_GALLERY_BAND = { left: 0.106, right: 0.88 }
/** How dark the gallery is laid over each room, and the whispering gallery. */
export const HALL_OF_HUMS_ROOM_SHADE = 0.25
export const HALL_OF_HUMS_WHISPER_SHADE = 0.55

/**
 * The gallery band tiled left to right across a slot at its full height:
 * each piece's source rectangle and where it draws (the last piece is cut
 * at the slot's right edge).
 */
export function hallOfHumsGalleryTiles(
  iw: number,
  ih: number,
  slot: { x: number; y: number; w: number; h: number },
) {
  const band = HALL_OF_HUMS_GALLERY_BAND
  const sw = iw * (band.right - band.left)
  if (sw <= 0 || ih <= 0 || slot.w <= 0 || slot.h <= 0) return []
  const step = (sw * slot.h) / ih
  const pieces = []
  for (let at = 0; at < slot.w - 1e-6; at += step) {
    const w = Math.min(step, slot.w - at)
    pieces.push({
      sx: iw * band.left,
      sy: 0,
      sw: (sw * w) / step,
      sh: ih,
      x: slot.x + at,
      y: slot.y,
      w,
      h: slot.h,
    })
  }
  return pieces
}

/** Cover crop of the gallery band into the whispering gallery's dome. */
export function hallOfHumsWhisperCrop(iw: number, ih: number) {
  const band = HALL_OF_HUMS_GALLERY_BAND
  const slot = hallOfHumsWhisperBackdrop()
  const crop = coverCrop(iw * (band.right - band.left), ih, slot.w, slot.h)
  return { ...crop, sx: iw * band.left + crop.sx }
}

/**
 * The organ render between the outer edges of its two stone pillars: a bay
 * with the pipes, drapes and carved loft rail, which stands at full room
 * height so its rail lines up with the organ loft.
 */
export const HALL_OF_HUMS_ORGAN_BAND = { left: 0.112, right: 0.889 }

/**
 * The organ bays in the Organ Alcove: one centred on the organ loft (over
 * the stepped pipes) and one behind the mid checkpoint. The rest of the
 * alcove keeps the gallery wallpaper.
 */
export function hallOfHumsOrganBays(iw: number, ih: number) {
  const band = HALL_OF_HUMS_ORGAN_BAND
  const sw = iw * (band.right - band.left)
  if (sw <= 0 || ih <= 0) return []
  const y = HUSH_CEILING_ROW * TILE
  const h = (HUSH_FLOOR_ROW - HUSH_CEILING_ROW) * TILE
  const w = (sw * h) / ih
  const { loft, checkpoint } = HUM.organ
  return [
    ((loft.from + loft.to + 1) / 2) * TILE,
    (checkpoint + 0.5) * TILE,
  ].map((centre) => ({
    sx: iw * band.left,
    sy: 0,
    sw,
    sh: ih,
    x: centre - w / 2,
    y,
    w,
    h,
  }))
}

/** A painted humming door stands in each doorway, this tall. */
export const HALL_OF_HUMS_DOOR_HEIGHT = 48
/**
 * The door leaf inside the keyed door's frame, as fractions: the note's
 * colour tints it so each door's pitch reads at a glance.
 */
export const HALL_OF_HUMS_DOOR_LEAF = {
  left: 0.12,
  right: 0.88,
  top: 0.1,
  bottom: 0.98,
}

/** The painted humming door over a doorway at (x, y); `aspect` is w / h. */
export function hallOfHumsDoorSprite(x: number, y: number, aspect: number) {
  const h = HALL_OF_HUMS_DOOR_HEIGHT
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.65)
  const leaf = HALL_OF_HUMS_DOOR_LEAF
  const left = x - w / 2
  const top = y - h
  return {
    x: left,
    y: top,
    w,
    h,
    leaf: {
      x: left + leaf.left * w,
      y: top + leaf.top * h,
      w: (leaf.right - leaf.left) * w,
      h: (leaf.bottom - leaf.top) * h,
    },
  }
}

/**
 * A painted teacup haunt, this tall with its wisp; its wisp hangs this far
 * below the code-drawn cup's base so the cup sits where the old one did.
 */
export const HALL_OF_HUMS_HAUNT_HEIGHT = 28
export const HALL_OF_HUMS_HAUNT_DROP = 6
/** Where the rim's notch sits in the keyed haunt (fractions), facing right. */
export const HALL_OF_HUMS_HAUNT_CHIP = { x: 0.69, y: 0.04 }

/**
 * The painted haunt over a cup base at (x, y), facing `dir` (1 right, -1
 * left): its rectangle and the chip point on its rim. `aspect` is w / h.
 */
export function hallOfHumsHauntSprite(
  x: number,
  y: number,
  dir: number,
  aspect: number,
) {
  const h = HALL_OF_HUMS_HAUNT_HEIGHT
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.1)
  const top = y + HALL_OF_HUMS_HAUNT_DROP - h
  const chip = HALL_OF_HUMS_HAUNT_CHIP
  const fx = dir < 0 ? 1 - chip.x : chip.x
  return {
    x: x - w / 2,
    y: top,
    w,
    h,
    flip: dir < 0,
    chip: { x: x - w / 2 + fx * w, y: top + chip.y * h },
  }
}

export const GONDOLA_ART = {
  sky: GONDOLA_DELIVERY_CANDIDATES.gondolaKeepSky.path,
  winch: GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWinchRoom.path,
  weathercock: GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWeathercock.path,
  gondola: GONDOLA_DELIVERY_CANDIDATES.gondolaKeepGondola.path,
  blade: GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWindmillBlade.path,
} as const

/** Gondola Keep is stage code 5-f (map node 5-f). */
export const GONDOLA_CODE = '5-f'

/** Gondola Keep art only on stage 5-f. */
export function gondolaArt(code: string) {
  return code === GONDOLA_CODE ? GONDOLA_ART : null
}

/** The keep in the clouds, gondolas on its cables, is the far backdrop. */
export function gondolaBackdropArt(code: string): string | null {
  return code === GONDOLA_CODE ? GONDOLA_ART.sky : null
}

/**
 * The winch room's painted interior, in stage pixels: the open space under
 * its ceiling between its walls, down to the floor (the drum, well, gondola,
 * checkpoint and walkway door stay authored).
 */
export function gondolaWinchBackdrop() {
  const { from, wall, ceiling } = GONDOLA.winch
  return {
    x: (from + 1) * TILE,
    y: (ceiling + 1) * TILE,
    w: (wall - from - 1) * TILE,
    h: (GONDOLA.floor - ceiling - 1) * TILE,
  }
}

/**
 * The winch room slot is far wider than the render, so the cover crop takes
 * a band of it this far down (0 top, 1 bottom): the rope drum and gears.
 */
export const GONDOLA_WINCH_FOCUS = 0.85

/** Cover crop of the winch room render into a slot `w` x `h`. */
export function gondolaWinchCrop(iw: number, ih: number, w: number, h: number) {
  const crop = coverCrop(iw, ih, w, h)
  const spare = ih - crop.sh
  return {
    ...crop,
    sy: spare > 0 ? spare * GONDOLA_WINCH_FOCUS : crop.sy,
  }
}

/**
 * The painted Weathercock: drawn this tall over its island, its pole (at
 * `pole` of the keyed width) on the pivot, the compass cross under the bird
 * at `pivot` of its height. The render's pole runs off its bottom edge, so
 * its foot stands in the code-drawn base plate, which hides the cut.
 */
export const GONDOLA_WEATHERCOCK = { height: 64, pole: 0.68, pivot: 0.73 }

/**
 * The painted Weathercock's rectangle relative to the pivot point on its
 * pole (translate to the pole, then draw at x, y); `aspect` is width / height.
 */
export function gondolaWeathercockSprite(aspect: number) {
  const h = GONDOLA_WEATHERCOCK.height
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.88)
  return {
    x: -GONDOLA_WEATHERCOCK.pole * w,
    y: -GONDOLA_WEATHERCOCK.pivot * h,
    w,
    h,
  }
}

/**
 * The painted gondola: an open basket as wide as the car's deck, its rim at
 * `rim` of the keyed height (she stands on the rim), its hanger's pulley at
 * `pulley`, where the haul rope runs.
 */
export const GONDOLA_BASKET = { rim: 0.68, pulley: 0.06 }

/** The painted gondola's rectangle on its car; `aspect` is height / width. */
export function gondolaBasketSprite(
  platform: { x: number; y: number; w: number },
  aspect: number,
) {
  const w = platform.w
  const h = w * (Number.isFinite(aspect) && aspect > 0 ? aspect : 1.78)
  return {
    x: platform.x,
    y: platform.y - GONDOLA_BASKET.rim * h,
    w,
    h,
    rope: (GONDOLA_BASKET.rim - GONDOLA_BASKET.pulley) * h,
  }
}

/**
 * The painted windmill blade stands upright in its render: its spar at this
 * fraction of the keyed width runs from the hub (bottom) to the tip (top).
 */
export const GONDOLA_BLADE_SPAR = 0.84

export const ROD_RUN_ART = {
  sky: ROD_RUN_DELIVERY_CANDIDATES.rodRunStormSky.path,
  coil: ROD_RUN_DELIVERY_CANDIDATES.rodRunCoilRoom.path,
  rod: ROD_RUN_DELIVERY_CANDIDATES.rodRunLightningRod.path,
  transformer: ROD_RUN_DELIVERY_CANDIDATES.rodRunTransformer.path,
  girder: ROD_RUN_DELIVERY_CANDIDATES.rodRunStormGirder.path,
} as const

/** Lightning Rod Run is stage code 5-rod (map node 5-4). */
export const ROD_RUN_CODE = '5-rod'

/** Lightning Rod Run art only on stage 5-rod. */
export function rodRunArt(code: string) {
  return code === ROD_RUN_CODE ? ROD_RUN_ART : null
}

/** The storm towers over the cloud sea are the climb's far backdrop. */
export function rodRunBackdropArt(code: string): string | null {
  return code === ROD_RUN_CODE ? ROD_RUN_ART.sky : null
}

/**
 * The coil room's painted interior, in stage pixels: exactly the open space
 * inside the room's walls, roof and floor (rods, coins and exit stay authored).
 */
export function rodRunCoilBackdrop() {
  const { left, width, top, floor } = ROD_RUN.coil
  return {
    x: (left + 1) * TILE,
    y: (top + 1) * TILE,
    w: (width - 2) * TILE,
    h: (floor - top - 1) * TILE,
  }
}

/**
 * A dark ragged frame rings the coil room render: only this band of it (as
 * fractions) is the painted room. The slot is far wider than the band, so the
 * crop sits low in it (0 top, 1 bottom) to keep the porcelain coil bases.
 */
export const ROD_RUN_COIL_BAND = {
  left: 0.1,
  right: 0.93,
  top: 0.08,
  bottom: 0.92,
}
export const ROD_RUN_COIL_FOCUS = 0.75

/** Cover crop of the coil room's painted band into a slot `w` x `h`. */
export function rodRunCoilCrop(iw: number, ih: number, w: number, h: number) {
  const band = ROD_RUN_COIL_BAND
  const bx = iw * band.left
  const by = ih * band.top
  const crop = coverCrop(
    iw * (band.right - band.left),
    ih * (band.bottom - band.top),
    w,
    h,
  )
  const spare = ih * (band.bottom - band.top) - crop.sh
  return {
    sx: bx + crop.sx,
    sy: by + (spare > 0 ? spare * ROD_RUN_COIL_FOCUS : crop.sy),
    sw: crop.sw,
    sh: crop.sh,
  }
}

/**
 * The painted rod stands on its floor this tall, so its glowing cone sits
 * where the code-drawn tip, hum glow and strike land (38 px over the floor).
 */
export const ROD_RUN_ROD_HEIGHT = 41

/**
 * The transformer stands on the transformer landing against the lower
 * tower's east wall, west of the checkpoint, this tall in stage pixels.
 */
export const ROD_RUN_TRANSFORMER_HEIGHT = 28

/** The painted transformer's rectangle; `aspect` is width / height. */
export function rodRunTransformerSprite(aspect: number) {
  const [lower] = ROD_RUN.towers
  const h = ROD_RUN_TRANSFORMER_HEIGHT
  const w = h * (Number.isFinite(aspect) && aspect > 0 ? aspect : 0.9)
  return {
    x: (lower.east + 1) * TILE + 1,
    y: ROD_RUN.landing.row * TILE - h,
    w,
    h,
  }
}

/** Whether (col, row) is a storm gallery girder tile, painted over when delivered. */
export function isRodRunGirderCell(col: number, row: number) {
  return (
    row === ROD_RUN.landing.row &&
    ROD_RUN.girders.some((girder) => col >= girder.from && col <= girder.to)
  )
}

/**
 * The storm gallery's painted girders, one per authored girder, as source
 * and stage spans: the keyed girder drawn one tile tall. A girder longer than
 * the sprite stretches it; a shorter one keeps both riveted end plates and
 * takes the lattice between from the sprite's two ends.
 */
export function rodRunGirderDraws(spriteW: number, spriteH: number) {
  const row = ROD_RUN.landing.row
  const natural = spriteH > 0 ? (spriteW / spriteH) * TILE : 0
  return ROD_RUN.girders.flatMap((girder) => {
    const x = girder.from * TILE
    const w = (girder.to - girder.from + 1) * TILE
    const y = row * TILE
    if (natural <= 0) return []
    if (w >= natural) return [{ sx: 0, sw: spriteW, x, w, y, h: TILE }]
    const half = w / 2
    const sw = (half / natural) * spriteW
    return [
      { sx: 0, sw, x, w: half, y, h: TILE },
      { sx: spriteW - sw, sw, x: x + half, w: half, y, h: TILE },
    ]
  })
}

export const LAMPLIGHT_ART = {
  gantry: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightGantry.path,
  culvert: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightCulvert.path,
  flume: LAMPLIGHT_DELIVERY_CANDIDATES.lamplightFlume.path,
} as const

/** Culvert texture repeat in pixels, so each painted stone reads at tile size. */
export const LAMPLIGHT_CULVERT_TEXTURE = 128

export function lamplightBackdropArt(code: string): string | null {
  return code === LAMPLIGHT_NODE_ID ? LAMPLIGHT_ART.flume : null
}

/** The gantry decoration stays inside the two authored collision blocks. */
export function lamplightGantrySpans(code: string) {
  return code === LAMPLIGHT_NODE_ID
    ? LAMPLIGHT_UPPER.legs.flatMap((leg) =>
        leg.spans.map((col) => ({ col, row: leg.row - 2 })),
      )
    : []
}

const lamplightCulverts = [
  ...LAMPLIGHT_FLUME.turning,
  ...LAMPLIGHT_FLUME.slalom,
].filter((segment) => segment.kind === 'culvert')

/** Only the low culvert's solid roof, never its open swimming corridor. */
export function isLamplightCulvertCell(
  code: string,
  col: number,
  row: number,
): boolean {
  return (
    code === LAMPLIGHT_NODE_ID &&
    row >= 0 &&
    row <= LAMPLIGHT_FLUME.roof &&
    lamplightCulverts.some(
      (segment) => col >= segment.from && col <= segment.to,
    )
  )
}

export const LIGHTHOUSE_ART = {
  interior: `${ROOT}/props/lighthouse-hush-interior.webp`,
  lens: `${ROOT}/props/lighthouse-fresnel-lens.webp`,
} as const

export function lighthouseInteriorArt(code: string): string | null {
  return code === '2-h' ? LIGHTHOUSE_ART.interior : null
}

export function bluebellInteriorArt(code: string): string | null {
  if (code === '1-f' || code === '1-4') return BLUEBELL_GEN2_ART.fortress.path
  if (code === '1-h') return BLUEBELL_GEN2_ART.hush.path
  if (code === '1-c') return BLUEBELL_GEN2_ART.chapel.path
  if (code === '2-f') return PLUMBER_ART.prop('bulwark-interior')
  if (code === '3-h') return PLUMBER_ART.prop('cider-house-interior')
  if (code === '3-f') return PLUMBER_ART.prop('pressroom-keep-interior')
  return null
}

// Exterior stages that show a world's far-sky keeper. Dark, interior and
// fortress stages keep their own plates.
const GEN2_SKY_STAGES: Record<string, string> = {
  '1-1': BLUEBELL_GEN2_ART.sky.path,
  '1-2': BLUEBELL_GEN2_ART.sky.path,
  '1-3': BLUEBELL_GEN2_ART.sky.path,
  '1-sluice': BLUEBELL_GEN2_ART.sky.path,
  '2-1': BLUEBELL_GEN2_ART.sky2.path,
  '2-2': BLUEBELL_GEN2_ART.sky2.path,
  '2-3': BLUEBELL_GEN2_ART.sky2.path,
  '3-1': BLUEBELL_GEN2_ART.sky3.path,
  '4-1': BLUEBELL_GEN2_ART.sky4.path,
  '4-2': BLUEBELL_GEN2_ART.sky4.path,
  '5-1': BLUEBELL_GEN2_ART.sky5.path,
  '5-2': BLUEBELL_GEN2_ART.sky5.path,
  '5-3': BLUEBELL_GEN2_ART.sky5.path,
  '6-1': BLUEBELL_GEN2_ART.sky6.path,
  '7-1': BLUEBELL_GEN2_ART.sky7.path,
  '7-2': BLUEBELL_GEN2_ART.sky7.path,
  '7-3': BLUEBELL_GEN2_ART.sky7.path,
  '8-1': BLUEBELL_GEN2_ART.sky8.path,
  '8-3': BLUEBELL_GEN2_ART.sky8.path,
}

export function bluebellSkyArt(code: string): string | null {
  return Object.hasOwn(GEN2_SKY_STAGES, code) ? GEN2_SKY_STAGES[code]! : null
}

// Arrival vista behind the intro card of each world's first stage.
const GEN2_VISTA_STAGES: Record<string, string> = {
  '1-1': BLUEBELL_GEN2_ART.vista.path,
  '2-1': BLUEBELL_GEN2_ART.vista2.path,
  '3-1': BLUEBELL_GEN2_ART.vista3.path,
  '4-1': BLUEBELL_GEN2_ART.vista4.path,
  '5-1': BLUEBELL_GEN2_ART.vista5.path,
  '6-1': BLUEBELL_GEN2_ART.vista6.path,
  '7-1': BLUEBELL_GEN2_ART.vista7.path,
  '8-1': BLUEBELL_GEN2_ART.vista8.path,
}

export const CANOPY_ART = {
  planks: `${ROOT}/tiles/canopy-treehouse-planks.webp`,
} as const

/** Only the authored wooden decks and intact bridge planks receive this art. */
export function isCanopyPlankCell(
  code: string,
  col: number,
  row: number,
): boolean {
  if (code !== '3-3') return false
  if (
    CANOPY_TREEHOUSES.some((house) =>
      [house.landing, house.branch, house.top].some(
        (deck) => row === deck.row && col >= deck.from && col <= deck.to,
      ),
    )
  )
    return true
  return (
    row === LANTERN_BRIDGE.row &&
    col >= LANTERN_BRIDGE.from &&
    col <= LANTERN_BRIDGE.to &&
    !LANTERN_BRIDGE.breaks.some((gap) => col >= gap.from && col <= gap.to)
  )
}

// Kelpglass Shallows (2-2) painted cues from the Conductor KELPGLASS-SHALLOWS
// ledger. Runtime destinations only: each keeps its code-drawn fallback until
// a reviewed keeper is delivered to the exact URL.
export const KELPGLASS_ART = {
  /** Seamless glass-kelp texture filling every kelp stalk cell. */
  kelp: `${ROOT}/tiles/kelpglass-glass-kelp.webp`,
  /** Weathered hull planks for the sunken wreck's deck, sides and bulkheads. */
  wreckPlanks: `${ROOT}/tiles/kelpglass-wreck-planks.webp`,
  /** The dry air-bell pocket's interior, painted behind gameplay. */
  airBell: `${ROOT}/props/kelpglass-air-bell.webp`,
} as const

export const MOONPOOL_ART = {
  masonry: `${ROOT}/tiles/moonpool-lock-masonry.webp`,
  wheel: `${ROOT}/props/moonpool-lock-wheel.webp`,
} as const

export const BONEYARD_ART = {
  hull: `${ROOT}/tiles/boneyard-hull-planks.webp`,
  nest: `${ROOT}/tiles/boneyard-nest-wicker.webp`,
  ghostHull: `${ROOT}/tiles/boneyard-ghost-hull.webp`,
} as const

export const DRYDOCK_ART = {
  hull: `${ROOT}/tiles/drydock-hull-timbers.webp`,
  roll: `${ROOT}/props/drydock-hull-roll-interior.webp`,
} as const

export function isDrydockHullCell(code: string, col: number, row: number) {
  return (
    code === '2-4' &&
    [DRYDOCK_KEEL, DRYDOCK_ROLL].some(
      (room) =>
        col >= room.left &&
        col <= room.right &&
        row >= room.roof &&
        row <= room.bottom,
    )
  )
}

export function drydockRollInterior() {
  return {
    x: (DRYDOCK_ROLL.left + 1) * TILE,
    y: (DRYDOCK_ROLL.roof + 1) * TILE,
    w: (DRYDOCK_ROLL.right - DRYDOCK_ROLL.left - 1) * TILE,
    h: (DRYDOCK_ROLL.bottom - DRYDOCK_ROLL.roof - 1) * TILE,
  }
}

export function isBoneyardHullCell(code: string, col: number, row: number) {
  return (
    code === '2-2' &&
    row >= 1 &&
    row <= 11 &&
    ((col >= 21 && col <= 43) || (col >= 50 && col <= 95))
  )
}

/** True on the Kelpglass course for a block cell of the sunken wreck. */
export function isKelpWreckCell(code: string, col: number, row: number) {
  return (
    code === KELPGLASS_SHALLOWS.code &&
    col >= KELP_WRECK.left &&
    col <= KELP_WRECK.right &&
    row >= KELP_WRECK.deck &&
    row <= 20
  )
}

/** The air bell's dry pocket in stage pixels: inside its walls, roof and floor. */
export function kelpBellInterior() {
  return {
    x: (KELP_BELL.left + 1) * TILE,
    y: (KELP_BELL.roof + 1) * TILE,
    w: (KELP_BELL.right - KELP_BELL.left - 1) * TILE,
    h: (KELP_BELL.floor - KELP_BELL.roof - 1) * TILE,
  }
}

export function gen2VistaArt(code: string): string | null {
  return Object.hasOwn(GEN2_VISTA_STAGES, code)
    ? GEN2_VISTA_STAGES[code]!
    : null
}

/** Blend the distant cloud plate into the top of the opaque stage backdrop.
 * The foreground remains untouched; the sky pans at one third of stage speed.
 */
export function drawBluebellFarSky(
  g: CanvasRenderingContext2D,
  sky: HTMLImageElement | null,
  pan: number,
  width: number,
  height: number,
) {
  if (!sky || !sky.naturalWidth || !sky.naturalHeight) return
  const scale =
    Math.max(width / sky.naturalWidth, height / sky.naturalHeight) * 1.18
  const imageWidth = sky.naturalWidth * scale
  const sourceX = (Math.max(0, Math.min(1, pan)) * (imageWidth - width)) / 3
  const opaque = Math.floor(height * 0.2)
  const bottom = Math.floor(height * 0.48)
  const strips = 12
  g.save()
  const alpha = g.globalAlpha
  for (let i = 0; i <= strips; i++) {
    const top =
      i === 0 ? 0 : opaque + Math.floor(((bottom - opaque) * (i - 1)) / strips)
    const end =
      i === 0 ? opaque : opaque + Math.floor(((bottom - opaque) * i) / strips)
    if (end <= top) continue
    g.globalAlpha = alpha * (i === 0 ? 1 : 1 - (i - 0.5) / strips)
    g.drawImage(
      sky,
      sourceX / scale,
      top / scale,
      width / scale,
      (end - top) / scale,
      0,
      top,
      width,
      end - top,
    )
  }
  g.restore()
}

export function plumberStageSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function plumberStageArt(code: string): string | null {
  const chapel =
    code === '3-c' || code === '4-c' || code === '6-c'
      ? chapelCourse(code)
      : undefined
  if (chapel) return PLUMBER_ART.stage(code, plumberStageSlug(chapel.name))
  for (const world of PLUMBER_WORLDS)
    for (const stage of world.stages)
      if (stage.code === code)
        return PLUMBER_ART.stage(code, plumberStageSlug(stage.name))
  return null
}

let activeHeroine: Heroine = createHeroine(DEFAULT_HEROINE_SEED)

/** The heroine the next run draws; the page passes the kept one in. */
export function setPlumberHeroine(heroine: Heroine): void {
  activeHeroine = heroine
}

export function plumberHeroine(): Heroine {
  return activeHeroine
}

export type KeyedSprite = {
  canvas: HTMLCanvasElement
  width: number
  height: number
}

const keyed = new Map<string, KeyedSprite | null>()

/**
 * Remove the flat background a sprite was painted on: flood-fill from every
 * border pixel through pixels close to the border colour, fade the fringe,
 * then crop to what is left. Interior whites (eyes, highlights) survive
 * because they are not connected to the border. A positive `pocketArea` also
 * clears enclosed backdrop of at least that many pixels, for art whose
 * backdrop shows through a closed gap such as wheel spokes.
 */
export function keyOutBackground(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance = 46,
  pocketArea = 0,
): { left: number; top: number; right: number; bottom: number } | null {
  const at = (i: number) => i * 4
  const corners = [0, width - 1, (height - 1) * width, height * width - 1]
  let r = 0
  let g = 0
  let b = 0
  for (const c of corners) {
    r += data[at(c)]!
    g += data[at(c) + 1]!
    b += data[at(c) + 2]!
  }
  r /= 4
  g /= 4
  b /= 4
  const distance = (i: number) =>
    Math.max(
      Math.abs(data[at(i)]! - r),
      Math.abs(data[at(i) + 1]! - g),
      Math.abs(data[at(i) + 2]! - b),
    )
  const seen = new Uint8Array(width * height)
  const stack: number[] = []
  const push = (i: number) => {
    if (seen[i]) return
    seen[i] = 1
    if (distance(i) <= tolerance) stack.push(i)
  }
  for (let x = 0; x < width; x++) {
    push(x)
    push((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    push(y * width)
    push(y * width + width - 1)
  }
  while (stack.length) {
    const i = stack.pop()!
    data[at(i) + 3] = 0
    const x = i % width
    const y = (i - x) / width
    if (x > 0) push(i - 1)
    if (x < width - 1) push(i + 1)
    if (y > 0) push(i - width)
    if (y < height - 1) push(i + width)
  }
  if (pocketArea > 0) {
    const join = (i: number) => {
      if (seen[i] || distance(i) > tolerance) return
      seen[i] = 1
      stack.push(i)
    }
    for (let start = 0; start < width * height; start++) {
      join(start)
      const pocket: number[] = []
      while (stack.length) {
        const i = stack.pop()!
        pocket.push(i)
        const x = i % width
        const y = (i - x) / width
        if (x > 0) join(i - 1)
        if (x < width - 1) join(i + 1)
        if (y > 0) join(i - width)
        if (y < height - 1) join(i + width)
      }
      if (pocket.length >= pocketArea)
        for (const i of pocket) data[at(i) + 3] = 0
    }
  }
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      if (data[at(i) + 3] === 0) continue
      const near = distance(i)
      if (near < tolerance * 2) {
        const edge =
          (x > 0 && data[at(i - 1) + 3] === 0) ||
          (x < width - 1 && data[at(i + 1) + 3] === 0) ||
          (y > 0 && data[at(i - width) + 3] === 0) ||
          (y < height - 1 && data[at(i + width) + 3] === 0)
        if (edge)
          data[at(i) + 3] = Math.round(
            255 * Math.min(1, (near - tolerance) / tolerance + 0.35),
          )
      }
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  return right < 0 ? null : { left, top, right, bottom }
}

// Foreman Flange rides a spoked wheel, so backdrop is sealed between the
// spokes; the rest of the roster's backdrop touches the border everywhere.
// The standing mirror's scrollwork seals small backdrop pockets too.
const SEALED_BACKDROP_AREA = new Map<string, number>([
  // The gilt frame's opening, the jug's handle, the portcullis grid and the
  // Ewer's handle loop enclose keyed pockets.
  [CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryDoorFrame.path, 12],
  [CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryPlinth.path, 12],
  [SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionGatehouse.path, 12],
  [SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerBow.path, 12],
  // The gap between the two Ballast Boots.
  [POWER_UP_DELIVERY_CANDIDATES.powerBallast.path, 1],
  // The heart gate's round opening and the wheels' spokes.
  [VALVEHEART_DELIVERY_CANDIDATES.valveheartGateFrame.path, 12],
  [VALVEHEART_DELIVERY_CANDIDATES.valveheartGateDoor.path, 12],
  [VALVEHEART_DELIVERY_CANDIDATES.valveheartValve.path, 1],
  [SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerIdle.path, 12],
  [ORCHARD_UPDRAFT_DELIVERY_CANDIDATES.orchardUpdraftBypassValve.path, 12],
  [CLOUDWELL_DELIVERY_CANDIDATES.cloudwellDraughtVent.path, 12],
  [PRISM_RAIN_DELIVERY_CANDIDATES.prismRainBypassValve.path, 12],
  [LANTERN_COMET_DELIVERY_CANDIDATES.lanternCometComet.path, 12],
  // The porthole's open centre and the valve wheel's spokes enclose keyed
  // pockets.
  [SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonWindow.path, 12],
  [SKY_SIPHON_DELIVERY_CANDIDATES.skySiphonHalfwayValve.path, 12],
  ...Object.values(FOREMAN_DELIVERY_CANDIDATES).map(
    (keeper) => [keeper.path, 12] as const,
  ),
  [MIRROR_HALL_DELIVERY_CANDIDATES.mirrorStandingFrame.path, 12],
  // The exhibit frame's open centre is sealed backdrop.
  [PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesExhibitFrame.path, 12],
  // The tower's balcony rail and the sail's lattice enclose keyed gaps only
  // a few keyed pixels each.
  [WINDMILL_DELIVERY_CANDIDATES.windmillTower.path, 1],
  [WINDMILL_DELIVERY_CANDIDATES.windmillSail.path, 1],
  // The car's hanger arm and the booth's windows enclose keyed pockets.
  [ROPEWAY_DELIVERY_CANDIDATES.ropewayCableCar.path, 12],
  [ROPEWAY_DELIVERY_CANDIDATES.ropewayCableStation.path, 12],
  // The Weathercock's compass letters and tail feathers, the gondola's
  // basket bars and the blade's sail frame enclose keyed pockets.
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWeathercock.path, 1],
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepGondola.path, 1],
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWindmillBlade.path, 1],
  // The storm girder's lattice diamonds are keyed backdrop it encloses.
  [ROD_RUN_DELIVERY_CANDIDATES.rodRunStormGirder.path, 1],
  // The prism's ring cap encloses a keyed pocket.
  [SILICA_DELIVERY_CANDIDATES.silicaPrism.path, 1],
  // The haunt's handle loop encloses a keyed pocket.
  [HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsChippedHaunt.path, 12],
  [RIGGING_DELIVERY_CANDIDATES.riggingTrapezeBar.path, 12],
  // The open window's pane is keyed backdrop sealed inside its frame.
  [INN_DELIVERY_CANDIDATES.becalmedInnOpenWindow.path, 12],
  // The chair's ladder back and the vane's curled tail seal keyed gaps too.
  [INN_DELIVERY_CANDIDATES.becalmedInnFlyingFurniture.path, 12],
  [INN_DELIVERY_CANDIDATES.becalmedInnWeathervane.path, 1],
  // The mast's lattice and crow's nest railing enclose small keyed pockets;
  // the gauge's handwheel spokes too.
  [THUNDER_DELIVERY_CANDIDATES.thunderStormMast.path, 1],
  [THUNDER_DELIVERY_CANDIDATES.thunderStormGauge.path, 1],
  // The parcel's bow loops and the hook's chain link and curve enclose pockets.
  [AIRSHIP_DELIVERY_CANDIDATES.airshipGearParcel.path, 12],
  [AIRSHIP_DELIVERY_CANDIDATES.airshipCraneHook.path, 12],
  // The Tent Collapse sheet's grommets are a few keyed pixels each.
  [RIGGING_DELIVERY_CANDIDATES.riggingCollapseCanvas.path, 1],
  // The organ's pipe rack and the piston's gear enclose small keyed pockets.
  [CALLIOPE_DELIVERY_CANDIDATES.calliopeOrganFront.path, 12],
  [CALLIOPE_DELIVERY_CANDIDATES.calliopeBeatPiston.path, 12],
  // The gondola and clock face seal no keyed pocket: the canopy and pole
  // leave the gap to the cup open at the right.
])

/** Enclosed backdrop of at least this many keyed pixels is cleared; 0 = none. */
export function plumberSpritePocketArea(src: string): number {
  return SEALED_BACKDROP_AREA.get(src) ?? 0
}

// The inn's window, vane and furniture and the windmill tower, sail and
// cloud island carry a wide purple halo round their outlines, so they key a
// little further from the backdrop colour.
const KEY_TOLERANCE = new Map<string, number>([
  // The World 8 gallery, bastion and sky orchard props carry a soft key
  // fringe; 80 clears it without touching their gilt, glaze or fruit.
  ...[
    CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryDoorFrame,
    CURATORS_GALLERY_DELIVERY_CANDIDATES.curatorsGalleryPlinth,
    SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionGatehouse,
    SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerBow,
    SPILLWAY_EWER_DELIVERY_CANDIDATES.spillwayBastionEwerIdle,
    ...Object.values(ORCHARD_UPDRAFT_DELIVERY_CANDIDATES).slice(1),
    ...Object.values(CLOUDWELL_DELIVERY_CANDIDATES).slice(1),
    ...Object.values(PRISM_RAIN_DELIVERY_CANDIDATES).slice(1),
    ...Object.values(LANTERN_COMET_DELIVERY_CANDIDATES).slice(1),
    HEADWATER_DELIVERY_CANDIDATES.headwaterSpring,
    HEADWATER_DELIVERY_CANDIDATES.headwaterIslet,
    VALVEHEART_DELIVERY_CANDIDATES.valveheartGateFrame,
    VALVEHEART_DELIVERY_CANDIDATES.valveheartGateDoor,
    VALVEHEART_DELIVERY_CANDIDATES.valveheartValve,
  ].map((keeper) => [keeper.path, 80] as const),
  // The curtain's foam spray is blended into the key colour; 160 clears the
  // purple haze and keeps the pale water.
  [SPILLWAY_BASTION_DELIVERY_CANDIDATES.spillwayBastionCurtain.path, 160],
  [INN_DELIVERY_CANDIDATES.becalmedInnOpenWindow.path, 110],
  [INN_DELIVERY_CANDIDATES.becalmedInnWeathervane.path, 110],
  [INN_DELIVERY_CANDIDATES.becalmedInnFlyingFurniture.path, 110],
  // The storm mast's thin lattice holds a wide purple fringe; the gauge a
  // lighter one.
  [THUNDER_DELIVERY_CANDIDATES.thunderStormMast.path, 140],
  [THUNDER_DELIVERY_CANDIDATES.thunderStormGauge.path, 80],
  [WINDMILL_DELIVERY_CANDIDATES.windmillTower.path, 100],
  // The quartz arch's studded crystals hold a wide magenta fringe; the
  // prism a lighter one.
  [SILICA_DELIVERY_CANDIDATES.silicaQuartzArch.path, 110],
  [SILICA_DELIVERY_CANDIDATES.silicaPrism.path, 80],
  // The glowpipes' brass caps and the glowstone's facets hold a magenta
  // fringe round their outlines.
  [GLOWPIPE_DELIVERY_CANDIDATES.glowpipeGlowpipe.path, 110],
  [GLOWPIPE_DELIVERY_CANDIDATES.glowpipeDeadGlowpipe.path, 110],
  [GLOWPIPE_DELIVERY_CANDIDATES.glowpipeGlowstone.path, 110],
  // The noise gate's rivets and the pedestal's base hold a magenta fringe.
  [QUARTZ_KEEP_ART.warden, 110],
  [QUARTZ_KEEP_ART.ledge, 110],
  [QUARTZ_KEEP_ART.bell, 110],
  [ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceNoiseGate.path, 110],
  [ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceHushGate.path, 110],
  [ECHO_SLUICE_DELIVERY_CANDIDATES.echoSluiceControl.path, 110],
  // The humming door's frame holds a magenta fringe; the haunt keys
  // tighter so her pink wisp stays.
  [HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsHummingDoor.path, 110],
  [HALL_OF_HUMS_DELIVERY_CANDIDATES.hallOfHumsChippedHaunt.path, 80],
  // The rod's tip glow leaves a pink halo round its cone and insulators; the
  // transformer's outline and the girder's lattice diamonds a purple fringe.
  [ROD_RUN_DELIVERY_CANDIDATES.rodRunLightningRod.path, 110],
  [ROD_RUN_DELIVERY_CANDIDATES.rodRunTransformer.path, 120],
  [ROD_RUN_DELIVERY_CANDIDATES.rodRunStormGirder.path, 120],
  // Gondola Keep's props carry a purple fringe round their outlines, widest
  // between the Weathercock's tail feathers (the lavender basket keys tighter).
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWeathercock.path, 130],
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepGondola.path, 80],
  [GONDOLA_DELIVERY_CANDIDATES.gondolaKeepWindmillBlade.path, 100],
  [WINDMILL_DELIVERY_CANDIDATES.windmillSail.path, 100],
  [WINDMILL_DELIVERY_CANDIDATES.cloudIsland.path, 80],
  // The gondola and clock face carry a soft magenta fringe; past 80 the
  // canopy's plum stripes start to key out.
  [CLOCKTOP_DELIVERY_CANDIDATES.clocktopGondola.path, 80],
  [CLOCKTOP_DELIVERY_CANDIDATES.clocktopClockFace.path, 80],
  // The power booth's brass trim and the exhibit frame's gilt hold a
  // magenta fringe round their outlines.
  [PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesPowerBooth.path, 110],
  [PUMP_ARCHIVES_DELIVERY_CANDIDATES.pumpArchivesExhibitFrame.path, 110],
])

/** How far from the backdrop colour a sprite's background is keyed. */
export function plumberSpriteKeyTolerance(src: string): number {
  return KEY_TOLERANCE.get(src) ?? 46
}

/** A delivered sprite with its background keyed out, once loaded; else null. */
export function keyedSprite(src: string): KeyedSprite | null {
  const cached = keyed.get(src)
  if (cached !== undefined) return cached
  const img = loadedImage(src)
  if (!img || typeof document === 'undefined') return null
  const scale = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * scale))
  const h = Math.max(1, Math.round(img.naturalHeight * scale))
  const work = document.createElement('canvas')
  work.width = w
  work.height = h
  const wg = work.getContext('2d', { willReadFrequently: true })
  if (!wg) {
    keyed.set(src, null)
    return null
  }
  wg.drawImage(img, 0, 0, w, h)
  const pixels = wg.getImageData(0, 0, w, h)
  const box = keyOutBackground(
    pixels.data,
    w,
    h,
    plumberSpriteKeyTolerance(src),
    plumberSpritePocketArea(src),
  )
  if (!box) {
    keyed.set(src, null)
    return null
  }
  wg.putImageData(pixels, 0, 0)
  const out = document.createElement('canvas')
  out.width = box.right - box.left + 1
  out.height = box.bottom - box.top + 1
  out.getContext('2d')?.drawImage(work, -box.left, -box.top)
  const sprite = { canvas: out, width: out.width, height: out.height }
  keyed.set(src, sprite)
  return sprite
}

/**
 * Draw a keyed sprite standing on (x, y): scaled to `height`, centred on x,
 * optionally mirrored. Returns false when the art has not arrived, so the
 * caller draws its fallback.
 */
export function drawSprite(
  g: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  height: number,
  options: { flipX?: boolean; squash?: number; alpha?: number } = {},
): boolean {
  const sprite = keyedSprite(src)
  if (!sprite) return false
  const squash = options.squash ?? 1
  const h = height * squash
  const w = (sprite.width / sprite.height) * height * (2 - squash)
  g.save()
  if (options.alpha !== undefined) g.globalAlpha *= options.alpha
  g.translate(x, y)
  if (options.flipX) g.scale(-1, 1)
  g.drawImage(sprite.canvas, -w / 2, -h, w, h)
  g.restore()
  return true
}

const patterns = new WeakMap<
  CanvasRenderingContext2D,
  Map<string, CanvasPattern | null>
>()

/** A repeating fill from a delivered tile texture, `size` logical px square. */
export function tilePattern(
  g: CanvasRenderingContext2D,
  src: string,
  size: number,
): CanvasPattern | null {
  let byCtx = patterns.get(g)
  if (!byCtx) {
    byCtx = new Map()
    patterns.set(g, byCtx)
  }
  const cached = byCtx.get(src)
  if (cached !== undefined) return cached
  const img = loadedImage(src)
  if (!img || typeof document === 'undefined') return null
  const transform =
    typeof g.getTransform === 'function' ? g.getTransform() : null
  const density = Math.max(
    1,
    Math.min(4, Math.round(Math.abs(transform?.a ?? 1))),
  )
  const tile = document.createElement('canvas')
  tile.width = tile.height = Math.max(1, Math.round(size * density))
  tile.getContext('2d')?.drawImage(img, 0, 0, tile.width, tile.height)
  const pattern = g.createPattern(tile, 'repeat')
  if (
    pattern &&
    typeof pattern.setTransform === 'function' &&
    typeof DOMMatrix !== 'undefined'
  )
    pattern.setTransform(new DOMMatrix().scale(1 / density))
  byCtx.set(src, pattern)
  return pattern
}

/** The delivered stage plate once loaded, else null. */
export function stagePlate(src: string): HTMLImageElement | null {
  return loadedImage(src)
}

const videos = new Map<string, HTMLVideoElement | null>()
let activeVideo: string | null = null

/**
 * A muted, looping video (a painted map's motion loop) once it has a frame to
 * draw, else null. Canvas draws only the first frame of an animated WebP, so
 * motion loops ship as `<base>.webm` (VP9) and `<base>.mp4` (H.264) and play
 * through a detached video element, in whichever format the browser can play.
 */
export function loopingVideo(base: string): HTMLVideoElement | null {
  if (typeof document === 'undefined') return null
  if (activeVideo !== base) {
    if (activeVideo) videos.get(activeVideo)?.pause()
    activeVideo = base
  }
  if (!videos.has(base)) {
    const video = document.createElement('video')
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    video.addEventListener('error', () => videos.set(base, null))
    video.src = video.canPlayType('video/webm; codecs="vp9"')
      ? `${base}.webm`
      : `${base}.mp4`
    video.play().catch(() => {})
    videos.set(base, video)
  }
  const video = videos.get(base)
  if (!video) return null
  if (video.paused) video.play().catch(() => {})
  return video.readyState >= 2 ? video : null
}

/** Pauses whichever loop is playing (calm motion draws stills instead). */
export function pauseLoopingVideo() {
  if (activeVideo) videos.get(activeVideo)?.pause()
  activeVideo = null
}
