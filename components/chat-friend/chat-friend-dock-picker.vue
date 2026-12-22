<template>
  <div
    class="flex min-h-0 flex-1 flex-col gap-2"
    data-testid="chat-friend-drawer-picker"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2 px-1">
      <label v-if="canUseMature" class="flex items-center gap-2 text-xs">
        <input v-model="mature" type="checkbox" class="toggle toggle-sm" />
        Include mature partners
      </label>
      <label class="flex items-center gap-2 text-xs">
        <input v-model="named" type="checkbox" class="toggle toggle-sm" />
        Name conversation
      </label>
    </div>
    <chat-friend-add-partner
      :key="named ? 'named' : 'existing'"
      class="min-h-0 flex-1 border-0 p-1"
      :mode="mode"
      companion-name="Serendipity"
      :named-scope="named ? { projectSlug: null, projectName: null } : null"
      include-presets
      :companions="companions"
      embedded
      @companion="openCompanion"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useSerendipityStageArtStore } from '@/stores/serendipityStageArtStore'
import { useUserStore } from '@/stores/userStore'
import {
  companionCards,
  type ChatCompanionMode,
} from '@/utils/chatFriendPartners'

const user = useUserStore()
const dock = useChatFriendDockStore()
const stageArt = useSerendipityStageArtStore()
const canUseMature = computed(
  () => user.showMature && !user.isMaturityRestricted,
)
const mature = ref(false)
const named = ref(false)
const mode = computed<ChatCompanionMode>(() =>
  canUseMature.value && mature.value ? 'mature' : 'standard',
)

watch(canUseMature, (allowed) => {
  if (!allowed) mature.value = false
})

const companions = computed(() =>
  user.isAdmin ? companionCards(stageArt.images, canUseMature.value) : [],
)

async function openCompanion(companion: ChatCompanionMode) {
  dock.close()
  await navigateTo({ path: '/admin/serendipity', query: { companion } })
}

onMounted(() => {
  if (user.isAdmin && !stageArt.images.serendipity && !stageArt.loading)
    void stageArt.load(['serendipity', 'sabrina'])
})
</script>
