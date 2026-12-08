/**
 * Memory duels for the worlds after Briar (Silas, 2026-12-07 PT: worlds
 * three to twelve "should get combat"). A hostile overworld site or a
 * dangerous dungeon room is fought on the same seeded spatial-weapon board
 * as Briar (./combat.ts) before its choices can be played. The cards are
 * the world's own painted memories from its realm gallery.
 */
import {
  createCombat,
  restoreCombat,
  seededRandom,
  type CombatState,
  type WeaponId,
} from './combat'
import { realmGallery } from './realmGallery'
import {
  NEUTRAL_TUNING,
  restoreTuning,
  tuneFight,
  type CombatTuning,
} from './profile'
import { DESIGNED_DUNGEON_ART } from '../memoryDungeonDeck'

export type DuelStakes = 'threat' | 'guardian' | 'climax'

export interface DuelFoe {
  name: string
  /** Where the fight happens, shown under the foe's name. */
  place: string
  /** Scene paintings to show as the foe's plate, first that loads wins. */
  art: string[]
}

export interface DuelRequest {
  key: string
  /** Campaign world number, 3 to 12. */
  world: number
  stakes: DuelStakes
  foe: DuelFoe
}

export interface DuelState extends DuelRequest {
  combat: CombatState
  images: string[]
  loadout: WeaponId[]
  /** Difficulty, keepsakes and companion level that tuned this duel; absent on older saves. */
  tuning?: CombatTuning
}

interface DuelTier {
  rows: number
  cols: number
  hp: number
  attack: number
  every: number
  playerHp: number
  focus: number
  loadout: WeaponId[]
}

const EARLY: DuelTier = {
  rows: 4,
  cols: 4,
  hp: 9,
  attack: 2,
  every: 4,
  playerHp: 9,
  focus: 2,
  loadout: ['twinblade', 'hammer', 'lantern'],
}

const MIDDLE: DuelTier = {
  rows: 4,
  cols: 5,
  hp: 11,
  attack: 2,
  every: 4,
  playerHp: 10,
  focus: 3,
  loadout: ['twinblade', 'hammer', 'spear', 'lantern'],
}

const LATE: DuelTier = {
  rows: 4,
  cols: 6,
  hp: 13,
  attack: 2,
  every: 4,
  playerHp: 10,
  focus: 3,
  loadout: ['twinblade', 'hammer', 'spear', 'staff', 'rapier', 'lantern'],
}

export function duelTier(world: number, stakes: DuelStakes): DuelTier {
  const base =
    world <= 6
      ? { ...EARLY, loadout: [...EARLY.loadout] }
      : world <= 8
        ? { ...MIDDLE, loadout: [...MIDDLE.loadout] }
        : { ...LATE, loadout: [...LATE.loadout] }
  if (world >= 5 && world <= 6 && !base.loadout.includes('spear'))
    base.loadout.splice(2, 0, 'spear')
  if (stakes === 'guardian') {
    base.hp += 3
    base.playerHp += 1
  }
  if (stakes === 'climax') {
    base.hp += 5
    base.playerHp += 2
    base.focus += 1
    if (base.cols < 6) base.cols += 1
  }
  return base
}

export function duelPairs(world: number, stakes: DuelStakes): number {
  const tier = duelTier(world, stakes)
  return Math.floor((tier.rows * tier.cols) / 2)
}

/** The world's own gallery paintings, with the designed deck as a floor. */
export function duelFaces(
  world: number,
  seed: number,
  pairs: number,
): string[] {
  const gallery = realmGallery(world).map((card) => card.artPath)
  const pool =
    gallery.length >= pairs
      ? gallery
      : [...gallery, ...DESIGNED_DUNGEON_ART.map((art) => art.imagePath)]
  const rand = seededRandom(seed ^ 0x5eed)
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  return shuffled.slice(0, pairs)
}

export function startDuel(
  request: DuelRequest,
  seed: number,
  tuning: CombatTuning = NEUTRAL_TUNING,
): DuelState {
  const tier = duelTier(request.world, request.stakes)
  const tuned = tuneFight(
    {
      enemy: {
        name: request.foe.name,
        hp: tier.hp,
        attack: tier.attack,
        every: tier.every,
      },
      playerHp: tier.playerHp,
      focus: tier.focus,
    },
    tuning,
  )
  const combat = createCombat({
    seed,
    rows: tier.rows,
    cols: tier.cols,
    enemy: tuned.enemy,
    playerHp: tuned.playerHp,
    focus: tuned.focus,
    guard: tuned.guard,
  })
  return {
    ...request,
    foe: { ...request.foe, art: [...request.foe.art] },
    combat,
    images: duelFaces(
      request.world,
      seed,
      duelPairs(request.world, request.stakes),
    ),
    loadout: tier.loadout,
    tuning: { ...tuning, keepsakes: [...tuning.keepsakes] },
  }
}

const STAKES: readonly DuelStakes[] = ['threat', 'guardian', 'climax']

/** A saved duel, validated; null when any part is unusable. */
export function restoreDuel(input: unknown): DuelState | null {
  if (!input || typeof input !== 'object') return null
  const saved = input as Partial<DuelState>
  if (typeof saved.key !== 'string' || !saved.key) return null
  if (
    !Number.isInteger(saved.world) ||
    (saved.world as number) < 3 ||
    (saved.world as number) > 12
  )
    return null
  if (!STAKES.includes(saved.stakes as DuelStakes)) return null
  const foe = saved.foe
  if (
    !foe ||
    typeof foe.name !== 'string' ||
    typeof foe.place !== 'string' ||
    !Array.isArray(foe.art) ||
    !foe.art.every((path) => typeof path === 'string')
  )
    return null
  const combat = restoreCombat(saved.combat)
  if (!combat) return null
  const tuning = restoreTuning(saved.tuning)
  if (!tuning) return null
  const tier = duelTier(saved.world as number, saved.stakes as DuelStakes)
  if (combat.rows !== tier.rows || combat.cols !== tier.cols) return null
  if (
    !Array.isArray(saved.images) ||
    saved.images.length !== Math.floor((tier.rows * tier.cols) / 2) ||
    !saved.images.every((path) => typeof path === 'string')
  )
    return null
  return {
    key: saved.key,
    world: saved.world as number,
    stakes: saved.stakes as DuelStakes,
    foe: { name: foe.name, place: foe.place, art: [...foe.art] },
    combat,
    images: [...saved.images],
    loadout: tier.loadout,
    tuning,
  }
}
