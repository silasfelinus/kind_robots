<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    data-testid="cc-downloads"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="text-xs opacity-70">Separate service queues</p>
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="downloads.arrLoading || downloads.kapowarrLoading"
        @click="downloads.refresh()"
      >
        Refresh
      </button>
    </div>
    <div class="mt-2 flex flex-col gap-2">
      <article
        v-for="service in services"
        :key="service.key"
        class="rounded-xl bg-base-200 p-2"
      >
        <div class="flex items-center gap-2">
          <h3 class="font-bold">{{ service.name }}</h3>
          <span class="flex-1" />
          <span class="text-xs opacity-70">{{ service.state }}</span>
          <strong class="tabular-nums">{{ service.total ?? '—' }}</strong>
        </div>
        <p
          v-if="service.attention !== null && service.attention > 0"
          class="text-warning text-xs"
        >
          {{ service.attention }} need attention{{
            service.state === 'partial' ? ' (loaded items)' : ''
          }}
        </p>
        <p v-if="service.refreshedAt" class="text-xs opacity-60">
          {{ service.health === 'stale' ? 'Last known · ' : 'Updated · '
          }}{{ new Date(service.refreshedAt).toLocaleTimeString() }}
        </p>
        <template v-if="detailed">
          <div v-if="service.items.length" class="mt-2 flex flex-col gap-1">
            <div
              v-for="item in service.items"
              :key="item.id"
              class="rounded-lg border border-base-300 p-2"
            >
              <p class="break-words text-sm font-medium">{{ item.title }}</p>
              <div class="flex flex-wrap justify-between gap-1 text-xs">
                <span>{{ item.status }}</span>
                <span>{{ queueProgress(item.progress) }}</span>
              </div>
              <progress
                v-if="item.progress !== null"
                class="progress progress-primary mt-1 w-full"
                :value="item.progress"
                max="100"
                :aria-label="item.title + ' progress'"
              />
            </div>
          </div>
          <p v-else class="mt-1 text-xs opacity-70">
            {{
              service.state === 'idle'
                ? 'Queue empty.'
                : 'No items available in this snapshot.'
            }}
          </p>
          <div
            v-if="service.key === 'kapowarr' && downloads.kapowarr?.items"
            class="mt-2 flex items-center justify-between gap-2"
          >
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="downloads.page <= 1 || downloads.kapowarrLoading"
              @click="downloads.refreshKapowarr(downloads.page - 1)"
            >
              Previous
            </button>
            <span class="text-xs">Page {{ downloads.page }}</span>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="!downloads.kapowarr.more || downloads.kapowarrLoading"
              @click="downloads.refreshKapowarr(downloads.page + 1)"
            >
              Next
            </button>
          </div>
        </template>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCommandCenterDownloadsStore } from '@/stores/commandCenterDownloadsStore'
import { downloadHealth, queueProgress } from '@/utils/commandCenterDownloads'
import type { ArrQueueSummary } from '@/utils/arrQueueSummary'

defineProps<{ detailed?: boolean }>()
const downloads = useCommandCenterDownloadsStore()
const arr = (
  name: string,
  summary: ArrQueueSummary | null,
  key: 'sonarr' | 'radarr',
) => ({
  key,
  name,
  state: summary?.state ?? 'unknown',
  total: summary?.totalRecords ?? null,
  attention:
    summary?.items?.filter((item) => item.needsAttention).length ?? null,
  items: summary?.items ?? [],
  refreshedAt: summary?.refreshedAt ?? null,
  health: downloadHealth(summary, downloads.now),
})
const services = computed(() => [
  arr('Sonarr', downloads.sonarr, 'sonarr'),
  arr('Radarr', downloads.radarr, 'radarr'),
  {
    key: 'kapowarr',
    name: 'Kapowarr',
    state: downloads.kapowarr?.state ?? 'unknown',
    total: downloads.kapowarr?.totalRecords ?? null,
    attention: downloads.kapowarr?.counts?.failed ?? null,
    items: (downloads.kapowarr?.items ?? []).map((item) => ({
      ...item,
      progress: item.progressPercent,
    })),
    refreshedAt: downloads.kapowarr?.refreshedAt ?? null,
    health: downloadHealth(downloads.kapowarr, downloads.now),
  },
])
</script>
