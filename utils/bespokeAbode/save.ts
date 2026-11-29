import {
  ABODE_ITEM_MAP,
  ABODE_ROOM_SIZES,
  ABODE_SURFACE_MAP,
  ABODE_THEME_MAP,
  type AbodeSurfaceKey,
  type AbodeThemeKey,
} from './catalog'
import { canPlace, footprintFor, type Facing } from './iso'

export const ABODE_SAVE_VERSION = 1
export const ABODE_SLOT_COUNT = 3
export const ABODE_MAX_ITEMS = 300
export const ABODE_MAX_BYTES = 262_144
export const ABODE_GAME_SLUG = 'bespoke-abode'

export type AbodeLighting = 'day' | 'dusk' | 'night'

export interface AbodeDye {
  hue: number
  sat: number
  light: number
}

export interface AbodePlaced {
  uid: string
  item: string
  x: number
  y: number
  facing: Facing
  scale: number
  dye: AbodeDye | null
}

export interface AbodeFinish {
  surface: AbodeSurfaceKey
  paint: string
}

export interface AbodeRoom {
  name: string
  theme: AbodeThemeKey
  width: number
  depth: number
  wall: AbodeFinish
  floor: AbodeFinish
  lighting: AbodeLighting
  items: AbodePlaced[]
}

export interface AbodeSlot {
  id: string
  name: string
  savedAt: string
  room: AbodeRoom
  starter: string[]
}

export interface AbodeSave {
  version: number
  updatedAt: string
  activeSlot: number | null
  slots: (AbodeSlot | null)[]
}

export const STARTER_STEPS = [
  { key: 'place', title: 'Place your first piece' },
  { key: 'move', title: 'Drag a piece somewhere new' },
  { key: 'rotate', title: 'Turn a piece to face the room' },
  { key: 'dye', title: 'Dye something a new colour' },
  { key: 'walls', title: 'Change the wallpaper or floor' },
  { key: 'save', title: 'Save your room to a slot' },
] as const

export type StarterStep = (typeof STARTER_STEPS)[number]['key']

const THEME_KEYS = Object.keys(ABODE_THEME_MAP) as AbodeThemeKey[]
const SURFACE_KEYS = Object.keys(ABODE_SURFACE_MAP) as AbodeSurfaceKey[]
const LIGHTING: AbodeLighting[] = ['day', 'dusk', 'night']
const STEP_KEYS = STARTER_STEPS.map((step) => step.key) as string[]
const HEX = /^#[0-9a-f]{6}$/i

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const clampNumber = (
  value: unknown,
  min: number,
  max: number,
  fallback: number,
) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback

const cleanText = (value: unknown, fallback: string, max = 40) => {
  if (typeof value !== 'string') return fallback
  const text = [...value]
    .filter((char) => char.charCodeAt(0) > 31 && char !== '<' && char !== '>')
    .join('')
    .trim()
    .slice(0, max)
  return text || fallback
}

