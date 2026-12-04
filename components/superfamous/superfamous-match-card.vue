<template>
  <article
    class="flex h-full min-w-0 gap-2 border border-base-300 bg-base-100 p-1.5"
    :data-testid="'superfamous-card-' + card.id"
  >
    <span class="block size-20 shrink-0 overflow-hidden bg-base-300">
      <img
        v-if="card.art"
        :src="card.art"
        alt=""
        class="size-full object-cover object-top"
      />
    </span>
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <p class="flex flex-wrap items-center gap-1">
        <span class="badge badge-neutral badge-xs">{{ kind }}</span>
        <span v-if="attribute" class="badge badge-xs badge-primary">
          {{ attribute }}
        </span>
        <span v-if="card.min > 1" class="opacity-70">
          {{ card.min }} tokens to enter
        </span>
      </p>
      <h4 class="text-sm leading-tight font-black">{{ card.title }}</h4>
      <p class="opacity-80">{{ card.text }}</p>
      <p>
        <span class="font-bold">Win:</span>
        {{ card.reward }}
        <span v-if="card.runnerUp" class="opacity-70">
          Second: {{ card.runnerUp }}.
        </span>
      </p>
      <slot />
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { sfAttributeLabel } from '~/utils/superfamous/effects'
import type { SfCard } from '~/utils/superfamous/match'
import { SF_CARD_KIND_NAMES } from '~/utils/superfamous/matchView'

const props = defineProps<{ card: SfCard }>()
const kind = computed(() => SF_CARD_KIND_NAMES[props.card.kind])
const attribute = computed(() =>
  props.card.attribute ? sfAttributeLabel(props.card.attribute) : '',
)
</script>
