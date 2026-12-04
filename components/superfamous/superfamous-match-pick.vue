<template>
  <superfamous-box
    v-if="game.active"
    :title="title"
    data-testid="superfamous-match-pick"
  >
    <p>
      Six people nobody else was dealt. Pick one and you are them for the whole
      match.
    </p>
    <KrChoiceHand
      :choices="choices"
      :deal-key="'pick:' + game.activeIndex"
      :animate="!store.settings.reducedMotion"
      testid-prefix="superfamous-pick"
      @play="(picked) => game.pick(picked.id as SignaturePowerId)"
    />
  </superfamous-box>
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
