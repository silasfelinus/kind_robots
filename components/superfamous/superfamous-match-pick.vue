<template>
  <section
    v-if="game.active"
    class="kr-scroll min-h-0 flex-1 overflow-y-auto px-2 py-3"
    data-testid="superfamous-match-pick"
  >
    <div
      class="sf-pick mx-auto flex min-h-full max-w-6xl flex-col justify-center"
    >
      <p class="sf-caps text-center">{{ dealt }}</p>
      <h2 class="sf-display sf-gilt sf-t-2xl text-center">{{ title }}</h2>
      <p class="sf-dim sf-t-sm mx-auto mt-1 max-w-xl text-center">
        Six people nobody else was dealt. Pick one and you are them for the
        whole match.
      </p>
      <KrChoiceHand
        class="mt-3"
        :choices="choices"
        :deal-key="'pick:' + game.activeIndex"
        :animate="!store.settings.reducedMotion"
        testid-prefix="superfamous-pick"
        @play="(picked) => game.pick(picked.id as SignaturePowerId)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import { sfPowerText } from '~/utils/superfamous/effects'
import { sfFormArt, sfStarter } from '~/utils/superfamous/starter'

const game = useSuperfamousMatchStore()
const store = useSuperfamousStore()
const dealt = computed(() =>
  game.hotseat ? game.activePlayer + ', your hand' : 'Your hand',
)
const title = computed(() =>
  game.hotseat ? 'Who are you, ' + game.activePlayer + '?' : 'Who are you?',
)
const choices = computed<KrHandChoice[]>(() =>
  (game.active?.hand ?? []).map((signature) => {
    const starter = sfStarter(signature)
    return {
      id: signature,
      label: starter.npc.realName,
      chip: starter.attributes
        .map((attribute) => attribute.name + ' ' + attribute.level)
        .join(' · '),
      hint: starter.power.name,
      details: [
        sfPowerText(starter.npc.attribute, 1),
        'One day ' + starter.npc.alias + '.',
      ],
      image: sfFormArt(signature, 1, 'hero').url,
      artPosition: 'top',
    }
  }),
)
</script>
