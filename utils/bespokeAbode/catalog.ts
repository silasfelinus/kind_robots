import {
  CATALOG_MANIFEST_ITEMS,
  CATALOG_MANIFEST_SURFACES,
} from './catalogManifest'

export type AbodeThemeKey =
  'haunted' | 'villain' | 'opulent' | 'kawaii' | 'conventional' | 'treehouse'

export type AbodeSurfaceKey = string

export type AbodeMount = 'floor' | 'surface' | 'wall' | 'rug'

export type AbodeCategory =
  'seating' | 'tables' | 'storage' | 'beds' | 'lighting' | 'plants' | 'decor'

export interface AbodeSurfaceFinish {
  surface: AbodeSurfaceKey
  tint: string
  tintAlpha: number
  paint: string
}

export interface AbodeTheme {
  key: AbodeThemeKey
  title: string
  tagline: string
  accent: string
  glow: string
  wall: AbodeSurfaceFinish
  floor: AbodeSurfaceFinish
  signature: string
  music: number[]
}

export interface AbodeItem {
  key: string
  title: string
  theme: AbodeThemeKey
  category: AbodeCategory
  mount: AbodeMount
  src: string
  artImageId: number
  footprint: [number, number]
  fit: number
  symmetric: boolean
  glows?: boolean
  surface: number
  mask?: string
  back?: string
  backMask?: string
  /** Earned, not bought: hidden from the drawer until progress.unlocks holds it. */
  reward?: string
}

export interface AbodeSurface {
  key: AbodeSurfaceKey
  title: string
  src: string | null
  artImageId: number | null
  theme?: AbodeThemeKey
  part?: 'wall' | 'floor'
}

export const ABODE_SURFACES: AbodeSurface[] = [
  {
    key: 'goth-damask',
    title: 'Bat-wing damask',
    src: '/bespoke-abode/surfaces/goth-damask.webp',
    artImageId: 281945,
  },
  {
    key: 'villain-steel',
    title: 'Riveted steel',
    src: '/bespoke-abode/surfaces/villain-steel.webp',
    artImageId: 281946,
  },
  {
    key: 'opulent-marble',
    title: 'Checker marble',
    src: '/bespoke-abode/surfaces/opulent-marble.webp',
    artImageId: 281947,
  },
  {
    key: 'kawaii-stars',
    title: 'Smiling stars',
    src: '/bespoke-abode/surfaces/kawaii-stars.webp',
    artImageId: 281948,
  },
  {
    key: 'oak-planks',
    title: 'Honey oak',
    src: '/bespoke-abode/surfaces/oak-planks.webp',
    artImageId: 281949,
  },
  {
    key: 'treehouse-bark',
    title: 'Living bark',
    src: '/bespoke-abode/surfaces/treehouse-bark.webp',
    artImageId: 281950,
  },
  ...CATALOG_MANIFEST_SURFACES,
  { key: 'paint', title: 'Painted', src: null, artImageId: null },
]

