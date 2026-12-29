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
        <template v-if="playing && store.match">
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
      <BogWitchTable v-if="playing" @again="start" @home="leave" />
      <BogWitchHome v-else @start="start" @resume="resume" />
      <BogWitchSheet
        v-if="browsing"
        title="All 36 cards"
        wide
        @close="browsing = false"
      >
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
import { computed, onBeforeUnmount, ref } from 'vue'
import type { Pace } from '~/stores/bogWitchStore'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { useUserStore } from '~/stores/userStore'
import { CARDS } from '~/utils/bogWitch/cards'

const PACE_LABEL: Record<Pace, string> = {
  slow: 'Slow',
  steady: 'Steady',
  quick: 'Quick',
}
const store = useBogWitchStore()
const user = useUserStore()
const browsing = ref(false)
const playing = computed(() => store.match !== null)

/** `?size=366x540` shows the table at another screen's size, for playtests. */
const route = useRoute()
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

onBeforeUnmount(leave)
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
