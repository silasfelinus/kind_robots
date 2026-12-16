<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useTarotReaderStore } from '~/stores/tarotReaderStore'
import type { OracleReading } from '~/utils/oracle/types'
import {
  kindTarotOriginalTitle,
  traditionalMeaning,
} from '~/utils/tarot/traditionalMeanings'

const props = defineProps<{ reading: OracleReading }>()
const store = useTarotReaderStore()
const revealed = ref(0)
const detail = ref<HTMLDialogElement | null>(null)
const selectedIndex = ref<number | null>(null)
let timers: ReturnType<typeof setTimeout>[] = []

const cards = computed(() =>
  props.reading.cards.map((drawn) => {
    const deckCard = store.cardByOracleId[drawn.card.id]
    return {
      ...drawn,
      key: deckCard?.key ?? '',
      imageUrl: deckCard?.imageUrl ?? null,
    }
  }),
)

const selected = computed(() =>
  selectedIndex.value === null
    ? null
    : (cards.value[selectedIndex.value] ?? null),
)
const traditional = computed(() =>
  selected.value ? traditionalMeaning(selected.value.card.id) : null,
)
const selectedPassage = computed(() =>
  selectedIndex.value === null
    ? ''
    : (props.reading.passages[selectedIndex.value] ?? ''),
)

function inspectCard(index: number) {
  revealAll()
  selectedIndex.value = index
  detail.value?.showModal()
}

function closeDetail() {
  detail.value?.close()
}

function clearTimers() {
  timers.forEach((timer) => clearTimeout(timer))
  timers = []
}

watch(
  () => `${props.reading.seed}:${props.reading.spread}:${store.activeDeckSlug}`,
  () => {
    clearTimers()
    closeDetail()
    selectedIndex.value = null
    revealed.value = 0
    if (!store.revealDelay) {
      revealed.value = props.reading.cards.length
      return
    }
    props.reading.cards.forEach((_, index) => {
      timers.push(
        setTimeout(
          () => {
            revealed.value = index + 1
            store.playSfx('flip')
          },
          250 + index * store.revealDelay,
        ),
      )
    })
  },
  { immediate: true },
)

onBeforeUnmount(clearTimers)

function revealAll() {
  clearTimers()
  revealed.value = props.reading.cards.length
}
</script>