export const ABODE_THEMES: AbodeTheme[] = [
  {
    key: 'haunted',
    title: 'Haunted Parlour',
    tagline: 'Candlelight, cobwebs and a bookcase with a past.',
    accent: '#a77bd6',
    glow: '#ffb85c',
    wall: {
      surface: 'goth-damask',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#3a2448',
    },
    floor: {
      surface: 'oak-planks',
      tint: '#1b0d24',
      tintAlpha: 0.55,
      paint: '#2a1e30',
    },
    signature: 'goth-coffin-bookcase',
    music: [57, 60, 64, 65, 64, 60],
  },
  {
    key: 'villain',
    title: 'Villain Lair',
    tagline: 'A throne, a shark and one very big plan.',
    accent: '#ff4a5c',
    glow: '#ff3344',
    wall: {
      surface: 'villain-steel',
      tint: '#100006',
      tintAlpha: 0.25,
      paint: '#24262e',
    },
    floor: {
      surface: 'villain-steel',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#1a1b20',
    },
    signature: 'villain-shark-tank',
    music: [50, 53, 56, 53, 50, 49],
  },
  {
    key: 'opulent',
    title: 'Opulent Salon',
    tagline: 'Velvet, gold leaf and marble underfoot.',
    accent: '#e9c46a',
    glow: '#ffe2a0',
    wall: {
      surface: 'goth-damask',
      tint: '#7a4a10',
      tintAlpha: 0.5,
      paint: '#5b3a22',
    },
    floor: {
      surface: 'opulent-marble',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#e8e2d6',
    },
    signature: 'opulent-velvet-chaise',
    music: [60, 64, 67, 71, 69, 67],
  },
  {
    key: 'kawaii',
    title: 'Kawaii Cloudroom',
    tagline: 'Pastel plush, sleepy clouds and pocket rainbows.',
    accent: '#ff8fc8',
    glow: '#fff2a8',
    wall: {
      surface: 'kawaii-stars',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#c9f2e4',
    },
    floor: {
      surface: 'oak-planks',
      tint: '#ffb3d9',
      tintAlpha: 0.38,
      paint: '#f9d7e8',
    },
    signature: 'kawaii-bunny-armchair',
    music: [72, 76, 79, 76, 74, 72],
  },
  {
    key: 'conventional',
    title: 'Everyday Home',
    tagline: 'Linen, oak and a table set for friends.',
    accent: '#7fb7a4',
    glow: '#fff1d0',
    wall: {
      surface: 'paint',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#e9e1d2',
    },
    floor: {
      surface: 'oak-planks',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#c99a63',
    },
    signature: 'conventional-three-seat-sofa',
    music: [62, 66, 69, 66, 64, 62],
  },
  {
    key: 'treehouse',
    title: 'Treehouse Loft',
    tagline: 'Bark walls, a rope hammock and fireflies.',
    accent: '#8fcf6b',
    glow: '#e8ff9a',
    wall: {
      surface: 'treehouse-bark',
      tint: '#000000',
      tintAlpha: 0,
      paint: '#5a4630',
    },
    floor: {
      surface: 'oak-planks',
      tint: '#3d2a12',
      tintAlpha: 0.3,
      paint: '#8a6a44',
    },
    signature: 'treehouse-rope-hammock',
    music: [55, 59, 62, 64, 62, 59],
  },
]

const item = (
  key: string,
  title: string,
  theme: AbodeThemeKey,
  category: AbodeItem['category'],
  artImageId: number,
  footprint: [number, number],
  fit: number,
  symmetric = false,
  glows = false,
  surface = 0,
): AbodeItem => ({
  key,
  title,
  theme,
  category,
  mount: 'floor',
  src: `/bespoke-abode/items/${key}.webp`,
  mask: `/bespoke-abode/items/${key}.mask.webp`,
  artImageId,
  footprint,
  fit,
  symmetric,
  glows,
  surface,
})

const PILOT_ITEMS: AbodeItem[] = [
  item(
    'goth-coffin-bookcase',
    'Coffin Bookcase',
    'haunted',
    'storage',
    281969,
    [1, 1],
    0.86,
  ),
  item(
    'goth-candelabra',
    'Standing Candelabra',
    'haunted',
    'lighting',
    281970,
    [1, 1],
    0.8,
    true,
    true,
  ),
  item(
    'villain-swivel-throne',
    'Swivel Throne',
    'villain',
    'seating',
    281971,
    [1, 1],
    1.04,
  ),
  item(
    'villain-shark-tank',
    'Shark Aquarium',
    'villain',
    'decor',
    281972,
    [2, 1],
    0.9,
  ),
  item(
    'opulent-velvet-chaise',
    'Velvet Chaise',
    'opulent',
    'seating',
    281973,
    [2, 1],
    1.05,
  ),
  item(
    'opulent-crystal-chandelier-lamp',
    'Crystal Floor Lamp',
    'opulent',
    'lighting',
    281974,
    [1, 1],
    0.56,
    true,
    true,
  ),
  item(
    'kawaii-bunny-armchair',
    'Bunny Armchair',
    'kawaii',
    'seating',
    281975,
    [1, 1],
    1.04,
  ),
  item(
    'kawaii-cloud-lamp',
    'Sleepy Cloud Lamp',
    'kawaii',
    'lighting',
    281958,
    [1, 1],
    0.78,
    false,
    true,
  ),
  item(
    'conventional-three-seat-sofa',
    'Linen Sofa',
    'conventional',
    'seating',
    281977,
    [3, 1],
    1.02,
  ),
  item(
    'conventional-round-dining-table',
    'Oak Dining Table',
    'conventional',
    'tables',
    281978,
    [2, 2],
    0.86,
    true,
  ),
  item(
    'treehouse-rope-hammock',
    'Rope Hammock',
    'treehouse',
    'seating',
    281979,
    [3, 1],
    1.02,
  ),
  item(
    'treehouse-mushroom-stool',
    'Toadstool Stool',
    'treehouse',
    'seating',
    281980,
    [1, 1],
    0.92,
    true,
  ),
]

