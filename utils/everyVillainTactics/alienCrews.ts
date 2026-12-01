import { gridDistance, inside, lineOfSight, tileAt } from './combat'
import type { Cell, TrainingState, Unit } from './training'

export const ALIEN_CREW_TELLS = {
  'alien-fire': {
    crest: '☀',
    label: 'FLARE SKIFF',
    warning: 'BEAM',
    tell: 'Marks a five-tile row for a solar sweep. Leave the row or shelter in cover. After firing, the skiff retreats toward the edge.',
  },
  'alien-air': {
    crest: '☁',
    label: 'CLOUD CLERK',
    warning: 'CLAIM',
    tell: 'Marks a tile and adjacent flag. Stand on the flag to counter-sign. Otherwise entering the claimed tile costs an extra AP for one round.',
  },
  'alien-earth': {
    crest: '◇',
    label: 'DISPLAY GOBLIN',
    warning: 'EXHIBIT',
    tell: 'Marks a hero and corner clamp. Occupy the clamp or leave the marked square before the glass case locks basic movement for one turn.',
  },
  'alien-water': {
    crest: '♫',
    label: 'PEARL CHOIR',
    warning: 'PEARL',
    tell: 'Marks a listener. The song pulls an exposed hero one legal tile toward the nearest watery edge. Hunker down, find cover or step away.',
  },
  'alien-genius': {
    crest: '▤',
    label: 'PATENT PIP',
    warning: 'PATENT',
    tell: 'Marks a hero with a recharging reusable power. If still on the tile, the gadget is delayed one additional cooldown turn. Hunker down or leave.',
  },
  'alien-birthright': {
    crest: '◈',
    label: 'MIRROR PAGE',
    warning: 'MIRROR',
    tell: 'Marks two empty mirror destinations beside a hero. Block either to jam the hop. Otherwise the page arrives at the second mirror and attempts a flank shot.',
  },
  'alien-social': {
    crest: '♥',
    label: 'WELCOME MAT',
    warning: 'LINK',
    tell: 'Marks two heroes. Leave either square to break the introduction. Moving the linked pair apart costs one extra AP until the next rival turn or the emissary is routed.',
  },
} as const
export type AlienCrewKind = keyof typeof ALIEN_CREW_TELLS
export function alienCrewKind(unit: Unit): AlienCrewKind | null {
  if (
    unit.team !== 'rival' ||
    unit.maxHp !== 1 ||
    !unit.henchmanName ||
    unit.lieutenantName ||
    unit.henchmanType
  )
    return null
  return Object.prototype.hasOwnProperty.call(ALIEN_CREW_TELLS, unit.identity)
    ? (unit.identity as AlienCrewKind)
    : null
}
export function alienCrewCells(
  state: TrainingState,
  kind: AlienCrewKind,
  center: Cell,
) {
  if (!inside(state.map, center) || tileAt(state.map, center).wall) return []
  return (kind === 'alien-fire' ? [-2, -1, 0, 1, 2] : [0])
    .map((dx) => ({ x: center.x + dx, y: center.y }))
    .filter(
      (cell) =>
        inside(state.map, cell) &&
        !tileAt(state.map, cell).wall &&
        (gridDistance(center, cell) === 0 ||
          lineOfSight(state.map, center, cell)),
    )
}
export function alienActiveAt(
  state: TrainingState,
  kind: AlienCrewKind,
  point: Cell,
) {
  return state.units.find(
    (unit) =>
      unit.hp > 0 &&
      alienCrewKind(unit) === kind &&
      unit.alienCrewActive &&
      gridDistance(unit.alienCrewActive, point) === 0,
  )
}
export function alienMovementSurcharge(
  state: TrainingState,
  unit: Unit,
  destination: Cell,
) {
  if (unit.team !== 'squad') return 0
  let cost = alienActiveAt(state, 'alien-air', destination) ? 1 : 0
  for (const source of state.units) {
    if (
      source.hp <= 0 ||
      alienCrewKind(source) !== 'alien-social' ||
      !source.alienCrewLink?.includes(unit.id)
    )
      continue
    const partner = state.units.find(
      (other) =>
        other.hp > 0 &&
        other.id !== unit.id &&
        source.alienCrewLink?.includes(other.id),
    )
    if (
      partner &&
      gridDistance(destination, partner) > gridDistance(unit, partner)
    ) {
      cost++
      break
    }
  }
  return cost
}
export function alienCrewWarningAt(state: TrainingState, point: Cell) {
  for (const unit of state.units) {
    const kind = alienCrewKind(unit)
    if (!kind || unit.hp <= 0) continue
    if (unit.alienCrewActive && gridDistance(unit.alienCrewActive, point) === 0)
      return kind === 'alien-air' ? 'ANNEXED' : 'CASED'
    if (
      unit.alienCrewLink &&
      state.units.some(
        (hero) =>
          hero.hp > 0 &&
          unit.alienCrewLink?.includes(hero.id) &&
          gridDistance(hero, point) === 0,
      )
    )
      return 'TETHER'
    if (
      unit.alienCrewCounter &&
      gridDistance(unit.alienCrewCounter, point) === 0
    ) {
      if (kind === 'alien-air') return 'FLAG'
      if (kind === 'alien-earth') return 'CLAMP'
      if (kind === 'alien-social') return 'LINK'
      if (kind === 'alien-birthright') return 'MIRROR'
    }
    if (
      unit.alienCrewTarget &&
      alienCrewCells(state, kind, unit.alienCrewTarget).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    )
      return ALIEN_CREW_TELLS[kind].warning
  }
  return null
}
export function alienCrewWarningDescription(warning: string): string {
  const active: Record<string, string> = {
    ANNEXED: 'Entering this annexed tile costs one extra movement AP.',
    CASED:
      'The glass case prevents a basic move from this tile. Rout its goblin to release it.',
    TETHER:
      'Moving farther from the linked partner costs one extra movement AP.',
    FLAG: 'Stand on this flag before the claim resolves to counter-sign.',
    CLAMP: 'Stand on this corner clamp before the glass case seals.',
  }
  return (
    active[warning] ??
    Object.values(ALIEN_CREW_TELLS).find((tell) => tell.warning === warning)
      ?.tell ??
    ''
  )
}
