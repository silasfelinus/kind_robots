import { computed, ref, watch } from 'vue'
import { useMemoryWorldStore } from '../memoryWorldStore'
import { collisionJournal } from './collisionJournal'
import {
  FINALE_CROSSING_SITE,
  FINALE_FRAGMENT_SITES,
  finaleCollisionUnlocked,
  finaleCrossingEarned,
  finaleFragmentsChosen,
  type FinaleWorld,
} from '~/utils/memoryDungeon/finaleCollision'
import {
  MEMORY_LAST_CHOICE,
  MEMORY_PAIR_ENDINGS,
  memoryCoreEnding,
  memoryEndingConsequences,
  type MemoryLastChoice,
} from '~/utils/memoryDungeon/reimaginerCampaign'
import { coreEndingArtPath } from '~/utils/memoryDungeon/authoredDungeon/art'

/** Shared setup for the e11 sea and e12 Hoshimori collision stores. */
export function finaleCollisionSetup(finale: FinaleWorld) {
  const world = useMemoryWorldStore()
  const verdict = ref<string | null>(null)
  const {
    journal,
    hydrated,
    notice,
    progress,
    position,
    current,
    chosen,
    tiles: baseTiles,
    persist,
    restore,
    travel,
    choose,
  } = collisionJournal(finale, {
    storageKey: `memory-dungeon-finale-collision-${finale}-v1`,
    cannotSave: 'The route is playable, but this browser cannot save it.',
    rejected:
      'The crossing rejected an altered travel record. A fresh route is ready.',
    unreadable: 'The crossing route could not be read.',
    canTravel: () => unlocked.value && !completed.value,
    canChoose: () => unlocked.value && !completed.value,
    sync: (updated) => world.syncFinaleCollisionJournal(finale, updated),
  })
  const completed = computed(() => world.campaign.completed.includes(finale))
  const unlocked = computed(() =>
    finaleCollisionUnlocked(world.campaign, finale),
  )
  const fragments = computed(() =>
    finaleFragmentsChosen(finale, progress.value.choices),
  )
  const crossingEarned = computed(() =>
    finaleCrossingEarned(finale, progress.value.choices),
  )
  const atCrossing = computed(
    () =>
      crossingEarned.value &&
      position.value === FINALE_CROSSING_SITE &&
      Boolean(progress.value.choices[FINALE_CROSSING_SITE]) &&
      !completed.value,
  )
  const verdictChoices = computed(() =>
    finale === 'e12'
      ? MEMORY_PAIR_ENDINGS.e12.map((choice) => ({
          id: choice.id,
          label: choice.label,
          hint: choice.publicResult,
        }))
      : [],
  )
  const lastChoices = computed(() =>
    MEMORY_LAST_CHOICE.map((choice) => ({
      id: choice.id,
      label: choice.label,
      hint: choice.consequence,
    })),
  )
  const ending = computed(() =>
    finale === 'e12' ? memoryCoreEnding(world.campaign) : null,
  )
  const endingArt = computed(() =>
    ending.value ? coreEndingArtPath(ending.value.id) : null,
  )
  const endingConsequences = computed(() =>
    finale === 'e12' ? memoryEndingConsequences(world.campaign) : [],
  )
  const epilogue = computed(() =>
    finale === 'e12' && world.campaign.completed.includes('e12')
      ? (
          Object.keys(
            MEMORY_PAIR_ENDINGS,
          ) as (keyof typeof MEMORY_PAIR_ENDINGS)[]
        )
          .map((pair) =>
            MEMORY_PAIR_ENDINGS[pair].find(
              (choice) => choice.id === world.campaign.pairDecisions?.[pair],
            ),
          )
          .filter((choice) => Boolean(choice))
          .map((choice) => choice!.publicResult)
      : [],
  )
  const tiles = computed(() =>
    baseTiles.value.map((tile) => ({
      ...tile,
      fragment: Boolean(FINALE_FRAGMENT_SITES[finale][tile.key]),
    })),
  )

  function hydrate(): void {
    if (!restore()) return
    if (unlocked.value && journal.value.length && !completed.value)
      world.syncFinaleCollisionJournal(finale, journal.value)
  }

  watch(
    () => world.campaign.completed.join(','),
    () => {
      if (
        hydrated.value &&
        unlocked.value &&
        journal.value.length &&
        !completed.value
      )
        world.syncFinaleCollisionJournal(finale, journal.value)
    },
  )

  function chooseVerdict(choiceId: string): void {
    if (finale !== 'e12' || !atCrossing.value) return
    if (!MEMORY_PAIR_ENDINGS.e12.some((choice) => choice.id === choiceId))
      return
    verdict.value = choiceId
  }

  function conclude(last?: string): void {
    if (!atCrossing.value) return
    const decision =
      finale === 'e12'
        ? {
            verdict: verdict.value ?? undefined,
            last: last as MemoryLastChoice | undefined,
          }
        : {}
    if (!world.finishFinaleCollision(finale, journal.value, decision)) {
      notice.value =
        finale === 'e12'
          ? 'The Last Door needs a witnessed route, a verdict and a final choice.'
          : 'The crossing needs both displaced memories and a witnessed route.'
      return
    }
    notice.value = ''
    persist()
  }

  return {
    journal,
    hydrated,
    notice,
    verdict,
    progress,
    position,
    current,
    chosen,
    completed,
    unlocked,
    fragments,
    crossingEarned,
    atCrossing,
    verdictChoices,
    lastChoices,
    ending,
    endingConsequences,
    endingArt,
    epilogue,
    tiles,
    hydrate,
    travel,
    choose,
    chooseVerdict,
    conclude,
  }
}
