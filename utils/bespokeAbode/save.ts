import {
  ABODE_ITEM_MAP,
  ABODE_ROOM_SIZES,
  ABODE_SURFACE_MAP,
  ABODE_THEME_MAP,
  type AbodeSurfaceKey,
  type AbodeThemeKey,
} from './catalog'
import type { Facing } from './iso'
import { MAX_STRETCH, fitsInRoom, isStretchable } from './placement'
import {
  emptyProgress,
  emptyStats,
  EVERGREEN_IDS,
  refreshQuests,
  type AbodeProgress,
  type QuestProgress,
} from './progress'

export const ABODE_SAVE_VERSION = 2
export const ABODE_SLOT_COUNT = 3
export const ABODE_MAX_ITEMS = 300
export const ABODE_MAX_BYTES = 262_144
export const ABODE_GAME_SLUG = 'bespoke-abode'

export type AbodeLighting = 'day' | 'dusk' | 'night'

export type AbodeDyeModeValue = 'solid' | 'metal' | 'neon' | 'ombre' | 'rainbow'

export interface AbodeDye {
  hue: number
  sat: number
  light: number
  mode?: AbodeDyeModeValue
  hue2?: number
}

export interface AbodePlaced {
  uid: string
  item: string
  x: number
  y: number
  facing: Facing
  scale: number
  dye: AbodeDye | null
  trim?: AbodeDye | null
  accent?: AbodeDye | null
  length?: number
}

export type AbodeDyeChannel = 'dye' | 'trim' | 'accent'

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

export interface AbodeHome {
  id: string
  name: string
  savedAt: string
  rooms: AbodeRoom[]
  activeRoom: number
  starter: string[]
}

export type AbodeSlot = AbodeHome

export interface AbodeSave {
  version: number
  updatedAt: string
  activeSlot: number | null
  slots: (AbodeHome | null)[]
  progress: AbodeProgress
}

export const ABODE_MAX_ROOMS = 4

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
    progress: emptyProgress(),
  }
}

export function newHome(theme: AbodeThemeKey, name?: string): AbodeHome {
  const room = emptyRoom(theme, 8)
  return {
    id: newUid(),
    name: name ?? room.name,
    savedAt: new Date().toISOString(),
    rooms: [room],
    activeRoom: 0,
    starter: [],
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

const DYE_MODES: AbodeDyeModeValue[] = [
  'solid',
  'metal',
  'neon',
  'ombre',
  'rainbow',
]

function parseDye(value: unknown): AbodeDye | null {
  if (!isRecord(value)) return null
  const dye: AbodeDye = {
    hue: clampNumber(value.hue, 0, 360, 0),
    sat: clampNumber(value.sat, 0, 2, 1),
    light: clampNumber(value.light, -0.5, 0.5, 0),
  }
  if (DYE_MODES.includes(value.mode as AbodeDyeModeValue))
    dye.mode = value.mode as AbodeDyeModeValue
  if (typeof value.hue2 === 'number')
    dye.hue2 = clampNumber(value.hue2, 0, 360, 0)
  return dye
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
    const rawFacing =
      typeof entry.facing === 'number' && Number.isInteger(entry.facing)
        ? entry.facing
        : 0
    const facing = (
      catalog.back && catalog.mount !== 'wall' ? rawFacing & 3 : rawFacing & 1
    ) as Facing
    const x = Math.round(clampNumber(entry.x, 0, Math.max(width, depth), -1))
    const y = Math.round(clampNumber(entry.y, 0, Math.max(width, depth), -1))
    if (x < 0 || y < 0) continue
    let uid = cleanText(entry.uid, '', 16)
    if (!uid || seen.has(uid)) uid = newUid()
    const length = isStretchable(catalog)
      ? Math.round(clampNumber(entry.length, 0, MAX_STRETCH, 0))
      : 0
    if (!fitsInRoom(room, { uid, item: catalog.key, x, y, facing, length }))
      continue
    seen.add(uid)
    room.items.push({
      uid,
      item: catalog.key,
      x,
      y,
      facing,
      scale: clampNumber(entry.scale, 0.6, 1.5, 1),
      dye: parseDye(entry.dye),
      ...(parseDye(entry.trim) ? { trim: parseDye(entry.trim) } : {}),
      ...(parseDye(entry.accent) ? { accent: parseDye(entry.accent) } : {}),
      ...(length ? { length } : {}),
    })
  }
  return room
}

const cleanStarter = (value: unknown) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter((key): key is string =>
            STEP_KEYS.includes(key as string),
          ),
        ),
      ]
    : []

