<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-testid="command-center"
    @keydown.esc="leaveFocus"
  >
    <div class="flex shrink-0 items-center border-b border-base-content/10 p-2">
      <div class="flex min-w-0 flex-1 items-center gap-2 px-1">
        <span class="truncate text-sm font-black tracking-widest uppercase">
          Operations
        </span>
        <span class="badge badge-outline hidden shrink-0 sm:inline-flex">
          Private · {{ store.device }}
        </span>
        <span class="flex-1" />
        <template v-if="ready && userStore.isAdmin">
          <div v-if="store.hidden.length" class="dropdown dropdown-end">
            <button
              type="button"
              class="btn btn-ghost btn-xs min-h-9"
              aria-haspopup="menu"
              data-testid="cc-hidden-menu"
            >
              <icon name="kind-icon:eye" class="size-4" />
              Hidden · {{ store.hidden.length }}
            </button>
            <ul
              tabindex="0"
              role="menu"
              class="dropdown-content menu z-30 w-56 rounded-box border border-base-content/10 bg-base-100 p-2 shadow"
            >
              <li v-for="habitat in store.hidden" :key="habitat.key">
                <button
                  type="button"
                  role="menuitem"
                  @click="store.restore(habitat.key)"
                >
                  <icon :name="habitat.def.icon" class="size-4" />
                  Show {{ habitat.def.title }}
                </button>
              </li>
            </ul>
          </div>
          <button
            type="button"
            class="btn btn-ghost btn-xs min-h-9"
            data-testid="cc-reset"
            @click="resetLayout"
          >
            <icon name="kind-icon:undo" class="size-4" />
            <span class="hidden sm:inline">Reset {{ store.device }}</span>
          </button>
          <span
            v-if="store.layoutError"
            class="badge badge-warning badge-sm"
            role="status"
            :title="store.layoutError"
            data-testid="cc-layout-error"
          >
            Layout not synced
          </span>
          <button
            type="button"
            class="btn btn-ghost btn-xs min-h-9"
            :disabled="store.artQueueLoading || store.plexLoading"
            data-testid="cc-refresh"
            @click="refreshAll()"
          >
            <icon name="kind-icon:refresh" class="size-4" />
            <span class="hidden sm:inline">Refresh</span>
          </button>
        </template>
      </div>
    </div>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div v-else-if="!userStore.isAdmin" class="kr-note kr-note-error m-4 p-6">
      Administrator access required.
    </div>

    <section
      v-else-if="store.focused"
      ref="stageEl"
      class="flex min-h-0 flex-1 flex-col gap-2 p-3"
      :aria-label="`${store.focused.def.title} habitat`"
      data-testid="cc-focus-stage"
      tabindex="-1"
    >
      <article
        class="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl border border-primary/30 bg-base-100 p-3 motion-safe:transition-all"
      >
        <header class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11"
            data-testid="cc-back"
            @click="leaveFocus"
          >
            <icon name="kind-icon:chevron-left" class="size-5" />
            Back
          </button>
          <icon :name="store.focused.def.icon" class="size-5 text-primary" />
          <h2 class="truncate text-lg font-black">
            {{ store.focused.def.title }}
          </h2>
          <span
            class="badge badge-sm"
            :class="healthClass(health(store.focused.key))"
          >
            {{ healthLabel(health(store.focused.key)) }}
          </span>
          <span class="flex-1" />
          <span
            v-if="store.focused.key === 'artqueue'"
            class="hidden text-xs opacity-70 sm:inline"
          >
            {{ freshness }}
          </span>
        </header>
        <command-center-downloads
          v-if="store.focused.key === 'media'"
          detailed
        />
        <command-center-artqueue
          v-else-if="store.focused.key === 'artqueue'"
          detailed
        />
        <command-center-plex
          v-else-if="store.focused.key === 'plex'"
          detailed
        />
        <command-center-inbox
          v-else-if="store.focused.key === 'kind-robots'"
          detailed
        />
        <command-center-overrides
          v-else-if="store.focused.key === 'god-button'"
          detailed
        />
        <command-center-github
          v-else-if="store.focused.key === 'github'"
          detailed
        />
        <habitat-pending v-else :def="store.focused.def" />
      </article>
    </section>

    <section
      v-else
      class="cc-mosaic kr-scroll min-h-0 flex-1 overflow-y-auto p-3"
      aria-label="Habitats"
      data-testid="cc-mosaic"
    >
      <p
        v-if="!store.visible.length"
        class="col-span-full rounded-2xl border border-dashed border-base-content/20 p-6 text-center"
      >
        Every habitat is hidden. Use Hidden or Reset layout to bring them back.
      </p>
      <article
        v-for="habitat in store.visible"
        :key="habitat.key"
        class="flex min-h-0 flex-col gap-2 rounded-2xl border bg-base-100 p-3 motion-safe:transition-all"
        :class="[
          habitat.size === 'expanded' && !habitat.minimized
            ? 'cc-expanded border-primary/30'
            : 'border-base-content/10',
          habitat.minimized ? 'cc-minimized' : 'cc-open',
        ]"
        :data-testid="`cc-habitat-${habitat.key}`"
        :data-size="habitat.size"
        :data-minimized="habitat.minimized"
      >
        <header class="flex shrink-0 items-center gap-1.5">
          <button
            :ref="(el) => setEnterRef(habitat.key, el)"
            type="button"
            class="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline focus-visible:outline-primary"
            :aria-label="`Enter ${habitat.def.title}`"
            @click="enter(habitat.key)"
          >
            <icon
              :name="habitat.def.icon"
              class="size-5 shrink-0 text-primary"
            />
            <span class="truncate font-black">{{ habitat.def.title }}</span>
            <span
              class="size-2.5 shrink-0 rounded-full"
              :class="healthDot(health(habitat.key))"
              :title="healthLabel(health(habitat.key))"
            />
            <span class="sr-only">
              {{ healthLabel(health(habitat.key)) }}
            </span>
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-square btn-sm min-h-11 min-w-11"
            :aria-label="
              habitat.size === 'expanded'
                ? `Compact ${habitat.def.title}`
                : `Expand ${habitat.def.title}`
            "
            :aria-pressed="habitat.size === 'expanded'"
            @click="store.toggleSize(habitat.key)"
          >
            <icon
              :name="
                habitat.size === 'expanded'
                  ? 'kind-icon:collapse'
                  : 'kind-icon:expand'
              "
              class="size-4"
            />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-square btn-sm min-h-11 min-w-11"
            :aria-label="
              habitat.minimized
                ? `Open ${habitat.def.title}`
                : `Minimize ${habitat.def.title}`
            "
            :aria-expanded="!habitat.minimized"
            @click="store.toggleMinimized(habitat.key)"
          >
            <icon
              :name="
                habitat.minimized
                  ? 'kind-icon:chevron-down'
                  : 'kind-icon:chevron-up'
              "
              class="size-4"
            />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-square btn-sm min-h-11 min-w-11"
            :aria-label="`Hide ${habitat.def.title}`"
            @click="store.hide(habitat.key)"
          >
            <icon name="kind-icon:eye-off" class="size-4" />
          </button>
        </header>
        <div v-if="!habitat.minimized" class="flex shrink-0 justify-end gap-1">
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="store.layout[0]?.key === habitat.key"
            :aria-label="`Move ${habitat.def.title} earlier`"
            @click="store.moveHabitat(habitat.key, -1)"
          >
            Earlier
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="
              store.layout[store.layout.length - 1]?.key === habitat.key
            "
            :aria-label="`Move ${habitat.def.title} later`"
            @click="store.moveHabitat(habitat.key, 1)"
          >
            Later
          </button>
        </div>
        <template v-if="!habitat.minimized">
          <span
            class="badge badge-sm shrink-0 self-start"
            :class="healthClass(health(habitat.key))"
            aria-hidden="true"
          >
            {{ healthLabel(health(habitat.key)) }}
          </span>
          <command-center-downloads
            v-if="habitat.key === 'media'"
            :detailed="habitat.size === 'expanded'"
          />
          <command-center-artqueue
            v-else-if="habitat.key === 'artqueue'"
            :detailed="habitat.size === 'expanded'"
          />
          <command-center-plex
            v-else-if="habitat.key === 'plex'"
            :detailed="habitat.size === 'expanded'"
          />
          <command-center-inbox
            v-else-if="habitat.key === 'kind-robots'"
            :detailed="habitat.size === 'expanded'"
          />
          <command-center-overrides
            v-else-if="habitat.key === 'god-button'"
            :detailed="habitat.size === 'expanded'"
          />
          <command-center-github
            v-else-if="habitat.key === 'github'"
            :detailed="habitat.size === 'expanded'"
          />
          <habitat-pending v-else :def="habitat.def" />
          <p
            v-if="habitat.key === 'artqueue'"
            class="shrink-0 text-xs opacity-60"
          >
            {{ freshness }}
          </p>
        </template>
      </article>
    </section>
  </main>
