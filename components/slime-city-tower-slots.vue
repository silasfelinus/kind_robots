<template>
  <section
    class="slots"
    :class="{ landed: allLanded, jackpot: allLanded && hasJackpot }"
    aria-label="Tower slot machine: your starting modifiers"
    data-testid="slime-tower-slots"
  >
    <header class="slots-head">
      <SlimeCityArtwork
        class="slots-machine"
        :image-id="slotArt"
        :fallback-image-id="TOWER_SYMBOL_FALLBACK_ART"
        alt="The Tower slot machine"
        compact
      />
      <div>
        <span class="slots-eyebrow">THE GUTTER ONE-ARMED BANDIT</span>
        <h3>{{ headline }}</h3>
      </div>
    </header>

    <div class="slots-reels">
      <div
        v-for="(reel, index) in reels"
        :key="reel.result.id"
        class="slots-reel"
        :class="[
          reel.result.rarity,
          { curse: !reel.result.good, stopped: landed[index] },
        ]"
        :data-testid="'slime-tower-reel-' + index"
      >
        <span class="slots-label">
          {{ reel.result.good ? 'BLESSING' : 'CURSE' }}
        </span>
        <div class="slots-window">
          <div
            class="slots-strip"
            :style="stripStyle(index, reel.strip.length)"
            @transitionend.self="land(index)"
          >
            <div
              v-for="(symbol, tile) in reel.strip"
              :key="tile"
              class="slots-tile"
              :aria-hidden="tile !== reel.strip.length - 1"
            >
              <SlimeCityArtwork
                :image-id="towerTokenArt(symbol.id)"
                :fallback-image-id="TOWER_SYMBOL_FALLBACK_ART"
                :alt="symbol.name"
                compact
              />
            </div>
          </div>
        </div>
        <div class="slots-result" :aria-live="landed[index] ? 'polite' : 'off'">
          <template v-if="landed[index]">
            <em v-if="reel.result.rarity !== 'common'" class="slots-tier">
              {{ reel.result.rarity === 'jackpot' ? 'JACKPOT' : 'RARE' }}
            </em>
            <strong>{{ reel.result.name }}</strong>
            <small>{{ reel.result.text }}</small>
          </template>
          <small v-else>…</small>
        </div>
      </div>
    </div>

    <p
      v-if="allLanded && (cutNames.length || inkNames.length)"
      class="slots-deck"
    >
      <span v-if="cutNames.length">CUT: {{ cutNames.join(', ') }}</span>
      <span v-if="inkNames.length">LEVEL 2: {{ inkNames.join(', ') }}</span>
    </p>

    <div class="slots-actions">
      <button
        v-if="!allLanded"
        type="button"
        class="slots-skip"
        data-testid="slime-tower-slots-skip"
        @click="landAll"
      >
        STOP THE REELS
      </button>
      <button
        v-else
        type="button"
        class="slots-climb"
        data-testid="slime-tower-slots-climb"
        @click="emit('done')"
      >
        START THE CLIMB
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  TOWER_MODIFIERS,
  towerLevelTwoCards,
  towerModifiers,
  type TowerModifier,
  type TowerRun,
} from '~/utils/slimeCity/allianceTower'
import {
  TOWER_SLOT_ART,
  TOWER_SYMBOL_FALLBACK_ART,
  towerTokenArt,
} from '~/utils/slimeCity/towerArt'
import { cardById, seededHash } from '~/utils/slimeCity/prototypes'

/**
 * Silas, 2026-12-02 PT: "Random upgrades should look like a slot machine,
 * with generated images for each bonus or negative. Some should be rare and
 * more intense." The run's three modifiers are already rolled and saved; the
 * reels only reveal them, so a refresh or a skip never changes the result.
 */
const props = defineProps<{ run: TowerRun }>()
const emit = defineEmits<{ done: [] }>()

const slotArt = TOWER_SLOT_ART
const STRIP = 16
const reels = computed(() =>
  towerModifiers(props.run).map((result, reel) => {
    const pool: TowerModifier[] = TOWER_MODIFIERS.filter(
      (symbol) => symbol.good === result.good,
    )
    const strip = Array.from(
      { length: STRIP - 1 },
      (_, tile) =>
        pool[seededHash(props.run.seed, 1401, reel, tile) % pool.length]!,
    )
    return { result, strip: [...strip, result] }
  }),
)
const hasJackpot = computed(() =>
  reels.value.some((reel) => reel.result.rarity === 'jackpot'),
)
const spinning = ref(false)
const landed = ref<boolean[]>([false, false, false])
const allLanded = computed(() =>
  reels.value.every((_, index) => landed.value[index]),
)
const headline = computed(() =>
  !allLanded.value
    ? 'PULL. THE TOWER DEALS YOUR LUCK.'
    : hasJackpot.value
      ? 'JACKPOT! THE GUTTER REMEMBERS YOUR NAME.'
      : reels.value.some((reel) => reel.result.rarity === 'rare')
        ? 'A RARE SPIN. THE CROWD LEANS IN.'
        : 'TWO BLESSINGS, ONE CURSE. CLIMB.',
)
const names = (ids: readonly string[]) =>
  ids.map((id) => cardById(id)?.name ?? id)
