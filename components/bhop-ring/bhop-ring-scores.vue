<template>
  <div class="space-y-2 text-sm" data-testid="bhop-scores">
    <div class="flex items-center gap-1">
      <button
        v-for="entry in RANGES"
        :key="entry.id"
        type="button"
        class="btn btn-xs"
        :class="range === entry.id ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="range === entry.id"
        @click="choose(entry.id)"
      >
        {{ entry.label }}
      </button>
      <span class="ml-auto text-xs">
        Your best: {{ store.progress.bestScore.toLocaleString() }}, round
        {{ store.progress.bestRound }}, speed
        {{ store.progress.topSpeed.toFixed(0) }}
      </span>
    </div>
    <p v-if="arcade.offline" role="status">
      Can't reach the shared board, so this shows scores from this device.
    </p>
    <table v-if="rows.length" class="table table-sm">
      <thead>
        <tr>
          <th>#</th>
          <th>Player</th>
          <th class="text-right">Round</th>
          <th class="text-right">Score</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in rows"
          :key="row.id"
          :class="row.id === arcade.lastSubmittedId ? 'bg-primary/20' : ''"
        >
          <td>{{ index + 1 }}</td>
          <td class="font-bold">
            {{ row.initials }}
            <span v-if="row.username" class="font-normal">
              {{ row.username }}
            </span>
          </td>
          <td class="text-right">{{ row.level }}</td>
          <td class="text-right tabular-nums">
            {{ row.score.toLocaleString() }}
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else class="py-6 text-center">No scores yet. The top spot is open.</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { BHOP_GAME } from '~/utils/bhopRing/save'

const RANGES = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
] as const

const store = useBhopRingStore()
const arcade = useArcadeStore()
const range = ref<(typeof RANGES)[number]['id']>('all')
const rows = computed(() => arcade.board(BHOP_GAME, range.value))

function choose(next: typeof range.value) {
  range.value = next
  void arcade.fetchBoard(BHOP_GAME, next)
}

onMounted(() => {
  void arcade.flushPending()
  choose('all')
})
</script>
