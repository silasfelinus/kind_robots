<template>
  <img
    v-if="!failed"
    :src="`/memory-dungeon/icons/${name}.webp`"
    alt=""
    aria-hidden="true"
    class="md-hud-icon"
    draggable="false"
    @error="failed = true"
  />
  <span v-else class="md-hud-glyph" aria-hidden="true">{{
    glyph ?? MEMORY_HUD_GLYPHS[name]
  }}</span>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  MEMORY_HUD_GLYPHS,
  type MemoryHudIcon,
} from '~/utils/memoryDungeon/hudIcons'

/**
 * A painted HUD icon (Silas, 2026-12-08 PT, emoji to painted icons:
 * "absolutely"). It sizes to the surrounding text; the old glyph only
 * appears if the painting fails to load.
 */
defineProps<{ name: MemoryHudIcon; glyph?: string }>()
const failed = ref(false)
</script>

<style scoped>
.md-hud-icon {
  display: inline-block;
  width: 1.35em;
  height: 1.35em;
  flex: none;
  border-radius: 999px;
  object-fit: cover;
  vertical-align: -0.3em;
  box-shadow:
    0 0 0 1px rgba(201, 165, 105, 0.55),
    0 1px 4px rgba(0, 0, 0, 0.6);
}

.md-hud-glyph {
  display: inline-block;
  min-width: 1.2em;
  text-align: center;
}
</style>
