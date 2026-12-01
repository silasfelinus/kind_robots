// Mutant one-hit crews use identity-bound, optional telegraphs, never
// additional actors or mutations to the canonical saved terrain.
import { gridDistance, inside, tileAt, type TacticalMap } from './combat'
import type { Cell, TrainingState, Unit } from './training'

export const MUTANT_CREW_TELLS = {
  'mutant-fire': {
    crest: '◒',
    label: 'REDACTION WRAITH',
    warning: 'SOOT',
    tell: 'Marks a three-tile soot curtain. On the next rival turn smoke blocks ordinary shots through those tiles for one round. Find a different firing angle or rout the wraith.',
  },
  'mutant-air': {
    crest: '◇',
    label: 'CONFESSION CROW',
    warning: 'PERCH',
    tell: 'Marks a perch near the relay. If unoccupied when the crow arrives, it steals one earned hold round. Block the perch or rout the crow before it escapes.',
  },
  'mutant-earth': {
    crest: '▦',
    label: 'TENANT BRICK',
    warning: 'SCRAPE',
    tell: 'Scrapes at a marked breakable prop. Next rival turn it smashes the cover into rubble and hurts a hero still on the tile. Reposition or rout the brick.',
  },
  'mutant-water': {
    crest: '⚓',
    label: 'HARBOR REPOSSESSOR',
    warning: 'ANCHOR',
    tell: 'Marks a shore square for an anchor cable. A hero who stays cannot make a basic move during the next squad turn. Leave the square or rout the crab to sever the cable.',
  },
  'mutant-discipline': {
    crest: '✣',
    label: 'FOURFOLD FOIL',
    warning: 'FLOURISH',
    tell: 'Marks a nearby hero for a four-sword flourish. A hero still on that square cannot fire a basic shot next turn. Dodge the square or rout the mannequin.',
  },
  'mutant-genius': {
    crest: '⁙',
    label: 'DOMINO ORACLE',
    warning: 'DOMINO',
    tell: 'Marks three linked dots. The chain costs heroes on those squares one AP next squad turn. Step outside the row or rout the oracle.',
  },
  'mutant-birthright': {
    crest: '◎',
    label: 'CHARITY CHERUB',
    warning: 'HALO',
    tell: 'Marks a nearby rival for a one-hit shield. A basic shot from the cherub’s side of the shield line is intercepted by the cherub. Flank the protected ally or rout the cherub.',
  },
  'mutant-social': {
    crest: '☻',
    label: 'SMILE DEPUTY',
    warning: 'BADGE',
    tell: 'Marks a rival with a counterfeit friendly badge. Basic shots at that rival from more than one tile away are blocked for a round. Approach to inspect the badge or rout the deputy.',
  },
} as const
export type MutantCrewKind = keyof typeof MUTANT_CREW_TELLS

export function mutantCrewKind(unit: Unit): MutantCrewKind | null {
  if (
    unit.team !== 'rival' ||
    unit.maxHp !== 1 ||
    !unit.henchmanName ||
    unit.lieutenantName ||
    unit.henchmanType
  )
    return null
  return Object.prototype.hasOwnProperty.call(MUTANT_CREW_TELLS, unit.identity)
    ? (unit.identity as MutantCrewKind)
    : null
}

export function mutantCrewCells(
  state: TrainingState,
  kind: MutantCrewKind,
  center: Cell,
): Cell[] {
  if (!inside(state.map, center) || tileAt(state.map, center).wall) return []
  const offsets =
    kind === 'mutant-fire' || kind === 'mutant-genius' ? [-1, 0, 1] : [0]
  return offsets
    .map((dx) => ({ x: center.x + dx, y: center.y }))
    .filter(
      (point) => inside(state.map, point) && !tileAt(state.map, point).wall,
    )
}

export function mutantActiveAt(
  state: TrainingState,
  kind: MutantCrewKind,
  point: Cell,
): Unit | undefined {
  return state.units.find(
    (unit) =>
      unit.hp > 0 &&
      mutantCrewKind(unit) === kind &&
      unit.mutantCrewActive &&
      mutantCrewCells(state, kind, unit.mutantCrewActive).some(
        (cell) => gridDistance(cell, point) === 0,
      ),
  )
}

export function mutantCrewWarningAt(state: TrainingState, point: Cell) {
  for (const unit of state.units) {
    const kind = mutantCrewKind(unit)
    if (unit.hp <= 0 || !kind) continue
    if (
      unit.mutantCrewActive &&
      mutantCrewCells(state, kind, unit.mutantCrewActive).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    ) {
      if (kind === 'mutant-fire') return 'SMOKE'
      if (kind === 'mutant-water') return 'ROOTED'
      if (kind === 'mutant-discipline') return 'DISARMED'
      if (kind === 'mutant-birthright') return 'SHIELD'
      if (kind === 'mutant-social') return 'FRIEND?'
      if (kind === 'mutant-genius') return 'STUN'
    }
    if (
      unit.mutantCrewTarget &&
      mutantCrewCells(state, kind, unit.mutantCrewTarget).some(
        (cell) => gridDistance(cell, point) === 0,
      )
    )
      return MUTANT_CREW_TELLS[kind].warning
  }
  return null
}

export function mutantCrewWarningDescription(warning: string): string {
  const active: Record<string, string> = {
    SMOKE:
      'Smoke blocks ordinary shots through this tile. Change firing angle.',
    ROOTED: 'Anchor cable prevents a basic move from this tile. Rout the crab.',
    DISARMED:
      'Fourfold flourish prevents basic fire from this tile. Step away.',
    SHIELD: 'A live cherub intercepts a basic shot from its side of this tile.',
    'FRIEND?':
      'Counterfeit badge. Approach within one tile to reveal the target.',
    STUN: 'Domino chain has reduced the action points of heroes caught here.',
  }
  return (
    active[warning] ??
    Object.values(MUTANT_CREW_TELLS).find((tell) => tell.warning === warning)
      ?.tell ??
    ''
  )
}

/** Derived only for sight checks. Movement and save terrain remain unchanged. */
export function mutantShotMap(state: TrainingState): TacticalMap {
  const smoke = state.units.flatMap((unit) =>
    unit.hp > 0 &&
    mutantCrewKind(unit) === 'mutant-fire' &&
    unit.mutantCrewActive
      ? mutantCrewCells(state, 'mutant-fire', unit.mutantCrewActive)
      : [],
  )
  if (!smoke.length) return state.map
  const tiles = { ...state.map.tiles }
  for (const point of smoke)
    tiles[point.x + ',' + point.y] = { ...tileAt(state.map, point), wall: true }
  return { ...state.map, tiles }
}

export function mutantBadgeBlocks(
  state: TrainingState,
  shooter: Cell & { team?: string },
  target: Unit,
): boolean {
  return (
    shooter.team === 'squad' &&
    target.team === 'rival' &&
    gridDistance(shooter, target) > 1 &&
    !!mutantActiveAt(state, 'mutant-social', target)
  )
}

export function mutantShieldFor(
  state: TrainingState,
  shooter: Unit,
  target: Unit,
) {
  if (shooter.team !== 'squad' || target.team !== 'rival') return null
  const guard = mutantActiveAt(state, 'mutant-birthright', target)
  if (!guard || guard.id === target.id || gridDistance(guard, target) > 2)
    return null
  const dot =
    (guard.x - target.x) * (shooter.x - target.x) +
    (guard.y - target.y) * (shooter.y - target.y)
  return dot > 0 ? guard : null
}
