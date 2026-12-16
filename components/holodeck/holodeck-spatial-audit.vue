<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 p-3"
    aria-label="Private spatial inventory audit"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      <h2 class="text-lg font-bold">Spatial inventory</h2>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="inventory.capturing"
        @click="inventory.captureAudit()"
      >
        {{ inventory.capturing ? 'Capturing…' : 'Capture current build' }}
      </button>
      <span v-if="inventory.snapshot" class="badge badge-outline">
        {{ inventory.snapshot.rows.length }} rows ·
        {{ inventory.snapshot.reviewCount }} need review
      </span>
    </div>
    <p v-if="inventory.error" role="alert" class="text-sm text-error">
      {{ inventory.error }}
    </p>
    <p v-else-if="!inventory.snapshot" class="text-sm opacity-70">
      Read-only, private audit. Navigation visibility is not room authorization.
    </p>
    <template v-if="inventory.snapshot">
      <p class="break-all font-mono text-xs">
        Source commit: {{ inventory.snapshot.sourceCommit }}
      </p>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <input
          v-model="search"
          type="search"
          class="input input-bordered input-sm min-w-0 flex-1"
          aria-label="Filter inventory rows"
          placeholder="Find a route or destination"
        />
        <label class="flex items-center gap-2 text-xs">
          <input
            v-model="reviewOnly"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          Review only
        </label>
      </div>
      <div class="kr-scroll min-h-0 flex-1 overflow-auto">
        <div
          v-for="row in rows"
          :key="row.key"
          class="border-b border-base-content/10 p-2 text-sm"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-semibold">{{ row.label }}</span>
            <span class="badge badge-outline badge-sm">{{ row.kind }}</span>
            <span class="text-xs opacity-70">{{ row.visibility }}</span>
          </div>
          <p class="break-all text-xs">
            {{ row.path || row.key }} →
            {{ row.destination || 'No destination' }}
          </p>
          <p class="text-xs opacity-70">{{ row.reason }}</p>
        </div>
        <p v-if="!rows.length" class="p-3 text-sm">No matching rows.</p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useHolodeckInventoryStore } from '@/stores/holodeckInventoryStore'

const inventory = useHolodeckInventoryStore()
const search = ref('')
const reviewOnly = ref(true)
const rows = computed(() => {
  const query = search.value.trim().toLowerCase()
  return (inventory.snapshot?.rows ?? []).filter(
    (row) =>
      (!reviewOnly.value || row.kind === 'review') &&
      [row.key, row.label, row.path, row.destination, row.reason]
        .join(' ')
        .toLowerCase()
        .includes(query),
  )
})

onBeforeUnmount(() => inventory.clearAudit())
</script>
