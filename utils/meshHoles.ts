export type HolePart = {
  points: Float64Array
  triangles: Uint32Array
  look: Uint32Array
  fillable: boolean
}

type Edge = { part: number; from: number; to: number; face: number }
type Point = [number, number, number]

const MAX_EDGES = 64
const MAX_SHARE_OF_MODEL = 0.08
const MIN_AGREEMENT = 0.3
const CLEARANCE = 0.9

export function patchHoles(parts: HolePart[]) {
  const patches: number[][] = parts.map(() => [])
  const places = weld(parts)
  const edges = new Map<string, Edge[]>()
  const name = (a: number, b: number) => (a < b ? `${a} ${b}` : `${b} ${a}`)
  parts.forEach(({ triangles }, part) => {
    for (let at = 0; at < triangles.length; at += 3)
      for (let side = 0; side < 3; side++) {
        const from = triangles[at + side]!
        const to = triangles[at + ((side + 1) % 3)]!
        const [a, b] = [places[part]![from]!, places[part]![to]!]
        if (a === b) continue
        const key = name(a, b)
        const known = edges.get(key)
        const edge = { part, from, to, face: at }
        if (known) known.push(edge)
        else edges.set(key, [edge])
      }
  })
  const leaving = new Map<number, Edge[]>()
  for (const [edge, ...others] of edges.values()) {
    if (others.length) continue
    const place = places[edge!.part]![edge!.from]!
    leaving.set(place, [...(leaving.get(place) ?? []), edge!])
  }

  const reach = span(parts) * MAX_SHARE_OF_MODEL
  const seen = new Set<Edge>()
  let filled = 0
  let left = 0
  for (const start of [...leaving.values()].flat()) {
    if (seen.has(start)) continue
    const loop: Edge[] = []
    let edge: Edge | undefined = start
    let simple = true
    while (edge && !seen.has(edge)) {
      seen.add(edge)
      loop.push(edge)
      const next: Edge[] = leaving.get(places[edge.part]![edge.to]!) ?? []
      if (next.length !== 1) simple = false
      edge = next.find((item) => !seen.has(item)) ?? next[0]
    }
    const patch =
      simple && edge === start
        ? patchLoop(parts, loop, reach, (a, b) =>
            edges.has(
              name(places[loop[0]!.part]![a]!, places[loop[0]!.part]![b]!),
            ),
          )
        : null
    if (patch) {
      patches[start.part]!.push(...patch)
      filled++
    } else left++
  }
  return { patches, filled, left }
}

function patchLoop(
  parts: HolePart[],
  loop: Edge[],
  reach: number,
  joined: (a: number, b: number) => boolean,
): number[] | null {
  const index = loop[0]!.part
  const part = parts[index]!
  if (
    !part.fillable ||
    loop.length < 3 ||
    loop.length > MAX_EDGES ||
    loop.some((edge) => edge.part !== index)
  )
    return null
  const unbroken = loop.every(
    (edge, at) =>
      part.look[edge.to] === part.look[loop[(at + 1) % loop.length]!.from],
  )
  if (!unbroken) return null
  const ring = loop.map(({ from }) => from).reverse()
  const points = ring.map((vertex) => pointOf(part, vertex))
  const center = scale(points.reduce(add), 1 / points.length)
  const width = 2 * Math.max(...points.map((point) => far(point, center)))
  if (!(width > 0) || width > reach) return null
  const facing = unit(
    points
      .map((point, at) => cross(point, points[(at + 1) % points.length]!))
      .reduce(add),
  )
  if (!facing || !agrees(part, loop, facing)) return null
  const inside = Math.min(
    ...points.map((point, at) =>
      distanceToSegment(center, point, points[(at + 1) % points.length]!),
    ),
  )
  if (occupied(parts, center, inside * CLEARANCE)) return null
  return clipEars(ring, points, facing, joined)
}

function agrees(part: HolePart, loop: Edge[], facing: Point) {
  const around = loop.map(({ face }) => {
    const [a, b, c] = [0, 1, 2].map((side) =>
      pointOf(part, part.triangles[face + side]!),
    )
    return unit(cross(minus(b!, a!), minus(c!, a!))) ?? ([0, 0, 0] as Point)
  })
  return dot(around.reduce(add), facing) / loop.length > MIN_AGREEMENT
}

