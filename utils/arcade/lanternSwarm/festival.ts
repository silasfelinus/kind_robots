import { WATCHES, ZONES, type Kind, type GlowName, type Route } from './zones'
import { CHARMS, type CharmKind } from './flock'
export const MEDALS = { perfect: 1, flock: 2, noDust: 4 } as const
export const WORKSHOP = [
  { id: 'twin', label: 'TWIN LANTERN', cost: 3, hint: 'START WITH TWIN BEAMS' },
  { id: 'life', label: 'EXTRA LANTERN', cost: 2, hint: 'ADD ONE SPARE' },
  { id: 'gauge', label: 'WIDER GLOW', cost: 4, hint: 'CAPACITY +50' },
  {
    id: 'charm',
    label: 'FESTIVAL CHARM',
    cost: 2,
    hint: 'START WITH A PAPER CRANE',
  },
  { id: 'hint', label: 'ROUTE SCOUT', cost: 1, hint: 'SHOW CHARM TIPS' },
] as const
export type WorkshopId = (typeof WORKSHOP)[number]['id']
export type LanternSave = {
  v: 1
  watch: number
  branch: number
  score: number
  lives: number
  tokens: number
  twin: boolean
  gaugeBoost: boolean
  routeHint: boolean
  gauge: number
  flock: Kind[]
  charm?: { kind: CharmKind; ticks: number }
  perfectWatches: number
  dawnFlock: boolean
  shots: number
  hits: number
  medals: Record<string, number>
  seen: GlowName[]
  ending?: 'dawn' | 'true'
  finished?: boolean
  galleryUnlocked?: boolean
  galleryBest?: Partial<Record<GlowName, number>>
}
const kinds: Kind[] = [
  'moth',
  'luna',
  'queen',
  'escort',
  'cocoon',
  'sparker',
  'skimmer',
  'duster',
  'moonlet',
  'static',
  'puffer',
  'comet',
  'mirror',
  'pendulum',
  'chime',
  'moon',
  'mimic',
]
const glowNames = ZONES.flatMap((z) =>
  z.stages.flatMap((s) => (s.kind === 'glow' ? [s.choreography] : [])),
)
const integer = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max
export const medalKey = (zone: string, index: number) => zone + ':' + index
export function readLanternSave(raw: unknown): LanternSave | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const s = raw as Record<string, unknown>
  if (
    s.v !== 1 ||
    !integer(s.watch, 0, WATCHES.length - 1) ||
    !integer(s.branch, 0, WATCHES[s.watch]!.length - 1) ||
    !integer(s.score, 0, 10_000_000) ||
    !integer(s.lives, 1, 99)
  )
    return null
  const medals: Record<string, number> = {}
  if (s.medals && typeof s.medals === 'object')
    for (const z of ZONES)
      for (let i = 0; i < z.stages.length; i++) {
        const key = medalKey(z.id, i)
        const bits = (s.medals as Record<string, unknown>)[key]
        if (integer(bits, 1, 7)) medals[key] = bits
      }
  const flock = Array.isArray(s.flock)
    ? s.flock.filter((x): x is Kind => kinds.includes(x)).slice(0, 4)
    : []
  const seen = Array.isArray(s.seen)
    ? [...new Set(s.seen.filter((x): x is GlowName => glowNames.includes(x)))]
    : []
  const galleryBest: Partial<Record<GlowName, number>> = {}
  if (s.galleryBest && typeof s.galleryBest === 'object')
    for (const name of glowNames) {
      const n = (s.galleryBest as Record<string, unknown>)[name]
      if (integer(n, 0, 40)) galleryBest[name] = n
    }
  const c = s.charm as { kind: CharmKind; ticks: number } | undefined
  const charm =
    c && Object.hasOwn(CHARMS, c.kind) && integer(c.ticks, 1, 900)
      ? { kind: c.kind, ticks: c.ticks }
      : undefined
  return {
    v: 1,
    watch: s.watch,
    branch: s.branch,
    score: s.score,
    lives: s.lives,
    tokens: integer(s.tokens, 0, 999) ? s.tokens : 0,
    twin: s.twin === true,
    gaugeBoost: s.gaugeBoost === true,
    routeHint: s.routeHint === true,
    gauge:
      typeof s.gauge === 'number' && Number.isFinite(s.gauge)
        ? Math.max(0, Math.min(s.gaugeBoost === true ? 150 : 100, s.gauge))
        : 100,
    flock,
    perfectWatches: integer(s.perfectWatches, 0, s.watch)
      ? s.perfectWatches
      : 0,
    dawnFlock: s.watch === 4 && s.dawnFlock === true,
    shots: integer(s.shots, 0, 1_000_000) ? s.shots : 0,
    hits: integer(s.hits, 0, 1_000_000) ? s.hits : 0,
    medals,
    seen,
    ...(s.galleryUnlocked === true ? { galleryUnlocked: true } : {}),
    galleryBest,
    ...(charm ? { charm } : {}),
    ...(s.ending === 'true' || s.ending === 'dawn' ? { ending: s.ending } : {}),
    ...(s.finished === true ? { finished: true } : {}),
  }
}
export function watchRoute(s: LanternSave): Route {
  return { lap: 1, watch: s.watch, branch: s.branch, stage: 0 }
}
export function festivalEnding(
  dawnFlock: boolean,
  perfectWatches: number,
): 'dawn' | 'true' {
  return dawnFlock && perfectWatches === WATCHES.length ? 'true' : 'dawn'
}
export function stageMedals(perfect: boolean, flock: number, dustHits: number) {
  return (
    (perfect ? MEDALS.perfect : 0) |
    (flock === 4 ? MEDALS.flock : 0) |
    (dustHits === 0 ? MEDALS.noDust : 0)
  )
}