</template>

<script setup lang="ts">
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
  type PropType,
} from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useCommandCenterDownloadsStore } from '@/stores/commandCenterDownloadsStore'
import { useOperationsInboxStore } from '@/stores/operationsInboxStore'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'
import { useSerendipityGithubStore } from '@/stores/serendipityGithubStore'
import {
  useCommandCenterStore,
  type HabitatDef,
  type HabitatHealth,
  type HabitatKey,
} from '@/stores/commandCenterStore'

const userStore = useUserStore()
const store = useCommandCenterStore()
const downloads = useCommandCenterDownloadsStore()
const inbox = useOperationsInboxStore()
const overrides = useGlobalOverrideStore()
const github = useSerendipityGithubStore()
function refreshAll() {
  store.refreshHabitats()
  downloads.refresh()
  void inbox.refresh()
  void overrides.refresh()
  void github.refresh()
}
function health(key: HabitatKey): HabitatHealth {
  if (key === 'kind-robots') return inbox.health
  if (key === 'github') return github.health
  if (key === 'god-button') return overrides.health
  return key === 'media' ? downloads.health : store.health(key)
}
const ready = ref(false)
let mounted = true
const stageEl = ref<HTMLElement | null>(null)
const enterRefs = new Map<HabitatKey, HTMLElement>()
let returnFocusKey: HabitatKey | null = null

