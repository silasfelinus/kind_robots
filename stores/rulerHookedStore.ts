// stores/rulerHookedStore.ts
//
// The Ruler Hooked playthrough store. A thin Pinia setup-store over the verified
// framework-free engine: active RunSave + current card + current fishing encounter,
// persisted through the localStorage SaveStore.

import { defineStore } from 'pinia'
import { RULER_HOOKED_CONTENT as BUNDLE } from '~/utils/rulerHooked/content'
import { createRun } from '~/utils/rulerHooked/newGame'
import { canFishAt, currentFishingRegion } from '~/utils/rulerHooked/fish'
import { FISHING_LOCATIONS } from '~/utils/rulerHooked/fishingLocations'
import { readCourtCheckpoint } from '~/utils/rulerHooked/courtCheckpoint'
import {
  readQuizCheckpoint,
  validQuizCheckpoint,
} from '~/utils/rulerHooked/quizCheckpoint'
import {
  classicCheckpoint,
  readClassicCheckpoint,
} from '~/utils/rulerHooked/fishingCheckpoint'
import {
  advanceAfterFishingAttempt,
  takeTurn,
  eligibleEnding,
  dismissedFinaleFlag,
} from '~/utils/rulerHooked/loop'
import {
  resolveChoice,
  applyEffect,
  cloneSave,
} from '~/utils/rulerHooked/applyEffects'
import { cycleTime, resolveScene } from '~/utils/rulerHooked/compositor'
import { makeRng } from '~/utils/rulerHooked/seed'
import {
  startFishingEncounter,
  applyFishingStop,
  fishingEncounterFinished,
  type FishingEncounter,
} from '~/utils/rulerHooked/encounter'
import {
  applySimpleFishingStop,
  applySimpleReel,
  simpleFishingFinished,
  startSimpleFishing,
  type SimpleFishingEncounter,
  type ReelInput,
} from '~/utils/rulerHooked/simpleFishing'
import {
  loadIndex,
  loadScrapbook,
  loadSave,
  writeSave,
  renameSlot as renameSlotStore,
  deleteSlot as deleteSlotStore,
  setActive,
  makeSaveId,
  restoreRoyalBackup,
  setRoyalSaveScope,
  guestRoyalBackup,
} from '~/utils/rulerHooked/save'
import {
  putPortrait,
  deletePortrait,
  makePortraitId,
} from '~/utils/rulerHooked/portraitStore'
import { HERO_RULER_PRESET_ID } from '~/utils/rulerHooked/rulerPresets'
import {
  purchaseGearFor,
  purchaseKingdomFor,
  shopAvailable,
} from '~/utils/rulerHooked/economy'
import {
  ADVISOR_CHARACTER_SLUG,
  currentAdvisorLine,
  type AdvisorLine,
} from '~/utils/rulerHooked/advisor'
import {
  dayNumber,
  hearProclamation as hearProclamationFor,
  pendingProclamation,
} from '~/utils/rulerHooked/dailyEvents'
import {
  learn as learnLesson,
  skipAll as skipAllLessons,
} from '~/utils/rulerHooked/tutorial'
import {
  rulerHookedCatchDeeds,
  rulerHookedChoiceDeeds,
  rulerHookedEndingDeeds,
} from '~/utils/rulerHooked/achievements'
import { useAchievementStore } from './achievementStore'
import { useUserStore } from './userStore'
import { useQuestStore } from './questStore'
import { mergeRoyalQuestProgress } from '~/utils/rulerHooked/questProgress'
import type {
  Card,
  CatchResult,
  CharacterRef,
  FishingRegion,
  RunSave,
  SaveSlotMeta,
  QuizFishingCheckpoint,
} from '~/types/ruler-hooked'

import type { RoyalScrapbook } from '~/utils/rulerHooked/scrapbook'
import type { RoyalBackup } from '~/utils/rulerHooked/accountBackup'

