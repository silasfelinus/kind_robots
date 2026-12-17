<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    data-testid="cc-plex-summary"
  >
    <div v-if="store.plex?.counts" class="grid grid-cols-2 gap-2">
      <div
        v-for="item in stats"
        :key="item.label"
        class="rounded-xl bg-base-200 p-2"
      >
        <p class="text-xs opacity-70">{{ item.label }}</p>
        <p class="text-xl font-bold tabular-nums">
          {{ item.value ?? 'Unknown' }}
        </p>
      </div>
    </div>
    <p v-else class="rounded-xl bg-base-200 p-3 text-sm" role="status">
      {{ statusText }}
    </p>
    <p v-if="store.plex?.refreshedAt" class="mt-2 text-xs opacity-70">
      {{ store.health('plex') === 'stale' ? 'Last known · ' : 'Updated · ' }}
      {{ new Date(store.plex.refreshedAt).toLocaleTimeString() }}
    </p>
    <p v-if="detailed" class="mt-2 text-xs opacity-70">
      Aggregate counts only. No viewer names or media titles.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCommandCenterStore } from '@/stores/commandCenterStore'

const props = defineProps<{ detailed?: boolean }>()
const store = useCommandCenterStore()
const stats = computed(() => {
  const counts = store.plex?.counts
  if (!counts) return []
  return [
    { label: 'Sessions', value: counts.sessions },
    { label: 'Unique viewers', value: counts.uniqueViewers },
    ...(props.detailed
      ? [
          { label: 'Playing', value: counts.playing },
          { label: 'Paused', value: counts.paused },
          { label: 'Buffering', value: counts.buffering },
          { label: 'Unknown state', value: counts.unknownState },
          { label: 'Transcoding', value: counts.transcoding },
        ]
      : []),
  ]
})
const statusText = computed(() => {
  if (store.plexLoading) return 'Checking Plex…'
  switch (store.plex?.state) {
    case 'unconfigured':
      return 'Plex is not configured.'
    case 'unauthorized':
      return 'Plex access denied.'
    case 'unavailable':
      return 'Plex unavailable.'
    default:
      return 'No verified Plex summary yet.'
  }
})
</script>
