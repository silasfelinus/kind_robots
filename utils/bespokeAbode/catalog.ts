export type AbodeThemeKey =
  'haunted' | 'villain' | 'opulent' | 'kawaii' | 'conventional' | 'treehouse'

export type AbodeSurfaceKey =
  | 'goth-damask'
  | 'villain-steel'
  | 'opulent-marble'
  | 'kawaii-stars'
  | 'oak-planks'
  | 'treehouse-bark'
  | 'paint'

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
  category: 'seating' | 'tables' | 'storage' | 'lighting' | 'decor'
  src: string
  artImageId: number
  footprint: [number, number]
  fit: number
  symmetric: boolean
  glows?: boolean
}

export interface AbodeSurface {
  key: AbodeSurfaceKey
  title: string
  src: string | null
  artImageId: number | null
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
): AbodeItem => ({
  key,
  title,
  theme,
  category,
  src: `/bespoke-abode/items/${key}.webp`,
  artImageId,
  footprint,
  fit,
  symmetric,
  glows,
})

export const ABODE_ITEMS: AbodeItem[] = [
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

export const ABODE_ITEM_MAP: Record<string, AbodeItem> = Object.fromEntries(
  ABODE_ITEMS.map((entry) => [entry.key, entry]),
)

export const ABODE_THEME_MAP: Record<AbodeThemeKey, AbodeTheme> =
  Object.fromEntries(ABODE_THEMES.map((theme) => [theme.key, theme])) as Record<
    AbodeThemeKey,
    AbodeTheme
  >

export const ABODE_SURFACE_MAP: Record<AbodeSurfaceKey, AbodeSurface> =
  Object.fromEntries(
    ABODE_SURFACES.map((surface) => [surface.key, surface]),
  ) as Record<AbodeSurfaceKey, AbodeSurface>

export const ABODE_DYES: {
  key: string
  title: string
  hue: number
  sat: number
  light: number
}[] = [
  { key: 'original', title: 'Original', hue: 0, sat: 1, light: 0 },
  { key: 'rose', title: 'Rose', hue: 330, sat: 1.2, light: 0.02 },
  { key: 'tangerine', title: 'Tangerine', hue: 25, sat: 1.35, light: 0.02 },
  { key: 'lemon', title: 'Lemon', hue: 55, sat: 1.25, light: 0.06 },
  { key: 'mint', title: 'Mint', hue: 150, sat: 1.1, light: 0.06 },
  { key: 'teal', title: 'Teal', hue: 180, sat: 1.25, light: -0.02 },
  { key: 'sky', title: 'Sky', hue: 205, sat: 1.2, light: 0.04 },
  { key: 'violet', title: 'Violet', hue: 275, sat: 1.25, light: -0.02 },
  { key: 'ink', title: 'Midnight', hue: 230, sat: 0.6, light: -0.28 },
  { key: 'pearl', title: 'Pearl', hue: 0, sat: 0.15, light: 0.18 },
]

export const ABODE_ROOM_SIZES = [6, 7, 8, 9, 10] as const
