<template>
  <main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">
    <header-page-bar>
      <div class="ls-bar" data-testid="lora-studio-bar">
        <button
          type="button"
          class="kr-btn"
          :class="store.view === 'library' ? 'btn-primary' : 'btn-ghost'"
          aria-label="Library"
          @click="store.backToLibrary()"
        >
          <Icon name="kind-icon:layers" class="kr-icon-4" />
          <span class="ls-bar-label">Library</span>
        </button>
        <button
          type="button"
          class="kr-btn"
          :class="store.view === 'editor' ? 'btn-primary' : 'btn-ghost'"
          aria-label="New LoRA"
          @click="store.startBlank()"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          <span class="ls-bar-label">New LoRA</span>
        </button>
        <NuxtLink
          to="/admin/lora-triage"
          class="btn btn-sm btn-ghost rounded-xl"
          aria-label="LoRA triage"
        >
          <Icon name="kind-icon:microscope" class="kr-icon-4" />
          <span class="ls-bar-label">Triage</span>
        </NuxtLink>
        <span class="ls-bar-gap" />
        <span
          v-if="store.queue.paused"
          class="badge badge-warning gap-1"
          :title="store.queue.note || 'Art queue paused'"
        >
          <Icon name="kind-icon:clock" class="kr-icon-3" />
          Art queue paused
        </span>
        <span
          v-if="store.activeTrainings.length"
          class="badge badge-info gap-1"
        >
          <Icon name="kind-icon:flask" class="kr-icon-3" />
          {{ store.activeTrainings.length }} training
        </span>
        <button
          type="button"
          class="kr-btn btn-ghost"
          aria-label="Refresh"
          :disabled="store.loading"
          @click="refresh"
        >
          <span v-if="store.loading" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:refresh" class="kr-icon-4" />
        </button>
      </div>
    </header-page-bar>

    <div class="kr-scroll kr-container-wide w-full flex-1 space-y-4 p-4 md:p-6">
      <div v-if="!ready" class="grid min-h-52 place-items-center kr-panel">
        <span class="kr-spinner-lg-primary" />
      </div>

      <div
        v-else-if="!userStore.isAdmin"
        class="kr-note kr-note-error p-8 text-center font-normal"
      >
        <p class="kr-text-black-xl text-base-content">
          Administrator access required
        </p>
        <p class="kr-text-dim-sm mt-2">
          LoRA Studio is restricted to administrators.
        </p>
      </div>

      <template v-else>
        <div
          v-if="store.message || store.error"
          class="flex items-start gap-2 rounded-2xl border p-3 text-sm"
          :class="
            store.error
              ? 'border-error/40 bg-error/10 text-error'
              : 'border-success/40 bg-success/10'
          "
          role="status"
        >
          <Icon
            :name="store.error ? 'kind-icon:alert-triangle' : 'kind-icon:check'"
            class="kr-icon-4 mt-0.5 shrink-0"
          />
          <p class="flex-1">{{ store.error || store.message }}</p>
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            aria-label="Dismiss"
            @click="store.clearMessages()"
          >
            <Icon name="kind-icon:close" class="kr-icon-3" />
          </button>
        </div>

        <lora-studio-library v-if="store.view === 'library'" />
        <lora-studio-editor v-else-if="store.view === 'editor'" />
        <lora-studio-detail v-else-if="store.view === 'detail'" />
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useLoraTrainingStore } from '@/stores/loraTrainingStore'

const userStore = useUserStore()
const store = useLoraTrainingStore()
const ready = ref(false)

async function refresh() {
  await store.fetchAll()
  if (store.view === 'detail' && store.detail) {
    await store.openTraining(store.detail.training.id, false)
  }
}

onMounted(async () => {
  await userStore.initialize()
  if (userStore.isAdmin) await store.fetchAll()
  ready.value = true
})

onBeforeUnmount(() => store.stopPolling())
</script>

<style scoped>
.ls-bar {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;
  padding-inline: 0.25rem;
  overflow-x: auto;
  scrollbar-width: none;
}
.ls-bar::-webkit-scrollbar {
  display: none;
}
.ls-bar > * {
  flex: none;
}
.ls-bar-gap {
  flex: 1 1 auto;
}
@container (max-width: 640px) {
  .ls-bar-label {
    display: none;
  }
}
</style>
