<template>
  <button
    type="button"
    class="md-door"
    :class="{ 'md-door--next': next, 'md-door--done': done }"
    @click="$emit('go')"
  >
    <img
      v-if="art && !artFailed"
      :src="art"
      alt=""
      class="md-door-art"
      loading="lazy"
      @error="artFailed = true"
    />
    <span class="md-door-band">
      <span class="md-door-world">{{ travelWorldLabel(door.world) }}</span>
      <span class="md-door-title">{{ door.title }}</span>
      <span v-if="next" class="md-door-note">Your story continues here</span>
    </span>
    <span v-if="done" class="md-door-seal" aria-label="Finished">✓</span>
  </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  TRAVEL_DOORS,
  travelDoorArt,
  travelWorldLabel,
  type TravelDoorId,
} from '~/utils/memoryDungeon/worldTravel'

const props = defineProps<{
  id: TravelDoorId
  done?: boolean
  next?: boolean
}>()
defineEmits<{ go: [] }>()
const door = computed(() => TRAVEL_DOORS[props.id]!)
const art = computed(() => travelDoorArt(props.id))
const artFailed = ref(false)
</script>

<style scoped>
.md-door {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 2px solid rgba(201, 165, 105, 0.5);
  border-radius: 0.9rem;
  background: radial-gradient(circle at 50% 30%, #2a3430, #0d1214 75%);
  color: #fff1d2;
  text-align: left;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.55);
  transition:
    transform 160ms ease,
    border-color 160ms ease;
}

.md-door:hover,
.md-door:focus-visible {
  transform: translateY(-3px);
  border-color: #f1d699;
}

.md-door--next {
  border-color: #f3d48d;
  box-shadow:
    0 0 24px rgba(255, 196, 102, 0.45),
    0 8px 20px rgba(0, 0, 0, 0.55);
}

.md-door-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.md-door--done .md-door-art {
  filter: saturate(0.7) brightness(0.8);
}

.md-door-band {
  position: absolute;
  inset: auto 0 0 0;
  display: flex;
  flex-direction: column;
  padding: 1.8rem 0.6rem 0.5rem;
  background: linear-gradient(to top, rgba(6, 9, 12, 0.95), transparent);
}

.md-door-world {
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #e7c98d;
}

.md-door-title {
  font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  font-size: 1rem;
  font-weight: 900;
  line-height: 1.1;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-door-note {
  font-size: 0.7rem;
  color: #f3d48d;
}

.md-door-seal {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border: 1px solid #fde7b1;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #fbe2a4, #b67a2e);
  font-weight: 900;
  color: #24180a;
}
</style>
