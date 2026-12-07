import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import { hoshimoriWarmExitReady } from '~/utils/memoryDungeon/hoshimoriWarmCompletion'
import { worldEvent } from '~/utils/memoryDungeon/overworldEventCatalog'
import {
  dungeonChoiceArtPath,
  dungeonRoomArtPath,
} from '~/utils/memoryDungeon/authoredDungeon/art'
import { earnedVesperRookeryOutcome } from '~/utils/memoryDungeon/firstTwoConsequences'
import {
  HOSHIMORI_OVEN_ROOMS,
  HOSHIMORI_WARM_SITES,
  advanceHoshimoriWarm,
  hoshimoriLanternClues,
  hoshimoriOvenResolution,
  hoshimoriOvenSecondAccount,
  hoshimoriOvenThirdAccount,
  hoshimoriOvenFourthAccount,
  hoshimoriOvenFifthAccount,
  hoshimoriOvenSixthAccount,
  hoshimoriOvenSeventhAccount,
  hoshimoriOvenFinalGuardianResolution,
  hoshimoriOvenGuardianResolution,
  hoshimoriRidgeAccount,
  hoshimoriLowlandAccount,
  hoshimoriWindwardAccount,
  hoshimoriSouthernAccount,
  hoshimoriVesperReckoning,
  newHoshimoriWarmProgress,
  restoreHoshimoriWarm,
  type HoshimoriEvent,
} from '~/utils/memoryDungeon/hoshimoriWarm'

const SAVE_KEY = 'memory-dungeon-hoshimori-e07-v1'

