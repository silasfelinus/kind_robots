<template>
  <section
    class="kr-scroll flex h-full min-h-0 flex-col gap-2 overflow-y-auto p-2"
    data-testid="superfamous-versus"
  >
    <p v-if="game.storageWarning" class="alert alert-warning py-1 text-xs">
      {{ game.storageWarning }}
    </p>
    <superfamous-match-setup v-if="!game.match" />
    <template v-else>
      <superfamous-match-seats />
      <superfamous-box
        v-if="game.cover && game.active"
        :title="'Pass the device to ' + game.activePlayer"
        tone="accent"
        data-testid="superfamous-cover"
      >
        <p>Bids are sealed. Hand the device over before anyone looks.</p>
        <button
          type="button"
          class="btn mt-2 btn-sm btn-accent"
          data-testid="superfamous-cover-ready"
          @click="game.cover = false"
        >
          I am {{ game.activePlayer }}
        </button>
      </superfamous-box>
      <superfamous-match-pick v-else-if="game.match.phase === 'pick'" />
      <superfamous-match-board v-else-if="game.match.phase === 'bid'" />
      <superfamous-match-reveal v-else-if="game.match.phase === 'reveal'" />
      <superfamous-match-end v-else />
      <button
        type="button"
        class="link self-start text-[0.65rem] opacity-70"
        data-testid="superfamous-leave"
        @click="game.abandon()"
      >
        Leave this match
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'

const game = useSuperfamousMatchStore()
onMounted(() => game.load())
</script>
