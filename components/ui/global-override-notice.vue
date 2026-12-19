<template>
  <aside
    v-if="overrides.notice"
    class="global-override-notice pointer-events-auto fixed top-3 left-1/2 z-70 flex w-[min(92vw,32rem)] -translate-x-1/2 items-start gap-3 rounded-2xl border border-info/40 bg-base-100 px-4 py-3 text-sm text-base-content shadow-xl"
    role="status"
    aria-live="polite"
    data-testid="global-override-notice"
  >
    <Icon name="kind-icon:info" class="kr-icon-5 mt-0.5 shrink-0 text-info" />
    <div class="min-w-0 flex-1">
      <p v-if="overrides.notice.message" class="break-words">
        {{ overrides.notice.message }}
      </p>
      <p v-if="overrides.settingLabels.length" class="text-xs opacity-75">
        For now: {{ overrides.settingLabels.join(', ').toLowerCase() }} until
        {{ until }}.
      </p>
      <p v-else class="text-xs opacity-75">Until {{ until }}.</p>
    </div>
    <button
      type="button"
      class="btn btn-ghost btn-xs btn-square"
      aria-label="Hide site notice"
      @click="overrides.dismissNotice()"
    >
      <Icon name="kind-icon:close" class="kr-icon-4" />
    </button>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'

const overrides = useGlobalOverrideStore()
const until = computed(() =>
  overrides.notice
    ? new Date(
        overrides.notice.expiresAt - overrides.clockOffset,
      ).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '',
)
</script>