const cutNames = computed(() => names(props.run.cutCards ?? []))
const inkNames = computed(() =>
  names(
    towerLevelTwoCards(props.run).filter(
      (id) => !props.run.relicCards?.includes(id),
    ),
  ),
)

function stripStyle(index: number, length: number) {
  const stop = landed.value[index] || spinning.value
  return {
    transform: stop
      ? 'translateY(' + (-(length - 1) * 100) / length + '%)'
      : 'translateY(0)',
    transitionDuration: landed.value[index] ? '0s' : 1.1 + index * 0.7 + 's',
  }
}
function land(index: number) {
  landed.value = landed.value.map((value, i) => value || i === index)
}
function landAll() {
  landed.value = [true, true, true]
}

onMounted(() => {
  const still =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (still) return landAll()
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      spinning.value = true
    }),
  )
})
</script>

<style scoped>
.slots {
  display: grid;
  gap: 0.6rem;
  padding: 0.75rem;
  border: 2px solid #bdfc7a;
  border-radius: 0.9rem;
  background:
    radial-gradient(circle at 50% 0%, #3a1238 0%, transparent 60%), #0d1716;
  box-shadow: 0 0 1.4rem #bdfc7a33;
}
.slots.jackpot {
  border-color: #ffd34d;
  animation: slots-jackpot 0.6s ease-in-out 4 alternate;
}
.slots-head {
  display: grid;
  grid-template-columns: minmax(0, 5rem) minmax(0, 1fr);
  gap: 0.6rem;
  align-items: center;
}
.slots-machine {
  aspect-ratio: 16 / 9;
  border-radius: 0.4rem;
}
.slots-eyebrow,
.slots-label {
  font-size: 0.65rem;
  letter-spacing: 0.12em;
  color: #bdfc7a;
}
.slots-head h3 {
  margin: 0.1rem 0 0;
  font-size: clamp(0.95rem, 2.4vw, 1.3rem);
  line-height: 1.15;
}
.slots-reels {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}
.slots-reel {
  display: grid;
  gap: 0.3rem;
  min-width: 0;
  padding: 0.4rem;
  border: 2px solid #bdfc7a;
  border-radius: 0.6rem;
  background: #10201e;
  text-align: center;
}
.slots-reel.curse {
  border-color: #ff429d;
  background: #2a1020;
}
.slots-reel.curse .slots-label {
  color: #ff429d;
}
.slots-window {
  position: relative;
  justify-self: center;
  width: min(100%, 15rem);
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 0.4rem;
  background: #050909;
  box-shadow:
    inset 0 0.6rem 0.8rem #000c,
    inset 0 -0.6rem 0.8rem #000c;
}
.slots-strip {
  display: grid;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.15, 0.6, 0.25, 1.06);
}
.slots-tile {
  aspect-ratio: 1;
  padding: 0.25rem;
}
.slots-tile > * {
  width: 100%;
  height: 100%;
  border-radius: 0.3rem;
}
.slots-result {
  display: grid;
  gap: 0.1rem;
  min-height: 3.2rem;
  font-size: 0.8rem;
}
.slots-result strong,
.slots-result small {
  overflow-wrap: anywhere;
}
.slots-tier {
  justify-self: center;
  padding: 0 0.4rem;
  border-radius: 999px;
  font-size: 0.65rem;
  font-style: normal;
  font-weight: 800;
  letter-spacing: 0.1em;
}
.slots-reel.rare.stopped {
  box-shadow: 0 0 1rem #ff4fd8aa;
}
.slots-reel.rare .slots-tier {
  background: #ff4fd8;
  color: #12040f;
}
.slots-reel.jackpot.stopped {
  border-color: #ffd34d;
  box-shadow:
    0 0 1.2rem #ffd34d,
    0 0 2.4rem #ffd34d66;
  animation: slots-pop 0.45s ease-out;
}
.slots-reel.jackpot .slots-tier {
  background: #ffd34d;
  color: #1a1200;
}
.slots-deck {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.8rem;
  margin: 0;
  font-size: 0.75rem;
  color: #d9f7c4;
}
.slots-actions {
  display: flex;
  justify-content: center;
}
.slots-actions button {
  min-height: 2.75rem;
  padding: 0.4rem 1.4rem;
  border: 2px solid #bdfc7a;
  border-radius: 999px;
  background: #bdfc7a;
  color: #0b1410;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.slots-actions .slots-skip {
  background: transparent;
  color: #bdfc7a;
}
@keyframes slots-pop {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes slots-jackpot {
  from {
    box-shadow: 0 0 1rem #ffd34d55;
  }
  to {
    box-shadow: 0 0 2.6rem #ffd34d;
  }
}
@media (max-width: 520px) {
  .slots {
    padding: 0.5rem;
  }
  .slots-reels {
    gap: 0.3rem;
  }
  .slots-result {
    font-size: 0.7rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .slots-strip {
    transition: none;
  }
  .slots.jackpot,
  .slots-reel.jackpot.stopped {
    animation: none;
  }
}
</style>
