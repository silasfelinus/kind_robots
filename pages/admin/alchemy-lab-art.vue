<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-base-200"
    data-theme="alchemy-lab"
    data-layout="console-fixed"
    data-testid="alchemy-lab-art"
  >
    <header-page-bar console-theme="alchemy-lab" inline-landscape>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <h1 class="truncate">Alchemy Lab review</h1>
        <span
          v-if="user.isAdmin"
          class="shrink-0 font-normal"
          data-testid="lab-review-progress"
        >
          {{ reviewedCount }} / {{ ELEMENTS.length }}
        </span>
        <NuxtLink
          to="/play/alchemy-lab"
          class="btn btn-xs ml-auto shrink-0"
          data-testid="lab-art-play"
        >
          Play
        </NuxtLink>
      </div>
    </header-page-bar>

    <p
      v-if="!user.isAdmin"
      class="m-auto max-w-sm p-5 text-center text-sm"
      role="status"
    >
      The review room is for administrators. Log in with an administrator
      account to look around.
    </p>
    <section
      v-else
      class="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:p-3"
      data-testid="lab-review"
    >
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <select
          v-model.number="alcove"
          class="select select-bordered select-sm"
          aria-label="Alcove"
        >
          <option :value="-1">All alcoves</option>
          <option
            v-for="entry in COLLECTIONS"
            :key="entry.id"
            :value="entry.alcove"
          >
            {{ entry.name }}
          </option>
        </select>
        <select
          v-model="filter"
          class="select select-bordered select-sm"
          aria-label="Review status"
          data-testid="lab-review-status"
        >
          <option value="pending">Unreviewed</option>
          <option value="reviewed">Reviewed</option>
          <option value="all">All globes</option>
        </select>
        <button
          type="button"
          class="btn btn-sm"
          data-testid="lab-review-general"
          @click="selected = null"
        >
          General feedback
        </button>
        <button
          v-if="!review.busy"
          type="button"
          class="btn btn-sm"
          @click="review.load()"
        >
          Refresh status
        </button>
      </div>
      <div
        class="grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)]"
      >
        <div class="kr-scroll order-2 min-h-0 overflow-y-auto md:order-1">
          <button
            v-for="globe in visible"
            :key="globe.id"
            type="button"
            class="btn btn-sm mb-1 w-full justify-start"
            :class="selected === globe.id ? 'btn-primary' : 'btn-ghost'"
            @click="selected = globe.id"
          >
            {{ globe.name }} {{ review.receipts[globe.id] ? '✓' : '' }}
          </button>
          <p v-if="!visible.length" class="p-2 text-sm">No matching globes.</p>
        </div>
        <div class="order-1 flex min-h-0 flex-col gap-2 md:order-2">
          <div v-if="active" class="flex items-start gap-3">
            <AlchemyLabOrb :id="active.id" class="w-28 shrink-0" />
            <div class="min-w-0">
              <p class="text-lg font-bold">{{ active.name }}</p>
              <p class="text-sm">{{ active.globe }}</p>
              <p class="text-xs opacity-80">
                {{ paintingOf(active.id) ? 'Painted' : 'Not painted yet' }}
                · {{ active.id }}
              </p>
              <p v-if="review.receipts[active.id]" role="status">
                Todo #{{ review.receipts[active.id]?.id }} ·
                {{ review.receipts[active.id]?.status }}
              </p>
            </div>
          </div>
          <p v-else class="text-lg font-bold">General feedback</p>
          <label class="block text-sm" for="lab-review-note">
            Private note to Conductor
          </label>
          <textarea
            id="lab-review-note"
            v-model="drafts[key]"
            :maxlength="REVIEW_LIMIT"
            rows="4"
            class="textarea textarea-bordered w-full"
            data-testid="lab-review-note"
          />
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="review.loaded && !review.busy && drafts[key]?.trim()"
              type="button"
              class="btn btn-primary btn-sm"
              data-testid="lab-review-submit"
              @click="submit"
            >
              Submit and continue
            </button>
            <button
              v-if="active && !review.busy"
              type="button"
              class="btn btn-sm"
              @click="advance"
            >
              Next globe
            </button>
          </div>
          <p v-if="lastReceipt" role="status">
            Review queued · Todo #{{ lastReceipt }}
          </p>
          <p v-if="review.busy" role="status">Contacting Conductor…</p>
          <p v-if="review.error" role="alert">{{ review.error }}</p>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useAlchemyLabReviewStore } from '~/stores/alchemyLabReviewStore'
import {
  COLLECTIONS,
  ELEMENTS,
  elementOf,
  paintingOf,
} from '~/utils/alchemyLab'
import { REVIEW_LIMIT } from '~/utils/alchemyLab/adminReview'

const user = useUserStore()
const review = useAlchemyLabReviewStore()
const alcove = ref(-1)
const filter = ref('pending')
const selected = ref<string | null>(ELEMENTS[0]?.id ?? null)
const drafts = ref<Record<string, string>>({})
const lastReceipt = ref<number | null>(null)
const key = computed(() => selected.value ?? 'general')
const active = computed(() =>
  selected.value ? elementOf(selected.value) : null,
)
const reviewedCount = computed(
  () => ELEMENTS.filter((entry) => review.receipts[entry.id]).length,
)
const visible = computed(() =>
  ELEMENTS.filter((entry) => {
    const collection = COLLECTIONS.find((item) =>
      item.elementIds.includes(entry.id),
    )
    const alcoveOk = alcove.value < 0 || collection?.alcove === alcove.value
    const reviewed = Boolean(review.receipts[entry.id])
    const filterOk =
      filter.value === 'all' || reviewed === (filter.value === 'reviewed')
    return alcoveOk && filterOk
  }),
)
function advance() {
  const index = visible.value.findIndex((entry) => entry.id === selected.value)
  selected.value = visible.value[(index + 1) % visible.value.length]?.id ?? null
}
async function submit() {
  const target = selected.value
  const draftKey = key.value
  const note = drafts.value[draftKey]?.trim()
  if (!note) return
  const next =
    visible.value[visible.value.findIndex((entry) => entry.id === target) + 1]
      ?.id
  const receipt = await review.submit(target, note)
  if (!receipt) return
  lastReceipt.value = receipt.id
  if (drafts.value[draftKey]?.trim() === note) {
    drafts.value = Object.fromEntries(
      Object.entries(drafts.value).filter(([id]) => id !== draftKey),
    )
  }
  if (selected.value === target && target !== null)
    selected.value =
      next ?? visible.value.find((entry) => entry.id !== target)?.id ?? null
}
function load() {
  if (!user.isAdmin) return
  void review.load()
}
watch(
  () => [user.authenticatedUserId, user.isAdmin],
  () => {
    drafts.value = {}
    lastReceipt.value = null
    load()
  },
)
onMounted(load)
useHead({ title: 'Alchemy Lab review' })
</script>
