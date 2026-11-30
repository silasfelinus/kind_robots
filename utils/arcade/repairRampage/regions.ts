import type { Ramp } from '../snes'
export type BuildingKind = 'tower' | 'lighthouse' | 'chimney' | 'clock'
export type TownScene = {
  buildings: readonly BuildingKind[]
  palette: Ramp
  sky: readonly string[]
  crane: boolean
  lines: boolean
  par: number
  special: 'lamps' | 'bells' | null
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
export const sceneFor = (city: number) => FIRST_TOWNS[(city - 1) % 25] ?? null
export const dayPhase = (tick: number, par: number) =>
  Math.min(3, Math.floor((Math.max(0, tick) * 4) / Math.max(1, par)))
export const columnsFor = (kind: BuildingKind) =>
  kind === 'lighthouse' ? 1 : 3
