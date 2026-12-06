<template>
  <button
    type="button"
    class="btn btn-ghost rounded-2xl border border-base-content/15"
    data-testid="dh-quests"
    aria-haspopup="dialog"
    @click="openQuests"
  >
    <Icon name="kind-icon:book-open" class="size-5" />
    Quests
  </button>
  <dialog
    ref="dialog"
    class="dh-quest-dialog"
    aria-labelledby="dh-quest-heading"
    data-testid="dh-quest-dialog"
    @close="opened = false"
  >
    <header class="dh-quest-header">
      <div>
        <h2 id="dh-quest-heading" class="text-lg font-bold">
          The Lantern Ledger
        </h2>
        <p class="text-sm opacity-80">
          Earn stars in Classic Solo, Solo Delve and Versus CPU.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-ghost"
        autofocus
        data-testid="dh-quest-close"
        @click="dialog?.close()"
      >
        Close
      </button>
    </header>
    <div v-if="opened" class="dh-quest-body kr-scroll">
      <kr-quest-board game="deepheart" />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const dialog = ref<HTMLDialogElement | null>(null)
const opened = ref(false)

function openQuests() {
  if (!dialog.value || dialog.value.open) return
  dialog.value.showModal()
  opened.value = true
}
</script>

<style scoped>
.dh-quest-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(40rem, 94vw);
  max-height: 86dvh;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--color-base-content);
  border-radius: var(--radius-box);
  background: var(--color-base-200);
  color: var(--color-base-content);
}
.dh-quest-dialog[open] {
  display: flex;
  flex-direction: column;
}
.dh-quest-dialog::backdrop {
  background: rgb(0 0 0 / 72%);
}
.dh-quest-header {
  display: flex;
  flex: none;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--color-base-300);
}
.dh-quest-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.75rem;
}
</style>
