export type AtlasProjection = 'equal-earth' | 'globe'

export type AtlasView = {
  projection: AtlasProjection
  lon: number
  lat: number
  southUp: boolean
  zoom?: number
}

export type ScreenPoint = { x: number; y: number; visible: boolean }

const A1 = 1.340264
const A2 = -0.081106
const A3 = 0.000893
const A4 = 0.003796
const M = Math.sqrt(3) / 2
const RAD = Math.PI / 180

export const EQUAL_EARTH_HALF_WIDTH = 2.7066
export const EQUAL_EARTH_HALF_HEIGHT = 1.3173627

const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

export const shortestTurn = (from: number, to: number) => wrap(to - from)

export function equalEarth(lon: number, lat: number): [number, number] {
  const theta = Math.asin(M * Math.sin(lat * RAD))
  const t2 = theta * theta
  const t6 = t2 * t2 * t2
  return [
    (lon * RAD * Math.cos(theta)) /
      (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
    theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)),
  ]
}

export function equalEarthInverse(
  x: number,
  y: number,
): [number, number] | null {
  let theta = y / 1.2
  for (let pass = 0; pass < 12; pass += 1) {
    const t2 = theta * theta
    const t6 = t2 * t2 * t2
    theta -=
      (theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - y) /
      (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))
  }
  const t2 = theta * theta
  const t6 = t2 * t2 * t2
  const lon =
    (M * x * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))) /
    Math.cos(theta) /
    RAD
  if (Math.abs(lon) > 180 || Math.abs(y) > EQUAL_EARTH_HALF_HEIGHT) return null
  return [lon, Math.asin(Math.sin(theta) / M) / RAD]
}

export function mapScale(
  projection: AtlasProjection,
  width: number,
  height: number,
): number {
  const pad = projection === 'globe' ? 0.94 : 0.97
  return projection === 'globe'
    ? (Math.min(width, height) / 2) * pad
    : Math.min(
        width / (2 * EQUAL_EARTH_HALF_WIDTH),
        height / (2 * EQUAL_EARTH_HALF_HEIGHT),
      ) * pad
}

export function mapCenterY(view: AtlasView): number {
  const zoom = view.zoom ?? 1
  return view.projection === 'equal-earth'
    ? equalEarth(0, view.lat)[1] * (1 - 1 / zoom)
    : 0
}

export function projectPoint(
  view: AtlasView,
  width: number,
  height: number,
  lon: number,
  lat: number,
  clipToViewport = true,
): ScreenPoint {
  const scale = mapScale(view.projection, width, height) * (view.zoom ?? 1)
  const turn = wrap(lon - view.lon)
  let x: number
  let y: number
  let visible = true
  if (view.projection === 'globe') {
    const phi = lat * RAD
    const lam = turn * RAD
    const tilt = view.lat * RAD
    x = Math.cos(phi) * Math.sin(lam)
    y =
      Math.cos(tilt) * Math.sin(phi) -
      Math.sin(tilt) * Math.cos(phi) * Math.cos(lam)
    visible =
      Math.sin(tilt) * Math.sin(phi) +
        Math.cos(tilt) * Math.cos(phi) * Math.cos(lam) >
      0.04
  } else {
    ;[x, y] = equalEarth(turn, lat)
    y -= mapCenterY(view)
  }
  const flip = view.southUp ? -1 : 1
  const screenX = width / 2 + x * scale * flip
  const screenY = height / 2 - y * scale * flip
  return {
    x: screenX,
    y: screenY,
    visible:
      visible &&
      (!clipToViewport ||
        (screenX >= 0 &&
          screenX <= width &&
          screenY >= 0 &&
          screenY <= height)),
  }
}

export function greatCircle(
  from: [number, number],
  to: [number, number],
  steps = 24,
): [number, number][] {
  const vector = ([lon, lat]: [number, number]) => [
    Math.cos(lat * RAD) * Math.cos(lon * RAD),
    Math.cos(lat * RAD) * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
  ]
  const a = vector(from)
  const b = vector(to)
  const dot = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
  const angle = Math.acos(Math.min(1, Math.max(-1, dot)))
  if (angle < 1e-6) return [from, to]
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps
    const p = Math.sin((1 - t) * angle) / Math.sin(angle)
    const q = Math.sin(t * angle) / Math.sin(angle)
    const v = a.map((value, axis) => value * p + b[axis]! * q)
    return [
      Math.atan2(v[1]!, v[0]!) / RAD,
      Math.asin(Math.min(1, Math.max(-1, v[2]!))) / RAD,
    ]
  })
}

export function spreadPins<
  Pin extends { x: number; y: number; selected: boolean },
>(pins: Pin[], gap: number): (Pin & { more: number })[] {
  const kept: (Pin & { more: number })[] = []
  const cells = new Map<string, (Pin & { more: number })[]>()
  const near = (column: number, row: number) =>
    [-1, 0, 1].flatMap((x) =>
      [-1, 0, 1].flatMap((y) => cells.get(`${column + x} ${row + y}`) ?? []),
    )
  for (const pin of [...pins].sort(
    (a, b) => Number(b.selected) - Number(a.selected),
  )) {
    const column = Math.floor(pin.x / gap)
    const row = Math.floor(pin.y / gap)
    const over = near(column, row).find(
      (other) => Math.hypot(other.x - pin.x, other.y - pin.y) < gap,
    )
    if (over) {
      over.more += 1
      continue
    }
    const shown = { ...pin, more: 0 }
    const cell = `${column} ${row}`
    kept.push(shown)
    cells.set(cell, [...(cells.get(cell) ?? []), shown])
  }
  return kept
}
