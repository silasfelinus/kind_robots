<template>
  <div class="md-pick-row" role="group" aria-label="Difficulty">
    <memory-dungeon-painted-pick
      v-for="id in MEMORY_DIFFICULTY_IDS"
      :key="id"
      :art="MEMORY_DIFFICULTIES[id].art"
      :title="MEMORY_DIFFICULTIES[id].title"
      :detail="MEMORY_DIFFICULTIES[id].detail"
      :selected="profile.profile.difficulty === id"
      :testid="`memory-difficulty-${id}`"
      @pick="profile.setDifficulty(id)"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import MemoryDungeonPaintedPick from '~/components/memory-dungeon/painted-pick.vue'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import {
  MEMORY_DIFFICULTIES,
  MEMORY_DIFFICULTY_IDS,
} from '~/utils/memoryDungeon/profile'

const profile = useMemoryProfileStore()
onMounted(() => profile.hydrate())
</script>

<style scoped>
.md-pick-row {
  container-type: inline-size;
  width: 100%;
  max-width: 36rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.4rem, 2cqi, 0.9rem);
}
</style>
