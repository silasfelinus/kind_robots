<template>
  <section
    class="md-create relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    data-testid="memory-character-creation"
    aria-labelledby="memory-create-title"
  >
    <img
      src="/memory-dungeon/front/title-wide.webp"
      alt=""
      class="md-create-painting"
      @error="($event.target as HTMLImageElement).style.display = 'none'"
    />
    <div class="md-create-veil" aria-hidden="true"></div>
    <div class="absolute inset-0 overflow-y-auto overscroll-contain">
      <div
        class="relative mx-auto flex w-full max-w-4xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6"
      >
        <header>
          <p class="md-create-eyebrow">
            {{ cycle ? `New Game+ ${cycle}` : 'Before the mirror' }}
          </p>
          <h2 id="memory-create-title" class="md-create-title">
            What did Rowan carry through?
          </h2>
          <p class="md-create-lead">
            Rowan, the researcher in the grey cardigan, keeps
            {{ slots === 1 ? 'one thing' : `${slots} things` }} from home.
            <span v-if="cycle">Each New Game+ lets him keep one more.</span>
          </p>
        </header>
        <div class="md-pick-row" role="group" aria-label="Keepsakes">
          <memory-dungeon-painted-pick
            v-for="id in MEMORY_KEEPSAKE_IDS"
            :key="id"
            :art="MEMORY_KEEPSAKES[id].art"
            :title="MEMORY_KEEPSAKES[id].title"
            :detail="MEMORY_KEEPSAKES[id].detail"
            :selected="profile.profile.keepsakes.includes(id)"
            :testid="`memory-keepsake-${id}`"
            @pick="profile.toggleKeepsake(id)"
          />
        </div>
        <header>
          <h3 class="md-create-subtitle">How hard is the forest?</h3>
          <p class="md-create-lead">You can change this later in Options.</p>
        </header>
        <memory-dungeon-difficulty-cards />
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 pb-2">
          <button
            type="button"
            class="md-create-go"
            data-testid="memory-creation-begin"
            :disabled="!profile.profile.keepsakes.length"
            @click="begin"
          >
            Step through the mirror
          </button>
          <button type="button" class="md-create-link" @click="$emit('back')">
            Back
          </button>
          <p
            v-if="!profile.profile.keepsakes.length"
            class="md-create-lead"
            aria-live="polite"
          >
            Choose a keepsake first.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import MemoryDungeonPaintedPick from '~/components/memory-dungeon/painted-pick.vue'
import MemoryDungeonDifficultyCards from '~/components/memory-dungeon/difficulty-cards.vue'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import {
  MEMORY_KEEPSAKES,
  MEMORY_KEEPSAKE_IDS,
} from '~/utils/memoryDungeon/profile'

/**
 * Character creation (Silas, 2026-12-08 PT: "sure on both"). Rowan stays
 * the named lead, so creation picks his keepsakes and the difficulty.
 */
const emit = defineEmits<{ done: []; back: [] }>()
const profile = useMemoryProfileStore()
const slots = computed(() => profile.slots)
const cycle = computed(() => profile.profile.cycle)

function begin(): void {
  if (!profile.profile.keepsakes.length) return
  profile.finishCreation()
  emit('done')
}

onMounted(() => profile.hydrate())
</script>

<style scoped>
.md-create {
  background: #0b1013;
  color: #fff1d2;
}

.md-create-painting {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.35;
  pointer-events: none;
}

.md-create-veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 90% 70% at 50% 35%, transparent 20%, #0b1013 95%),
    linear-gradient(to top, rgba(6, 9, 12, 0.9), transparent 60%);
}

.md-create-eyebrow {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: #e7c98d;
}

.md-create-title {
  margin-top: 0.2rem;
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-size: clamp(1.4rem, 4vw, 2.3rem);
  font-weight: 900;
  line-height: 1.05;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9);
}

.md-create-subtitle {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-size: clamp(1.1rem, 3vw, 1.6rem);
  font-weight: 900;
}

.md-create-lead {
  margin-top: 0.3rem;
  font-family: Georgia, serif;
  font-size: 0.92rem;
  color: #e9d6ae;
}

.md-pick-row {
  container-type: inline-size;
  width: 100%;
  max-width: 36rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.4rem, 2cqi, 0.9rem);
}

.md-create-go {
  min-height: 2.75rem;
  padding: 0 1.4rem;
  border: 1px solid #f1d699;
  border-radius: 999px;
  background: linear-gradient(180deg, #f3d48d, #c48c3e);
  font-family: Georgia, serif;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #24180a;
  box-shadow:
    0 0 18px rgba(255, 200, 110, 0.35),
    0 6px 16px rgba(0, 0, 0, 0.5);
}

.md-create-go:disabled {
  opacity: 0.5;
  box-shadow: none;
}

.md-create-link {
  min-height: 2.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  font-variant-caps: all-small-caps;
  color: #dcc290;
}
</style>
