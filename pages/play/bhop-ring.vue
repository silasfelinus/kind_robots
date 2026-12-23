<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden p-2"
    data-layout="console-fixed"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:target" class="size-4 shrink-0 text-primary" />
        <span class="truncate">Bhop Ring</span>
        <NuxtLink
          v-if="store.canManage"
          to="/admin/bhop-ring"
          class="btn btn-ghost btn-xs"
        >
          Workshop
        </NuxtLink>
      </div>
    </header-page-bar>
    <page-help label="How to play Bhop Ring" @open="game?.openHelp()" />
    <ClientOnly>
      <bhop-ring-game ref="game" :key="testKey" :practice="practice" />
    </ClientOnly>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { isAssistKind } from '~/utils/bhopRing/assists'
import { isEnemyKind } from '~/utils/bhopRing/enemies'

const MAX_TEST_PICKS = 20

const store = useBhopRingStore()
const route = useRoute()
const game = ref<{ openHelp: () => void } | null>(null)

const testKey = computed(() =>
  [route.query.test, route.query.assists, route.query.round].join(':'),
)
const practice = computed(() => {
  const listed = (value: unknown) => String(value ?? '').split(',')
  const roster = listed(route.query.test)
    .filter(isEnemyKind)
    .slice(0, MAX_TEST_PICKS)
  const assists = listed(route.query.assists)
    .filter(isAssistKind)
    .slice(0, MAX_TEST_PICKS)
  if (!roster.length && !assists.length) return null
  const round = Math.trunc(Number(route.query.round)) || roster.length + 1
  return { roster, assists, round: Math.min(99, Math.max(1, round)) }
})

useHead({ title: 'Bhop Ring · Kind Robots' })
useSeoMeta({
  description:
    'Bunny-hop from the edge of a giant ring to the light in the middle, then choose which of three enemies hunts you next.',
})
</script>
