import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useMemoryWorldStore } from './memoryWorldStore'
import { useMemoryHoshimoriStore } from './memoryHoshimoriStore'
import { useMemoryBriarCollisionStore } from './memoryBriarCollisionStore'
import { collisionJournal } from './helpers/collisionJournal'
import { earthCollisionHistory } from '~/utils/memoryDungeon/earthCollisionProgress'
import {
  EARTH_CROSSROAD_CHOICES,
  EARTH_CROSSROAD_SCENE,
  earthCollisionCrossroadStory,
} from '~/utils/memoryDungeon/earthCollisionCrossroad'
import earthCollision from '~/utils/memoryDungeon/earthCollision.json'

export const useMemoryEarthCollisionStore = defineStore(
  'memoryEarthCollision',
  () => {
    const world = useMemoryWorldStore()
    const hoshimori = useMemoryHoshimoriStore()
    const briar = useMemoryBriarCollisionStore()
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
    } = collisionJournal('e10', {
      storageKey: 'memory-dungeon-earth-collision-e10-v1',
      cannotSave:
        'The city route is playable, but this browser cannot save it.',
      rejected:
        'The city rejected an altered route. Your earlier campaign is intact.',
      unreadable: 'The city route could not be read.',
      canTravel: () => unlocked.value && !completed.value,
      canChoose: () =>
        unlocked.value && !completed.value && !readyForCrossroad.value,
      sync: (updated) =>
        world.syncEarthCollisionJournal(
          updated,
          hoshimori.progress,
          briar.journal,
        ),
    })
    const history = computed(() =>
      earthCollisionHistory(world.campaign, hoshimori.progress, briar.journal),
    )
    const completed = computed(() => world.campaign.completed.includes('e10'))
    const unlocked = computed(() => Boolean(history.value))
    const fragments = computed(
      () =>
        earthCollision.filter((scene) =>
          scene.choices.some(
            (choice) => choice.id === progress.value.choices[scene.key],
          ),
        ).length,
    )
    const crossroadEarned = computed(
      () =>
        fragments.value === 2 &&
        Object.keys(progress.value.choices).length >= 12,
    )
    const readyForCrossroad = computed(
      () =>
        crossroadEarned.value && position.value === '8,8' && !completed.value,
    )
    const crossroadStory = computed(() =>
      earthCollisionCrossroadStory(
        history.value,
        world.campaign.pairDecisions?.e10,
        journal.value,
      ),
    )

    function hydrate(): void {
      hoshimori.hydrate()
      briar.hydrate()
      if (!restore()) return
      if (unlocked.value && !completed.value && journal.value.length)
        world.syncEarthCollisionJournal(
          journal.value,
          hoshimori.progress,
          briar.journal,
        )
    }

    function conclude(verdict: string): void {
      if (!unlocked.value || !readyForCrossroad.value) return
      if (
        !world.finishEarthCollision(
          journal.value,
          hoshimori.progress,
          briar.journal,
          verdict,
        )
      ) {
        notice.value = 'The city needs a witnessed route and a valid verdict.'
        return
      }
      notice.value = earthCollisionCrossroadStory(
        history.value,
        verdict,
        journal.value,
      ).outcome
      persist()
    }

    return {
      journal,
      hydrated,
      notice,
      progress,
      position,
      current,
      chosen,
      history,
      completed,
      unlocked,
      fragments,
      crossroadEarned,
      readyForCrossroad,
      crossroadStory,
      crossroadChoices: EARTH_CROSSROAD_CHOICES,
      crossroadScene: EARTH_CROSSROAD_SCENE,
      tiles,
      hydrate,
      travel,
      choose,
      conclude,
    }
  },
)
