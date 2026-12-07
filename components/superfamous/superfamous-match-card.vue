<template>
  <article
    class="sf-card"
    :class="{
      'is-looked': picked,
      'is-quiet': quiet,
      'is-settled': settled,
    }"
    :data-kind="card.kind"
    :data-testid="'superfamous-card-' + card.id"
    @pointerenter="hover"
    @pointerleave="game.peek('')"
  >
    <img v-if="cardArt" :src="cardArt" alt="" class="sf-card-art" />
    <button
      type="button"
      class="sf-card-face"
      :aria-label="label"
      :aria-pressed="picked"
      :data-testid="'superfamous-face-' + card.id"
      @click="game.tap(card.id)"
    ></button>
    <div class="sf-card-top">
      <span class="sf-card-ribbon">{{ kind }}</span>
      <span
        v-if="card.attribute"
        class="sf-gem sf-card-gem"
        :data-attribute="card.attribute"
        :title="attribute"
      >
        <span aria-hidden="true">{{ icon }}</span>
      </span>
    </div>
    <div v-if="$slots.stamp" class="sf-card-stamp">
      <slot name="stamp" />
    </div>
    <div class="sf-card-foot">
      <h4 class="sf-card-title">{{ card.title }}</h4>
      <p class="sf-card-prizes">
        <template v-for="prize in prizes" :key="prize.icon">
          <span v-if="prize.icon === 'fame'" class="sf-fame">
            {{ prize.text }}
          </span>
          <span v-else-if="prize.icon === 'coin'" class="sf-coin">
            {{ prize.text }}
          </span>
          <span
            v-else-if="prize.icon === 'shield'"
            class="sf-shield"
            title="Plot Armor"
          ></span>
          <span v-else>{{ prize.text }}</span>
        </template>
        <span v-if="card.min > 1" class="sf-card-need">
          {{ card.min }}+ tokens
        </span>
      </p>
      <div v-if="$slots.default" class="sf-card-pieces">
        <slot />
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { sfMatchCardPlate } from '~/utils/superfamous/events'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfAttributeLabel } from '~/utils/superfamous/effects'
import type { SfCard } from '~/utils/superfamous/match'
import {
  SF_ATTRIBUTE_ICONS,
  SF_CARD_KIND_NAMES,
  sfCardPrizes,
} from '~/utils/superfamous/matchView'

const props = defineProps<{
  card: SfCard
  quiet?: boolean
  settled?: boolean
  need?: number | null
}>()
const game = useSuperfamousMatchStore()
const artStore = useSuperfamousArtStore()
const cardArt = computed(() => {
  const key = sfMatchCardPlate(props.card.id)
  return (key ? artStore.src(key) : null) ?? props.card.art
})
const kind = computed(() => SF_CARD_KIND_NAMES[props.card.kind])
const attribute = computed(() =>
  props.card.attribute ? sfAttributeLabel(props.card.attribute) : '',
)
const icon = computed(() =>
  props.card.attribute ? SF_ATTRIBUTE_ICONS[props.card.attribute] : '',
)
const picked = computed(() => game.inspect === props.card.id)
const prizes = computed(() =>
  game.match ? sfCardPrizes(game.match, props.card, props.need ?? null) : [],
)
const label = computed(() =>
  [kind.value, props.card.title, attribute.value].filter(Boolean).join(': '),
)

function hover(event: PointerEvent) {
  if (event.pointerType === 'mouse') game.peek(props.card.id)
}
</script>