export const useMemoryHoshimoriStore = defineStore('memoryHoshimori', () => {
  const progress = ref(newHoshimoriWarmProgress(7))
  const hydrated = ref(false)
  const notice = ref('')
  const currentSite = computed(() =>
    HOSHIMORI_WARM_SITES.find((site) => site.key === progress.value.current),
  )
  const currentOvenRoom = computed(() =>
    HOSHIMORI_OVEN_ROOMS.find((room) => room.id === progress.value.ovenRoom),
  )
  const currentEvent = computed(() => worldEvent('e07', progress.value.current))
  const sceneArt = computed(() => currentEvent.value?.sceneArt.path ?? null)
  const ovenRoomArt = computed(() =>
    currentOvenRoom.value
      ? dungeonRoomArtPath('OV', currentOvenRoom.value.id)
      : null,
  )
  function choiceArt(choiceId: string): string | null {
    if (progress.value.ovenRoom && currentOvenRoom.value)
      return dungeonChoiceArtPath('OV', currentOvenRoom.value.id, choiceId)
    return (
      currentEvent.value?.choices.find((choice) => choice.id === choiceId)?.art
        .path ?? null
    )
  }
  const clues = computed(() => hoshimoriLanternClues(progress.value))
  const resolution = computed(() => hoshimoriOvenResolution(progress.value))
  const secondAccount = computed(() =>
    hoshimoriOvenSecondAccount(progress.value),
  )
  const thirdAccount = computed(() => hoshimoriOvenThirdAccount(progress.value))
  const fourthAccount = computed(() =>
    hoshimoriOvenFourthAccount(progress.value),
  )
  const fifthAccount = computed(() => hoshimoriOvenFifthAccount(progress.value))
  const sixthAccount = computed(() => hoshimoriOvenSixthAccount(progress.value))
  const seventhAccount = computed(() =>
    hoshimoriOvenSeventhAccount(progress.value),
  )
  const finalGuardianResolution = computed(() =>
    hoshimoriOvenFinalGuardianResolution(progress.value),
  )
  const guardianResolution = computed(() =>
    hoshimoriOvenGuardianResolution(progress.value),
  )
  const ridgeAccount = computed(() => hoshimoriRidgeAccount(progress.value))
  const lowlandAccount = computed(() => hoshimoriLowlandAccount(progress.value))
  const windwardAccount = computed(() =>
    hoshimoriWindwardAccount(progress.value),
  )
  const southernAccount = computed(() =>
    hoshimoriSouthernAccount(progress.value),
  )
  const vesperReckoning = computed(() =>
    hoshimoriVesperReckoning(progress.value),
  )
  const vesperBriarHistory = computed(() => {
    const world = useMemoryWorldStore()
    return earnedVesperRookeryOutcome(world.state, world.dark)
  })
  const lastOvenOutcome = computed(() => {
    const last = progress.value.events.at(-1)
    if (last?.type !== 'oven-choice') return null
    return (
      HOSHIMORI_OVEN_ROOMS.flatMap((room) => room.choices).find(
        (choice) => choice.id === last.id,
      )?.outcome ?? null
    )
  })
  const canEnterOven = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      !progress.value.ovenComplete &&
      (progress.value.lanternLit ||
        progress.value.flags.includes('oven-passage-offer') ||
        progress.value.flags.includes('oven-passage-pledge')),
  )

  const canEnterOvenWing = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      progress.value.ovenComplete &&
      !progress.value.ovenChoices['OV-09'],
  )

  const canEnterOvenEmberWing = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      Boolean(progress.value.ovenChoices['OV-09']) &&
      !progress.value.ovenChoices['OV-15'],
  )

  const canEnterOvenCinderWing = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      Boolean(progress.value.ovenChoices['OV-15']) &&
      !progress.value.ovenChoices['OV-21'],
  )

  const canEnterOvenSaffronWing = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      Boolean(progress.value.ovenChoices['OV-21']) &&
      !progress.value.ovenChoices['OV-27'],
  )

  const canEnterOvenGlassWing = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      Boolean(progress.value.ovenChoices['OV-27']) &&
      !progress.value.ovenChoices['OV-33'],
  )

  const canEnterOvenLastBell = computed(
    () =>
      progress.value.current === '4,3' &&
      !progress.value.ovenRoom &&
      Boolean(progress.value.ovenChoices['OV-33']) &&
      !progress.value.ovenChoices['OV-36'],
  )

  function hydrate(): void {
    if (hydrated.value || !import.meta.client) return
    hydrated.value = true
    try {
      const saved = window.localStorage.getItem(SAVE_KEY)
      if (!saved) return
      const restored = restoreHoshimoriWarm(JSON.parse(saved))
      if (restored) {
        progress.value = restored
        const world = useMemoryWorldStore()
        world.syncHoshimoriPhoto(restored.choices)
        world.syncHoshimoriAchievements(restored)
      } else
        notice.value =
          'The village could not verify that journey. A fresh route is ready.'
    } catch {
      notice.value =
        'The village could not read its last journey. A fresh route is ready.'
    }
  }

  function persist(): void {
    if (!import.meta.client) return
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(progress.value))
    } catch {
      notice.value = 'Your journey continues, but this browser cannot save it.'
    }
  }

  function canMove(to: string): boolean {
    if (progress.value.ovenRoom) return false
    const [x, y] = progress.value.current.split(',').map(Number)
    const [nextX, nextY] = to.split(',').map(Number)
    return (
      HOSHIMORI_WARM_SITES.some((site) => site.key === to) &&
      Math.abs(x! - nextX!) + Math.abs(y! - nextY!) === 1
    )
  }

  function act(event: HoshimoriEvent): boolean {
    const next = advanceHoshimoriWarm(progress.value, event)
    if (next === progress.value) {
      if (event.type === 'light')
        notice.value = 'The lanterns stay dark. Check the numbered clues.'
      return false
    }
    progress.value = next
    notice.value = ''
    if (event.type === 'choose') {
      const world = useMemoryWorldStore()
      world.syncHoshimoriPhoto(next.choices)
      world.syncHoshimoriAchievements(next)
    }
    persist()
    return true
  }

  const canConclude = computed(() => {
    const world = useMemoryWorldStore()
    return (
      world.campaign.completed.includes('e06') &&
      !world.campaign.completed.includes('e07') &&
      hoshimoriWarmExitReady(progress.value)
    )
  })

  function conclude(): boolean {
    if (!canConclude.value) return false
    return useMemoryWorldStore().finishHoshimoriWarmReality(progress.value)
  }

  function restart(): void {
    progress.value = newHoshimoriWarmProgress(
      Math.floor(Math.random() * 2147483648),
    )
    notice.value = ''
    persist()
  }

  return {
    progress,
    notice,
    currentSite,
    currentOvenRoom,
    sceneArt,
    ovenRoomArt,
    choiceArt,
    clues,
    resolution,
    secondAccount,
    thirdAccount,
    fourthAccount,
    fifthAccount,
    sixthAccount,
    seventhAccount,
    finalGuardianResolution,
    guardianResolution,
    ridgeAccount,
    lowlandAccount,
    windwardAccount,
    southernAccount,
    vesperReckoning,
    vesperBriarHistory,
    lastOvenOutcome,
    canEnterOven,
    canEnterOvenWing,
    canEnterOvenEmberWing,
    canEnterOvenCinderWing,
    canEnterOvenSaffronWing,
    canEnterOvenGlassWing,
    canEnterOvenLastBell,
    canMove,
    canConclude,
    conclude,
    hydrate,
    act,
    restart,
  }
})