<template>
  <div
    class="tarot-spread flex min-h-0 flex-wrap items-start justify-center gap-2 overflow-y-auto p-2 sm:gap-3"
    :class="{ 'is-reduced-motion': store.settings.reducedMotion }"
    :data-count="cards.length"
    @click="revealAll"
  >
    <figure
      v-for="(drawn, index) in cards"
      :key="`${reading.seed}-${drawn.position.id}`"
      class="tarot-slot min-w-0"
    >
      <button
        class="block w-full rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
        type="button"
        :aria-label="`Learn about ${drawn.card.title}, ${drawn.orientation}`"
        @click.stop="inspectCard(index)"
      >
        <div class="tarot-flip" :class="{ 'is-revealed': index < revealed }">
          <div class="tarot-flip-face tarot-flip-back">
            <tarot-card-face
              :title="drawn.card.title"
              side="back"
              :back-url="store.tableBackUrl"
            />
          </div>
          <div class="tarot-flip-face tarot-flip-front">
            <tarot-card-face
              :title="drawn.card.title"
              :card-key="drawn.key"
              :image-url="drawn.imageUrl"
              :reversed="
                store.settings.showReversedCards &&
                drawn.orientation === 'reversed'
              "
            />
          </div>
        </div>
      </button>
      <figcaption class="mt-1 text-center">
        <span class="block text-[10px] uppercase tracking-wide text-primary">
          {{ drawn.position.label }}
        </span>
        <span class="block text-xs font-bold leading-tight">
          {{ drawn.card.title }}
          <span v-if="drawn.orientation === 'reversed'" class="opacity-75">
            · Reversed
          </span>
        </span>
        <span
          v-if="store.activeDeckSlug === 'kind-robots'"
          class="block text-[10px] leading-tight opacity-80"
        >
          {{ kindTarotOriginalTitle(store.activeDeckSlug, drawn.card.id) }}
        </span>
      </figcaption>
    </figure>
    <dialog
      ref="detail"
      class="modal"
      aria-labelledby="tarot-card-detail-title"
      data-testid="tarot-card-detail"
      @click.self="closeDetail"
      @close="selectedIndex = null"
    >
      <div
        v-if="selected"
        class="modal-box max-w-3xl bg-base-100 p-4 text-base-content"
      >
        <div class="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2
              id="tarot-card-detail-title"
              class="font-serif text-xl text-primary"
            >
              {{ selected.card.title }}
            </h2>
            <p class="text-sm capitalize">
              {{ selected.orientation }} · {{ selected.position.label }}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-circle"
            aria-label="Close card details"
            autofocus
            @click="closeDetail"
          >
            ✕
          </button>
        </div>
        <div class="card-detail-grid grid gap-4">
          <div class="mx-auto w-full max-w-40">
            <tarot-card-face
              :title="selected.card.title"
              :card-key="selected.key"
              :image-url="selected.imageUrl"
            />
          </div>
          <div class="min-w-0 space-y-3">
            <section>
              <h3 class="font-serif text-lg text-primary">
                {{ store.reader.name }}'s interpretation
              </h3>
              <p>{{ selectedPassage }}</p>
            </section>
            <section
              v-if="traditional"
              class="rounded-xl border border-primary/25 p-3"
            >
              <h3 class="font-serif text-lg text-primary">
                Traditional tarot · {{ traditional.title }}
              </h3>
              <p class="text-xs opacity-75">
                Common Rider–Waite–Smith interpretations
              </p>
              <p class="mt-2">
                <strong>Upright:</strong> {{ traditional.upright }}
              </p>
              <p class="mt-2">
                <strong>Reversed:</strong> {{ traditional.reversed }}
              </p>
            </section>
          </div>
        </div>
        <button
          type="button"
          class="btn btn-primary btn-sm mt-4 w-full"
          @click="closeDetail"
        >
          Return to reading
        </button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.card-detail-grid {
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 600px) {
  .card-detail-grid {
    grid-template-columns: minmax(0, 10rem) minmax(0, 1fr);
  }
}

.tarot-spread {
  container-type: size;
  align-content: safe center;
}

.tarot-slot {
  width: clamp(68px, min(29%, calc((100cqh - 3.5rem) * 2 / 3)), 240px);
  flex-shrink: 0;
}

.tarot-spread[data-count='1'] .tarot-slot {
  width: clamp(72px, min(78%, calc((100cqh - 3.5rem) * 2 / 3)), 400px);
}

.tarot-spread[data-count='5'] .tarot-slot {
  width: clamp(64px, min(17%, calc((100cqh - 3.5rem) * 2 / 3)), 200px);
}

@container (max-width: 520px) {
  .tarot-spread[data-count='5'] .tarot-slot {
    width: clamp(64px, min(29%, calc((100cqh - 6rem) / 3)), 140px);
  }
}

.tarot-flip {
  position: relative;
  aspect-ratio: 2 / 3;
  transform-style: preserve-3d;
  transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.tarot-flip.is-revealed {
  transform: rotateY(180deg);
}

.tarot-flip-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
}

.tarot-flip-front {
  transform: rotateY(180deg);
}

.tarot-spread:not(.is-reduced-motion) :deep(.tarot-card-face) {
  transition: transform 0.3s ease;
}

.tarot-slot button:focus-visible :deep(.tarot-card-face.is-reversed) {
  transform: none;
}

@media (hover: hover) and (pointer: fine) {
  .tarot-slot button:hover :deep(.tarot-card-face.is-reversed) {
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tarot-flip,
  .tarot-spread:not(.is-reduced-motion) :deep(.tarot-card-face) {
    transition: none;
  }
}
</style>
