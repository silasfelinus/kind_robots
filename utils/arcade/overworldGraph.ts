export type MapDirection = 'up' | 'down' | 'left' | 'right'
export type NodeKind =
  | 'start'
  | 'level'
  | 'fortress'
  | 'house'
  | 'bonus'
  | 'shop'
  | 'chapel'
  | 'castle'
  | 'special'
export type StageExit = 'normal' | 'secret'

export type MapNode = {
  id: string
  kind: NodeKind
  world: number
  name: string
  x: number
  y: number
  /** The Gen-1 stage this node plays today (none: not built yet). */
  stage?: string
  /** The design gives this node a secret exit. */
  secretExit?: boolean
}

export type MapPath = {
  from: string
  to: string
  /** What opens it: clearing `node` by `exit`. Null paths are always open. */
  unlock: { node: string; exit: StageExit } | null
  requires?: readonly { node: string; exit: StageExit }[]
  /** Leaves this world's map for `to` on another one, heading `dir`. */
  warp?: MapDirection
  /** Explicit direction at the far endpoint when two warps would overlap. */
  reverseWarp?: MapDirection
}

export type WorldMap = {
  world: number
  name: string
  /** The Upstream Sky: reached only through secret exits. */
  special: boolean
  /** The painted map plate, or none (drawn in code). The Upstream Sky uses its
   * curated level-type keeper; the code-drawn land shows until it loads. */
  plate: string | null
  /** The plate's motion loop (`<clip>.webm` / `<clip>.mp4`), once one has shipped. */
  clip: string | null
  nodes: MapNode[]
  paths: MapPath[]
}

export type MapProgress = {
  /** Node ids cleared by their normal exit. */
  done: readonly string[]
  /** Node ids cleared by a secret exit. */
  secrets?: readonly string[]
  /** Course codes whose Golden Gear has been found. */
  gears?: readonly string[]
}

/** Shared graph traversal. Games supply their own authored nodes and build status. */
export function createOverworldGraph(
  maps: readonly WorldMap[],
  root: string,
  built: (node: MapNode | undefined) => boolean,
) {
  const NODES = new Map(
    maps.flatMap((map) => map.nodes).map((node) => [node.id, node] as const),
  )
  const ALL_PATHS = maps.flatMap((map) => map.paths)

  function cleared(id: string, exit: StageExit, progress: MapProgress) {
    return (
      exit === 'secret' ? (progress.secrets ?? []) : progress.done
    ).includes(id)
  }

  /**
   * Every path the player can walk. A path opens when its node is cleared by the named
   * exit; a normal path out of a node that is not built yet opens as soon as
   * the player can reach that node, so unbuilt nodes never block the road.
   */
  function openPaths(progress: MapProgress): MapPath[] {
    const open = new Set<MapPath>()
    // Anywhere the player has cleared, the player has stood (an old save may skip ahead).
    const reached = new Set<string>([
      root,
      ...progress.done,
      ...(progress.secrets ?? []),
    ])
    const unlocked = (path: MapPath) => {
      if (path.requires?.some((r) => !cleared(r.node, r.exit, progress)))
        return false
      const u = path.unlock
      if (!u || cleared(u.node, u.exit, progress)) return true
      return (
        u.exit === 'normal' && !built(NODES.get(u.node)) && reached.has(u.node)
      )
    }
    // A path opens once its condition holds and the player can stand at one end of it.
    for (let grew = true; grew;) {
      grew = false
      for (const path of ALL_PATHS) {
        if (open.has(path)) continue
        if (!reached.has(path.from) && !reached.has(path.to)) continue
        if (!unlocked(path)) continue
        open.add(path)
        reached.add(path.from)
        reached.add(path.to)
        grew = true
      }
    }
    return ALL_PATHS.filter((p) => open.has(p))
  }

  function pathOpen(path: MapPath, progress: MapProgress): boolean {
    return openPaths(progress).includes(path)
  }

  /** Paths that `after` opens and `before` did not: the ones to draw being revealed. */
  function newlyOpened(before: MapProgress, after: MapProgress): MapPath[] {
    const was = new Set(openPaths(before))
    return openPaths(after).filter((p) => !was.has(p))
  }

  /** A node is reachable when it is the first trailhead or an open path touches it. */
  function nodeReachable(id: string, progress: MapProgress): boolean {
    if (id === root) return NODES.has(id)
    return openPaths(progress).some((p) => p.to === id || p.from === id)
  }

  const VECTORS: Record<MapDirection, [number, number]> = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  }
  const OPPOSITE: Record<MapDirection, MapDirection> = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  }

  /** The edge a warp leaves this end of the path by. */
  function warpHeading(path: MapPath, from: string): MapDirection | null {
    if (!path.warp) return null
    return path.from === from
      ? path.warp
      : (path.reverseWarp ?? OPPOSITE[path.warp])
  }

  type MapStep = { to: MapNode; path: MapPath }
  const DIRECTIONS = Object.keys(VECTORS) as MapDirection[]

  /**
   * Where each press takes the player from `from`: along the open path whose
   * heading best matches it (within 60 degrees), either way along it. A road
   * that wins no press that way takes the nearest press that is free or whose
   * own road another press still walks, so no open road is ever cut off.
   */
  function stepsFrom(
    from: string,
    progress: MapProgress,
  ): Partial<Record<MapDirection, MapStep>> {
    const here = NODES.get(from)
    if (!here) return {}
    const roads = openPaths(progress).flatMap((path) => {
      const forward = path.from === from
      const to =
        forward || path.to === from
          ? NODES.get(forward ? path.to : path.from)
          : undefined
      if (!to) return []
      const heading = warpHeading(path, from)
      const [dx, dy] = heading
        ? VECTORS[heading]
        : [to.x - here.x, to.y - here.y]
      const length = Math.hypot(dx, dy) || 1
      const score = (dir: MapDirection) =>
        (dx * VECTORS[dir][0] + dy * VECTORS[dir][1]) / length
      return [{ step: { to, path }, score }]
    })
    type Road = (typeof roads)[number]
    const best = new Map<MapDirection, Road>()
    for (const dir of DIRECTIONS)
      for (const road of roads) {
        const held = best.get(dir)
        if (
          road.score(dir) >= 0.5 &&
          (!held || road.score(dir) > held.score(dir))
        )
          best.set(dir, road)
      }
    const presses = (road: Road) =>
      DIRECTIONS.filter((dir) => best.get(dir) === road).length
    for (const road of roads) {
      if (presses(road)) continue
      const spare = DIRECTIONS.filter((dir) => {
        const held = best.get(dir)
        return road.score(dir) > 0 && (!held || presses(held) > 1)
      }).sort((a, b) => road.score(b) - road.score(a))[0]
      if (spare) best.set(spare, road)
    }
    return Object.fromEntries(
      [...best].map(([dir, road]) => [dir, road.step] as const),
    )
  }

  function stepFrom(
    from: string,
    dir: MapDirection,
    progress: MapProgress,
  ): MapStep | null {
    return stepsFrom(from, progress)[dir] ?? null
  }

  return {
    openPaths,
    pathOpen,
    newlyOpened,
    nodeReachable,
    stepFrom,
    warpHeading,
  }
}
