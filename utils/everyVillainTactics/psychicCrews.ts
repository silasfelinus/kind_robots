import { chanceFrom, gridDistance, inside, tileAt } from './combat'
import { mutantShotMap } from './mutantCrews'
import type { Cell, TrainingState, Unit } from './training'

export const PSYCHIC_CREW_TELLS = {
  'psychic-fire': {
    crest: '☾',
    label: 'BEDTIME MATCH',
    warning: 'NIGHTMARE',
    tell: 'Marks a nightmare beside a hero. It burns on the next rival turn and hurts a hero entering the tile. Rescue a nearby civilian or leave the marked tile.',
  },
  'psychic-air': {
    crest: '↑',
    label: 'LIFT BAILIFF',
    warning: 'LIFT',
    tell: 'Marks cover and an adjacent receipt. Occupy the receipt to cancel. Otherwise the cover is suspended for one round, exposing shots.',
  },
  'psychic-earth': {
    crest: '◇',
    label: 'CONFESSION COBBLE',
    warning: 'SECRET',
    tell: 'Marks a vibrating square. A hero still there loses focus and is suppressed next turn. Leave the seam or hunker down.',
  },
  'psychic-water': {
    crest: '≈',
    label: 'APOLOGY BOAT',
    warning: 'LETTER',
    tell: 'Marks a destination. Occupy it before the boat arrives to intercept the letter; otherwise crossing into the grief pool costs an extra AP for one round.',
  },
  'psychic-discipline': {
    crest: '▤',
    label: 'BOOKSHADE',
    warning: 'SHELF',
    tell: 'Marks a landing beyond one obstruction. Occupy the landing to block the jump; otherwise the bookshade phases through and tags a nearby hero.',
  },
  'psychic-genius': {
    crest: '◉',
    label: 'THOUGHTBUBBLE',
    warning: 'PREDICT',
    tell: 'Predicts an empty destination. Moving onto it marks the hero for rival fire. Choose another square or rout the predictor.',
  },
  'psychic-birthright': {
    crest: '◷',
    label: 'TOMORROW RAVEN',
    warning: 'FORECAST',
    tell: 'Marks an exact future strike square. Next rival turn the raven swoops and damages a hero still there. Change position or guard.',
  },
  'psychic-social': {
    crest: '!',
    label: 'RUMOR MITE',
    warning: 'RUMOR',
    tell: 'Marks a rival with a false accusation. For one round, a clear basic shot from farther than one tile redirects to the ink-pawed decoy. Approach to inspect or rout the mite.',
  },
} as const
export type PsychicCrewKind = keyof typeof PSYCHIC_CREW_TELLS
export function psychicCrewKind(unit: Unit): PsychicCrewKind | null {
  if (
    unit.team !== 'rival' ||
    unit.maxHp !== 1 ||
    !unit.henchmanName ||
    unit.lieutenantName ||
    unit.henchmanType
  )
    return null
  return Object.prototype.hasOwnProperty.call(PSYCHIC_CREW_TELLS, unit.identity)
    ? (unit.identity as PsychicCrewKind)
    : null
}
export function psychicActiveAt(
  state: TrainingState,
  kind: PsychicCrewKind,
  point: Cell,
) {
  return state.units.find(
    (unit) =>
      unit.hp > 0 &&
      psychicCrewKind(unit) === kind &&
      unit.psychicCrewActive &&
      gridDistance(unit.psychicCrewActive, point) === 0,
  )
}
export function psychicCrewWarningAt(state: TrainingState, point: Cell) {
  for (const unit of state.units) {
    const kind = psychicCrewKind(unit)
    if (!kind || unit.hp <= 0) continue
    if (
      unit.psychicCrewActive &&
      gridDistance(unit.psychicCrewActive, point) === 0
    ) {
      if (kind === 'psychic-fire') return 'BURNING'
      if (kind === 'psychic-air') return 'NO COVER'
      if (kind === 'psychic-water') return 'GRIEF'
      if (kind === 'psychic-social') return 'DECOY'
    }
    if (
      unit.psychicCrewCounter &&
      gridDistance(unit.psychicCrewCounter, point) === 0
    )
      return 'RECEIPT'
    if (
      unit.psychicCrewTarget &&
      gridDistance(unit.psychicCrewTarget, point) === 0
    )
      return PSYCHIC_CREW_TELLS[kind].warning
  }
  return null
}
export function psychicCrewWarningDescription(warning: string): string {
  const active: Record<string, string> = {
    BURNING:
      'Entering this nightmare tile deals one damage. Rout the match to extinguish it.',
    'NO COVER':
      'Cover is suspended until the next rival turn or the bailiff is routed.',
    GRIEF: 'Entering the grief pool costs one extra movement AP.',
    DECOY:
      'A distant basic shot may be redirected to the visible Rumor Mite. Approach within one tile or shoot the mite directly.',
    RECEIPT:
      'Occupy this receipt before the lift resolves to keep the cover in place.',
  }
  return (
    active[warning] ??
    Object.values(PSYCHIC_CREW_TELLS).find((tell) => tell.warning === warning)
      ?.tell ??
    ''
  )
}
// Temporary cover is a view of shot geometry; never modify the saved map.
export function psychicShotMap(state: TrainingState) {
  const base = mutantShotMap(state)
  const tiles = { ...base.tiles }
  let changed = false
  for (const unit of state.units) {
    const point = unit.psychicCrewActive
    if (unit.hp <= 0 || psychicCrewKind(unit) !== 'psychic-air' || !point)
      continue
    const { cover, ...bare } = tileAt(base, point)
    if (cover) {
      tiles[point.x + ',' + point.y] = bare
      changed = true
    }
  }
  return changed ? { ...base, tiles } : base
}
export function psychicDecoyFor(
  state: TrainingState,
  shooter: Unit,
  target: Unit,
) {
  if (
    shooter.team !== 'squad' ||
    target.team !== 'rival' ||
    gridDistance(shooter, target) <= 1
  )
    return undefined
  const source = psychicActiveAt(state, 'psychic-social', target)
  if (!source || source.id === target.id) return undefined
  return chanceFrom(psychicShotMap(state), shooter, source).clear
    ? source
    : undefined
}
export function psychicShelfLandings(
  state: TrainingState,
  enemy: Unit,
): Cell[] {
  return [
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: 1 },
  ]
    .map((offset) => ({
      middle: { x: enemy.x + offset.x, y: enemy.y + offset.y },
      landing: { x: enemy.x + 2 * offset.x, y: enemy.y + 2 * offset.y },
    }))
    .filter(
      ({ middle, landing }) =>
        inside(state.map, middle) &&
        inside(state.map, landing) &&
        !!tileAt(state.map, middle).wall &&
        !tileAt(state.map, landing).wall &&
        !state.units.some(
          (unit) => unit.hp > 0 && gridDistance(unit, landing) === 0,
        ),
    )
    .map(({ landing }) => landing)
}
