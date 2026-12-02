export const GREENHOUSE_UPGRADES = [
  { id: 'wide', label: 'WIDE UMBRELLA', cost: 5, effect: 'BLOOMS 25% WIDER' },
  { id: 'quick', label: 'QUICK SPROUT', cost: 5, effect: 'SHOTS 25% FASTER' },
  { id: 'pockets', label: 'DEEP POCKETS', cost: 7, effect: '+3 PER LAUNCHER' },
  {
    id: 'sunflower',
    label: 'SUNFLOWER',
    cost: 8,
    effect: 'BLOCKS HAIL EVERY 5S',
  },
  { id: 'net', label: 'VINE NET', cost: 6, effect: 'ONE SHIELD PER WAVE' },
  { id: 'pump', label: 'BARREL PUMP', cost: 4, effect: 'BARRELS FILL IN 2' },
] as const

export type GardenUpgrade = (typeof GREENHOUSE_UPGRADES)[number]['id']
export type Harvest = { earned: number; screen: 'greenhouse' | 'harvest' }
export type GreenhouseSave = {
  seeds: number
  upgrades: GardenUpgrade[]
  harvest?: Harvest
}

function seedCount(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
}

export function readGreenhouse(raw: unknown): GreenhouseSave | undefined {
  if (!raw || typeof raw !== 'object') return
  const { seeds, upgrades, harvest } = raw as Partial<GreenhouseSave>
  if (!seedCount(seeds) || !Array.isArray(upgrades)) return
  return {
    seeds,
    upgrades: GREENHOUSE_UPGRADES.filter(({ id }) => upgrades.includes(id)).map(
      ({ id }) => id,
    ),
    ...(harvest &&
    seedCount(harvest.earned) &&
    (harvest.screen === 'greenhouse' || harvest.screen === 'harvest')
      ? { harvest: { earned: harvest.earned, screen: harvest.screen } }
      : {}),
  }
}
