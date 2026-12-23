<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="bhop-ring-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:target" class="size-4 text-primary" />
        <span class="truncate">Bhop Ring workshop</span>
        <NuxtLink to="/play/bhop-ring" class="btn btn-ghost btn-xs">
          Play
        </NuxtLink>
      </div>
    </header-page-bar>

    <p v-if="!store.canManage" class="p-4 text-sm" role="alert">
      The workshop is for admins and family. Log in with one of those accounts
      to use it.
    </p>
    <div v-else class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      <section class="rounded-2xl border border-base-300 bg-base-200 p-3">
        <h2 class="text-lg font-black">Build a test round</h2>
        <p class="text-sm">
          Add enemies and assists below, pick a round and play it. Test rounds
          are never saved or scored.
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span v-if="!picks.length" class="text-sm">Nothing added.</span>
          <button
            v-for="(kind, index) in picks"
            :key="index"
            type="button"
            class="btn btn-xs"
            :aria-label="`Remove ${cardFor(kind).name}`"
            @click="picks.splice(index, 1)"
          >
            {{ cardFor(kind).glyph }} {{ cardFor(kind).name }} ✕
          </button>
          <label class="ml-auto flex items-center gap-2 text-sm font-bold">
            Round
            <input
              v-model.number="round"
              type="number"
              min="1"
              max="99"
              class="input input-sm w-20"
            />
          </label>
          <NuxtLink
            v-if="picks.length"
            :to="testLink"
            class="btn btn-primary btn-sm"
            data-testid="bhop-test-link"
          >
            Play test round
          </NuxtLink>
        </div>
      </section>

      <section class="rounded-2xl border border-base-300 bg-base-200 p-3">
        <h2 class="text-lg font-black">Ideas for the whole game</h2>
        <bhop-ring-review target="general" />
      </section>

      <section
        class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Enemies and assists"
      >
        <article
          v-for="kind in CARDS"
          :key="kind"
          class="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-200 p-3"
        >
          <img
            v-if="portraits[kind]"
            :src="portraits[kind]"
            alt=""
            class="h-44 w-full rounded-xl object-cover"
          />
          <h3 class="font-black">
            {{ cardFor(kind).name }}
            <span class="badge badge-sm">{{
              isEnemyKind(kind) ? `Threat ${ENEMIES[kind].threat}` : 'Assist'
            }}</span>
          </h3>
          <p class="text-sm">{{ cardFor(kind).does }}</p>
          <p class="text-sm">{{ cardFor(kind).tip }}</p>
          <button
            type="button"
            class="btn btn-sm"
            :disabled="picks.length >= 20"
            @click="picks.push(kind)"
          >
            Add to test round
          </button>
          <bhop-ring-review :target="kind" />
        </article>
      </section>

      <section class="rounded-2xl border border-base-300 bg-base-200 p-3">
        <h2 class="mb-2 text-lg font-black">Leaderboard</h2>
        <bhop-ring-scores />
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { ASSISTS, ASSIST_KINDS, isAssistKind } from '~/utils/bhopRing/assists'
import { ENEMIES, ENEMY_KINDS, isEnemyKind } from '~/utils/bhopRing/enemies'
import type { CardKind, Portraits } from '~/utils/bhopRing/view'

const CARDS: readonly CardKind[] = [...ENEMY_KINDS, ...ASSIST_KINDS]
const cardFor = (kind: CardKind) =>
  isEnemyKind(kind) ? ENEMIES[kind] : ASSISTS[kind]

const store = useBhopRingStore()
const picks = ref<CardKind[]>([])
const round = ref(5)
const portraits = ref<Portraits>({})
const testLink = computed(() => ({
  path: '/play/bhop-ring',
  query: {
    test: picks.value.filter(isEnemyKind).join(','),
    assists: picks.value.filter(isAssistKind).join(','),
    round: String(round.value || 1),
  },
}))

onMounted(async () => {
  try {
    const { paintPortraits } = await import('~/utils/bhopRing/view')
    portraits.value = paintPortraits(CARDS)
  } catch {
    portraits.value = {}
  }
})

useHead({ title: 'Bhop Ring workshop · Kind Robots' })
</script>