const HabitatPending = defineComponent({
  props: { def: { type: Object as PropType<HabitatDef>, required: true } },
  setup(props) {
    return () =>
      h('div', { class: 'flex min-h-0 flex-1 flex-col gap-1 text-sm' }, [
        h('p', { class: 'opacity-80' }, props.def.summary),
        h(
          'p',
          { class: 'rounded-lg bg-base-200 px-2 py-1 text-xs opacity-70' },
          props.def.pending ?? 'No live source yet.',
        ),
      ])
  },
})

const HEALTH_LABELS: Record<HabitatHealth, string> = {
  live: 'Live',
  stale: 'Stale',
  offline: 'Offline',
  error: 'Error',
  empty: 'Empty',
  unconfigured: 'Not connected',
  unknown: 'Unknown',
}

function healthLabel(health: HabitatHealth) {
  return HEALTH_LABELS[health]
}

function healthClass(health: HabitatHealth) {
  if (health === 'live') return 'badge-success'
  if (health === 'stale') return 'badge-warning'
  if (health === 'offline' || health === 'error') return 'badge-error'
  return 'badge-ghost'
}

function healthDot(health: HabitatHealth) {
  if (health === 'live') return 'bg-success'
  if (health === 'stale') return 'bg-warning'
  if (health === 'offline' || health === 'error') return 'bg-error'
  return 'bg-base-content/30'
}

const freshness = computed(() => {
  const at = store.artQueue?.refreshedAt
  if (!at) return 'Not refreshed yet'
  const seconds = Math.max(0, Math.round((store.now - Date.parse(at)) / 1000))
  const stamp = new Date(at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  return seconds < 60
    ? `Refreshed ${stamp}`
    : `Last refresh ${stamp} · ${Math.round(seconds / 60)}m ago`
})

function setEnterRef(
  key: HabitatKey,
  el: Element | ComponentPublicInstance | null,
) {
  if (el instanceof HTMLElement) enterRefs.set(key, el)
  else enterRefs.delete(key)
}

async function enter(key: HabitatKey) {
  returnFocusKey = key
  store.focus(key)
  await nextTick()
  stageEl.value?.focus()
}

async function leaveFocus() {
  if (!store.focused) return
  store.unfocus()
  await nextTick()
  if (returnFocusKey) enterRefs.get(returnFocusKey)?.focus()
}

function resetLayout() {
  returnFocusKey = null
  store.resetLayout()
}

watch(
  () => [userStore.isAdmin, userStore.userId],
  () => {
    store.clear()
    downloads.clear()
    inbox.clear()
    overrides.clearAdmin()
    github.clear()
    if (ready.value && userStore.isAdmin) {
      store.startPolling()
      downloads.start()
      void inbox.refresh()
      void overrides.refresh()
      void github.refresh()
    }
  },
  { flush: 'sync' },
)

function syncDevice() {
  store.updateDevice(window.innerWidth)
}

onMounted(async () => {
  syncDevice()
  window.addEventListener('resize', syncDevice)
  await userStore.initialize()
  if (!mounted) return
  ready.value = true
  if (userStore.isAdmin) {
    store.startPolling()
    downloads.start()
    void inbox.refresh()
    void overrides.refresh()
    void github.refresh()
  }
})

onBeforeUnmount(() => {
  mounted = false
  window.removeEventListener('resize', syncDevice)
  downloads.clear()
  inbox.clear()
  overrides.clearAdmin()
  github.clear()
  store.clear()
})
</script>

<style scoped>
.cc-mosaic {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: min-content;
  align-content: start;
  gap: 0.75rem;
}

.cc-open {
  min-height: 9rem;
}

.cc-expanded {
  min-height: 18rem;
}

@media (min-width: 768px) {
  .cc-mosaic {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: minmax(9rem, auto);
  }

  .cc-expanded {
    grid-column: span 2;
  }
}

@media (min-width: 1280px) {
  .cc-mosaic {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .cc-expanded {
    grid-row: span 2;
  }
}
</style>
