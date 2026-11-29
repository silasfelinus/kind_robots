import { ABODE_ITEM_MAP, type AbodeItem } from './catalog'
import {
  footprintFor,
  overlaps,
  type Facing,
  type PlacedFootprint,
} from './iso'

export const WALL_LEVELS = 3

export interface PlacementCandidate {
  uid?: string
  item: string
  x: number
  y: number
  facing: Facing
  length?: number
}

export const MAX_STRETCH = 4

export function isStretchable(item: AbodeItem | undefined): boolean {
  return (
    !!item &&
    item.mount === 'floor' &&
    item.footprint[0] >= 2 &&
    item.footprint[1] === 1 &&
    (item.category === 'seating' ||
      item.category === 'tables' ||
      item.category === 'storage')
  )
}

export type PlacedCandidate = PlacementCandidate & { uid: string }

export interface PlacementRoom {
  width: number
  depth: number
  items: PlacedCandidate[]
}

export type PlacementLayer = 'floor' | 'rug' | 'top' | 'wall'

export function catalogItem(key: string): AbodeItem | undefined {
  return ABODE_ITEM_MAP[key]
}

export function footprintOfPlaced(placed: PlacementCandidate): PlacedFootprint {
  const item = catalogItem(placed.item)
  const extra = isStretchable(item) ? Math.max(0, placed.length ?? 0) : 0
  const [w, d] = item
    ? footprintFor(
        [item.footprint[0] + extra, item.footprint[1]],
        placed.facing,
      )
    : [1, 1]
  return { x: placed.x, y: placed.y, w, d }
}

export function wallLength(
  room: { width: number; depth: number },
  facing: Facing,
) {
  return facing % 2 === 0 ? room.width : room.depth
}

export function wallSpan(placed: PlacementCandidate) {
  const item = catalogItem(placed.item)
  return item?.footprint[0] ?? 1
}

function covers(outer: PlacedFootprint, inner: PlacedFootprint) {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.w <= outer.x + outer.w &&
    inner.y + inner.d <= outer.y + outer.d
  )
}

export function supportFor<T extends PlacedCandidate>(
  room: { width: number; depth: number; items: T[] },
  candidate: PlacementCandidate,
  ignoreUid: string | null = null,
): T | null {
  const item = catalogItem(candidate.item)
  if (!item || item.mount !== 'surface') return null
  const fp = footprintOfPlaced(candidate)
  return (
    room.items.find((other) => {
      if (other.uid === ignoreUid || other.uid === candidate.uid) return false
      const otherItem = catalogItem(other.item)
      return (
        !!otherItem &&
        otherItem.mount === 'floor' &&
        otherItem.surface > 0 &&
        covers(footprintOfPlaced(other), fp)
      )
    }) ?? null
  )
}

export function layerOf(
  room: PlacementRoom,
  candidate: PlacementCandidate,
  ignoreUid: string | null = null,
): PlacementLayer {
  const item = catalogItem(candidate.item)
  if (!item) return 'floor'
  if (item.mount === 'wall') return 'wall'
  if (item.mount === 'rug') return 'rug'
  if (item.mount === 'surface' && supportFor(room, candidate, ignoreUid))
    return 'top'
  return 'floor'
}

export function fitsInRoom(
  room: PlacementRoom,
  candidate: PlacementCandidate,
  ignoreUid: string | null = null,
): boolean {
  const item = catalogItem(candidate.item)
  if (!item) return false
  const others = room.items.filter(
    (other) => other.uid !== ignoreUid && other.uid !== candidate.uid,
  )
  if (item.mount === 'wall') {
    const span = wallSpan(candidate)
    const length = wallLength(room, candidate.facing)
    if (candidate.x < 0 || candidate.x + span > length) return false
    if (candidate.y < 0 || candidate.y >= WALL_LEVELS) return false
    return others.every((other) => {
      const otherItem = catalogItem(other.item)
      if (otherItem?.mount !== 'wall' || other.facing !== candidate.facing)
        return true
      if (other.y !== candidate.y) return true
      const otherSpan = wallSpan(other)
      return candidate.x + span <= other.x || other.x + otherSpan <= candidate.x
    })
  }
  const fp = footprintOfPlaced(candidate)
  if (
    fp.x < 0 ||
    fp.y < 0 ||
    fp.x + fp.w > room.width ||
    fp.y + fp.d > room.depth
  )
    return false
  const layer = layerOf(room, candidate, ignoreUid)
  return others.every((other) => {
    const otherLayer = layerOf(room, other, ignoreUid)
    if (otherLayer !== layer) return true
    return !overlaps(fp, footprintOfPlaced(other))
  })
}

export function topItemsOn<T extends PlacedCandidate>(
  room: { width: number; depth: number; items: T[] },
  supportUid: string,
): T[] {
  return room.items.filter((other) => {
    if (other.uid === supportUid) return false
    return supportFor(room, other)?.uid === supportUid
  })
}
