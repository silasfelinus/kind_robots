import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  describeEvents,
  index as cellIndex,
  scout,
  strike,
  type Cell,
  type CombatState,
  type WeaponId,
} from '~/utils/memoryDungeon/combat'
import {
  restoreDuel,
  startDuel,
  type DuelRequest,
  type DuelState,
} from '~/utils/memoryDungeon/duels'
import { useQuestStore } from '~/stores/questStore'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'

export const MEMORY_DUEL_STORAGE_KEY = 'memory-dungeon-duels-v1'

/** Companion experience for a won duel, by what was at stake. */
const DUEL_XP = { threat: 1, guardian: 2, climax: 3 } as const

interface DuelSave {
  version: 1
  won: string[]
  losses: Record<string, number>
  active: DuelState | null
}

/**
 * Memory duels for worlds three to twelve: one fight at a time, the
 * encounters already won, and the reveal-then-turn-back timing Briar's
 * combat board expects (the same shown / pick / note / turnLocked shape).
 */
export const useMemoryDuelStore = defineStore('memoryDuel', () => {
  const won = ref<string[]>([])
  const losses = ref<Record<string, number>>({})
  const active = ref<DuelState | null>(null)
  const shown = ref<number[]>([])
  const pick = ref<number | null>(null)
  const note = ref('')
  const turnLocked = ref(false)
  const lastResult = ref<{ key: string; outcome: 'victory' | 'defeat' } | null>(
    null,
  )
  let hydrated = false
  let epoch = 0

  const fight = computed<CombatState | null>(() => active.value?.combat ?? null)

  function storage(): Storage | null {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  function persist(): void {
    const save: DuelSave = {
      version: 1,
      won: won.value,
      losses: losses.value,
      active: active.value,
    }
    try {
      storage()?.setItem(MEMORY_DUEL_STORAGE_KEY, JSON.stringify(save))
    } catch {
      /* storage full or blocked: the fight still plays this session */
    }
  }

  function hydrate(): void {
    if (hydrated || !import.meta.client) return
    hydrated = true
    let parsed: Partial<DuelSave> | null
    try {
      const raw = storage()?.getItem(MEMORY_DUEL_STORAGE_KEY)
      parsed = raw ? (JSON.parse(raw) as Partial<DuelSave>) : null
    } catch {
      parsed = null
    }
    if (!parsed || parsed.version !== 1) return
    won.value = Array.isArray(parsed.won)
      ? [...new Set(parsed.won.filter((key) => typeof key === 'string'))]
      : []
    losses.value = Object.fromEntries(
      Object.entries(parsed.losses ?? {}).filter(
        ([, count]) => Number.isInteger(count) && (count as number) > 0,
      ),
    ) as Record<string, number>
    const restored = restoreDuel(parsed.active)
    active.value =
      restored && restored.combat.outcome === 'fighting' ? restored : null
  }

  /** Rowan's chosen ally travels with him into every world's duels. */
  function activeCompanion() {
    return useMemoryWorldStore().state.party.active
  }

  function isWon(key: string): boolean {
    return won.value.includes(key)
  }

  function isActive(key: string): boolean {
    return active.value?.key === key
  }

  function begin(request: DuelRequest): void {
    hydrate()
    if (isWon(request.key) || turnLocked.value) return
    if (active.value?.key === request.key) return
    epoch++
    active.value = startDuel(
      request,
      Math.floor(Math.random() * 2 ** 31),
      useMemoryProfileStore().tuning(activeCompanion()),
    )
    shown.value = []
    pick.value = null
    lastResult.value = null
    note.value = `${request.foe.name} blocks the way. Match pairs to strike before its countdown reaches zero.`
    useQuestStore().record('memory-dungeon', 'duel-started')
    persist()
  }

  function retreat(): void {
    epoch++
    active.value = null
    shown.value = []
    pick.value = null
    turnLocked.value = false
    note.value = ''
    persist()
  }

  function settle(duel: DuelState): void {
    const outcome = duel.combat.outcome
    if (outcome === 'fighting') return
    active.value = null
    lastResult.value = { key: duel.key, outcome }
    if (outcome === 'victory') {
      if (!won.value.includes(duel.key)) won.value = [...won.value, duel.key]
      note.value = `${duel.foe.name} gives way. The choice is yours now.`
      useQuestStore().record('memory-dungeon', 'duel-won')
      useMemoryProfileStore().grantCompanionXp(
        activeCompanion(),
        DUEL_XP[duel.stakes],
      )
    } else {
      losses.value = {
        ...losses.value,
        [duel.key]: (losses.value[duel.key] ?? 0) + 1,
      }
      note.value = `${duel.foe.name} drives you back. Catch your breath and try again.`
    }
  }

  function resolve(next: CombatState): void {
    const duel = active.value
    if (!duel || next === duel.combat) return
    const events = next.log.slice(duel.combat.log.length)
    duel.combat = next
    const revealed = events.flatMap((event) =>
      event.type === 'reveal'
        ? event.cells.map((cell) => cellIndex(next.cols, cell))
        : [],
    )
    shown.value = revealed
    pick.value = null
    note.value = describeEvents(events)
    turnLocked.value = true
    const at = epoch
    persist()
    const finish = () => {
      if (at !== epoch) return
      shown.value = []
      turnLocked.value = false
      if (next.outcome !== 'fighting') settle(duel)
      persist()
    }
    if (typeof window === 'undefined') finish()
    else window.setTimeout(finish, revealed.length > 2 ? 1400 : 1000)
  }

  function scoutCell(cell: Cell): void {
    const duel = active.value
    if (!duel || turnLocked.value || duel.combat.outcome !== 'fighting') return
    const i = cellIndex(duel.combat.cols, cell)
    const card = duel.combat.cards[i]
    if (!card || card.pair === null || card.matched) return
    if (pick.value === null) {
      pick.value = i
      return
    }
    if (pick.value === i) {
      pick.value = null
      return
    }
    const first = pick.value
    resolve(
      scout(
        duel.combat,
        {
          row: Math.floor(first / duel.combat.cols),
          col: first % duel.combat.cols,
        },
        cell,
      ),
    )
  }

  function strikeWith(weapon: WeaponId, anchor: Cell, rotation: number): void {
    const duel = active.value
    if (!duel || turnLocked.value || !duel.loadout.includes(weapon)) return
    pick.value = null
    resolve(strike(duel.combat, weapon, anchor, rotation))
  }

  return {
    won,
    losses,
    active,
    fight,
    shown,
    pick,
    note,
    turnLocked,
    lastResult,
    hydrate,
    isWon,
    isActive,
    begin,
    retreat,
    scoutCell,
    strikeWith,
  }
})
