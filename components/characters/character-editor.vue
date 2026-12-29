<!-- /components/characters/character-editor.vue -->
<!--
  Writing a new Character, or changing one, over the gallery or page it was
  opened from. The form used to sit inside the gallery and went away the moment
  it opened, because choosing whom to edit selects them and that leaves the
  gallery. What is underneath stays as it was and comes back when you are done.
-->
<template>
  <section>
    <div
      v-if="characterStore.editorMode"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    >
      <add-character
        :mode="characterStore.editorMode"
        @saved="characterStore.editorMode = null"
        @cancel="characterStore.editorMode = null"
      />
    </div>

    <div
      v-show="!characterStore.editorMode"
      class="flex min-h-0 flex-1 flex-col"
    >
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { useCharacterStore } from '@/stores/characterStore'

const characterStore = useCharacterStore()

onBeforeUnmount(() => {
  characterStore.editorMode = null
})
</script>
