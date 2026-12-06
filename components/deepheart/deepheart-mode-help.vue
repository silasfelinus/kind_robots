<template>
  <dialog
    ref="dialog"
    class="modal"
    aria-label="How to play Deepheart"
    @close="emit('close')"
  >
    <div class="modal-box max-w-lg">
      <h2 class="text-lg font-bold">Your lantern guide</h2>
      <p class="mt-2">
        {{
          mode === 'solo'
            ? 'Solo Delve'
            : mode === 'cpu'
              ? 'Versus CPU'
              : 'Online Delve'
        }}
      </p>
      <ol class="my-3 list-decimal space-y-2 pl-5 text-sm">
        <template v-if="mode === 'solo'">
          <li>
            Choose a hero with a ten-card starting deck, then choose an
            illustrated route.
          </li>
          <li>
            Play cards using energy to build attack and guard. Resolve combat
            when ready.
          </li>
          <li>
            Collect rewards, shop, heal, or evolve cards at camp. Reach the
            third boss alive.
          </li>
        </template>
        <template v-else>
          <li>
            Draft a hero. In play, build attack, guard and gold from your hand.
          </li>
          <li>
            Fight monsters or explore rooms, then buy cards and spend XP to
            evolve.
          </li>
          <li>
            End your turn to let rivals act. Earn loot and XP while avoiding
            wounds; the final score determines the winner.
          </li>
          <li v-if="mode === 'online'">
            Invite accepted friends, wait for them to accept, and start. Return
            via the inbox whenever it is your turn; catch-up shows missed moves.
          </li>
        </template>
        <li>
          Use Deck / tiers to inspect your cards and their three evolutions.
          Evolution costs 3 XP then 5 XP.
        </li>
      </ol>
      <form method="dialog">
        <button class="btn btn-primary">Close</button>
      </form>
    </div>
  </dialog>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
defineProps<{ mode: 'solo' | 'cpu' | 'online' }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
onMounted(() => dialog.value?.showModal())
</script>
