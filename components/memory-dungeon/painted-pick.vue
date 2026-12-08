<template>
  <button
    type="button"
    class="md-pick"
    :class="{ 'md-pick--on': selected }"
    :aria-pressed="selected"
    :disabled="disabled"
    :data-testid="testid"
    @click="$emit('pick')"
  >
    <img
      v-if="!artFailed"
      :src="art"
      alt=""
      class="md-pick-art"
      loading="lazy"
      @error="artFailed = true"
    />
    <span v-else class="md-pick-art md-pick-art--empty" aria-hidden="true"
      >✦</span
    >
    <span class="md-pick-band">
      <span class="md-pick-title">{{ title }}</span>
      <span class="md-pick-detail">{{ detail }}</span>
    </span>
    <span v-if="selected" class="md-pick-seal" aria-hidden="true">✓</span>
  </button>
</template>

<script setup lang="ts">
import { ref } from 'vue'

/** A painted, tappable choice: the art is the button, its words sit on it. */
defineProps<{
  art: string
  title: string
  detail: string
  selected?: boolean
  disabled?: boolean
  testid?: string
}>()
defineEmits<{ pick: [] }>()
const artFailed = ref(false)
</script>

<style scoped>
.md-pick {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border: 2px solid rgba(201, 165, 105, 0.55);
  border-radius: 0.9rem;
  background: #10171a;
  color: #fff1d2;
  text-align: left;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
  transition:
    transform 160ms ease,
    border-color 160ms ease,
    box-shadow 160ms ease;
}

.md-pick:hover:not(:disabled),
.md-pick:focus-visible {
  transform: translateY(-3px);
  border-color: #f1d699;
}

.md-pick--on {
  border-color: #f3d48d;
  box-shadow:
    0 0 0 2px rgba(243, 212, 141, 0.45),
    0 0 26px rgba(255, 196, 102, 0.45),
    0 8px 20px rgba(0, 0, 0, 0.55);
}

.md-pick:disabled {
  opacity: 0.45;
}

.md-pick-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.md-pick-art--empty {
  display: grid;
  place-items: center;
  font-size: 2rem;
  color: #c9a569;
}

.md-pick-band {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 2.2rem 0.55rem 0.55rem;
  background: linear-gradient(
    to top,
    rgba(6, 9, 12, 0.96) 0%,
    rgba(6, 9, 12, 0.82) 55%,
    transparent 100%
  );
}

.md-pick-title {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-size: clamp(0.82rem, 2.6cqi, 1.05rem);
  font-weight: 900;
  line-height: 1.1;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-pick-detail {
  font-size: clamp(0.66rem, 2cqi, 0.8rem);
  line-height: 1.25;
  color: #e9d6ae;
}

.md-pick-seal {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  display: grid;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;
  border: 1px solid #fde7b1;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #fbe2a4, #b67a2e);
  font-weight: 900;
  color: #24180a;
  box-shadow: 0 0 12px rgba(255, 200, 110, 0.6);
}
</style>