function occupied(parts: HolePart[], center: Point, radius: number) {
  return parts.some((part) => {
    for (let at = 0; at < part.triangles.length; at += 3) {
      const [a, b, c] = [0, 1, 2].map((side) =>
        pointOf(part, part.triangles[at + side]!),
      )
      if (
        [0, 1, 2].every(
          (axis) =>
            Math.min(a![axis]!, b![axis]!, c![axis]!) <=
              center[axis]! + radius &&
            Math.max(a![axis]!, b![axis]!, c![axis]!) >= center[axis]! - radius,
        ) &&
        distanceToTriangle(center, a!, b!, c!) < radius
      )
        return true
    }
    return false
  })
}

function clipEars(
  ring: number[],
  points: Point[],
  facing: Point,
  joined: (a: number, b: number) => boolean,
): number[] | null {
  const open = ring.map((_, at) => at)
  const patch: number[] = []
  const turn = (a: number, b: number, c: number) =>
    dot(
      cross(minus(points[b]!, points[a]!), minus(points[c]!, points[b]!)),
      facing,
    )
  while (open.length > 3) {
    let best = -1
    let widest = 0
    open.forEach((middle, at) => {
      const before = open.at(at - 1)!
      const after = open[(at + 1) % open.length]!
      if (!(turn(before, middle, after) > 0)) return
      const clear = open.every(
        (other) =>
          other === before ||
          other === middle ||
          other === after ||
          turn(before, middle, other) <= 0 ||
          turn(middle, after, other) <= 0 ||
          turn(after, before, other) <= 0,
      )
      if (!clear || joined(ring[before]!, ring[after]!)) return
      const quality =
        turn(before, middle, after) / far(points[before]!, points[after]!) ** 2
      if (quality <= widest) return
      widest = quality
      best = at
    })
    if (best < 0) return null
    patch.push(
      ring[open.at(best - 1)!]!,
      ring[open[best]!]!,
      ring[open[(best + 1) % open.length]!]!,
    )
    open.splice(best, 1)
  }
  const [a, b, c] = open as [number, number, number]
  if (!(turn(a, b, c) > 0)) return null
  return [...patch, ring[a]!, ring[b]!, ring[c]!]
}

function weld(parts: HolePart[]): Uint32Array[] {
  const step = span(parts) * 1e-6 || 1
  const known = new Map<string, number>()
  return parts.map(({ points }) =>
    Uint32Array.from({ length: points.length / 3 }, (_, vertex) => {
      const key = [0, 1, 2]
        .map((axis) => Math.round(points[vertex * 3 + axis]! / step))
        .join()
      const place = known.get(key) ?? known.size
      known.set(key, place)
      return place
    }),
  )
}

function span(parts: HolePart[]) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (const { points } of parts)
    points.forEach((value, at) => {
      low[at % 3] = Math.min(low[at % 3]!, value)
      high[at % 3] = Math.max(high[at % 3]!, value)
    })
  return Math.hypot(...high.map((value, axis) => value - low[axis]!))
}

function pointOf({ points }: HolePart, vertex: number): Point {
  return [points[vertex * 3]!, points[vertex * 3 + 1]!, points[vertex * 3 + 2]!]
}

function add(a: Point, b: Point): Point {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

function minus(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function scale(a: Point, by: number): Point {
  return [a[0] * by, a[1] * by, a[2] * by]
}

function dot(a: Point, b: Point) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a: Point, b: Point): Point {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function far(a: Point, b: Point) {
  return Math.hypot(...minus(a, b))
}

function unit(a: Point): Point | null {
  const length = Math.hypot(...a)
  return length > 0 ? scale(a, 1 / length) : null
}

function distanceToSegment(point: Point, a: Point, b: Point) {
  const along = minus(b, a)
  const share = dot(minus(point, a), along) / (dot(along, along) || 1)
  return far(point, add(a, scale(along, Math.min(1, Math.max(0, share)))))
}

function distanceToTriangle(point: Point, a: Point, b: Point, c: Point) {
  const normal = unit(cross(minus(b, a), minus(c, a)))
  const within =
    normal &&
    [
      [a, b],
      [b, c],
      [c, a],
    ].every(
      ([from, to]) =>
        dot(cross(minus(to!, from!), minus(point, from!)), normal) >= 0,
    )
  return within
    ? Math.abs(dot(minus(point, a), normal))
    : Math.min(
        distanceToSegment(point, a, b),
        distanceToSegment(point, b, c),
        distanceToSegment(point, c, a),
      )
}
