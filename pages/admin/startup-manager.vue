<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col gap-0 overflow-hidden"
    data-testid="startup-manager-page"
  >
    <header-page-bar compact>
      <div class="sm-bar">
        <span class="truncate text-sm font-bold uppercase tracking-[.14em]">
          Startup Manager
        </span>
        <div
          class="join shrink-0"
          role="tablist"
          aria-label="Startup Manager views"
        >
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            role="tab"
            class="btn join-item btn-xs gap-1"
            :class="view === tab.value ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="view === tab.value"
            :data-testid="`startup-manager-tab-${tab.value}`"
            @click="showView(tab.value)"
          >
            <Icon :name="tab.icon" class="kr-icon-3" />
            <span class="sm-bar-label">{{ tab.label }}</span>
            <span v-if="tab.count" class="badge badge-xs">{{ tab.count }}</span>
          </button>
        </div>
        <span class="sm-bar-gap" />
        <button
          v-if="view === 'loops'"
          type="button"
          class="btn btn-ghost btn-xs rounded-xl"
          :disabled="store.syncing"
          @click="store.syncLoops()"
        >
          <span v-if="store.syncing" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:refresh" class="kr-icon-3" />
          <span class="sm-bar-label">Sync from Conductor</span>
        </button>
      </div>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div
      v-else-if="!userStore.isAdmin"
      class="kr-note kr-note-error m-4 p-8 text-center font-normal"
    >
      <p class="kr-text-black-xl text-base-content">
        Administrator access required
      </p>
      <p class="kr-text-dim-sm mt-2">
        The Startup Manager is restricted to administrators.
      </p>
    </div>

    <div v-else class="sm-body flex min-h-0 flex-1 flex-col gap-2 p-2 md:p-3">
      <div
        v-if="store.error || store.notice"
        class="kr-note flex items-center gap-2 p-2 text-sm"
        :class="store.error ? 'kr-note-error' : 'kr-note-info'"
        role="status"
      >
        <span class="min-w-0 flex-1">{{ store.error || store.notice }}</span>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          aria-label="Dismiss"
          @click="store.clearNotice()"
        >
          <Icon name="kind-icon:x" class="kr-icon-3" />
        </button>
      </div>

      <startup-manager-loops v-if="view === 'loops'" />
      <startup-manager-messages v-else-if="view === 'messages'" />
      <startup-manager-screensavers v-else />
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import {
  STARTUP_MANAGER_VIEWS,
  useStartupManagerStore,
  type StartupManagerView,
} from '@/stores/startupManagerStore'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const store = useStartupManagerStore()
const ready = ref(false)

function viewFromQuery(value: unknown): StartupManagerView {
  return STARTUP_MANAGER_VIEWS.includes(value as StartupManagerView)
    ? (value as StartupManagerView)
    : 'loops'
}

const view = ref<StartupManagerView>(viewFromQuery(route.query.view))

const tabs = computed(() => [
  {
    value: 'loops' as const,
    label: 'Loading loops',
    icon: 'kind-icon:movie',
    count: store.games.reduce((total, game) => total + game.pending, 0),
  },
  {
    value: 'messages' as const,
    label: 'Messages',
    icon: 'kind-icon:message-square',
    count: 0,
  },
  {
    value: 'screensavers' as const,
    label: 'Screensavers',
    icon: 'kind-icon:sparkles',
    count: 0,
  },
])

function showView(next: StartupManagerView): void {
  view.value = next
  void router.replace({
    query: { ...route.query, view: next === 'loops' ? undefined : next },
  })
}

watch(
  () => route.query.view,
  (value) => {
    view.value = viewFromQuery(value)
  },
)

onMounted(async () => {
  await userStore.initialize()
  if (userStore.isAdmin && !store.loaded) await store.fetchSnapshot()
  ready.value = true
  if (userStore.isAdmin) void store.syncLoops(true)
})
</script>

<style scoped>
.sm-bar {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;
  padding: 0.125rem 0.5rem;
  border-radius: 1rem;
  background: var(--color-base-100);
  color: var(--color-base-content);
  overflow-x: auto;
  scrollbar-width: none;
}
.sm-bar::-webkit-scrollbar {
  display: none;
}
.sm-bar > * {
  flex: none;
}
.sm-bar-gap {
  flex: 1 1 auto;
}
.sm-body {
  container-type: inline-size;
}
@container (max-width: 520px) {
  .sm-bar-label {
    display: none;
  }
}
</style>
