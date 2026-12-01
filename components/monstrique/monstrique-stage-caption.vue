<template>
  <div
    class="mq-caption"
    :class="{ 'is-folded': folded, 'is-inline': inline }"
    data-stage-ui
    data-testid="monstrique-stage-caption"
  >
    <button
      v-if="folded"
      type="button"
      class="mq-caption-unfold"
      data-testid="monstrique-caption-show"
      @click="folded = false"
    >
      <img v-if="chatArt" :src="chatArt" alt="" class="size-6" />
      <Icon v-else name="kind-icon:chat" class="size-5" />
      <span>{{ name }}</span>
    </button>
    <template v-else>
      <div
        class="mq-caption-portrait"
        :class="'is-' + (speaker ?? 'narrator')"
        data-testid="monstrique-speaker-portrait"
      >
        <img
          v-if="portrait"
          :src="portrait.src"
          :alt="portrait.alt"
          class="size-full object-cover"
          data-testid="monstrique-painted-portrait"
        />
        <MonstriqueCharacterSprite
          v-else-if="speaker"
          class="mq-caption-bust size-full"
          bust
          :character="speaker"
          :mood="mood"
        />
        <img
          v-else-if="narratorArt"
          :src="narratorArt"
          alt=""
          class="size-4/5 object-contain"
        />
        <Icon v-else name="kind-icon:book-open" class="size-7" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="mq-caption-name">{{ name }}</p>
        <p
          class="mq-caption-line kr-scroll"
          aria-live="polite"
          data-testid="monstrique-caption-line"
        >
          {{ text }}
        </p>
      </div>
      <button
        v-if="!inline"
        type="button"
        class="mq-caption-fold"
        aria-label="Hide the line to see the scene"
        data-testid="monstrique-caption-hide"
        @click="folded = true"
      >
        <Icon name="kind-icon:chevron-down" class="size-5" />
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  CHARACTER_MODELS,
  type MonstriqueCharacterId,
} from '~/utils/monstrique/characterModels'
import { uiIconArt, type StagePortrait } from '~/utils/monstrique/stageArt'

const props = defineProps<{
  line: string
  speaker: MonstriqueCharacterId | null
  mood?: string
  portrait: StagePortrait | null
  inline?: boolean
}>()

const chatArt = uiIconArt('button:chat')?.src ?? null
const narratorArt = uiIconArt('button:notebook')?.src ?? null
const folded = ref(false)
watch(
  () => props.line,
  () => (folded.value = false),
)

const name = computed(() =>
  props.speaker ? CHARACTER_MODELS[props.speaker].name : 'Narrator',
)
const text = computed(() =>
  props.speaker ? props.line.replace(/^\s*[^:]{1,40}:\s*/, '') : props.line,
)
</script>

<style scoped>
.mq-caption {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 1rem;
  background: linear-gradient(180deg, #2a1d36f2, #1a1424f5);
  border: 2px solid #c98da3;
  box-shadow:
    0 0.75rem 2rem #0009,
    inset 0 0 0 1px #ffffff14;
  color: white;
}
.mq-caption.is-inline {
  padding: 0;
  border: 0;
  background: none;
  box-shadow: none;
}
.mq-caption.is-folded {
  padding: 0;
  border: 0;
  background: none;
  box-shadow: none;
}
.mq-caption-portrait {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: clamp(3.5rem, 12cqmin, 6rem);
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 0.8rem;
  border: 2px solid #e0b7ad;
  background: linear-gradient(120deg, #7e3256, #d895a7);
}
.mq-caption.is-inline .mq-caption-portrait {
  width: 3.25rem;
}
.mq-caption-portrait.is-iris {
  background: linear-gradient(120deg, #326870, #b5d2c5);
}
.mq-caption-bust {
  background: radial-gradient(circle at 50% 40%, #ffffff22, transparent 70%);
}
.mq-caption-name {
  font-size: 0.68rem;
  font-weight: 850;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #ffc9da;
}
.mq-caption-line {
  margin-top: 0.15rem;
  max-height: clamp(4.5rem, 24cqh, 11rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  font-family: Georgia, serif;
  font-size: clamp(0.95rem, 2.1cqw, 1.2rem);
  line-height: 1.4;
}
.mq-caption.is-inline .mq-caption-line {
  max-height: clamp(4.5rem, 22cqh, 10rem);
  font-size: clamp(0.95rem, 1.6cqw, 1.05rem);
}
@container (max-width: 30rem) {
  .mq-caption.is-inline {
    gap: 0.6rem;
  }
  .mq-caption.is-inline .mq-caption-line {
    max-height: clamp(4.25rem, 19cqh, 8rem);
    font-size: 0.92rem;
    line-height: 1.35;
  }
}
.mq-caption-fold,
.mq-caption-unfold {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-width: 2.75rem;
  min-height: 2.75rem;
  border-radius: 0.8rem;
  background: #3a2c4a;
  border: 1px solid #a07890;
}
.mq-caption-fold {
  flex-shrink: 0;
  margin: -0.25rem -0.25rem 0 0;
}
.mq-caption-unfold {
  padding: 0 0.9rem;
  font-size: 0.7rem;
  font-weight: 850;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  box-shadow: 0 0.5rem 1.2rem #0008;
}
.mq-caption-fold:focus-visible,
.mq-caption-unfold:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 2px;
}
</style>
