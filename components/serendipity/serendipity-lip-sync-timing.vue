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
      <div
        class="flex flex-col gap-2 border-t border-base-300 pt-2"
        data-testid="serendipity-mouth-art-review"
      >
        <label class="flex items-center gap-2">
          <input
            type="checkbox"
            class="checkbox checkbox-xs"
            :checked="mouthArt.preview"
            @change="
              mouthArt.setPreview(($event.target as HTMLInputElement).checked)
            "
          />
          <span
            >Preview unreviewed mouth shapes ({{ mouthArt.narrator }}) on the
            stage</span
          >
        </label>
        <p class="opacity-70" role="status">
          {{
            mouthArt.loading
              ? 'Loading mouth shapes…'
              : mouthArt.count +
                ' of ' +
                VISEMES.length +
                ' mouth shapes loaded'
          }}{{
            mouthArt.count && !mouthArt.complete
              ? '. The stage uses them once all eight arrive.'
              : ''
          }}
        </p>
        <p v-if="mouthArt.drawings" role="status">
          Drawings: {{ mouthArt.drawings }}.
        </p>
        <div
          v-if="placementFrame"
          class="relative w-32 self-start overflow-hidden rounded"
        >
          <img
            :src="placementFrame"
            alt="Whole frame with the mouth box outlined"
            class="block w-full"
          />
          <div
            class="pointer-events-none absolute border-2 border-dashed border-warning"
            :style="boxStyle"
          />
        </div>
        <div v-if="mouthArt.count" class="grid grid-cols-4 gap-1">
          <figure
            v-for="pose in VISEMES"
            :key="pose"
            class="overflow-hidden rounded bg-base-200"
          >
            <div class="relative aspect-[12/11] overflow-hidden">
              <img
                v-if="mouthArt.frames[pose]"
                :src="mouthArt.frames[pose]"
                :alt="'Mouth shape ' + pose"
                class="absolute max-w-none"
                :style="cropStyle"
              />
            </div>
            <figcaption class="text-center">{{ pose }}</figcaption>
          </figure>
        </div>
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
import { useSerendipityMouthArtStore } from '@/stores/serendipityMouthArtStore'
import { MOUTH_BOX } from '@/utils/serendipityMouthArt'
import { VISEMES } from '@/utils/serendipityViseme'

const mouth = useSerendipityMouthStore()
const mouthArt = useSerendipityMouthArtStore()
// Enlarge the mouth box so each candidate shows just the part that changes.
const cropStyle = {
  width: 100 / (MOUTH_BOX.right - MOUTH_BOX.left) + '%',
  left: (-100 * MOUTH_BOX.left) / (MOUTH_BOX.right - MOUTH_BOX.left) + '%',
  top: '0',
  // Margin percentages follow the frame's width, like the portrait's 832x1248.
  marginTop:
    (-100 * MOUTH_BOX.top * (1248 / 832)) / (MOUTH_BOX.right - MOUTH_BOX.left) +
    '%',
}
// The whole frame with the box outlined shows whether the mouth sits inside it.
const placementFrame = computed(
  () => mouthArt.frames.open || Object.values(mouthArt.frames)[0] || '',
)
const boxStyle = {
  left: 100 * MOUTH_BOX.left + '%',
  top: 100 * MOUTH_BOX.top + '%',
  width: 100 * (MOUTH_BOX.right - MOUTH_BOX.left) + '%',
  height: 100 * (MOUTH_BOX.bottom - MOUTH_BOX.top) + '%',
}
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
