<template>
  <div class="bog-scenery" aria-hidden="true">
    <img
      v-for="layer in layers"
      :key="layer.place"
      :src="layer.source"
      :class="`bog-layer bog-${layer.place}`"
      alt=""
      draggable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'

/** Painted apart, back to front, so that each can move by itself. */
const PLACES = [
  { place: 'dusk', asset: 'layer/bog' },
  { place: 'planks', asset: 'layer/planks' },
  { place: 'lip', asset: 'layer/moss' },
  { place: 'clump-left', asset: 'layer/clump' },
  { place: 'clump-right', asset: 'layer/reeds' },
]
const layers = computed(() =>
  PLACES.flatMap(({ place, asset }) => {
    const source = bogArt(asset)
    return source ? [{ place, source }] : []
  }),
)
</script>

<style scoped>
.bog-scenery {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  background: #221a14;
}
.bog-layer {
  position: absolute;
  left: 0;
  width: 100%;
  max-width: none;
  object-fit: cover;
  pointer-events: none;
}
.bog-dusk {
  top: 0;
  height: calc(var(--shore) + 0.5rem);
  object-position: 46% 22%;
}
.bog-planks {
  top: var(--shore);
  height: calc(100% - var(--shore));
  object-position: 50% 0;
}
.bog-lip {
  top: calc(var(--shore) - var(--lip) * 0.62);
  height: var(--lip);
  --lip: clamp(1.6rem, 5cqh, 3.2rem);
}
.bog-clump-left,
.bog-clump-right {
  bottom: -0.6rem;
  width: auto;
  height: clamp(5rem, 24cqmin, 15rem);
}
.bog-clump-left {
  left: -0.8rem;
}
.bog-clump-right {
  right: -0.8rem;
  left: auto;
}
@container bog (max-width: 899px) {
  .bog-clump-left,
  .bog-clump-right {
    display: none;
  }
}
</style>
