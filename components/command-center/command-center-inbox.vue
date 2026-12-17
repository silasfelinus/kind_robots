<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    data-testid="cc-resolution-inbox"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="text-sm font-bold">{{ inbox.unread ?? 'Unknown' }} unread</p>
      <button
        class="btn btn-ghost btn-xs"
        type="button"
        :disabled="inbox.loading || inbox.action !== null"
        @click="inbox.refresh()"
      >
        Refresh
      </button>
    </div>
    <p v-if="inbox.error" class="text-error text-xs" role="alert">
      {{ inbox.error }}
    </p>
    <p class="text-xs opacity-70">
      Reading a notice does not resolve its underlying issue.
    </p>
    <template v-if="detailed">
      <article
        v-for="item in inbox.items"
        :key="item.id"
        class="mt-2 rounded-xl bg-base-200 p-2"
      >
        <div class="flex items-start justify-between gap-2">
          <h3 class="break-words text-sm font-bold">{{ item.title }}</h3>
          <span class="text-xs">{{ item.isRead ? 'Read' : 'Unread' }}</span>
        </div>
        <p v-if="item.body" class="break-words whitespace-pre-wrap text-xs">
          {{ item.body }}
        </p>
        <p class="text-xs opacity-60">
          {{ new Date(item.createdAt).toLocaleString() }}
        </p>
        <button
          v-if="!item.isRead"
          class="btn btn-outline btn-xs mt-1"
          type="button"
          :disabled="inbox.action !== null || inbox.loading"
          @click="inbox.markRead(item.id)"
        >
          Mark read
        </button>
      </article>
      <p v-if="!inbox.items.length && !inbox.error" class="text-xs opacity-70">
        No notices loaded.
      </p>
    </template>
    <p v-else class="mt-2 text-xs opacity-70">
      Enter to inspect recent admin and system notices.
    </p>
  </section>
</template>

<script setup lang="ts">
import { useOperationsInboxStore } from '@/stores/operationsInboxStore'
defineProps<{ detailed?: boolean }>()
const inbox = useOperationsInboxStore()
</script>
