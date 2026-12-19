<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto text-sm"
    data-testid="cc-god-button"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="font-bold" role="status">
        {{ overrides.active ? overrides.active.name : 'No override active' }}
      </p>
      <button
        class="btn btn-ghost btn-xs"
        type="button"
        :disabled="overrides.loading || overrides.busy"
        @click="overrides.refresh()"
      >
        Refresh
      </button>
    </div>
    <p v-if="overrides.error" class="text-error text-xs" role="alert">
      {{ overrides.error }}
    </p>
    <template v-if="overrides.active">
      <p class="text-xs">
        {{ audienceLabel(overrides.active.audience) }} · ends
        {{ clock(overrides.active.expiresAt) }}
      </p>
      <p v-if="overrides.settingLabels.length" class="text-xs">
        {{ overrides.settingLabels.join(', ') }}
      </p>
      <p
        v-if="overrides.active.message"
        class="mt-1 rounded-lg bg-base-200 px-2 py-1 text-xs break-words"
      >
        {{ overrides.active.message }}
      </p>
    </template>
    <p v-else-if="overrides.admin?.lapsed" class="text-xs opacity-70">
      {{ overrides.admin.lapsed.name }} ended
      {{ clock(overrides.admin.lapsed.expiresAt) }}.
    </p>
    <p class="mt-1 text-xs opacity-70">
      {{ presetCount }} saved preset{{ presetCount === 1 ? '' : 's' }} ·
      revision {{ overrides.admin?.revision ?? '?' }}
    </p>
    <template v-if="detailed && overrides.admin">
      <h3 class="mt-2 text-xs font-bold uppercase opacity-70">Receipts</h3>
      <p
        v-for="row in overrides.admin.audit"
        :key="row.id"
        class="text-xs opacity-80"
      >
        {{ row.operation === 'apply' ? 'Applied' : 'Restored' }} revision
        {{ row.revision }} · {{ new Date(row.createdAt).toLocaleString() }}
        <span v-if="row.expired">· already expired</span>
      </p>
      <p v-if="!overrides.admin.audit.length" class="text-xs opacity-70">
        No overrides applied yet.
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'
import type { OverrideAudience } from '@/utils/globalOverride'

defineProps<{ detailed?: boolean }>()
const overrides = useGlobalOverrideStore()
const presetCount = computed(() => overrides.admin?.presets.length ?? 0)

function audienceLabel(audience: OverrideAudience) {
  return audience === 'site-wide' ? 'Everyone' : 'Open sessions only'
}

function clock(at: number) {
  return new Date(at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}
</script>
