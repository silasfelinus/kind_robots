import type { Ramp } from '../snes'
export type BuildingKind =
  'tower' | 'lighthouse' | 'chimney' | 'clock' | 'pylon' | 'glass' | 'cinema'
export type TownScene = {
  buildings: readonly BuildingKind[]
  palette: Ramp
  sky: readonly string[]
  crane: boolean
  lines: boolean
  par: number
  special: 'lamps' | 'bells' | 'pylons' | 'marquee' | null
  transport?: 'cable' | 'bridge' | 'gondola'
  slope?: boolean
  mud?: boolean
}
const sea: Ramp = ['#172f4b', '#33546a', '#527d8c', '#8ebcb9', '#d5e6ca']
const brick: Ramp = ['#38263d', '#704248', '#a96751', '#d29b73', '#f7d4a2']
const harbour = (
  buildings: BuildingKind[],
  sky: string[],
  par: number,
  special: TownScene['special'] = null,
): TownScene => ({
  buildings,
  palette: sea,
  sky,
  crane: true,
  lines: false,
  par,
  special,
})
const old = (
  buildings: BuildingKind[],
  sky: string[],
  par: number,
  special: TownScene['special'] = null,
): TownScene => ({
  buildings,
  palette: brick,
  sky,
  crane: false,
  lines: true,
  par,
  special,
})
export const FIRST_TOWNS: readonly TownScene[] = [
  harbour(
    ['tower', 'lighthouse'],
    ['#173c65', '#457fa0', '#a1cbd4', '#ffe8ba'],
    2500,
  ),
  harbour(
    ['tower', 'tower'],
    ['#235575', '#639cae', '#d0e1d4', '#fae0b0'],
    2700,
  ),
  harbour(
    ['tower', 'lighthouse'],
    ['#27486f', '#6799b4', '#d7cab9', '#efbd9a'],
    2900,
  ),
  harbour(
    ['tower', 'lighthouse', 'tower'],
    ['#193d59', '#477e91', '#94b8b9', '#edc79a'],
    3300,
  ),
  harbour(
    ['tower', 'lighthouse', 'lighthouse'],
    ['#282952', '#73577d', '#cb9b9b', '#f7c58d'],
    3600,
    'lamps',
  ),
  old(['tower', 'chimney'], ['#513c6e', '#a86f80', '#dca181', '#f8d3a2'], 3000),
  old(['chimney', 'clock'], ['#44395e', '#8e6983', '#d5a18a', '#ffdfa7'], 3200),
  old(
    ['tower', 'clock', 'chimney'],
    ['#415f86', '#8698b4', '#e8c9b5', '#f7deaa'],
    3500,
  ),
  old(
    ['chimney', 'tower', 'clock'],
    ['#393e6f', '#7776a4', '#cda7bd', '#f4cea1'],
    3700,
  ),
  old(
    ['clock', 'chimney', 'tower'],
    ['#59405e', '#ad727e', '#efb295', '#ffe1a5'],
    4000,
    'bells',
  ),
]
const hill: Ramp = ['#233c33', '#42604a', '#678259', '#96ae75', '#e0e3a5']
const neon: Ramp = ['#24214c', '#3d4081', '#5269b1', '#8fc5d9', '#e0f9f3']
const storm: Ramp = ['#252843', '#424767', '#636e91', '#94a2c3', '#d9e2ed']
const late = (
  buildings: BuildingKind[],
  palette: Ramp,
  sky: string[],
  par: number,
  transport: TownScene['transport'],
  special: TownScene['special'] = null,
  slope = false,
  mud = false,
): TownScene => ({
  buildings,
  palette,
  sky,
  par,
  transport,
  special,
  slope,
  mud,
  crane: false,
  lines: false,
})
export const LATE_TOWNS: readonly TownScene[] = [
  late(
    ['tower', 'pylon', 'tower'],
    hill,
    ['#3f766c', '#88b58b', '#b9d1a3', '#f4e3a5'],
    4200,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['pylon', 'tower', 'pylon'],
    hill,
    ['#4e8b91', '#96bfb2', '#cbd9b1', '#f0deaa'],
    4400,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['chimney', 'pylon', 'tower'],
    hill,
    ['#4c6b6c', '#8d9e83', '#b9c296', '#e1dcb0'],
    4600,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['pylon', 'clock', 'tower'],
    hill,
    ['#475a72', '#9aa998', '#d7c6a6', '#eed1a1'],
    4800,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['pylon', 'tower', 'pylon'],
    hill,
    ['#334e61', '#718f86', '#b3c49d', '#e2d8a6'],
    5200,
    'cable',
    'pylons',
    true,
    true,
  ),
  late(
    ['glass', 'glass', 'cinema'],
    neon,
    ['#201d50', '#54438c', '#a462b4', '#f0a3c5'],
    5000,
    'bridge',
  ),
  late(
    ['cinema', 'glass', 'glass'],
    neon,
    ['#25214c', '#58407d', '#b15f95', '#f4bbaf'],
    5200,
    'gondola',
  ),
  late(
    ['glass', 'glass', 'glass'],
    neon,
    ['#171f4d', '#405b8a', '#7ca8c5', '#bfe9dd'],
    5400,
    'bridge',
  ),
  late(
    ['glass', 'cinema', 'glass'],
    neon,
    ['#10132f', '#22284f', '#514b92', '#946db9'],
    5700,
    'gondola',
  ),
  late(
    ['glass', 'cinema', 'glass'],
    neon,
    ['#241744', '#6d3d84', '#cf688d', '#ffd1b0'],
    6000,
    'bridge',
    'marquee',
  ),
  late(
    ['tower', 'pylon', 'glass'],
    storm,
    ['#181a34', '#343b5d', '#536384', '#8ca9ba'],
    5600,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['glass', 'clock', 'glass'],
    storm,
    ['#11152e', '#2e3555', '#626d8e', '#b3c0d0'],
    5800,
    'gondola',
  ),
  late(
    ['cinema', 'glass', 'chimney'],
    storm,
    ['#0c1129', '#2a3455', '#495575', '#8292b1'],
    6100,
    'bridge',
  ),
  late(
    ['lighthouse', 'pylon', 'glass'],
    storm,
    ['#111935', '#384563', '#677f96', '#aac2c9'],
    6400,
    'cable',
    null,
    true,
    true,
  ),
  late(
    ['lighthouse', 'glass', 'clock'],
    storm,
    ['#1f2546', '#48416b', '#977896', '#efc3a2'],
    6700,
    'bridge',
  ),
]
export const TOUR_SCENES = [...FIRST_TOWNS, ...LATE_TOWNS]
export const sceneFor = (city: number) => TOUR_SCENES[(city - 1) % 25] ?? null
export const dayPhase = (tick: number, par: number) =>
  Math.min(3, Math.floor((Math.max(0, tick) * 4) / Math.max(1, par)))
export const columnsFor = (kind: BuildingKind) =>
  kind === 'lighthouse' ? 1 : kind === 'pylon' ? 2 : 3
