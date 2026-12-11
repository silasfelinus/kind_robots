<template>
  <section class="kr-panes grid-cols-1" aria-label="Dares">
    <div class="kr-pane cs-frame">
      <div class="kr-toolbar px-3 pt-3">
        <h2 class="cs-display text-xl">Dares</h2>
      </div>
      <div class="kr-pane-scroll space-y-3 p-3" data-testid="cs-quests">
        <p class="text-sm opacity-80">
          The kids on the block keep a list. New dares every day at midnight
          Pacific and every Monday; the rest stand until you pull them off.
          Signed in, your stars follow your account save.
        </p>
        <kr-quest-board
          game="crystal-street"
          heading="Crystal Street Dares"
          @claimed="store.noteQuestClaimed()"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useCrystalStreetStore } from '~/stores/crystalStreetStore'

const store = useCrystalStreetStore()
</script>