const nowStamp = (): string => new Date().toISOString()

/** Site achievements, awarded at the deed (never from init or loadSlot). */
function award(codes: readonly string[]) {
  if (!codes.length) return
  const achievements = useAchievementStore()
  for (const code of codes) void achievements.rewardAchievementByCode(code)
}

export const useRulerHookedStore = defineStore('rulerHooked', () => {
  const user = useUserStore()
  const quests = useQuestStore()
  const recordQuest = (metric: string) => quests.record('ruler-hooked', metric)
  let scopeGeneration = 0
  const bundle = BUNDLE
  const save = ref<RunSave | null>(null)
  const activeCard = ref<Card | null>(null)
  const activeArcId = ref<string | null>(null)
  const pendingEnding = ref<string | null>(null)
  const activeFishing = ref<SimpleFishingEncounter | null>(null)
  const activeClassicFishing = ref<FishingEncounter | null>(null)
  const lastCatch = ref<CatchResult | null>(null)
  const lastEscape = ref<{ fishName: string; cue: string } | null>(null)
  const fishingRevealPending = ref(false)
  const slots = ref<SaveSlotMeta[]>([])
  const scrapbook = ref<RoyalScrapbook>({})

  const scene = computed(() =>
    save.value ? resolveScene(save.value, bundle.regions) : null,
  )
  /** Today's unheard Town Crier proclamation (dailyEvents.ts), if any. */
  const proclamation = computed(() => pendingProclamation(save.value))
  const day = computed(() => (save.value ? dayNumber(save.value) : 1))
  const timeOfDay = computed(() => cycleTime(save.value?.turnCount ?? 0))

  const canFish = computed(
    () =>
      !!save.value &&
      !proclamation.value &&
      !activeCard.value &&
      !activeFishing.value &&
      !pendingEnding.value &&
      save.value.status === 'ACTIVE',
  )

  /** The standing advisor's Character record (ruler-hooked/t-028) -- present
   *  every reign, independent of which card/arc is active. */
  const advisorCharacter = computed<CharacterRef | undefined>(() =>
    bundle.characters.find((c) => c.slug === ADVISOR_CHARACTER_SLUG),
  )
  /** What the advisor is currently saying -- a pure function of save +
   *  transient play state, recomputed whenever any of it changes. */
  const advisorLine = computed<AdvisorLine | null>(() =>
    save.value
      ? currentAdvisorLine(bundle, save.value, {
          lastCatch: lastCatch.value,
          lastEscape: lastEscape.value,
          pendingEnding: pendingEnding.value,
        })
      : null,
  )
  /** Whether this reign's once-per-reign opening (t-028) still needs showing. */
  const showOpening = computed(() => !!save.value && !save.value.openingSeen)

  function refreshSlots() {
    slots.value = loadIndex().slots
    scrapbook.value = loadScrapbook()
  }

  function dismissFishingReveal() {
    fishingRevealPending.value = false
  }

  function clearTransientPlayState() {
    dismissFishingReveal()
    activeCard.value = null
    activeArcId.value = null
    pendingEnding.value = null
    activeFishing.value = null
    activeClassicFishing.value = null
    lastCatch.value = null
    lastEscape.value = null
  }

  function restoreCourtState() {
    clearTransientPlayState()
    if (!save.value) return
    const checkpoint = readCourtCheckpoint(bundle, save.value)
    activeCard.value = checkpoint.card
    activeArcId.value = checkpoint.arcId
    pendingEnding.value = checkpoint.ending
    if (!activeCard.value && !pendingEnding.value) {
      const encounter = readClassicCheckpoint(save.value)
      if (encounter) {
        activeFishing.value = startSimpleFishing(save.value)
        activeClassicFishing.value = encounter
      } else if (readQuizCheckpoint(save.value)) {
        activeFishing.value = startSimpleFishing(save.value)
      }
    }
  }

  /** Load the last active slot (or leave null for the title screen). */
  function init() {
    scopeGeneration++
    setRoyalSaveScope(user.authenticatedUserId)
    quests.load('ruler-hooked')
    save.value = null
    clearTransientPlayState()
    refreshSlots()
    const idx = loadIndex()
    if (idx.activeSaveId) {
      const s = loadSave(idx.activeSaveId)
      if (s) {
        save.value = s
        restoreCourtState()
      }
    }
  }

  /**
   * `presetId` picks a ruler cosmetic preset (defaults to the hero preset);
   * `customPortraitFile` — when supplied — is downscaled and stored locally
   * (portraitStore.ts, IndexedDB) and takes priority over `presetId` for
   * display (t-021). A failed/unavailable portrait import (e.g. IndexedDB
   * blocked by a privacy setting) silently falls back to the preset instead
   * of blocking new-game creation.
   */
  async function newGame(
    name: string,
    rulerName: string,
    honorific = 'Ruler',
    opts: { presetId?: string; customPortraitFile?: File } = {},
  ) {
    const generation = scopeGeneration
    const stamp = nowStamp()
    const saveId = makeSaveId(stamp, rulerName + slots.value.length)
    let customPortraitId: string | undefined
    if (opts.customPortraitFile) {
      const id = makePortraitId(`${saveId}:${opts.customPortraitFile.name}`)
      customPortraitId =
        (await putPortrait(opts.customPortraitFile, id)) ?? undefined
    }
    if (generation !== scopeGeneration) return
    const run = createRun(bundle, {
      saveId,
      name: name || `${honorific} ${rulerName}'s reign`,
      seed: `${rulerName}-${saveId}`,
      rulerName,
      honorific,
      stamp,
      presetId: opts.presetId,
      customPortraitId,
    })
    save.value = run
    clearTransientPlayState()
    writeSave(run, stamp)
    refreshSlots()
    award(
      customPortraitId
        ? ['ruler-hooked-crowned', 'ruler-hooked-own-face']
        : ['ruler-hooked-crowned'],
    )
  }

  /**
   * Change the active save's ruler cosmetics after creation ("cosmetic-only
   * by design, so there is no reason to lock them at creation" — t-021).
   * Replaces (rather than merges) any previous custom portrait, deleting the
   * old blob so switching presets/portraits repeatedly doesn't leak storage.
   */
  async function updateCosmetics(opts: {
    presetId?: string
    customPortraitFile?: File
  }) {
    if (!save.value) return
    const generation = scopeGeneration
    const activeId = save.value.saveId
    const prevPortraitId = save.value.ruler.cosmetics?.customPortraitId
    let customPortraitId: string | undefined
    if (opts.customPortraitFile) {
      const id = makePortraitId(
        `${save.value.saveId}:${nowStamp()}:${opts.customPortraitFile.name}`,
      )
      customPortraitId =
        (await putPortrait(opts.customPortraitFile, id)) ?? undefined
    }
    if (generation !== scopeGeneration || save.value?.saveId !== activeId)
      return
    save.value.ruler.cosmetics = {
      ...save.value.ruler.cosmetics,
      presetId:
        opts.presetId ??
        save.value.ruler.cosmetics?.presetId ??
        HERO_RULER_PRESET_ID,
      // Explicitly picking a preset (no new file) clears any prior custom
      // portrait so the preset actually takes visual effect.
      customPortraitId:
        customPortraitId ?? (opts.presetId ? undefined : prevPortraitId),
    }
    if (
      prevPortraitId &&
      prevPortraitId !== save.value.ruler.cosmetics.customPortraitId
    ) {
      void deletePortrait(prevPortraitId)
    }
    persist()
    if (customPortraitId) award(['ruler-hooked-own-face'])
  }

  function loadSlot(saveId: string) {
    const s = loadSave(saveId)
    if (!s) return
    save.value = s
    restoreCourtState()
    setActive(saveId)
    refreshSlots()
  }

  /** Select a deterministic fish and enter its beat-based encounter. */
  const fishingRegion = computed(() =>
    save.value ? currentFishingRegion(save.value) : 'lake',
  )
  const fishingLocationName = computed(
    () => FISHING_LOCATIONS[fishingRegion.value].name,
  )

  function selectFishingRegion(region: FishingRegion): boolean {
    if (!save.value || !canFish.value || !canFishAt(save.value, region))
      return false
    save.value.fishingRegion = region
    dismissFishingReveal()
    lastCatch.value = null
    lastEscape.value = null
    persist()
    return true
  }

  function startFishing(mode: 'classic' | 'quiz' = 'classic') {
    if (!save.value || !canFish.value) return
    save.value.fishingRegion = currentFishingRegion(save.value)
    dismissFishingReveal()
    lastCatch.value = null
    lastEscape.value = null
    activeFishing.value = startSimpleFishing(save.value)
    activeClassicFishing.value =
      mode === 'classic' ? startFishingEncounter(save.value) : null
    save.value.pendingQuizFishing =
      mode === 'quiz'
        ? { encounterId: startFishingEncounter(save.value).id }
        : undefined
    persist()
  }

  function saveQuizCheckpoint(checkpoint: QuizFishingCheckpoint): boolean {
    if (
      !save.value ||
      !activeFishing.value ||
      activeClassicFishing.value ||
      !validQuizCheckpoint(checkpoint) ||
      checkpoint.encounterId !== save.value.pendingQuizFishing?.encounterId
    )
      return false
    save.value.pendingQuizFishing = checkpoint
    persist()
    return true
  }

  function switchQuizToClassic() {
    if (!save.value || !activeFishing.value || activeClassicFishing.value)
      return
    activeClassicFishing.value = startFishingEncounter(save.value)
    persist()
  }

  /** One input on every beat: the visual stop bar resolves reel/slack/wait.
   * The canonical encounter preserves species-specific behavior, rarity,
   * gear bonuses and deterministic recorded stop positions. */
  function classicStop(position: number) {
    if (!activeClassicFishing.value || !activeFishing.value) return
    const next = applyFishingStop(activeClassicFishing.value, position)
    activeClassicFishing.value = next
    if (!fishingEncounterFinished(next)) {
      persist()
      return
    }
    activeClassicFishing.value = null
    advanceFishing({
      ...activeFishing.value,
      stage: next.phase === 'LANDED' ? 'LANDED' : 'ESCAPED',
      progress: next.progress,
      tension: next.tension,
      cue: next.cue,
    })
  }

  /**
   * Apply one player beat from the sliding-marker timing bar. `position` is
   * the 0-100 stop the player recorded; applyFishingStop resolves it into an
   * action + quality against the beat's own timing profile. Terminal
   * outcomes immediately advance the reign turn.
   */
  function fishingStop(position: number) {
    if (!activeFishing.value) return
    advanceFishing(applySimpleFishingStop(activeFishing.value, position))
  }

  function reelFishing(action: ReelInput) {
    if (!activeFishing.value) return
    advanceFishing(applySimpleReel(activeFishing.value, action))
  }

  /** A correctly answered learning challenge lands the selected fish through the
   * same turn/reward/quest transition as the classic reeling minigame. */
  function landQuizFish() {
    if (!activeFishing.value || !save.value) return
    advanceFishing({
      ...activeFishing.value,
      stage: 'LANDED',
      progress: 100,
      cue: 'Knowledge hooked it. The fish is yours!',
    })
  }

  function advanceFishing(nextEncounter: SimpleFishingEncounter) {
    if (!save.value) return
    activeFishing.value = nextEncounter
    if (!simpleFishingFinished(nextEncounter)) return
    fishingRevealPending.value = true
    const narrativeRng = makeRng(`${save.value.seed}:${save.value.turnCount}`)
    if (nextEncounter.stage === 'LANDED') {
      const before = save.value
      const result = takeTurn(bundle, save.value, narrativeRng)
      award(rulerHookedCatchDeeds(before, result.save, result.catch))
      save.value = result.save
      lastCatch.value = result.catch
      lastEscape.value = null
      activeCard.value = result.card
      activeArcId.value = result.arcId ?? null
    } else {
      const result = advanceAfterFishingAttempt(
        bundle,
        save.value,
        narrativeRng,
      )
      save.value = result.save
      lastCatch.value = null
      lastEscape.value = {
        fishName: nextEncounter.fishName,
        cue: nextEncounter.cue,
      }
      activeCard.value = result.card
      activeArcId.value = result.arcId ?? null
    }
    activeFishing.value = null
    activeClassicFishing.value = null
    if (!activeCard.value && save.value.status === 'ACTIVE') {
      pendingEnding.value = eligibleEnding(bundle, save.value)
    }
    persist()
    recordQuest('cast-finished')
    if (nextEncounter.stage === 'LANDED') recordQuest('fish-landed')
  }

  /** Resolve the active card's choice; offer an ending if one is now reachable. */
  function choose(choiceId: string) {
    if (!save.value || !activeCard.value) return
    const card = activeCard.value
    const choice = card.choices.find((c) => c.id === choiceId)
    if (!choice) return
    const next = resolveChoice(save.value, card, choice)
    save.value = next
    activeCard.value = null
    activeArcId.value = null
    const ending = eligibleEnding(bundle, next)
    if (ending && next.status !== 'COMPLETE') pendingEnding.value = ending
    persist()
    award(rulerHookedChoiceDeeds(choice.effects))
    recordQuest('petition-resolved')
  }

  function acceptEnding() {
    if (!save.value || !pendingEnding.value) return
    const endingKey = pendingEnding.value
    const next = cloneSave(save.value)
    applyEffect(next, { ending: endingKey })
    save.value = next
    pendingEnding.value = null
    persist()
    award(rulerHookedEndingDeeds(endingKey))
    recordQuest('reign-ended')
  }

  function declineEnding() {
    if (!save.value || !pendingEnding.value) return
    const next = cloneSave(save.value)
    next.flags[dismissedFinaleFlag(pendingEnding.value)] = true
    save.value = next
    pendingEnding.value = null
    persist()
    award(['ruler-hooked-one-more-cast'])
  }

  /** Mark this reign's opening as seen (t-028) -- skip or finish both call this. */
  function dismissOpening() {
    if (!save.value) return
    save.value.openingSeen = true
    persist()
  }

  function renameSlot(saveId: string, name: string) {
    const stamp = nowStamp()
    renameSlotStore(saveId, name, stamp)
    if (save.value?.saveId === saveId) {
      save.value.name = name
      save.value.updatedAt = stamp
    }
    refreshSlots()
  }

  function deleteSlot(saveId: string) {
    deleteSlotStore(saveId)
    if (save.value?.saveId === saveId) {
      save.value = null
      clearTransientPlayState()
    }
    refreshSlots()
  }

  const canRestoreAccount = computed(
    () => !activeFishing.value && !activeCard.value && !pendingEnding.value,
  )

  function restoreAccount(backup: RoyalBackup): boolean {
    if (!canRestoreAccount.value) return false
    const activeId = save.value?.saveId
    restoreRoyalBackup(backup)
    if (backup.questProgress) {
      const progress = mergeRoyalQuestProgress(
        quests.snapshot('ruler-hooked'),
        backup.questProgress,
      )
      if (progress) quests.restore('ruler-hooked', progress)
    }
    if (activeId) {
      const restored = loadSave(activeId)
      if (
        restored &&
        Date.parse(restored.updatedAt) > Date.parse(save.value?.updatedAt ?? '')
      ) {
        save.value = restored
        restoreCourtState()
      }
    }
    refreshSlots()
    return true
  }

  function importGuestReigns(): boolean {
    if (!user.authenticatedUserId || !canRestoreAccount.value) return false
    return restoreAccount(guestRoyalBackup())
  }

  watch(
    () => user.authenticatedUserId,
    () => {
      if (import.meta.client) init()
    },
    { flush: 'sync' },
  )

  function persist() {
    if (save.value) {
      save.value.pendingCardId = activeCard.value?.id
      save.value.pendingFinaleKey = pendingEnding.value ?? undefined
      save.value.pendingClassicFishing = activeClassicFishing.value
        ? classicCheckpoint(activeClassicFishing.value)
        : undefined
      if (!activeFishing.value || activeClassicFishing.value)
        save.value.pendingQuizFishing = undefined
      writeSave(save.value, nowStamp())
    }
    refreshSlots()
  }

  const coins = computed(() => save.value?.counters.coins ?? 0)
  const canShop = computed(() =>
    shopAvailable(
      save.value,
      !!(activeFishing.value || activeCard.value || pendingEnding.value),
    ),
  )

  /**
   * Spend coins on a permanent gear upgrade (ruler-hooked/t-029). Both the
   * spend and the flag grant go through the existing closed Effect
   * reducer (applyEffects.ts) -- no bespoke shop mutation path. A no-op if
   * the item is unknown, already owned, or unaffordable; the shop UI
   * disables the button in those cases, this is the authoritative guard.
   */
  function purchaseGear(itemId: string) {
    if (!save.value || !canShop.value) return
    const next = purchaseGearFor(save.value, itemId)
    if (next === save.value) return
    next.updatedAt = nowStamp()
    save.value = next
    persist()
    award(['ruler-hooked-tackle-shop'])
  }

  /** Spend coins on a kingdom investment: moves the real kingdomHealth
   *  sliders (Silas: "wire it to the existing kingdom-health model rather
   *  than a parallel currency"), via the same Effect reducer. Repeatable
   *  -- unlike gear, a kingdom item may be bought again for another dose. */
  function purchaseKingdomItem(itemId: string) {
    if (!save.value || !canShop.value) return
    const next = purchaseKingdomFor(save.value, itemId)
    if (next === save.value) return
    next.updatedAt = nowStamp()
    save.value = next
    persist()
    recordQuest('kingdom-built')
  }

  /** Hear the Town Crier: one small nudge, once per in-game day. */
  function hearProclamation() {
    if (!save.value || !proclamation.value) return
    const next = hearProclamationFor(save.value)
    next.updatedAt = nowStamp()
    save.value = next
    persist()
  }

  function learnTutorial(id: string) {
    if (!save.value) return
    learnLesson(save.value, id)
    persist()
  }

  function skipTutorial() {
    if (!save.value) return
    skipAllLessons(save.value)
    persist()
  }

  return {
    proclamation,
    day,
    timeOfDay,
    hearProclamation,
    learnTutorial,
    skipTutorial,
    bundle,
    save,
    activeCard,
    activeArcId,
    pendingEnding,
    activeFishing,
    activeClassicFishing,
    lastCatch,
    lastEscape,
    fishingRevealPending,
    dismissFishingReveal,
    slots,
    scrapbook,
    scene,
    canFish,
    fishingRegion,
    fishingLocationName,
    selectFishingRegion,
    canShop,
    coins,
    advisorCharacter,
    advisorLine,
    showOpening,
    init,
    newGame,
    updateCosmetics,
    loadSlot,
    startFishing,
    saveQuizCheckpoint,
    switchQuizToClassic,
    classicStop,
    fishingStop,
    reelFishing,
    landQuizFish,
    choose,
    acceptEnding,
    declineEnding,
    dismissOpening,
    renameSlot,
    deleteSlot,
    refreshSlots,
    canRestoreAccount,
    importGuestReigns,
    restoreAccount,
    purchaseGear,
    purchaseKingdomItem,
  }
})
