<template>
  <section
    class="sf-table flex h-full min-h-0 flex-col overflow-hidden"
    :style="tableStyle"
    :data-still="store.settings.reducedMotion"
    data-testid="superfamous-versus"
  >
    <shell-console-theme theme="superfamous" />
    <p
      v-if="game.storageWarning"
      class="sf-t-xs shrink-0 bg-warning px-2 py-1 text-warning-content"
    >
      {{ game.storageWarning }}
    </p>
    <superfamous-match-setup v-if="!game.match" />
    <template v-else>
      <superfamous-match-seats />
      <div
        v-if="game.cover && game.active"
        class="grid min-h-0 flex-1 place-items-center p-3"
        data-testid="superfamous-cover"
      >
        <div class="sf-curtain w-full max-w-md px-4 py-8 text-center">
          <p class="sf-caps">{{ coverNote }}</p>
          <h2 class="sf-display sf-gilt sf-t-xl mt-1">
            Pass the device to {{ game.activePlayer }}
          </h2>
          <p class="sf-t-sm mt-2">Hand it over before anyone looks.</p>
          <button
            type="button"
            class="sf-marquee mt-4"
            data-testid="superfamous-cover-ready"
            @click="game.cover = false"
          >
            I am {{ game.activePlayer }}
          </button>
        </div>
      </div>
      <superfamous-match-pick v-else-if="game.match.phase === 'pick'" />
      <superfamous-match-board v-else-if="game.match.phase === 'bid'" />
      <superfamous-match-reveal v-else-if="game.match.phase === 'reveal'" />
      <superfamous-match-end v-else />
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { SF_TEXT_SCALE } from '~/utils/superfamous/frontEnd'

const game = useSuperfamousMatchStore()
const store = useSuperfamousStore()
const artStore = useSuperfamousArtStore()
const tableStyle = computed(() => ({
  '--sf-text': SF_TEXT_SCALE[store.settings.textSize],
  '--sf-board-art': artStore.cssImage('board'),
  '--sf-action-art': artStore.cssImage('piece-action'),
  '--sf-armor-art': artStore.cssImage('resource-plot-armor'),
  '--sf-credit-art': artStore.cssImage('resource-credits'),
  '--sf-renown-art': artStore.cssImage('resource-renown'),
  '--sf-strength-art': artStore.cssImage('stat-strength'),
  '--sf-agility-art': artStore.cssImage('stat-agility'),
  '--sf-mind-art': artStore.cssImage('stat-mind'),
  '--sf-occult-art': artStore.cssImage('stat-occult'),
  '--sf-rizz-art': artStore.cssImage('stat-rizz'),
  '--sf-guts-art': artStore.cssImage('stat-guts'),
  '--sf-hero-art': artStore.cssImage('piece-hero'),
  '--sf-villain-art': artStore.cssImage('piece-villain'),
}))
const coverNote = computed(() =>
  game.match?.phase === 'pick' ? 'A hand is waiting' : 'Bids are sealed',
)
onMounted(() => game.load())
</script>

<style src="../../assets/css/superfamous-table.css"></style>
