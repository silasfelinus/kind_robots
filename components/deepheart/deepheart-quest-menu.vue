<template>
  <button
    type="button"
    :class="
      buttonClass ?? 'btn btn-ghost rounded-2xl border border-base-content/15'
    "
    data-testid="dh-quests"
    aria-haspopup="dialog"
    @click="openQuests"
  >
    <slot>
      <Icon name="kind-icon:book-open" class="size-5" />
      Quests
    </slot>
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
        <p class="text-sm opacity-80">Earn stars in every Deepheart mode.</p>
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
      <p v-if="syncing" class="text-xs opacity-75">
        Checking completed online matches…
      </p>
      <p v-else-if="syncError" class="text-xs opacity-75">
        Online progress unavailable. Reopen the ledger to retry.
      </p>
      <kr-quest-board game="deepheart" />
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useDeepheartStore } from '~/stores/deepheartStore'
import { performFetch } from '~/stores/utils'

defineProps<{ buttonClass?: string }>()
const dialog = ref<HTMLDialogElement | null>(null)
const opened = ref(false)
const syncing = ref(false)
const syncError = ref(false)
const user = useUserStore()
const deepheart = useDeepheartStore()
let generation = 0
async function syncOnline() {
  const epoch = ++generation
  syncing.value = true
  syncError.value = false
  try {
    await user.initialize()
    const owner = user.authenticatedUserId
    if (owner === null || epoch !== generation) return
    const response = await performFetch<unknown[]>('/api/online-matches')
    if (epoch !== generation || user.authenticatedUserId !== owner) return
    if (!response.success || !Array.isArray(response.data)) {
      syncError.value = true
      return
    }
    deepheart.recordOnlineQuestOutcomes(response.data)
  } catch {
    if (epoch === generation) syncError.value = true
  } finally {
    if (epoch === generation) syncing.value = false
  }
}

function openQuests() {
  if (!dialog.value || dialog.value.open) return
  dialog.value.showModal()
  opened.value = true
  void syncOnline()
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
