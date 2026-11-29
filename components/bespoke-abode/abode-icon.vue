<template>
  <img
    v-if="!failed"
    :src="`/bespoke-abode/icons/${name}.webp`"
    :alt="label ?? ''"
    :aria-hidden="label ? undefined : 'true'"
    class="abode-icon"
    draggable="false"
    @error="failed = true"
  />
  <span
    v-else
    class="abode-icon is-glyph"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    >{{ GLYPHS[name] }}</span
  >
</template>

<script setup lang="ts">
// Generated UI icons from conductor art/UI-ICONS-AND-TROPHIES.yaml, exported to
// public/bespoke-abode/icons/. Until a render ships, a plain typographic glyph
// holds the place so the control still reads.
import { ref } from 'vue'

export type AbodeIconName =
  | 'coin'
  | 'heart'
  | 'medal-gold'
  | 'medal-silver'
  | 'medal-bronze'
  | 'lock'
  | 'visit'
  | 'item'
  | 'feature'
  | 'theme'
  | 'bug'
  | 'streak'
  | 'photo'
  | 'quest'

defineProps<{ name: AbodeIconName; label?: string }>()

const GLYPHS: Record<AbodeIconName, string> = {
  coin: '◎',
  heart: '♥',
  'medal-gold': '1',
  'medal-silver': '2',
  'medal-bronze': '3',
  lock: '×',
  visit: '→',
  item: '+',
  feature: '✦',
  theme: '◐',
  bug: '!',
  streak: '★',
  photo: '□',
  quest: '≡',
}

const failed = ref(false)
</script>

<style scoped>
.abode-icon {
  display: inline-block;
  width: 1.25em;
  height: 1.25em;
  object-fit: contain;
  vertical-align: -0.25em;
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.45));
}
.is-glyph {
  width: auto;
  min-width: 1.25em;
  text-align: center;
  font-weight: 800;
  filter: none;
}
</style>
