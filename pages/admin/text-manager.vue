<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col gap-0 overflow-hidden"
    data-testid="text-manager-page"
  >
    <header-page-bar compact>
      <div class="tm-bar" data-testid="text-manager-bar">
        <span class="truncate text-sm font-bold uppercase tracking-[.14em]">
          Text Manager
        </span>
        <div
          class="join shrink-0"
          role="tablist"
          aria-label="Text Manager views"
        >
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            role="tab"
            class="btn join-item btn-xs gap-1"
            :class="view === tab.value ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="view === tab.value"
            :data-testid="`text-manager-tab-${tab.value}`"
            @click="showView(tab.value)"
          >
            <Icon :name="tab.icon" class="kr-icon-3" />
            <span class="tm-bar-label">{{ tab.label }}</span>
            <span
              v-if="tab.value === 'queue' && activeCount"
              class="badge badge-xs"
              >{{ activeCount }}</span
            >
          </button>
        </div>
        <span class="tm-bar-gap" />
        <NuxtLink
          to="/artjob?lane=text"
          class="btn btn-ghost btn-xs rounded-xl"
          aria-label="Art queue text lane"
        >
          <Icon name="kind-icon:layers" class="kr-icon-3" />
          <span class="tm-bar-label">Art queue</span>
        </NuxtLink>
        <button
          type="button"
          class="kr-btn-ghost shrink-0"
          aria-label="Refresh"
          :disabled="textJobStore.loadingJobs"
          @click="refresh"
        >
          <span v-if="textJobStore.loadingJobs" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:refresh" class="kr-icon-4" />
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
        The Text Manager is restricted to administrators.
      </p>
    </div>

    <div
      v-else
      class="flex min-h-0 flex-1 flex-col gap-2 p-2 md:p-3"
      data-testid="text-manager-body"
    >
      <text-manager-splash :compact="view !== 'compose'" />

      <div
        v-if="textJobStore.error && view !== 'queue'"
        class="kr-note kr-note-error flex items-center justify-between gap-2 text-xs"
        role="alert"
      >
        <span>{{ textJobStore.error }}</span>
        <button
          type="button"
          class="kr-btn-outline-xs"
          @click="textJobStore.error = null"
        >
          Dismiss
        </button>
      </div>

      <section
        v-if="view === 'compose'"
        class="tm-compose @container kr-scroll min-h-0 flex-1"
        data-testid="text-manager-compose"
      >
        <div class="tm-compose-grid">
          <div class="grid content-start gap-2">
            <text-manager-checkpoints />
            <text-manager-composer />
          </div>
          <text-manager-latest @open-queue="showView('queue')" />
        </div>
      </section>

      <textjob-queue-browser
        v-else-if="view === 'queue'"
        managed
        class="min-h-0 flex-1 rounded-2xl border border-base-300"
        @reuse="showView('compose')"
      />

      <section
        v-else
        class="kr-scroll min-h-0 flex-1"
        data-testid="text-manager-duties"
      >
        <p class="mb-2 text-sm">
          AMI’s forum posts have their own schedule in
          <NuxtLink :to="AMI_POSTS" class="link link-primary font-semibold"
            >Serendipity</NuxtLink
          >.
        </p>
        <textjob-schedules open />
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { useTextJobStore } from '@/stores/textJobStore'
import { textManagerView, type TextManagerView } from '~/utils/textManager'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const textJobStore = useTextJobStore()
const AMI_POSTS = '/admin/serendipity?panel=ami'
const ready = ref(false)
const view = ref<TextManagerView>(textManagerView(route.query.view))
let timer: ReturnType<typeof setInterval> | null = null

const tabs: Array<{ value: TextManagerView; label: string; icon: string }> = [
  { value: 'compose', label: 'Compose', icon: 'kind-icon:pen' },
  { value: 'queue', label: 'Queue', icon: 'kind-icon:layers' },
  { value: 'duties', label: 'Duties', icon: 'kind-icon:calendar' },
]

const activeCount = computed(
  () =>
    (textJobStore.status?.counts?.PENDING ?? 0) +
    (textJobStore.status?.counts?.CLAIMED ?? 0),
)

function showView(next: TextManagerView) {
  view.value = next
  void router.replace({
    query: { ...route.query, view: next === 'compose' ? undefined : next },
  })
}

watch(
  () => route.query.view,
  (value) => {
    view.value = textManagerView(value)
  },
)

async function refresh() {
  await Promise.all([
    textJobStore.refresh(),
    textJobStore.fetchModels(),
    textJobStore.refreshLastQueued(),
  ])
  textJobStore.ensureModelSelection()
}

onMounted(async () => {
  if (route.query.view === 'ami') {
    await router.replace(AMI_POSTS)
    return
  }
  await userStore.initialize()
  if (userStore.isAdmin) {
    await Promise.all([refresh(), textJobStore.fetchSchedules()])
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void textJobStore.fetchStatus()
      }
    }, 15_000)
  }
  ready.value = true
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.tm-bar {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;
  padding-inline: 0.25rem;
  overflow-x: auto;
  scrollbar-width: none;
}
.tm-bar::-webkit-scrollbar {
  display: none;
}
.tm-bar > * {
  flex: none;
}
.tm-bar-gap {
  flex: 1 1 auto;
}
.tm-compose-grid {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);
}
@container (min-width: 960px) {
  .tm-compose-grid {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: start;
  }
}
@container (max-width: 520px) {
  .tm-bar-label {
    display: none;
  }
}
</style>
