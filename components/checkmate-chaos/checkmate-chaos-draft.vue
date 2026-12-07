<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-draft"
  >
    <div
      v-if="preview.draftHandoff"
      class="grid flex-1 place-content-center gap-3 text-center"
    >
      <p class="text-xl font-bold">Pass to Black</p>
      <p>White's selections are locked and hidden.</p>
      <button
        type="button"
        class="btn btn-primary"
        @click="preview.draftHandoff = false"
      >
        Ready
      </button>
    </div>
    <div
      v-else-if="preview.draftProjection"
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="font-bold">
          {{ preview.draftSeat === 1 ? 'White' : 'Black' }} draft
        </p>
        <span class="badge badge-outline"
          >{{ preview.draftProjection.picks.length }}/{{
            preview.draftProjection.limits.size
          }}
          cards</span
        >
        <span class="badge badge-outline"
          >{{ points }}/{{ preview.draftProjection.limits.points }} points</span
        >
        <button type="button" class="btn btn-xs" @click="preview.reset()">
          Cancel draft
        </button>
      </div>
      <p class="text-xs">
        Up to {{ preview.draftProjection.limits.copies }} copies per card.
        Choose cards from your own pool. Only picks that leave a legal deck are
        enabled.
      </p>
      <KrChoiceHand
        :choices="choices"
        :animate="false"
        :deal-key="dealKey"
        testid-prefix="chaos-draft-pick"
        @play="pick"
      />
      <div class="flex items-center justify-center gap-3">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="page === 0"
          @click="page--"
        >
          Previous
        </button>
        <span class="text-xs">{{ page + 1 }} / {{ pageCount }}</span>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="page + 1 >= pageCount"
          @click="page++"
        >
          Next
        </button>
      </div>
      <details class="rounded-xl bg-base-200 p-2">
        <summary class="cursor-pointer font-bold">
          Your picks ({{ preview.draftProjection.picks.length }})
        </summary>
        <div class="flex flex-wrap gap-1 pt-2">
          <span
            v-for="card in preview.draftProjection.picks"
            :key="card.instanceId"
            class="badge badge-outline"
            >{{ cardById(card.cardId)?.title }}</span
          >
        </div>
      </details>
      <p v-if="preview.message" role="alert">{{ preview.message }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { cardById, deckCost } from '~/utils/checkmateChaos/cards'

const preview = useCheckmateChaosConstructedPreviewStore()
const art = useCheckmateChaosArtStore()
const page = ref(0)
const options = computed(() => preview.draftProjection?.options ?? [])
const pageCount = computed(() =>
  Math.max(1, Math.ceil(options.value.length / 4)),
)
const points = computed(() =>
  deckCost(preview.draftProjection?.picks.map((item) => item.cardId) ?? []),
)
const dealKey = computed(
  () =>
    String(preview.draftSeat) +
    ':' +
    (preview.draftProjection?.picks.length ?? 0) +
    ':' +
    page.value,
)
const choices = computed(() =>
  options.value.slice(page.value * 4, page.value * 4 + 4).map((item) => {
    const card = cardById(item.cardId)!
    return {
      id: item.instanceId,
      label: card.title,
      image: art.source(card.artPath),
      chip: card.points + ' pts',
      hint: item.enabled ? card.rules : 'Cannot finish within budget',
      disabled: !item.enabled,
    }
  }),
)
function pick(choice: { id: string }) {
  preview.pickDraft(choice.id)
}
watch(pageCount, (count) => {
  page.value = Math.min(page.value, count - 1)
})
watch(
  () => preview.draftSeat,
  () => {
    page.value = 0
  },
)
onMounted(() => art.load())
</script>