const PILOT_SURFACES: Record<string, number> = {
  'conventional-round-dining-table': 0.5,
}

export const ABODE_ITEMS: AbodeItem[] = [
  ...PILOT_ITEMS.map((entry) => ({
    ...entry,
    surface: PILOT_SURFACES[entry.key] ?? entry.surface,
  })),
  ...CATALOG_MANIFEST_ITEMS.filter(
    (entry) => !PILOT_ITEMS.some((pilot) => pilot.key === entry.key),
  ),
]

export const ABODE_ITEM_MAP: Record<string, AbodeItem> = Object.fromEntries(
  ABODE_ITEMS.map((entry) => [entry.key, entry]),
)

export const ABODE_THEME_MAP: Record<AbodeThemeKey, AbodeTheme> =
  Object.fromEntries(ABODE_THEMES.map((theme) => [theme.key, theme])) as Record<
    AbodeThemeKey,
    AbodeTheme
  >

export const ABODE_SURFACE_MAP: Record<AbodeSurfaceKey, AbodeSurface> =
  Object.fromEntries(ABODE_SURFACES.map((surface) => [surface.key, surface]))

export type AbodeDyeMode = 'solid' | 'metal' | 'neon' | 'ombre' | 'rainbow'

export type AbodeDyePack = 'basic' | 'metal' | 'neon' | 'gradient'

export interface AbodeDyeDef {
  key: string
  title: string
  hue: number
  sat: number
  light: number
  mode: AbodeDyeMode
  hue2?: number
  pack: AbodeDyePack
}

const dye = (
  key: string,
  title: string,
  hue: number,
  sat: number,
  light: number,
  pack: AbodeDyePack = 'basic',
  mode: AbodeDyeMode = 'solid',
  hue2?: number,
): AbodeDyeDef => ({ key, title, hue, sat, light, mode, hue2, pack })

export const ABODE_DYES: AbodeDyeDef[] = [
  dye('original', 'Original', 0, 1, 0),
  dye('rose', 'Rose', 330, 1.2, 0.02),
  dye('tangerine', 'Tangerine', 25, 1.35, 0.02),
  dye('lemon', 'Lemon', 55, 1.25, 0.06),
  dye('mint', 'Mint', 150, 1.1, 0.06),
  dye('teal', 'Teal', 180, 1.25, -0.02),
  dye('sky', 'Sky', 205, 1.2, 0.04),
  dye('violet', 'Violet', 275, 1.25, -0.02),
  dye('ink', 'Midnight', 230, 0.6, -0.28),
  dye('pearl', 'Pearl', 0, 0.15, 0.18),
  dye('gold', 'Gold', 45, 1.1, 0.04, 'metal', 'metal'),
  dye('silver', 'Silver', 210, 0.12, 0.1, 'metal', 'metal'),
  dye('copper', 'Copper', 20, 0.9, -0.02, 'metal', 'metal'),
  dye('rose-gold', 'Rose Gold', 350, 0.6, 0.08, 'metal', 'metal'),
  dye('neon-pink', 'Neon Pink', 320, 2, 0.04, 'neon', 'neon'),
  dye('neon-lime', 'Neon Lime', 95, 2, 0.04, 'neon', 'neon'),
  dye('neon-cyan', 'Neon Cyan', 185, 2, 0.02, 'neon', 'neon'),
  dye('ombre-dusk', 'Dusk Ombre', 270, 1.2, 0, 'gradient', 'ombre', 20),
  dye('ombre-sea', 'Sea Ombre', 200, 1.2, 0.02, 'gradient', 'ombre', 150),
  dye('sunset', 'Sunset', 340, 1.3, 0.02, 'gradient', 'ombre', 45),
  dye('rainbow', 'Rainbow', 0, 1.35, 0.04, 'gradient', 'rainbow'),
]

export const ABODE_DYE_PACKS: {
  key: AbodeDyePack
  title: string
  price: number
}[] = [
  { key: 'basic', title: 'Everyday Dyes', price: 0 },
  { key: 'metal', title: 'Metallic Dyes', price: 150 },
  { key: 'neon', title: 'Neon Dyes', price: 120 },
  { key: 'gradient', title: 'Ombre & Rainbow Dyes', price: 250 },
]

export const ABODE_ROOM_SIZES = [6, 7, 8, 9, 10] as const
