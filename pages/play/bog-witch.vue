<template>
  <main
    class="bog-shell kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-theme="bog-witch"
    data-layout="console-fixed"
    data-testid="bog-witch"
  >
    <header-page-bar console-theme="bog-witch" inline-landscape>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <span class="truncate">Bog Witch</span>
        <button
          v-if="ready"
          type="button"
          class="btn btn-xs shrink-0"
          data-testid="bog-saves"
          @click="saving = true"
        >
          Saves
        </button>
        <template v-if="!onlineRoom && playing && store.match">
          <span class="shrink-0" data-testid="bog-night">
            Night {{ store.match.night }} / {{ store.match.rules.nights }}
          </span>
          <button
            type="button"
            class="btn btn-xs ml-auto shrink-0"
            @click="nextPace"
          >
            {{ PACE_LABEL[store.setup.pace] }}
          </button>
          <button
            type="button"
            class="btn btn-xs shrink-0"
            data-testid="bog-leave"
            @click="leave"
          >
            Leave
          </button>
        </template>
        <template v-else>
          <button
            v-if="ready"
            type="button"
            class="btn btn-xs shrink-0"
            @click="toggleOnline"
          >
            {{ onlineRoom ? 'Solo play' : 'Play online' }}
          </button>
          <span class="badge badge-warning badge-sm ml-auto shrink-0"
            >Playtest</span
          >
          <NuxtLink
            v-if="user.isAdmin"
            to="/admin/bog-witch"
            class="btn btn-xs shrink-0"
            data-testid="bog-art-room"
          >
            Art
          </NuxtLink>
        </template>
      </div>
    </header-page-bar>
    <page-help label="All 36 cards" @open="browsing = true" />
    <div class="bog-room relative min-h-0 flex-1" :style="trySize">
      <div v-if="!ready" class="grid h-full place-items-center" role="status">
        Getting your bog ready…
      </div>
      <BogWitchOnlineRoom v-else-if="onlineRoom" :invite="invite" />
      <BogWitchTable v-else-if="playing" @again="start" @home="leave" />
      <BogWitchHome v-else @start="start" @resume="resume" />
      <BogWitchSheet
        v-if="ready && saving"
        paper
        title="Saved progress"
        @close="saving = false"
      >
        <div class="grid grid-cols-2 gap-2 text-sm">
          <p>Matches: {{ store.progress.games }}</p>
          <p>Wins: {{ store.progress.wins }}</p>
          <p>Best Renown: {{ store.progress.bestRenown }}</p>
          <p>Cards found: {{ store.progress.collectedCards.length }} / 36</p>
        </div>
        <KrSavePanel game="bog-witch" />
      </BogWitchSheet>
      <BogWitchSheet
        v-if="browsing"
        paper
        title="All 36 cards"
        wide
        @close="browsing = false"
      >
        <div
          class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3"
        >
          <BogWitchCard
            v-for="card in CARDS"
            :id="card.id"
            :key="card.id"
            full
          />
        </div>
      </BogWitchSheet>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Pace } from '~/stores/bogWitchStore'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { useUserStore } from '~/stores/userStore'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import { CARDS } from '~/utils/bogWitch/cards'

const PACE_LABEL: Record<Pace, string> = {
  slow: 'Slow',
  steady: 'Steady',
  quick: 'Quick',
}
const store = useBogWitchStore()
const user = useUserStore()
const saves = useGameSaveStore()
const browsing = ref(false)
const saving = ref(false)
const ready = ref(false)
let generation = 0
let stopAccountWatch: (() => void) | undefined
const playing = computed(() => store.match !== null)

/** `?size=366x540` shows the table at another screen's size, for playtests. */
const route = useRoute()
const router = useRouter()
const invite = computed(() =>
  typeof route.query.match === 'string' ? route.query.match : '',
)
const onlineRoom = ref(Boolean(invite.value))
watch(invite, (id) => {
  if (id) onlineRoom.value = true
})
function toggleOnline() {
  onlineRoom.value = !onlineRoom.value
  if (!onlineRoom.value && invite.value) {
    const query = { ...route.query }
    delete query.match
    void router.replace({ query })
  }
}
const trySize = computed(() => {
  const [, width, height] =
    /^(\d{3,4})x(\d{3,4})$/.exec(String(route.query.size ?? '')) ?? []
  return width && height
    ? {
        width: `${width}px`,
        maxWidth: '100%',
        flex: `0 1 ${height}px`,
        marginInline: 'auto',
      }
    : undefined
})

function start() {
  store.start()
}
function resume() {
  if (!store.resume()) store.start()
}
function leave() {
  store.leave()
}
function nextPace() {
  const order: Pace[] = ['slow', 'steady', 'quick']
  const next = (order.indexOf(store.setup.pace) + 1) % order.length
  store.choosePace(order[next] ?? 'steady')
}

onMounted(() => {
  stopAccountWatch = watch(
    () => user.authenticatedUserId,
    async (id) => {
      const current = ++generation
      ready.value = false
      saving.value = false
      browsing.value = false
      store.leave()
      saves.unwatch('bog-witch')
      try {
        await saves.prepare('bog-witch')
      } finally {
        if (current === generation) {
          store.initialize(id)
          saves.watch('bog-witch')
          ready.value = true
          saving.value = saves.statusFor('bog-witch').phase === 'conflict'
        }
      }
    },
    { immediate: true, flush: 'sync' },
  )
})
onBeforeUnmount(() => {
  generation++
  stopAccountWatch?.()
  if (ready.value) void saves.autosave('bog-witch')
  saves.unwatch('bog-witch')
  leave()
})
useHead({ title: 'Bog Witch' })
</script>

<style scoped>
.bog-shell {
  background: var(--color-base-200);
}
.bog-room {
  container: bog / size;
}
</style>
