import { computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { useMemoryWorldStore } from './memoryWorldStore'
import { collisionJournal } from './helpers/collisionJournal'
import { BRIAR_COLLISION_SCENES } from '~/utils/memoryDungeon/briarCollision'
import { briarCollisionWitnessCallback } from '~/utils/memoryDungeon/briarCollisionWitness'
import { availableMemoryExperiences } from '~/utils/memoryDungeon/reimaginerCampaign'

export const useMemoryBriarCollisionStore = defineStore(
  'memoryBriarCollision',
  () => {
    const world = useMemoryWorldStore()
    const {
      journal,
      hydrated,
      notice,
      progress,
      position,
      current,
      chosen,
      tiles,
      persist,
      restore,
      travel,
      choose,
    } = collisionJournal('e09', {
      storageKey: 'memory-dungeon-briar-collision-e09-v1',
      cannotSave: 'The route is playable, but this browser cannot save it.',
      rejected:
        'The forest rejected an altered travel record. A fresh route is ready.',
      unreadable: 'The collision route could not be read.',
      canTravel: () => unlocked.value && committed.value && !completed.value,
      canChoose: () => unlocked.value && committed.value && !completed.value,
      sync: (updated) => world.syncBriarCollisionJournal(updated),
    })
    const witnessCallback = computed(() =>
      briarCollisionWitnessCallback(
        world.campaign,
        position.value,
        progress.value.choices[position.value],
      ),
    )
    const completed = computed(() => world.campaign.completed.includes('e09'))
    const unlocked = computed(
      () =>
        completed.value ||
        availableMemoryExperiences(world.campaign).includes('e09'),
    )
    const committed = computed(() => world.campaign.finaleCommitted)
    const fragments = computed(
      () =>
        Object.entries(BRIAR_COLLISION_SCENES).filter(([key, scene]) =>
          scene.choices.some(
            (choice) => choice.id === progress.value.choices[key],
          ),
        ).length,
    )
    const readyToLeave = computed(
      () =>
        committed.value &&
        fragments.value === 2 &&
        Object.keys(progress.value.choices).length >= 12,
    )

    function hydrate(): void {
      if (!restore()) return
      if (committed.value && journal.value.length)
        world.syncBriarCollisionJournal(journal.value)
    }

    watch(
      () => [
        world.campaign.finaleCommitted,
        world.campaign.completed.join(','),
      ],
      () => {
        if (
          hydrated.value &&
          committed.value &&
          journal.value.length &&
          !completed.value
        )
          world.syncBriarCollisionJournal(journal.value)
      },
    )

    function commit(): void {
      if (!unlocked.value || committed.value || completed.value) return
      if (world.commitBriarCollision()) {
        notice.value =
          'Pip takes the first step. No other world can make this decision for him.'
        persist()
      }
    }

    function conclude(): void {
      if (!readyToLeave.value || completed.value) return
      if (world.finishBriarCollision(journal.value)) {
        notice.value =
          'Pip has recovered both displaced memories. The next crossing remembers his choices.'
        persist()
      }
    }

    return {
      journal,
      hydrated,
      notice,
      progress,
      position,
      current,
      chosen,
      witnessCallback,
      completed,
      unlocked,
      committed,
      fragments,
      readyToLeave,
      tiles,
      hydrate,
      commit,
      travel,
      choose,
      conclude,
    }
  },
)
