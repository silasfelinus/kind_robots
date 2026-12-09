<template>
  <dialog
    ref="dialog"
    class="modal"
    aria-label="Expedition recap"
    @close="emit('close')"
  >
    <div class="modal-box max-h-[85dvh] kr-scroll">
      <header class="flex items-center justify-between gap-2">
        <h2 class="text-lg font-bold">While you were away</h2>
        <button
          type="button"
          class="btn btn-sm"
          autofocus
          @click="dialog?.close()"
        >
          Close
        </button>
      </header>
      <p v-if="omitted" class="text-sm">
        {{ omitted }} earlier actions are not shown.
      </p>
      <div
        v-for="entry in entries"
        :key="entry.revision"
        class="flex items-center gap-3 py-2"
      >
        <img
          v-if="portrait(entry.seatId)"
          :src="portrait(entry.seatId)"
          alt=""
          class="h-16 w-12 rounded object-cover"
        />
        <span
          >Move {{ entry.revision }} · {{ seatName(entry.seatId) }}
          {{ describeDelveAction(entry) }}</span
        >
      </div>
      <p class="text-xs opacity-75">
        Only public turn information is shown; private cards stay hidden.
      </p>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { describeDelveAction } from '~/utils/deepheart/turnRecap'
import type { OnlineRecapEntry } from '~/utils/multiplayer/onlineMatchClient'

const props = defineProps<{
  open: boolean
  entries: OnlineRecapEntry[]
  omitted: number
  portrait: (seatId: string) => string | undefined
  seatName: (seatId: string) => string
}>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
watch(
  [() => props.open, dialog],
  ([open, element]) => {
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  },
  { flush: 'post' },
)
</script>
