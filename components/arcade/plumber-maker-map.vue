<template>
  <canvas
    ref="canvas"
    class="maker-map"
    :style="{
      backgroundImage: `linear-gradient(#0b1a2566, #0b1a2599), url(/save-the-plumber/maps/world-${theme}.webp)`,
    }"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  decodeMakerLevel,
  type MakerLevel,
} from '~/utils/arcade/games/savePlumberMaker'
import { MAKER_TILE_COLORS } from '~/utils/arcade/games/savePlumberMakerColors'

/** A small picture of a course's tiles over its world, from a level or a share code. */
const props = defineProps<{
  level?: MakerLevel
  code?: string | null
  theme: number
}>()
const canvas = ref<HTMLCanvasElement | null>(null)
const rows = computed(() => {
  if (props.level) return props.level.rows
  try {
    return props.code ? decodeMakerLevel(props.code).rows : null
  } catch {
    return null
  }
})
function draw() {
  const surface = canvas.value
  const ctx = surface?.getContext('2d')
  if (!surface || !ctx) return
  const SCALE = 3
  surface.width = (rows.value?.[0]?.length ?? 64) * SCALE
  surface.height = (rows.value?.length ?? 24) * SCALE
  rows.value?.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue
      ctx.fillStyle = MAKER_TILE_COLORS[row[x]!] ?? '#efb7b7'
      ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE)
    }
  })
}
watch(rows, draw)
onMounted(draw)
</script>

<style scoped>
.maker-map {
  display: block;
  width: 100%;
  aspect-ratio: 64 / 24;
  object-fit: contain;
  image-rendering: pixelated;
  background-position: center;
  background-size: cover;
  border-radius: 0.45rem;
}
</style>
