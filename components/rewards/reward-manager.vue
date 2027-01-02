<!-- /components/content/rewards/reward-manager.vue -->
<template>
  <kr-manager
    dashboard-key="reward"
    :loading="isLoadingManager"
    :error="managerError"
    loading-label="Loading rewards..."
    :panel-tabs="['add']"
    @refresh="refreshManagerData"
  >
    <template #rewards>
      <div class="flex h-full min-h-0 flex-1 flex-col gap-2">
        <div
          v-if="rewardStore.selectedReward"
          class="flex shrink-0 justify-end"
        >
          <button
            type="button"
            class="kr-btn-ghost"
            title="Start a Brainstorm round about this Reward"
            @click="startBrainstormWithReward"
          >
            <Icon name="kind-icon:brain" class="kr-icon-4" />
            <span class="hidden sm:inline">Brainstorm</span>
          </button>
        </div>
        <reward-interact class="h-full min-h-0 flex-1 overflow-hidden" />
      </div>
    </template>

    <template #add>
      <add-reward mode="add" @saved="handleRewardSaved" />
      <owner-facet-picker
        v-model="rewardFacetIds"
        kind="reward"
        :owner-id="null"
        class="mt-4"
      />
    </template>
  </kr-manager>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from '#app'
import { useNavStore } from '@/stores/navStore'
import { useRewardStore } from '@/stores/rewardStore'
import { performFetch } from '@/stores/utils'
import type { FacetWithAliases } from '@/stores/facetStore'
import { querySelectionId } from '@/utils/routeSelection'
import { brainstormRiffHandoff } from '@/utils/brainstormRiffs'

const dashboardKey = 'reward'

const navStore = useNavStore()
const rewardStore = useRewardStore()
const route = useRoute()

const isLoadingManager = ref(false)
const managerError = ref<string | null>(null)
const rewardFacetIds = ref<number[]>([])
let routeSyncReady = false
let pendingRouteSync = false
let isUnmounted = false

async function loadManagerData(force = false) {
  isLoadingManager.value = true
  managerError.value = null

  try {
    await rewardStore.initialize({ force, fetchRemote: true })
  } catch (error) {
    managerError.value =
      error instanceof Error ? error.message : 'Failed to load rewards.'
  } finally {
    isLoadingManager.value = false
  }
}

async function refreshManagerData() {
  await loadManagerData(true)
}

function goToRewards() {
  navStore.setDashboardTab(dashboardKey, 'rewards')
}

function startBrainstormWithReward(): void {
  const reward = rewardStore.selectedReward
  if (!reward?.id) return
  void navigateTo(
    brainstormRiffHandoff(
      'list',
      reward.name ? `Surprising uses for ${reward.name}` : null,
    ),
  )
}

async function handleRewardSaved() {
  const rewardId = rewardStore.selectedReward?.id
  if (!rewardId) {
    managerError.value = 'Reward saved, but its ID could not be resolved.'
    return
  }

  try {
    const response = await performFetch<FacetWithAliases[]>(
      `/api/rewards/${rewardId}/facets`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ facetIds: rewardFacetIds.value }),
      },
    )
    if (!response.success) {
      throw new Error(response.message || 'Reward Facets could not be saved.')
    }

    rewardFacetIds.value = []
    await loadManagerData(true)
    goToRewards()
  } catch (error) {
    managerError.value =
      error instanceof Error
        ? error.message
        : 'Reward Facets could not be saved.'
  }
}

/**
 * Open the Reward named in the route. The home page's items-and-skills rail and
 * the dream hero's cast strip both link here by id
 * (utils/homeShowcase.ts SHOWCASE_DESTINATIONS), and before this a card that
 * looked clickable landed on an unfiltered gallery.
 */
async function syncRewardFromRoute(): Promise<void> {
  if (isUnmounted) return
  const id = querySelectionId(route.query.rewardId ?? route.query.reward)
  if (!id) return

  navStore.setDashboardTab(dashboardKey, 'rewards')
  await rewardStore.selectReward(id)
}

watch(
  () => [route.query.rewardId, route.query.reward],
  () => {
    if (isUnmounted) return
    if (!routeSyncReady) {
      pendingRouteSync = true
      return
    }
    void syncRewardFromRoute()
  },
)

onBeforeUnmount(() => {
  isUnmounted = true
})

onMounted(async () => {
  await loadManagerData()
  if (isUnmounted) return
  pendingRouteSync = false
  await syncRewardFromRoute()
  if (isUnmounted) return
  routeSyncReady = true
  if (pendingRouteSync) {
    pendingRouteSync = false
    await syncRewardFromRoute()
  }
})
</script>
