<template>
  <details
    class="kr-panel-tint-compact"
    data-testid="serendipity-lip-sync-timing"
  >
    <summary class="cursor-pointer text-xs font-semibold">
      Lip-sync timing (admin)
    </summary>
    <div class="mt-2 flex flex-col gap-2 text-xs">
      <p class="opacity-70">
        Each spoken turn records when the voice became audible and which audio
        moment every mouth frame showed. Copy a receipt for the Ferngrotto
        benchmark after 5 cold and 20 warm turns.
      </p>
      <div
        v-for="row in rows"
        :key="row.clock"
        class="flex flex-wrap items-center gap-2"
      >
        <span class="min-w-40 font-semibold">{{ row.label }}</span>
        <span>{{ row.cold }} cold · {{ row.warm }} warm</span>
        <button
          type="button"
          class="btn btn-outline btn-xs"
          :disabled="!row.cold && !row.warm"
          @click="copy(row.clock)"
        >
          Copy receipt
        </button>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="!mouth.turns.length"
          @click="clear"
        >
          Clear turns
        </button>
        <span v-if="message" role="status">{{ message }}</span>
      </div>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  useSerendipityMouthStore,
  type MouthClock,
} from '@/stores/serendipityMouthStore'

const mouth = useSerendipityMouthStore()
const message = ref('')
const labels: Record<MouthClock, string> = {
  webaudio: 'Kokoro audio clock',
  'device-estimate': 'Device voice (estimated)',
}
const rows = computed(() =>
  (Object.keys(labels) as MouthClock[]).map((clock) => ({
    clock,
    label: labels[clock],
    ...mouth.counts(clock),
  })),
)

async function copy(clock: MouthClock) {
  message.value = (await mouth.copyReceipt(clock))
    ? 'Receipt copied.'
    : 'Clipboard unavailable.'
}

function clear() {
  mouth.clearReceipts()
  message.value = ''
}
</script>
