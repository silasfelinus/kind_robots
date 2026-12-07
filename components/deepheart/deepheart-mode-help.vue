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
            Draft a crew of two delvers. In play, build attack, guard and gold
            from your hand.
          </li>
          <li>
            Defeat any monster whose strength your attack meets: its trophy card
            joins your deck, worth renown and playable for free. Spare attack
            can take another. Guard opens rooms for gold.
          </li>
          <li>
            Buy cards, or upgrade one for 3 gold (then 5) and a buy. Bosses and
            the toughest monsters also award a free upgrade.
          </li>
          <li>Most renown on the trophies you own at the end wins.</li>
          <li v-if="mode === 'online'">
            Invite accepted friends, wait for them to accept, and start. Return
            via the inbox whenever it is your turn; catch-up shows missed moves.
          </li>
        </template>
        <li>
          Use Deck / tiers to inspect your cards and their three tiers.
          <template v-if="mode === 'solo'">
            Evolution costs 3 XP then 5 XP.
          </template>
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
