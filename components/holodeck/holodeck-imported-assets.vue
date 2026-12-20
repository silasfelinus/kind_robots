<template>
  <section
    class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-3 p-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:grid-rows-1"
  >
    <div
      class="flex min-h-0 flex-col gap-2 rounded-2xl border border-base-300 p-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-bold">Imported assets</h2>
        <button
          class="btn btn-sm"
          :disabled="store.loading || store.approving"
          @click="store.load()"
        >
          Refresh
        </button>
      </div>
      <div class="kr-scroll min-h-0 flex-1 space-y-2 overflow-y-auto">
        <button
          v-for="choice in store.choices"
          :key="choice.id"
          type="button"
          class="btn flex h-auto min-h-12 w-full flex-col items-start gap-1 py-2 text-left"
          :class="
            store.selected?.id === choice.id ? 'btn-primary' : 'btn-ghost'
          "
          :disabled="!choice.review || store.approving"
          @click="select(choice)"
        >
          <span class="break-all text-sm">{{
            choice.review?.objectPath.split('/').at(-1) ||
            choice.id.slice(0, 12)
          }}</span>
          <span class="text-xs opacity-75">{{
            choice.status === 'registered'
              ? 'In gallery'
              : choice.status === 'held'
                ? 'Held — not ready'
                : 'Ready for review'
          }}</span>
        </button>
        <p v-if="store.loading" role="status">Loading imports…</p>
        <p v-else-if="!store.choices.length" class="text-sm opacity-70">
          No prepared imports found.
        </p>
      </div>
      <button
        v-if="store.nextCursor"
        class="btn btn-sm"
        :disabled="store.loading || store.approving"
        @click="store.load(store.nextCursor || undefined)"
      >
        Next page
      </button>
    </div>
    <div
      class="flex min-h-0 flex-col gap-2 rounded-2xl border border-base-300 p-3"
    >
      <div
        class="relative min-h-0 flex-1 overflow-hidden rounded-xl bg-base-300"
      >
        <HolodeckMeshStage
          v-if="store.previewUrl"
          :key="store.previewUrl"
          :src="store.previewUrl"
          :label="title || 'Imported model'"
          @rendered="rendered = $event"
        />
        <div
          v-else
          class="absolute inset-0 grid place-items-center text-center text-sm opacity-70"
        >
          {{
            store.previewLoading
              ? 'Loading model…'
              : 'Select an asset to inspect its 3D preview.'
          }}
        </div>
      </div>
      <p v-if="store.selected?.review" class="text-sm opacity-80">
        {{ store.selected.review.triangles.toLocaleString() }} triangles ·
        {{ (store.selected.review.bytes / 1048576).toFixed(1) }} MiB
      </p>
      <div
        v-if="store.selected?.status === 'ready-for-review'"
        class="flex flex-wrap gap-2"
      >
        <input
          v-model="title"
          maxlength="80"
          aria-label="Catalog title"
          class="input input-bordered min-w-0 flex-1"
          placeholder="Asset name"
        />
        <button
          class="btn btn-primary"
          :disabled="!rendered || !title.trim() || store.approving"
          @click="store.approve(title)"
        >
          {{ store.approving ? 'Registering…' : 'Approve for private gallery' }}
        </button>
      </div>
      <p
        v-else-if="store.selected?.status === 'registered'"
        class="text-success"
      >
        Registered in the private gallery.
      </p>
      <p v-if="store.error" role="alert" class="text-error text-sm">
        {{ store.error }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useHolodeckImportStore } from '@/stores/holodeckImportStore'

const store = useHolodeckImportStore()
const title = ref('')
const rendered = ref(false)
function select(choice: (typeof store.choices)[number]) {
  rendered.value = false
  title.value = (
    choice.review?.objectPath.split('/').at(-1)?.split('.')[0] || ''
  ).slice(0, 80)
  void store.preview(choice)
}
onMounted(() => store.load())
onBeforeUnmount(() => store.clear())
</script>
