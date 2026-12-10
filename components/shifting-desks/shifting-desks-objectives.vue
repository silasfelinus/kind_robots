<template>
  <dialog
    ref="sheet"
    class="modal"
    aria-labelledby="shifting-desks-objectives-heading"
    data-testid="shifting-desks-objectives"
    @close="opened = false"
  >
    <div
      class="objectives-memo modal-box flex max-h-[94dvh] w-[min(96vw,44rem)] max-w-none flex-col gap-3 p-3 sm:p-5"
    >
      <header class="flex shrink-0 items-start justify-between gap-3">
        <div>
          <p class="objectives-kicker">
            Consolidated Wellness &amp; Defense · Form PO-7
          </p>
          <h2 id="shifting-desks-objectives-heading" class="objectives-title">
            Performance Objectives
            <span class="objectives-stamp" aria-hidden="true"
              >Under review</span
            >
          </h2>
          <p class="text-xs opacity-80">
            Targets are issued at midnight, Head Office time. The week closes on
            Monday. Stars are non-transferable and have no cash value.
          </p>
        </div>
        <button
          type="button"
          class="objectives-close shrink-0"
          data-testid="shifting-desks-objectives-close"
          @click="close"
        >
          Close
        </button>
      </header>
      <div v-if="opened" class="objectives-body min-h-0 flex-1 overflow-y-auto">
        <kr-quest-board game="shifting-desks" @claimed="$emit('claimed')" />
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button type="submit">Close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineEmits<{ claimed: [] }>()
const sheet = ref<HTMLDialogElement | null>(null)
const opened = ref(false)

function open(): void {
  opened.value = true
  sheet.value?.showModal()
}
function close(): void {
  sheet.value?.close()
}
defineExpose({ open })
</script>

<style scoped>
.objectives-memo {
  border: 3px solid #2b2622;
  border-radius: 0.4rem 1.1rem 1.1rem 1.1rem;
  background-color: #e8d3a2;
  background-image:
    linear-gradient(180deg, rgb(255 255 255 / 0.4), rgb(255 255 255 / 0) 30%),
    repeating-linear-gradient(
      180deg,
      transparent 0 1.6rem,
      rgb(43 63 115 / 0.08) 1.6rem 1.66rem
    );
  color: #2b2622;
  box-shadow:
    0 6px 0 #2b2622,
    0 18px 40px rgb(0 0 0 / 0.45);
}

.objectives-kicker {
  color: #6e1f24;
  font-family: ui-monospace, monospace;
  font-size: 0.65rem;
  font-weight: 900;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.objectives-title {
  color: #2b3f73;
  font-family: 'Bungee', 'Arial Black', Impact, sans-serif;
  font-size: clamp(1.25rem, 4vw, 1.9rem);
  line-height: 1.05;
  text-transform: uppercase;
}

.objectives-close {
  min-height: 2.5rem;
  border: 2px solid #2b2622;
  border-radius: 0.4rem;
  padding: 0.3rem 0.9rem;
  background: #fff7ed;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  font-weight: 900;
  text-transform: uppercase;
  box-shadow: 0 3px 0 #2b2622;
}

.objectives-close:focus-visible {
  outline: 3px solid #e8692a;
  outline-offset: 2px;
}

.objectives-body {
  position: relative;
  --kr-quest-fill: #e8692a;
  --kr-quest-ink: #fff7ed;
  --kr-quest-line: rgb(43 38 34 / 0.55);
  font-family: ui-monospace, monospace;
}

.objectives-stamp {
  display: inline-block;
  margin-left: 0.4rem;
  vertical-align: middle;
  transform: rotate(-8deg);
  border: 2px solid rgb(110 31 36 / 0.6);
  border-radius: 0.3rem;
  padding: 0 0.4rem;
  color: rgb(110 31 36 / 0.6);
  font-family: 'Bungee', 'Arial Black', Impact, sans-serif;
  font-size: 0.7rem;
  pointer-events: none;
  text-transform: uppercase;
}
</style>
