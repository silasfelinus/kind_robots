import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { CompanionId } from '~/utils/memoryDungeon/party'
import {
  MEMORY_PROFILE_KEY,
  companionLevel,
  keepsakeSlots,
  newProfile,
  profileTuning,
  restoreProfile,
  type CombatTuning,
  type MemoryDifficulty,
  type MemoryKeepsake,
  type MemoryProfile,
} from '~/utils/memoryDungeon/profile'
import {
  clearForNewGamePlus,
  type MemoryResetResult,
} from '~/utils/memoryDungeon/resetProgress'

/**
 * Rowan's run profile: difficulty, keepsakes from character creation,
 * companion experience and the New Game+ cycle. The store owns its
 * localStorage key; components never touch storage directly.
 */
export const useMemoryProfileStore = defineStore('memoryProfile', () => {
  const profile = ref<MemoryProfile>(newProfile())
  /** Set when a companion reaches a new level, for the board to celebrate. */
  const levelUp = ref<{ companion: CompanionId; level: number } | null>(null)
  let hydrated = false

  function storage(): Storage | null {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  function persist(): void {
    try {
      storage()?.setItem(MEMORY_PROFILE_KEY, JSON.stringify(profile.value))
    } catch {
      /* storage blocked: the profile still applies this session */
    }
  }

  function hydrate(): void {
    if (hydrated || !import.meta.client) return
    hydrated = true
    try {
      const raw = storage()?.getItem(MEMORY_PROFILE_KEY)
      profile.value = restoreProfile(raw ? JSON.parse(raw) : null)
    } catch {
      profile.value = newProfile()
    }
  }

  /** Re-read storage, e.g. after a reset or New Game+ rewrote it. */
  function reload(): void {
    hydrated = false
    hydrate()
  }

  const slots = computed(() => keepsakeSlots(profile.value.cycle))

  function setDifficulty(difficulty: MemoryDifficulty): void {
    hydrate()
    profile.value = { ...profile.value, difficulty }
    persist()
  }

  /** Toggle a keepsake; when every slot is full the oldest choice is put back. */
  function toggleKeepsake(keepsake: MemoryKeepsake): void {
    hydrate()
    const current = profile.value.keepsakes
    let next: MemoryKeepsake[]
    if (current.includes(keepsake)) next = current.filter((k) => k !== keepsake)
    else next = [...current, keepsake].slice(-slots.value)
    profile.value = { ...profile.value, keepsakes: next }
    persist()
  }

  /** Character creation is done; the run begins with these choices. */
  function finishCreation(): void {
    hydrate()
    profile.value = { ...profile.value, created: true }
    persist()
  }

  function xpFor(companion: CompanionId): number {
    return profile.value.companions[companion] ?? 0
  }

  function levelFor(companion: CompanionId): number {
    return companionLevel(xpFor(companion))
  }

  function grantCompanionXp(companion: CompanionId | null, amount: number) {
    hydrate()
    if (!companion || amount <= 0) return
    const before = levelFor(companion)
    profile.value = {
      ...profile.value,
      companions: {
        ...profile.value.companions,
        [companion]: Math.min(999, xpFor(companion) + amount),
      },
    }
    const after = levelFor(companion)
    if (after > before) levelUp.value = { companion, level: after }
    persist()
  }

  function tuning(companion: CompanionId | null): CombatTuning {
    hydrate()
    // A new fight is starting: the last fight's level-up has been seen.
    levelUp.value = null
    return profileTuning(profile.value, companion)
  }

  /**
   * Begin the next cycle: creation runs again with one more keepsake slot.
   * Companion experience, difficulty and the cycle count carry over.
   */
  function beginNewGamePlus(): void {
    hydrate()
    profile.value = {
      ...profile.value,
      created: false,
      cycle: Math.min(99, profile.value.cycle + 1),
    }
    persist()
  }

  /**
   * Clear the run (keeping endings, collections and this profile), then
   * begin the next cycle. The caller reloads the page so no live store can
   * write the old run back.
   */
  function startNewGamePlus(): MemoryResetResult {
    let result: MemoryResetResult
    try {
      result = clearForNewGamePlus(storage())
    } catch {
      result = 'unavailable'
    }
    if (result === 'reset') beginNewGamePlus()
    return result
  }

  return {
    profile,
    levelUp,
    slots,
    hydrate,
    reload,
    setDifficulty,
    toggleKeepsake,
    finishCreation,
    xpFor,
    levelFor,
    grantCompanionXp,
    tuning,
    beginNewGamePlus,
    startNewGamePlus,
  }
})
