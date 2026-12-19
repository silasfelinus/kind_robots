<template>
  <div class="min-w-0 shrink-0 rounded-2xl border border-base-300 bg-base-100">
    <div class="flex items-center justify-between gap-2 px-3 pt-2">
      <h2 class="text-xs font-bold uppercase tracking-widest">{{ label }}</h2>
      <div v-if="games.length > 2" class="flex gap-1">
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          aria-label="Scroll games left"
          @click="scroll(-1)"
        >
          <Icon name="kind-icon:chevron-left" class="kr-icon-4" />
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          aria-label="Scroll games right"
          @click="scroll(1)"
        >
          <Icon name="kind-icon:chevron-right" class="kr-icon-4" />
        </button>
      </div>
    </div>

    <nav ref="rail" class="sm-gallery" :aria-label="label">
      <button
        v-for="game in games"
        :key="game.key"
        type="button"
        class="sm-game"
        :aria-pressed="game.key === selectedKey"
        :data-testid="`${testIdPrefix}-${game.key || 'default'}`"
        @click="$emit('select', game.key)"
      >
        <img
          v-if="covers[game.key]"
          :src="covers[game.key]"
          alt=""
          loading="lazy"
          decoding="async"
          @error="markUnavailable"
        />
        <Icon v-else name="kind-icon:movie" class="kr-icon-6 self-center" />
        <span class="sm-title">{{ game.title }}</span>
        <span v-if="$slots.badges" class="absolute right-1 top-1 flex gap-1">
          <slot name="badges" :game-key="game.key" />
        </span>
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useChannelContentStore } from '@/stores/channelContentStore'
import { gameExperienceByKey } from '@/utils/gameExperience/registry'

const props = defineProps<{
  games: readonly { key: string; title: string }[]
  selectedKey: string
  label: string
  testIdPrefix: string
}>()

defineEmits<{ select: [key: string] }>()

const content = useChannelContentStore()
const rail = ref<HTMLElement | null>(null)
const unavailable = reactive<Record<string, boolean>>({})
const covers = computed(() =>
  Object.fromEntries(
    props.games.map(({ key }) => {
      const tab = content.getTab('arcade', key)
      const guide = gameExperienceByKey(key)?.guide
      const candidates = [
        tab?.image,
        tab?.tutorial?.image,
        guide?.steps.find((step) => step.image)?.image,
        tab?.titleArt,
      ]
      return [key, candidates.find((src) => src && !unavailable[src])]
    }),
  ),
)

onMounted(() => {
  void content.initialize()
  const el = rail.value
  const selected = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (el && selected) el.scrollLeft = selected.offsetLeft - el.clientLeft
})

function markUnavailable(event: Event): void {
  const src = (event.currentTarget as HTMLImageElement).getAttribute('src')
  if (src) unavailable[src] = true
}

function scroll(direction: -1 | 1): void {
  const el = rail.value
  if (!el) return
  el.scrollBy({
    left: direction * el.clientWidth * 0.75,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  })
}
</script>

<style scoped>
.sm-gallery {
  position: relative;
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding: 0.375rem 0.75rem 0.625rem;
  scroll-padding-inline: 0.75rem;
  scroll-snap-type: x proximity;
}

.sm-game {
  position: relative;
  isolation: isolate;
  display: grid;
  flex: 0 0 clamp(7.25rem, 26vw, 10rem);
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 0.875rem;
  background: var(--color-base-200);
  color: var(--color-base-content);
  scroll-snap-align: start;
  text-align: left;
}

.sm-game:is(:focus-visible, [aria-pressed='true']) {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.sm-game img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sm-title {
  z-index: 1;
  align-self: end;
  width: 100%;
  padding: 0.75rem 0.375rem 0.3rem;
  background: linear-gradient(transparent, rgb(0 0 0 / 92%) 55%);
  color: white;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.1;
}
</style>
