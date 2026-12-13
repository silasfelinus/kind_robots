<template>
  <section class="space-y-5" data-testid="dream-studio-family">
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <div
      v-else-if="!loading && !items.length"
      class="grid place-items-center gap-2 py-16 text-center opacity-70"
    >
      <Icon name="kind-icon:moon" class="size-12" aria-hidden="true" />
      <p class="font-serif text-lg font-bold">The workshop is quiet</p>
    </div>
    <article
      v-for="item in items"
      :key="item.id"
      class="space-y-3 rounded-2xl border border-base-300 bg-base-200/60 p-3"
    >
      <header class="flex flex-wrap items-center gap-2">
        <span
          class="grid size-8 shrink-0 place-items-center rounded-full bg-primary/20 font-bold text-primary"
          aria-hidden="true"
          >{{ (item.by ?? '?').slice(0, 1).toUpperCase() }}</span
        >
        <div class="min-w-0 flex-1">
          <h3 class="truncate font-serif text-lg font-black leading-tight">
            {{ item.direction || item.outputs.map((o) => o.kind).join(' · ') }}
          </h3>
          <p class="text-xs opacity-70">
            {{ item.by ?? 'A member' }} · {{ dateLabel(item.submittedAt) }} ·
            {{ label(item.status) }}
            <span v-if="item.isMature" class="font-bold text-warning">
              · Mature</span
            >
          </p>
        </div>
      </header>
      <div
        v-for="(output, index) in item.outputs"
        :key="index"
        class="space-y-2"
      >
        <h4 class="text-xs font-bold uppercase tracking-widest opacity-70">
          {{ output.kind }} · {{ label(output.status) }}
        </h4>
        <figure
          v-if="output.creation && !failedArt.has(artKey(output))"
          class="relative aspect-video max-h-72 overflow-hidden rounded-xl bg-neutral"
        >
          <img
            :src="artUrl(output)"
            :alt="output.kind"
            loading="lazy"
            class="absolute inset-0 size-full object-cover"
            @error="failedArt.add(artKey(output))"
          />
        </figure>
        <div
          v-if="output.pitches.length"
          class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-3"
        >
          <dream-studio-pitch-card
            v-for="pitch in output.pitches"
            :key="pitch.id"
            :pitch="pitch"
            :kind="output.kind"
            :chosen="output.chosenPitchId === pitch.id"
            :choosable="false"
            :summary="reactions[pitch.id] ?? null"
            @reacted="reactions[pitch.id] = $event"
          />
        </div>
      </div>
      <daily-dream-workshop-feedback
        :key="item.id"
        :request-id="item.id"
        :is-mature="item.isMature"
      />
    </article>
    <p v-if="loading" role="status" class="text-sm opacity-70">Loading…</p>
    <button
      v-if="nextBefore !== null"
      type="button"
      class="btn btn-ghost btn-sm w-full"
      :disabled="loading"
      @click="load(nextBefore)"
    >
      Older requests
    </button>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useDailyDreamRequestStore } from '@/stores/dailyDreamRequestStore'
import type {
  DailyDreamSharedCard,
  DailyDreamSharedOutput,
} from '@/utils/dailyDreamShared'
import type { DreamPitchReactionSummary } from '@/utils/dailyDreamPitchReactions'

const user = useUserStore()
const requests = useDailyDreamRequestStore()
const items = ref<DailyDreamSharedCard[]>([])
const reactions = ref<Record<number, DreamPitchReactionSummary>>({})
const failedArt = ref(new Set<string>())
const nextBefore = ref<number | null>(null)
const loading = ref(false)
const error = ref('')
let epoch = 0
let mounted = false

function label(status: string) {
  return status.replaceAll('_', ' ').toLowerCase()
}
function artKey(output: DailyDreamSharedOutput) {
  return output.creation
    ? output.creation.entityType + ':' + output.creation.entityId
    : ''
}
function artUrl(output: DailyDreamSharedOutput) {
  return output.creation
    ? `/api/daily-dream-studio/creations/${output.creation.entityType}/${output.creation.entityId}/art`
    : ''
}
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  month: 'short',
  day: 'numeric',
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
  reactions.value = {}
  failedArt.value = new Set()
  nextBefore.value = null
  loading.value = false
  error.value = ''
}
async function loadReactions(
  rows: DailyDreamSharedCard[],
  requestEpoch: number,
) {
  for (const row of rows) {
    if (!row.outputs.some((output) => output.pitches.length)) continue
    try {
      const page = await requests.pitchReactions(row.id)
      if (epoch !== requestEpoch) return
      reactions.value = { ...reactions.value, ...page }
    } catch {
      continue
    }
  }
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
    void loadReactions(visible, requestEpoch)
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
defineExpose({ load })
</script>
