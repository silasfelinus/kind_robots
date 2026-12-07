<template>
  <dialog
    ref="dialog"
    class="guide"
    aria-label="How to play Deepheart"
    @close="emit('close')"
  >
    <div class="guide-box kr-scroll">
      <header class="guide-head">
        <h2>Your lantern guide</h2>
        <p>{{ mode === 'cpu' ? 'Versus CPU rivals' : 'Versus friends' }}</p>
      </header>
      <nav class="guide-index" aria-label="Rules sections">
        <a
          v-for="(section, index) in sections"
          :key="section.key"
          :href="'#dh-rule-' + section.key"
          @click.prevent="jump(section.key)"
          >{{ index + 1 }}. {{ section.title }}</a
        >
      </nav>
      <section
        v-for="(section, index) in sections"
        :id="'dh-rule-' + section.key"
        :key="section.key"
        class="guide-section"
        :data-testid="'dh-rule-' + section.key"
      >
        <img
          v-if="art(section.artKey)"
          :src="art(section.artKey)"
          alt=""
          loading="lazy"
        />
        <div>
          <h3>{{ index + 1 }}. {{ section.title }}</h3>
          <p>{{ section.body }}</p>
        </div>
      </section>
      <form method="dialog" class="guide-close">
        <button>Close</button>
      </form>
    </div>
  </dialog>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import { DEEPHEART_RULES_GUIDE } from '~/utils/deepheart/rulesGuide'
defineProps<{ mode: 'cpu' | 'online' }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const sections = DEEPHEART_RULES_GUIDE
function jump(key: string) {
  dialog.value
    ?.querySelector('#dh-rule-' + key)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
onMounted(() => dialog.value?.showModal())
</script>
<style scoped>
.guide {
  width: min(46rem, 94vw);
  max-width: none;
  margin: auto;
  max-height: 92dvh;
  padding: 0;
  border: 2px solid #c99a5a;
  border-radius: 1rem;
  background: #1b121d;
  color: #fff3d6;
}
.guide::backdrop {
  background: #0b070dcc;
}
.guide-box {
  display: grid;
  gap: 0.9rem;
  max-height: 92dvh;
  overflow-y: auto;
  padding: 1rem;
}
.guide-head h2 {
  font-family: Georgia, serif;
  font-size: clamp(1.4rem, 4vw, 2rem);
}
.guide-head p {
  opacity: 0.8;
}
.guide-index {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.guide-index a {
  padding: 0.2rem 0.6rem;
  border: 1px solid #c99a5a77;
  border-radius: 999px;
  color: #ffe6b0;
  font-size: 0.85rem;
  text-decoration: none;
}
.guide-section {
  display: grid;
  grid-template-columns: minmax(0, 11rem) minmax(0, 1fr);
  gap: 0.9rem;
  align-items: start;
  padding-top: 0.9rem;
  border-top: 1px solid #c99a5a55;
  scroll-margin-top: 0.5rem;
}
.guide-section img {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 0.6rem;
  object-fit: cover;
}
.guide-section h3 {
  margin-bottom: 0.25rem;
  font-family: Georgia, serif;
  font-size: 1.15rem;
  color: #ffd27a;
}
.guide-section p {
  font-size: 0.95rem;
  line-height: 1.5;
}
@media (max-width: 34rem) {
  .guide-section {
    grid-template-columns: minmax(0, 1fr);
  }
  .guide-section img {
    aspect-ratio: 16 / 9;
  }
}
.guide-close {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: center;
  padding-top: 0.5rem;
  background: linear-gradient(transparent, #1b121d 40%);
}
.guide-close button {
  min-height: 2.75rem;
  padding: 0.4rem 2rem;
  border: 1px solid #ffd27a;
  border-radius: 0.8rem;
  background: linear-gradient(#f6a43a, #b9461c);
  color: #2a1208;
  font-weight: 800;
}
</style>
