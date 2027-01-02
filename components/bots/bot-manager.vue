<!-- /components/content/bots/bot-manager.vue -->
<template>
  <kr-manager
    dashboard-key="bot"
    :loading="isLoadingManager"
    :error="managerError"
    loading-label="Loading bots..."
    :panel-tabs="['forge']"
    @refresh="refreshManagerData"
  >
    <template #bots>
      <div class="flex h-full min-h-0 flex-1 flex-col gap-2">
        <div v-if="botStore.selectedBot" class="flex shrink-0 justify-end">
          <button
            type="button"
            class="kr-btn-ghost"
            title="Start a Brainstorm round about this Bot"
            @click="startBrainstormWithBot"
          >
            <Icon name="kind-icon:brain" class="kr-icon-4" />
            <span class="hidden sm:inline">Brainstorm</span>
          </button>
        </div>
        <bot-interact class="h-full min-h-0 flex-1 overflow-hidden" />
      </div>
    </template>

    <template #forge>
      <add-bot :mode="botFormMode" @saved="handleBotSaved" @cancel="goToBots" />
    </template>
  </kr-manager>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from '#app'
import { useBotStore } from '@/stores/botStore'
import { useNavStore } from '@/stores/navStore'
import { querySelectionId } from '@/utils/routeSelection'
import { brainstormRiffHandoff } from '@/utils/brainstormRiffs'

const dashboardKey = 'bot'

const route = useRoute()
const botStore = useBotStore()
const navStore = useNavStore()

const isLoadingManager = ref(false)
const managerError = ref<string | null>(null)
let routeSyncReady = false
let pendingRouteSync = false
let isUnmounted = false

const botFormMode = computed<'add' | 'edit'>(() => {
  return botStore.currentBot ? 'edit' : 'add'
})

async function loadManagerData(force = false) {
  isLoadingManager.value = true
  managerError.value = null

  try {
    await botStore.initialize({
      force,
      fetchRemote: true,
      initializeServerStore: false,
      createBlankForm: true,
    })
  } catch (error) {
    managerError.value =
      error instanceof Error ? error.message : 'Failed to load bots.'
  } finally {
    isLoadingManager.value = false
  }
}

async function syncBotFromRoute(): Promise<void> {
  if (isUnmounted) return
  const id = querySelectionId(route.query.botId ?? route.query.bot)
  if (!id) return

  navStore.setDashboardTab(dashboardKey, 'bots')
  await botStore.selectBot(id)
}

async function refreshManagerData() {
  await loadManagerData(true)
  await syncBotFromRoute()
}

function goToBots() {
  navStore.setDashboardTab(dashboardKey, 'bots')
}

function startBrainstormWithBot(): void {
  const bot = botStore.selectedBot
  if (!bot?.id) return
  void navigateTo(brainstormRiffHandoff('persona', bot.name))
}

async function handleBotSaved() {
  await loadManagerData(true)
  goToBots()
}

watch(
  () => [route.query.botId, route.query.bot],
  () => {
    if (isUnmounted) return
    if (!routeSyncReady) {
      pendingRouteSync = true
      return
    }
    void syncBotFromRoute()
  },
)

onBeforeUnmount(() => {
  isUnmounted = true
})

onMounted(async () => {
  await loadManagerData()
  if (isUnmounted) return
  pendingRouteSync = false
  await syncBotFromRoute()
  if (isUnmounted) return
  routeSyncReady = true
  if (pendingRouteSync) {
    pendingRouteSync = false
    await syncBotFromRoute()
  }
})
</script>
