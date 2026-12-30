import { PRESENT_EPOCH, yearsAgo } from './time'

export type AtlasPalette = {
  ink: string
  seaDeep: string
  seaShallow: string
  landLow: string
  landHigh: string
  line: string
}

export type AtlasMap = {
  id: string
  kind: 'surveyed' | 'reconstructed'
  file: string
  moment: number
  caption: string
  credit: string
  source: string
  sampleVersion: string
  method: 'nearest-snapshot' | 'sea-level-scenario' | 'modern-reference'
  palette: AtlasPalette
}

const ROOT = '/timeline-of-everything/maps'
export const RELIEF_FILE = `${ROOT}/relief-today.webp`
export const TODAY_FILE = `${ROOT}/land-today.webp`

const palette = (
  ink: string,
  seaDeep: string,
  seaShallow: string,
  landLow: string,
  landHigh: string,
  line: string,
): AtlasPalette => ({ ink, seaDeep, seaShallow, landLow, landHigh, line })

const PALEOZOIC = palette(
  '#1c2417',
  '#17324a',
  '#4a9a9a',
  '#7a8a4a',
  '#d8cf94',
  '#d5f0e8',
)
const PERMIAN = palette(
  '#2b0f12',
  '#3b1420',
  '#9c4a3a',
  '#b5432c',
  '#f0a65a',
  '#ffd9a6',
)
const MESOZOIC = palette(
  '#0f2a2c',
  '#123150',
  '#4f9fb0',
  '#3f8a72',
  '#cfe0a0',
  '#dff5ee',
)
const CENOZOIC = palette(
  '#142414',
  '#0f3b3f',
  '#4fa08a',
  '#7f8f3c',
  '#ece39a',
  '#dff5d0',
)
const ICE = palette(
  '#1d2430',
  '#1b3550',
  '#86b3bf',
  '#8d8f7c',
  '#eef0e2',
  '#e4f3f5',
)
const TODAY = palette(
  '#2a1c14',
  '#123a46',
  '#5fa39a',
  '#b98a4e',
  '#f3e2b8',
  '#d9efe0',
)

const SLICES = [
  540, 520, 480, 440, 400, 360, 320, 290, 252, 220, 200, 170, 150, 120, 90, 66,
  50, 35, 20, 10,
]

const deepPalette = (ma: number) => {
  if (ma > 300) return PALEOZOIC
  if (ma > 230) return PERMIAN
  if (ma > 66) return MESOZOIC
  return CENOZOIC
}

export const ATLAS_MAPS: AtlasMap[] = [
  ...SLICES.map((ma): AtlasMap => ({
    id: `${ma}ma`,
    kind: 'reconstructed',
    file: `${ROOT}/land-${ma}ma.webp`,
    moment: yearsAgo(ma * 1e6),
    caption: `Continents as reconstructed for ${ma} million years ago. The thin lines are rotated modern outlines for orientation, not the ancient coastline.`,
    credit: 'PALEOMAP plate model, C. R. Scotese, via GPlates (CC BY 3.0)',
    source: 'https://github.com/GPlates/pygplates-tutorials',
    sampleVersion: `atlas-v1-${ma}ma`,
    method: 'nearest-snapshot',
    palette: deepPalette(ma),
  })),
  {
    id: 'ice-age',
    kind: 'reconstructed',
    file: `${ROOT}/land-ice-age.webp`,
    moment: yearsAgo(21_000),
    caption:
      'Coast drawn with the sea 125 m lower, as at the height of the last ice age. Ice sheets are not drawn.',
    credit: 'Computed from ETOPO20 sea-floor depths; relief by Natural Earth',
    source: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model',
    sampleVersion: 'atlas-v1-21ka-sea-level',
    method: 'sea-level-scenario',
    palette: ICE,
  },
  {
    id: 'today',
    kind: 'surveyed',
    file: TODAY_FILE,
    moment: PRESENT_EPOCH,
    caption:
      "Today's coastline and relief; political outlines are a separate layer.",
    credit: 'Natural Earth (public domain); depths from ETOPO20',
    source: 'https://www.naturalearthdata.com/',
    sampleVersion: 'atlas-v1-modern',
    method: 'modern-reference',
    palette: TODAY,
  },
]

const byId = new Map(ATLAS_MAPS.map((map) => [map.id, map]))

export function mapFor(moment: number): AtlasMap | null {
  const ago = PRESENT_EPOCH - moment
  if (ago > 545e6) return null
  if (ago <= 14_000) return byId.get('today')!
  if (ago <= 30_000) return byId.get('ice-age')!
  // The youngest plate-model sample is 10 Ma. Do not extrapolate it.
  if (ago < 5e6) return byId.get('today')!
  return ATLAS_MAPS.filter((map) => map.id.endsWith('ma')).reduce(
    (best, map) =>
      Math.abs(map.moment - moment) < Math.abs(best.moment - moment)
        ? map
        : best,
  )
}

export function mapCaption(map: AtlasMap, moment: number): string {
  const ago = PRESENT_EPOCH - moment
  if (map.method === 'modern-reference' && ago > 7_000)
    return "Today's coastline for orientation only; no dated reconstruction at this time."
  if (map.method === 'sea-level-scenario')
    return `${map.caption} A fixed scenario, not an interpolated coastline.`
  if (map.method === 'nearest-snapshot') {
    const delta = Math.abs(map.moment - moment) / 1e6
    const offset =
      delta < 0.05
        ? ''
        : ` The model date differs by about ${Number(delta.toFixed(1))} million years.`
    return `${map.caption} Nearest discrete model sample; no interpolation.${offset}`
  }
  return map.caption
}