const cleanDate = (value: unknown) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? new Date(value).toISOString()
    : new Date(0).toISOString()

export function parseHome(value: unknown): AbodeHome | null {
  if (!isRecord(value)) return null
  const rawRooms = Array.isArray(value.rooms)
    ? value.rooms
    : value.room
      ? [value.room]
      : []
  const rooms = rawRooms
    .slice(0, ABODE_MAX_ROOMS)
    .map(parseRoom)
    .filter((room): room is AbodeRoom => !!room)
  if (!rooms.length) return null
  const activeRoom =
    typeof value.activeRoom === 'number' &&
    Number.isInteger(value.activeRoom) &&
    value.activeRoom >= 0 &&
    value.activeRoom < rooms.length
      ? value.activeRoom
      : 0
  return {
    id: cleanText(value.id, newUid(), 16),
    name: cleanText(value.name, rooms[0]!.name),
    savedAt: cleanDate(value.savedAt),
    rooms,
    activeRoom,
    starter: cleanStarter(value.starter),
  }
}

export const parseSlot = parseHome

const stringList = (value: unknown, max: number, allowed?: string[]) =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (entry): entry is string =>
              typeof entry === 'string' &&
              entry.length <= 64 &&
              (!allowed || allowed.includes(entry)),
          ),
        ),
      ].slice(0, max)
    : []

function parseQuests(value: unknown): QuestProgress[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(isRecord)
    .slice(0, 6)
    .map((entry) => ({
      id: cleanText(entry.id, '', 48),
      progress: Math.round(clampNumber(entry.progress, 0, 10000, 0)),
      claimed: entry.claimed === true,
    }))
    .filter((entry) => entry.id)
}

function parseStreak(value: unknown): AbodeProgress['streak'] {
  if (!isRecord(value)) return { count: 0, best: 0, last: '' }
  const count = Math.round(clampNumber(value.count, 0, 10000, 0))
  return {
    count,
    best: Math.max(count, Math.round(clampNumber(value.best, 0, 10000, 0))),
    last:
      typeof value.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.last)
        ? value.last
        : '',
  }
}

export function parseProgress(value: unknown): AbodeProgress {
  const base = emptyProgress()
  if (!isRecord(value)) return base
  const stats = emptyStats()
  if (isRecord(value.stats))
    for (const key of Object.keys(stats) as (keyof typeof stats)[])
      stats[key] = Math.round(clampNumber(value.stats[key], 0, 1e7, 0))
  const progress: AbodeProgress = {
    coins: Math.round(clampNumber(value.coins, 0, 1e7, base.coins)),
    earned: Math.round(clampNumber(value.earned, 0, 1e8, base.earned)),
    stats,
    styles: stringList(value.styles, 6, THEME_KEYS) as AbodeThemeKey[],
    used: stringList(value.used, 2000),
    favourites: stringList(value.favourites, 500),
    unlocks: stringList(value.unlocks, 50),
    awarded: stringList(value.awarded, 100),
    day: typeof value.day === 'string' ? value.day.slice(0, 12) : base.day,
    daily: parseQuests(value.daily),
    week: typeof value.week === 'string' ? value.week.slice(0, 12) : base.week,
    weekly: parseQuests(value.weekly),
    streak: parseStreak(value.streak),
    evergreen: stringList(value.evergreen, EVERGREEN_IDS.length, EVERGREEN_IDS),
  }
  if (!progress.daily.length) progress.day = ''
  if (!progress.weekly.length) progress.week = ''
  refreshQuests(progress)
  return progress
}

export function parseAbodeSave(value: unknown): AbodeSave | null {
  if (!isRecord(value)) return null
  if (value.version !== ABODE_SAVE_VERSION && value.version !== 1) return null
  const slots = Array.from({ length: ABODE_SLOT_COUNT }, (_, index) =>
    Array.isArray(value.slots) ? parseHome(value.slots[index]) : null,
  )
  const active =
    typeof value.activeSlot === 'number' &&
    Number.isInteger(value.activeSlot) &&
    slots[value.activeSlot]
      ? value.activeSlot
      : null
  return {
    version: ABODE_SAVE_VERSION,
    updatedAt: cleanDate(value.updatedAt),
    activeSlot: active,
    slots,
    progress: parseProgress(value.progress),
  }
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
