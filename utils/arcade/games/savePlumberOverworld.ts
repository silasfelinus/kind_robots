/**
 * Save the Plumber's world maps (conductor save-the-plumber t-002, t-011,
 * t-024; projects/kr-arcade/GEN2-STANDARD.md section 1). Each world is a
 * walkable map in the Super Mario World manner: nodes for courses, fortresses,
 * Hush Houses, cottages, shops and Valve Chapels, joined by paths that open
 * when the node behind them is cleared by the exit they name; cleared nodes
 * stay open for revisits, castles lead on to the next world, and secret exits
 * open side paths and the Upstream Sky.
 *
 * The graph is conductor projects/save-the-plumber/gen2Worlds.json (the
 * GEN2-WORLDS.md design), copied here as savePlumberGen2Worlds.json. A node
 * with a `stage` plays that Gen-1 stage today; a node without one is not built
 * yet: it shows on the map as coming soon and never blocks the road (a normal
 * path out of it opens as soon as she can walk to it), so the campaign stays
 * finishable while t-020/t-021 build the new courses.
 *
 * Pure data and rules; the cabinet (savePlumberPreview.ts) walks and draws it.
 * Coordinates are in the cabinet's 480 x 270 screen, placed on the clearings
 * of each world's painted map plate (conductor art/GEN2-ROUND-1.yaml, Krea 2).
 */
import GEN2 from './savePlumberGen2Worlds.json'
import {
  BEEKEEPERS_COTTAGE_NODE_ID,
  CAMPAIGN,
  KITEMAKERS_LOFT_NODE_ID,
  DRIP_PARLOUR,
  HALL_OF_HUMS,
  LIGHTHOUSE_HUSH,
  GEAR_COURSE_CODES,
  nodeOfCourse,
  optionalCourse,
  optionalCourseAtNode,
  TINKERS_COTTAGE_NODE_ID,
} from './savePlumberLevels'
import { MAP_CLIP_WORLDS } from './savePlumberMapClips'
import { ORCHARD_UPDRAFT } from './savePlumberOrchardUpdraft'
import { PRISM_RAIN } from './savePlumberPrismRain'
import { CURATORS_GALLERY_NODE_ID } from './savePlumberCuratorsGallery'
import { PROSPECTORS_CABIN_NODE } from './savePlumberChimes'
import { UPSTREAM_SKY_DELIVERY_ART } from './savePlumberArtDelivery'

import {
  createOverworldGraph,
  type MapDirection,
  type MapNode,
  type MapProgress,
  type NodeKind,
  type WorldMap,
} from '../overworldGraph'

export type {
  MapDirection,
  MapNode,
  MapPath,
  MapProgress,
  NodeKind,
  StageExit,
  WorldMap,
} from '../overworldGraph'

type RawWorld = {
  world: number
  name: string
  special?: boolean
  nodes: {
    id: string
    kind: string
    name: string
    stage: string | null
    secretExit?: boolean
  }[]
  paths: {
    from: string
    to: string
    unlock: { node: string; exit: string } | null
    warp?: string
  }[]
}

