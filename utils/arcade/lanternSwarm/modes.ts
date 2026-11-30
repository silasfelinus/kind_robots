import {
  WATCHES,
  ZONES,
  placeOf,
  type StagePlace,
  type GlowName,
} from './zones'
export type FestivalMode = 'festival' | 'duet' | 'endless' | 'gallery'
export type DuetSeat = {
  x: number
  alive: boolean
  safe: number
  respawn: number
  captured: boolean
  cone: boolean
  bTicks: number
}
export const duetSeat = (x: number): DuetSeat => ({
  x,
  alive: true,
  safe: 0,
  respawn: 0,
  captured: false,
  cone: false,
  bTicks: 0,
})
export const LINK_DISTANCE = 14
export const LINK_HALF = 18
// The endless route includes BOTH branches of each fork, not just one per lap.
export function endlessPlace(index: number): StagePlace {
  const n = Math.max(0, Math.floor(index))
  const zone = ZONES[Math.floor(n / 6) % ZONES.length]!
  const watch = WATCHES.findIndex((w) => w.includes(zone))
  return placeOf({
    lap: Math.floor(n / (6 * ZONES.length)) + 1,
    watch,
    branch: WATCHES[watch]!.indexOf(zone),
    stage: n % 6,
  })
}
export const galleryPlaces = () =>
  ZONES.map((zone) => {
    const watch = WATCHES.findIndex((w) => w.includes(zone))
    return placeOf({
      lap: 1,
      watch,
      branch: WATCHES[watch]!.indexOf(zone),
      stage: zone.stages.findIndex((s) => s.kind === 'glow'),
    })
  })
export function unlockedGlows(
  seen: ReadonlySet<GlowName>,
  cleared: boolean,
): StagePlace[] {
  return cleared
    ? galleryPlaces().filter(
        (p) => p.stage.kind === 'glow' && seen.has(p.stage.choreography),
      )
    : []
}
