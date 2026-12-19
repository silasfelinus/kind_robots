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
    <p
      v-if="overrides.admin?.delivery"
      class="text-xs opacity-70"
      data-testid="cc-god-button-delivery"
    >
      {{ deliveryLine }}
    </p>
    <template v-if="detailed && overrides.admin">
      <command-center-override-controls v-if="overrides.admin.canManage" />
      <p v-else class="mt-1 text-xs opacity-70">
        Only the owner can apply or restore overrides.
      </p>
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
import { computed, onBeforeUnmount, watch } from 'vue'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'
import type { OverrideAudience } from '@/utils/globalOverride'

const props = defineProps<{ detailed?: boolean }>()
const overrides = useGlobalOverrideStore()
const presetCount = computed(() => overrides.admin?.presets.length ?? 0)

const deliveryLine = computed(() => {
  const report = overrides.admin?.delivery
  if (!report) return ''
  const pages = (count: number) => `${count} page${count === 1 ? '' : 's'}`
  const base = `Revision ${report.revision}: sent to ${pages(report.delivered)}, confirmed applied by ${pages(report.acknowledged)}`
  const affected = overrides.admin?.active
    ? `, ${report.affected} affected`
    : ''
  const since = new Date(report.trackedSince).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
  return `${base}${affected}${report.capped ? ' (count capped)' : ''}. Counted since the server started at ${since}.`
})

let timer: ReturnType<typeof setInterval> | null = null
watch(
  () => props.detailed,
  (detailed) => {
    if (timer) clearInterval(timer)
    timer = detailed
      ? setInterval(() => {
          if (!overrides.loading && !overrides.busy) void overrides.refresh()
        }, 15_000)
      : null
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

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