/** Each node on its world's painted clearing (480 x 270). */
const LAYOUT: Record<string, [number, number]> = {
  // World 1: Bluebell Pipeworks
  'w1-start': [60, 215],
  '1-1': [125, 130],
  '1-2': [185, 165],
  '1-h': [240, 130],
  '1-b': [345, 172],
  '1-3': [215, 88],
  '1-c': [105, 55],
  '1-f': [300, 100],
  '1-4': [400, 140],
  '1-castle': [345, 70],
  // World 2: Tideglass Marina
  'w2-start': [130, 215],
  '2-1': [205, 185],
  '2-2': [245, 150],
  '2-s': [250, 98],
  '2-3': [190, 115],
  '2-h': [290, 112],
  '2-4': [330, 190],
  '2-f': [355, 118],
  '2-castle': [385, 62],
  // World 3: Lantern Orchard
  'w3-start': [80, 222],
  '3-1': [110, 160],
  '3-b': [135, 85],
  '3-2': [180, 205],
  '3-c': [440, 140],
  '3-h': [230, 165],
  '3-3': [280, 130],
  '3-f': [240, 85],
  '3-4': [320, 85],
  '3-castle': [345, 50],
  // World 4: Clockwork Fair
  'w4-start': [60, 215],
  '4-1': [110, 200],
  '4-2': [190, 160],
  '4-s': [290, 185],
  '4-3': [250, 215],
  '4-h': [270, 125],
  '4-c': [302, 94],
  '4-f': [330, 165],
  '4-4': [360, 100],
  '4-castle': [365, 48],
  // World 5: Cloudrail Commons
  'w5-start': [60, 215],
  '5-1': [110, 195],
  '5-2': [220, 205],
  '5-b': [233, 230],
  '5-h': [250, 160],
  '5-3': [195, 128],
  '5-f': [270, 105],
  '5-4': [330, 160],
  '5-castle': [370, 70],
  // World 6: Crystal Underworks
  'w6-start': [90, 210],
  '6-1': [155, 150],
  '6-b': [270, 135],
  '6-2': [190, 185],
  '6-c': [420, 140],
  '6-h': [215, 140],
  '6-3': [180, 100],
  '6-f': [250, 92],
  '6-4': [310, 78],
  '6-castle': [335, 45],
  // World 7: Night Market Rooftops
  'w7-start': [90, 222],
  '7-1': [100, 150],
  '7-2': [180, 190],
  '7-s': [165, 140],
  '7-3': [250, 155],
  '7-h': [170, 108],
  '7-f': [320, 195],
  '7-4': [300, 130],
  '7-castle': [355, 65],
  // World 8: Stardrain Citadel
  'w8-start': [80, 215],
  '8-1': [135, 155],
  '8-2': [165, 190],
  '8-h': [230, 128],
  '8-f': [180, 98],
  '8-3': [280, 175],
  '8-s': [320, 130],
  '8-castle': [300, 72],
  // Upstream Sky (painted level-type plate, no map clearings)
  'sky-1': [70, 200],
  'sky-2': [140, 140],
  'sky-3': [210, 190],
  'sky-4': [280, 130],
  'sky-5': [350, 180],
  'sky-6': [410, 100],
}

const KINDS: readonly NodeKind[] = [
  'start',
  'level',
  'fortress',
  'house',
  'bonus',
  'shop',
  'chapel',
  'castle',
  'special',
]
const DIRS: readonly MapDirection[] = ['up', 'down', 'left', 'right']
/**
 * Up from the Bazaar is the Teahouse road, so its drain-grate warp to sky-5
 * leaves downward; the sky-5 end keeps its heading.
 */
const BAZAAR_NODE_ID = '7-3'

function buildWorld(raw: RawWorld): WorldMap {
  const special = raw.special === true
  return {
    world: raw.world,
    name: raw.name,
    special,
    plate: special
      ? UPSTREAM_SKY_DELIVERY_ART.upstreamSky.path
      : `/save-the-plumber/maps/world-${raw.world}.webp`,
    clip: MAP_CLIP_WORLDS.includes(raw.world)
      ? `/save-the-plumber/maps/world-${raw.world}`
      : null,
    nodes: raw.nodes.map((n) => {
      const [x, y] = LAYOUT[n.id] ?? [240, 135]
      return {
        id: n.id,
        kind: KINDS.includes(n.kind as NodeKind)
          ? (n.kind as NodeKind)
          : 'level',
        world: raw.world,
        name: n.name,
        x,
        y,
        ...(n.stage ? { stage: n.stage } : {}),
        ...(n.secretExit ? { secretExit: true } : {}),
      }
    }),
    paths: raw.paths.map((p) => ({
      from: p.from,
      to: p.to,
      unlock: p.unlock
        ? {
            node: p.unlock.node,
            exit: p.unlock.exit === 'secret' ? 'secret' : 'normal',
          }
        : null,
      ...(p.warp && DIRS.includes(p.warp as MapDirection)
        ? { warp: p.warp as MapDirection }
        : {}),
      ...(p.warp === 'up' && (p.to === 'sky-2' || p.to === 'sky-4')
        ? { reverseWarp: 'up' as const }
        : {}),
      ...(p.from === BAZAAR_NODE_ID && p.to === 'sky-5'
        ? { warp: 'down' as const, reverseWarp: 'down' as const }
        : {}),
    })),
  }
}

export const OVERWORLD: WorldMap[] = (GEN2 as RawWorld[]).map(buildWorld)

/** The campaign's worlds (1-8); the Upstream Sky is `SKY_WORLD`. */
export const WORLD_COUNT = OVERWORLD.filter((w) => !w.special).length
export const SKY_WORLD = OVERWORLD.find((w) => w.special)?.world ?? 0

const NODES = new Map(
  OVERWORLD.flatMap((w) => w.nodes).map((n) => [n.id, n] as const),
)
const BY_STAGE = new Map(
  OVERWORLD.flatMap((w) => w.nodes)
    .filter((n) => n.stage)
    .map((n) => [n.stage!, n] as const),
)

