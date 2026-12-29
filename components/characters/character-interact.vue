<!-- /components/content/characters/character-interact.vue -->
<!--
  The Character router: browse until you pick one, then work with them.

  The frame every core object shares, and the only thing the interact tier is
  for:

    <x-gallery v-if="!selected" />     <x-{activity} v-else />

  Writing a new one, or changing one, takes the whole surface as well: the form
  inside the gallery went away the moment it opened, because choosing whom to
  edit selects them and that leaves the gallery.

  It used to be 923 lines -- 482 of template and 440 of script -- because both
  the chat and adventure modes were inlined here. All of it moved to
  character-chat.vue unchanged.

  WHY THE SESSION SIGNAL COMES FROM THE STORE. Interact mode is not just "a
  Character is selected": a conversation already under way keeps you here even
  after the Character is deselected. That was answered by a local
  `chatMessages` array, which is display state that moved out with the
  chat surface -- so the router would have lost sight of its own condition. The
  chat surface registers each real Chat id with chatStore under the 'character'
  scope, which is the same answer reward-interact and bot-interact use.
-->
<template>
  <section
    class="flex h-full min-h-0 w-full flex-col gap-4 rounded-2xl bg-base-200 p-4"
  >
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

    <character-gallery
      v-if="!isInteractMode"
      v-show="!characterStore.editorMode"
      class="min-h-0 flex-1"
      variant="dashboard"
      :show-controls="true"
      :show-card-actions="true"
    />

    <character-chat
      v-else
      v-show="!characterStore.editorMode"
      class="min-h-0 flex-1"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { useCharacterStore } from '@/stores/characterStore'
import { useChatStore } from '@/stores/chatStore'

const characterStore = useCharacterStore()
const chatStore = useChatStore()

/*
 * A conversation in progress keeps you in the chat surface even with no Character
 * selected, which is why this is not simply `Boolean(selectedCharacter)`.
 */
const isInteractMode = computed(
  () =>
    Boolean(characterStore.selectedCharacter) ||
    chatStore.sessionChats('character').length > 0,
)

onBeforeUnmount(() => {
  characterStore.editorMode = null
})
</script>
