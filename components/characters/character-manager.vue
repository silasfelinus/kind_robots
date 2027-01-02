<!-- /components/content/characters/character-manager.vue -->
<template>
  <kr-manager
    dashboard-key="character"
    :loading="isLoadingManager"
    :error="managerError"
    :loading-label="managerSummary"
    @refresh="refreshManagerData"
  >
    <template #characters>
      <div class="flex h-full min-h-0 flex-1 flex-col gap-2">
        <div
          v-if="characterStore.selectedCharacter?.slug"
          class="flex shrink-0 justify-end"
        >
          <button
            type="button"
            class="kr-btn-primary"
            title="Start a Storybook story seeded with this Character"
            @click="startStoryWithCharacter"
          >
            <Icon name="kind-icon:book-open" class="kr-icon-4" />
            <span class="hidden sm:inline">Start a story with this</span>
          </button>
          <button
            type="button"
            class="kr-btn-ghost"
            title="Start a Brainstorm round about this Character"
            @click="startBrainstormWithCharacter"
          >
            <Icon name="kind-icon:brain" class="kr-icon-4" />
            <span class="hidden sm:inline">Brainstorm</span>
          </button>
        </div>
        <character-interact class="h-full min-h-0 flex-1 overflow-hidden" />
      </div>
    </template>

    <template #adventure>
      <add-character />
    </template>

    <template #stage>
      <stage-manager class="h-full min-h-0 flex-1 overflow-hidden" />
    </template>
  </kr-manager>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from '#app'
import { useCharacterStore } from '@/stores/characterStore'
import { useNavStore } from '@/stores/navStore'
import { querySelectionId } from '@/utils/routeSelection'
import { brainstormRiffHandoff } from '@/utils/brainstormRiffs'

const dashboardKey = 'character'

const route = useRoute()
const characterStore = useCharacterStore()
const navStore = useNavStore()

const isLoadingManager = ref(false)
const managerError = ref<string | null>(null)
let routeSyncReady = false
let pendingRouteSync = false
let isUnmounted = false

const managerSummary = computed(() => {
  const count = characterStore.browseCharacters.length

  return `${count} character${count === 1 ? '' : 's'} loaded.`
})

async function loadManagerData(force = false) {
  isLoadingManager.value = true
  managerError.value = null

  try {
    await characterStore.initialize({
      force,
      fetchRemote: true,
      createDefaultForm: true,
    })
  } catch (error) {
    managerError.value =
      error instanceof Error ? error.message : 'Failed to load characters.'
  } finally {
    isLoadingManager.value = false
  }
}

async function syncCharacterFromRoute(): Promise<void> {
  if (isUnmounted) return
  const id = querySelectionId(route.query.characterId ?? route.query.character)
  if (!id) return

  navStore.setDashboardTab(dashboardKey, 'characters')
  await characterStore.selectCharacter(id)
}

function startStoryWithCharacter(): void {
  const slug = characterStore.selectedCharacter?.slug
  if (!slug) return
  void navigateTo({ path: '/storybook', query: { character: slug } })
}

function startBrainstormWithCharacter(): void {
  const character = characterStore.selectedCharacter
  if (!character?.id) return
  void navigateTo(brainstormRiffHandoff('persona', character.name))
}

async function refreshManagerData() {
  await loadManagerData(true)
  await syncCharacterFromRoute()
}

watch(
  () => [route.query.characterId, route.query.character],
  () => {
    if (isUnmounted) return
    if (!routeSyncReady) {
      pendingRouteSync = true
      return
    }
    void syncCharacterFromRoute()
  },
)

onBeforeUnmount(() => {
  isUnmounted = true
})

onMounted(async () => {
  await loadManagerData()
  if (isUnmounted) return
  pendingRouteSync = false
  await syncCharacterFromRoute()
  if (isUnmounted) return
  routeSyncReady = true
  if (pendingRouteSync) {
    pendingRouteSync = false
    await syncCharacterFromRoute()
  }
})
</script>