/**
 * Nodes whose level has a playable secret exit today. The design gives many
 * nodes one (`secretExit`); each joins this list when t-020/t-021 build it,
 * so completion never counts an exit nobody can find.
 */
export const SECRET_EXITS_READY: ReadonlySet<string> = new Set([
  ...CAMPAIGN.filter((def) => def.secretExit).map(
    (def) => BY_STAGE.get(def.code)!.id,
  ),
  DRIP_PARLOUR.code,
  HALL_OF_HUMS.code,
  LIGHTHOUSE_HUSH.code,
  ORCHARD_UPDRAFT.code,
  PRISM_RAIN.code,
  CURATORS_GALLERY_NODE_ID,
])

export function mapNode(id: string | undefined): MapNode | undefined {
  return id ? NODES.get(id) : undefined
}

export function worldMap(world: number): WorldMap {
  return OVERWORLD.find((w) => w.world === world) ?? OVERWORLD[0]!
}

export const startId = (world: number) => `w${world}-start`

/** The node a Gen-1 stage is played from. */
export function stageNode(code: string): MapNode | undefined {
  const bound = nodeOfCourse(code)
  if (bound) return NODES.get(bound)
  return (
    BY_STAGE.get(code) ?? (optionalCourse(code) ? NODES.get(code) : undefined)
  )
}

/** A node she can play today. */
export function nodeBuilt(node: MapNode | undefined): boolean {
  return (
    !!node?.stage ||
    !!optionalCourseAtNode(node?.id) ||
    node?.id === TINKERS_COTTAGE_NODE_ID ||
    node?.id === BEEKEEPERS_COTTAGE_NODE_ID ||
    node?.id === KITEMAKERS_LOFT_NODE_ID ||
    node?.id === PROSPECTORS_CABIN_NODE ||
    node?.id === '2-s' ||
    node?.id === '4-s' ||
    node?.id === '7-s' ||
    node?.id === '8-s'
  )
}

export const {
  openPaths,
  pathOpen,
  newlyOpened,
  nodeReachable,
  stepFrom,
  warpHeading,
} = createOverworldGraph(OVERWORLD, startId(1), nodeBuilt)

export type WorldCompletion = {
  world: number
  stages: number
  stagesDone: number
  gears: number
  gearsFound: number
  secrets: number
  secretsFound: number
}

/** The course a node plays: the one built for it, or else its Gen-1 stage. */
export function nodeCourseCode(node: MapNode): string | undefined {
  return optionalCourseAtNode(node.id)?.code ?? node.stage
}

export function nodeGearCode(node: MapNode): string | undefined {
  const code = nodeCourseCode(node)
  return code && GEAR_COURSE_CODES.includes(code) ? code : undefined
}

/** A world's completion, counting only what can be played today. */
export function worldCompletion(
  world: number,
  progress: MapProgress,
): WorldCompletion {
  const built = worldMap(world).nodes.filter(
    (node) => nodeBuilt(node) && node.kind !== 'bonus' && node.kind !== 'shop',
  )
  const done = new Set([...progress.done, ...(progress.secrets ?? [])])
  const secrets = built.filter((n) => SECRET_EXITS_READY.has(n.id))
  const gears = built.flatMap((node) => {
    const code = nodeGearCode(node)
    return code ? [code] : []
  })
  return {
    world,
    stages: built.length,
    stagesDone: built.filter((n) => done.has(n.id)).length,
    gears: gears.length,
    gearsFound: gears.filter((code) => progress.gears?.includes(code)).length,
    secrets: secrets.length,
    secretsFound: secrets.filter((n) => progress.secrets?.includes(n.id))
      .length,
  }
}

/** Hidden valves (secret exits) turned across the whole kingdom. */
export function secretExitCount(progress: MapProgress) {
  let found = 0
  let total = 0
  for (const map of OVERWORLD) {
    const c = worldCompletion(map.world, progress)
    found += c.secretsFound
    total += c.secrets
  }
  return { found, total }
}

/** Whole-campaign completion, 0-100: courses cleared, Golden Gears and secret exits found. */
export function completionPercent(progress: MapProgress): number {
  let have = 0
  let total = 0
  for (const map of OVERWORLD) {
    const c = worldCompletion(map.world, progress)
    have += c.stagesDone + c.gearsFound + c.secretsFound
    total += c.stages + c.gears + c.secrets
  }
  return total ? Math.floor((100 * have) / total) : 0
}
