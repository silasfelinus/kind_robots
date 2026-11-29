<template>
  <section
    class="me-epilogue"
    aria-label="What happened next"
    data-testid="monstrique-epilogue"
  >
    <p class="me-eyebrow">
      What happened next · {{ at + 1 }} of {{ cards.length }}
    </p>
    <p class="me-ethic">{{ ethic }}</p>
    <article
      v-if="card"
      :key="card.id"
      class="me-card"
      :class="{ 'is-reactive': card.reactive }"
      data-testid="monstrique-epilogue-card"
      :data-subject="card.subject"
      aria-live="polite"
    >
      <p class="me-subject">{{ EPILOGUE_SUBJECTS[card.subject] }}</p>
      <h3>{{ card.heading }}</h3>
      <p class="me-text">{{ card.text }}</p>
    </article>
    <div class="me-controls">
      <button
        type="button"
        class="me-button"
        :disabled="at === 0"
        data-testid="monstrique-epilogue-back"
        @click="at = Math.max(0, at - 1)"
      >
        <Icon name="kind-icon:arrow-left" class="size-4" />
        Back
      </button>
      <ol class="me-dots" aria-hidden="true">
        <li
          v-for="(each, i) in cards"
          :key="each.id"
          :class="{ 'is-on': i === at }"
        />
      </ol>
      <button
        type="button"
        class="me-button"
        :disabled="at >= cards.length - 1"
        data-testid="monstrique-epilogue-next"
        @click="at = Math.min(cards.length - 1, at + 1)"
      >
        Next
        <Icon name="kind-icon:arrow-right" class="size-4" />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  EPILOGUE_SUBJECTS,
  type EpilogueCard,
} from '~/utils/monstressConvention/epilogues'

const props = defineProps<{ cards: EpilogueCard[]; ethic: string }>()
const at = ref(0)
const card = computed(() => props.cards[at.value] ?? props.cards[0] ?? null)

watch(
  () => props.cards[0]?.id,
  () => {
    at.value = 0
  },
)
</script>

<style scoped>
.me-epilogue {
  display: grid;
  gap: 0.6rem;
  text-align: left;
}
.me-eyebrow,
.me-subject {
  margin: 0;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8ce0e2;
}
.me-ethic {
  margin: 0;
  font-style: italic;
  font-size: 0.9rem;
  color: #ffd9e4;
}
.me-card {
  border: 1px solid #e2a5ba88;
  border-radius: 1rem;
  background: #1f1628cc;
  padding: 0.85rem 1rem;
}
.me-card.is-reactive {
  border-color: #8ce0e2aa;
}
.me-card h3 {
  margin: 0.15rem 0 0.35rem;
  font:
    800 1.15rem/1.2 Georgia,
    serif;
}
.me-text {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.55;
}
.me-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.me-button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 2.5rem;
  border: 1px solid #e2a5ba;
  border-radius: 999px;
  padding: 0.35rem 0.9rem;
  background: #342338;
  color: inherit;
  font-weight: 800;
  font-size: 0.85rem;
}
.me-button:disabled {
  opacity: 0.4;
}
.me-button:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 2px;
}
.me-dots {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.me-dots li {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background: #fff5;
}
.me-dots li.is-on {
  background: #ff8eae;
}
</style>
