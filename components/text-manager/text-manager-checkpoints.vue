<!-- /components/text-manager/text-manager-checkpoints.vue -->
<template>
  <section class="grid gap-2" data-testid="text-manager-checkpoints">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-bold">Checkpoint</h2>
      <span class="text-[11px] text-base-content/55">
        Verified local models only
      </span>
    </div>
    <p
      v-if="!textJobStore.models.length"
      class="rounded-2xl border border-dashed border-base-300 p-4 text-center text-sm text-base-content/55"
    >
      No verified language models yet. Ingest one from the Resources page.
    </p>
    <div v-else class="tm-checkpoints">
      <button
        v-for="model in textJobStore.models"
        :key="textModelKey(model)"
        type="button"
        class="tm-checkpoint group"
        :class="{
          'tm-checkpoint-active':
            textJobStore.selectedModelKey === textModelKey(model),
        }"
        :disabled="!model.served"
        :aria-pressed="textJobStore.selectedModelKey === textModelKey(model)"
        :title="model.served ? `Use ${model.label}` : unservedTitle"
        :data-testid="`text-checkpoint-${model.resourceId}`"
        @click="textJobStore.selectModel(textModelKey(model))"
      >
        <span
          class="tm-checkpoint-art"
          :style="{ '--tm-hue': checkpointHue(textModelKey(model)) }"
          aria-hidden="true"
        >
          <Icon name="kind-icon:robot" class="tm-checkpoint-robot" />
          <span class="tm-checkpoint-mono">{{
            checkpointMonogram(model.label)
          }}</span>
        </span>
        <span class="grid min-w-0 gap-0.5 p-2 text-left">
          <span class="truncate font-mono text-xs font-bold">{{
            model.label
          }}</span>
          <span class="truncate text-[11px] text-base-content/60">
            {{ model.provider === 'ollama' ? 'Ollama' : 'ComfyUI GGUF' }} ·
            {{ model.quantization }} · {{ checkpointSize(model.sizeBytes) }}
          </span>
          <span class="text-[11px] font-semibold">
            {{ model.isMature ? 'Mature' : 'Standard' }}
          </span>
          <span class="text-[11px] font-semibold" :class="stateClass(model)">
            {{ stateLabel(model) }}
          </span>
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  textModelKey,
  useTextJobStore,
  type TextModelChoice,
} from '@/stores/textJobStore'
import {
  checkpointHue,
  checkpointMonogram,
  checkpointSize,
} from '~/utils/textManager'

const textJobStore = useTextJobStore()
const unservedTitle =
  'Registered, but the live scheduler only runs Ollama checkpoints today.'

function liveOn(model: TextModelChoice) {
  return textJobStore.liveWorkers.find((worker) =>
    worker.models.includes(model.model),
  )
}

function stateLabel(model: TextModelChoice) {
  if (!model.served) return 'Not scheduled'
  const worker = liveOn(model)
  if (worker?.gpu?.batchModel === model.model) return 'Writing now'
  if (worker) return 'Ready on the home GPU'
  return 'Queues until a worker is online'
}

function stateClass(model: TextModelChoice) {
  if (!model.served) return 'text-base-content/45'
  return liveOn(model) ? 'text-success' : 'text-warning'
}
</script>

<style scoped>
.tm-checkpoints {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
}
.tm-checkpoint {
  display: grid;
  grid-template-columns: 4.25rem minmax(0, 1fr);
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid var(--color-base-300);
  background: var(--color-base-100);
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
}
.tm-checkpoint:not(:disabled):hover {
  border-color: color-mix(in oklab, var(--color-primary) 60%, transparent);
}
.tm-checkpoint:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.tm-checkpoint-active {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px
    color-mix(in oklab, var(--color-primary) 35%, transparent);
}
.tm-checkpoint-art {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  background:
    radial-gradient(
      circle at 30% 25%,
      hsl(calc(var(--tm-hue) * 1deg) 85% 70%),
      transparent 60%
    ),
    linear-gradient(
      150deg,
      hsl(calc(var(--tm-hue) * 1deg) 60% 38%),
      hsl(calc((var(--tm-hue) + 60) * 1deg) 55% 22%)
    );
  color: white;
}
.tm-checkpoint-robot {
  width: 2.1rem;
  height: 2.1rem;
  opacity: 0.85;
}
.tm-checkpoint-mono {
  position: absolute;
  right: 0.3rem;
  bottom: 0.2rem;
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  text-shadow: 0 1px 2px rgb(0 0 0 / 0.5);
}
</style>