export function newUid(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function emptyRoom(theme: AbodeThemeKey, size = 8): AbodeRoom {
  const look = ABODE_THEME_MAP[theme]
  return {
    name: look.title,
    theme,
    width: size,
    depth: size,
    wall: { surface: look.wall.surface, paint: look.wall.paint },
    floor: { surface: look.floor.surface, paint: look.floor.paint },
    lighting: 'day',
    items: [],
  }
}

export function emptySave(): AbodeSave {
  return {
    version: ABODE_SAVE_VERSION,
    updatedAt: new Date(0).toISOString(),
    activeSlot: null,
    slots: Array.from({ length: ABODE_SLOT_COUNT }, () => null),
  }
}

function parseFinish(value: unknown, fallback: AbodeFinish): AbodeFinish {
  if (!isRecord(value)) return fallback
  const surface = SURFACE_KEYS.includes(value.surface as AbodeSurfaceKey)
    ? (value.surface as AbodeSurfaceKey)
    : fallback.surface
  const paint =
    typeof value.paint === 'string' && HEX.test(value.paint)
      ? value.paint
      : fallback.paint
  return { surface, paint }
}

function parseDye(value: unknown): AbodeDye | null {
  if (!isRecord(value)) return null
  return {
    hue: clampNumber(value.hue, 0, 360, 0),
    sat: clampNumber(value.sat, 0, 2, 1),
    light: clampNumber(value.light, -0.5, 0.5, 0),
  }
}

export function parseRoom(value: unknown): AbodeRoom | null {
  if (!isRecord(value)) return null
  const theme = THEME_KEYS.includes(value.theme as AbodeThemeKey)
    ? (value.theme as AbodeThemeKey)
    : null
  if (!theme) return null
  const sizes = ABODE_ROOM_SIZES as readonly number[]
  const width = sizes.includes(value.width as number)
    ? (value.width as number)
    : 8
  const depth = sizes.includes(value.depth as number)
    ? (value.depth as number)
    : 8
  const base = emptyRoom(theme, 8)
  const room: AbodeRoom = {
    name: cleanText(value.name, base.name),
    theme,
    width,
    depth,
    wall: parseFinish(value.wall, base.wall),
    floor: parseFinish(value.floor, base.floor),
    lighting: LIGHTING.includes(value.lighting as AbodeLighting)
      ? (value.lighting as AbodeLighting)
      : 'day',
    items: [],
  }
  const raw = Array.isArray(value.items) ? value.items : []
  const seen = new Set<string>()
  for (const entry of raw.slice(0, ABODE_MAX_ITEMS)) {
    if (!isRecord(entry)) continue
    const catalog =
      typeof entry.item === 'string' ? ABODE_ITEM_MAP[entry.item] : undefined
    if (!catalog) continue
    const facing: Facing = entry.facing === 1 ? 1 : 0
    const [w, d] = footprintFor(catalog.footprint, facing)
    const x = Math.round(clampNumber(entry.x, 0, width - w, -1))
    const y = Math.round(clampNumber(entry.y, 0, depth - d, -1))
    if (x < 0 || y < 0) continue
    const others = room.items.map((other) => {
      const otherCatalog = ABODE_ITEM_MAP[other.item]!
      const [ow, od] = footprintFor(otherCatalog.footprint, other.facing)
      return { x: other.x, y: other.y, w: ow, d: od }
    })
    if (!canPlace({ x, y, w, d }, others, width, depth)) continue
    let uid = cleanText(entry.uid, '', 16)
    if (!uid || seen.has(uid)) uid = newUid()
    seen.add(uid)
    room.items.push({
      uid,
      item: catalog.key,
      x,
      y,
      facing,
      scale: clampNumber(entry.scale, 0.6, 1.5, 1),
      dye: parseDye(entry.dye),
    })
  }
  return room
}

export function parseSlot(value: unknown): AbodeSlot | null {
  if (!isRecord(value)) return null
  const room = parseRoom(value.room)
  if (!room) return null
  const savedAt =
    typeof value.savedAt === 'string' &&
    !Number.isNaN(Date.parse(value.savedAt))
      ? new Date(value.savedAt).toISOString()
      : new Date(0).toISOString()
  const starter = Array.isArray(value.starter)
    ? [
        ...new Set(
          value.starter.filter((key): key is string =>
            STEP_KEYS.includes(key as string),
          ),
        ),
      ]
    : []
  return {
    id: cleanText(value.id, newUid(), 16),
    name: cleanText(value.name, room.name),
    savedAt,
    room,
    starter,
  }
}

export function parseAbodeSave(value: unknown): AbodeSave | null {
  if (!isRecord(value)) return null
  if (value.version !== ABODE_SAVE_VERSION) return null
  const slots = Array.from({ length: ABODE_SLOT_COUNT }, (_, index) =>
    Array.isArray(value.slots) ? parseSlot(value.slots[index]) : null,
  )
  const active =
    typeof value.activeSlot === 'number' &&
    Number.isInteger(value.activeSlot) &&
    slots[value.activeSlot]
      ? value.activeSlot
      : null
  const updatedAt =
    typeof value.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(value.updatedAt))
      ? new Date(value.updatedAt).toISOString()
      : new Date(0).toISOString()
  return { version: ABODE_SAVE_VERSION, updatedAt, activeSlot: active, slots }
}

export function serializedSize(save: AbodeSave): number {
  return new TextEncoder().encode(JSON.stringify(save)).byteLength
}

export function newerSave(
  local: AbodeSave,
  remote: AbodeSave | null,
): 'local' | 'remote' {
  if (!remote) return 'local'
  return Date.parse(remote.updatedAt) > Date.parse(local.updatedAt)
    ? 'remote'
    : 'local'
}

export function showcaseRoom(theme: AbodeThemeKey): AbodeRoom {
  const room = emptyRoom(theme, 7)
  room.lighting = 'dusk'
  const layouts: Record<AbodeThemeKey, [string, number, number, Facing][]> = {
    haunted: [
      ['goth-coffin-bookcase', 0, 1, 0],
      ['goth-candelabra', 2, 0, 0],
      ['opulent-velvet-chaise', 3, 3, 0],
      ['goth-candelabra', 5, 1, 0],
      ['goth-coffin-bookcase', 1, 0, 1],
    ],
    villain: [
      ['villain-shark-tank', 1, 0, 0],
      ['villain-swivel-throne', 3, 3, 0],
      ['villain-shark-tank', 0, 3, 1],
      ['goth-candelabra', 5, 0, 0],
    ],
    opulent: [
      ['opulent-velvet-chaise', 2, 1, 0],
      ['opulent-crystal-chandelier-lamp', 1, 0, 0],
      ['opulent-crystal-chandelier-lamp', 5, 0, 0],
      ['conventional-round-dining-table', 3, 4, 0],
    ],
    kawaii: [
      ['kawaii-bunny-armchair', 2, 1, 0],
      ['kawaii-cloud-lamp', 1, 0, 0],
      ['kawaii-bunny-armchair', 4, 1, 0],
      ['treehouse-mushroom-stool', 3, 4, 0],
    ],
    conventional: [
      ['conventional-three-seat-sofa', 2, 0, 0],
      ['conventional-round-dining-table', 3, 3, 0],
      ['opulent-crystal-chandelier-lamp', 0, 0, 0],
      ['treehouse-mushroom-stool', 5, 4, 0],
    ],
    treehouse: [
      ['treehouse-rope-hammock', 1, 1, 0],
      ['treehouse-mushroom-stool', 4, 4, 0],
      ['treehouse-mushroom-stool', 2, 4, 0],
      ['kawaii-cloud-lamp', 0, 0, 0],
    ],
  }
  const placed = layouts[theme].map(([item, x, y, facing]) => ({
    uid: newUid(),
    item,
    x,
    y,
    facing,
    scale: 1,
    dye: null,
  }))
  return parseRoom({ ...room, items: placed }) ?? room
}
