<template>
  <section class="flex min-h-0 flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-2xl font-black">Shared workshop</h2>
        <p class="text-sm opacity-70">
          Submitted public requests from the Family workshop.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="loading"
        @click="load()"
      >
        Refresh
      </button>
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <p v-else-if="loading && !items.length" role="status" class="text-sm">
      Loading shared requests…
    </p>
    <div
      v-else-if="!items.length"
      class="rounded-xl border border-base-300 bg-base-200 p-6 text-center"
    >
      <Icon name="kind-icon:moon" class="size-10 text-primary" />
      <p class="mt-2 font-bold">The workshop is quiet.</p>
      <p class="text-sm opacity-70">No submitted public requests yet.</p>
    </div>
    <div
      v-if="items.length"
      class="kr-scroll max-h-[60dvh] space-y-3 overflow-y-auto"
    >
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-3"
      >
        <article
          v-for="item in items"
          :key="item.id"
          class="min-w-0 rounded-xl border border-base-300 bg-base-200 p-3"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-outline">{{ label(item.status) }}</span>
            <span v-if="item.isMature" class="badge badge-warning">Mature</span>
          </div>
          <h3 class="mt-2 font-serif text-lg font-bold">
            Request #{{ item.id }}
          </h3>
          <p class="text-xs opacity-70">{{ dateLabel(item.submittedAt) }}</p>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <div
              v-for="(output, index) in item.outputs"
              :key="index"
              class="rounded-lg border border-base-300 bg-base-100 p-2"
            >
              <div
                class="flex h-12 items-center justify-center rounded-md bg-primary/10 text-primary"
              >
                <Icon :name="outputIcon(output.kind)" class="size-6" />
              </div>
              <p class="mt-1 text-xs font-bold">{{ output.kind }}</p>
              <p class="text-xs opacity-70">{{ label(output.status) }}</p>
            </div>
          </div>
          <daily-dream-workshop-feedback
            :key="item.id"
            :request-id="item.id"
            :is-mature="item.isMature"
          />
        </article>
      </div>
      <button
        v-if="nextBefore !== null"
        type="button"
        class="btn btn-outline btn-sm w-full"
        :disabled="loading"
        @click="load(nextBefore)"
      >
        Load older requests
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useDailyDreamRequestStore } from '@/stores/dailyDreamRequestStore'
import type { DailyDreamSharedCard } from '@/utils/dailyDreamShared'
import type { DailyDreamOutputKind } from '@/utils/dailyDreamRequest'

const user = useUserStore()
const requests = useDailyDreamRequestStore()
const items = ref<DailyDreamSharedCard[]>([])
const nextBefore = ref<number | null>(null)
const loading = ref(false)
const error = ref('')
let epoch = 0
let mounted = false

const icons: Record<DailyDreamOutputKind, string> = {
  'Dream Vibe': 'kind-icon:moon',
  Location: 'kind-icon:map',
  Character: 'kind-icon:cards',
  Reward: 'kind-icon:sparkles',
  Scenario: 'kind-icon:image',
}
function outputIcon(kind: DailyDreamOutputKind) {
  return icons[kind]
}
function label(status: string) {
  return status.replaceAll('_', ' ').toLowerCase()
}
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
function dateLabel(value: string) {
  return dateFormatter.format(new Date(value))
}
function eligible() {
  return user.isLoggedIn && (user.isFamily || user.isAdmin)
}
function reset() {
  epoch++
  items.value = []
  nextBefore.value = null
  loading.value = false
  error.value = ''
}
async function load(before = 0) {
  if (!eligible() || loading.value) return
  if (!before) reset()
  const requestEpoch = ++epoch
  loading.value = true
  error.value = ''
  try {
    const page = await requests.listShared(before)
    if (epoch !== requestEpoch || !eligible()) return
    const visible = page.items.filter(
      (item) => !item.isMature || user.showMature,
    )
    items.value = before ? [...items.value, ...visible] : visible
    nextBefore.value = page.nextBefore
  } catch (reason) {
    if (epoch === requestEpoch) {
      error.value =
        reason instanceof Error ? reason.message : 'Could not load requests.'
    }
  } finally {
    if (epoch === requestEpoch) loading.value = false
  }
}
watch(
  () => [
    user.userId,
    user.isLoggedIn,
    user.isFamily,
    user.isAdmin,
    user.showMature,
  ],
  () => {
    reset()
    if (mounted && eligible()) void load()
  },
  { flush: 'sync' },
)
onMounted(() => {
  mounted = true
  void load()
})
onBeforeUnmount(() => {
  mounted = false
  reset()
})
</script>
