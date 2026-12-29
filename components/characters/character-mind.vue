<!-- /components/characters/character-mind.vue -->
<!-- What shaped a character: what it believes, whose ideas it lives by and
     where it learned. Its influences belong to each craft instead. -->
<template>
  <dl
    v-if="beliefs.length || thinkers.length || mind.education"
    class="flex flex-col gap-3"
    data-testid="character-mind"
  >
    <div v-if="beliefs.length">
      <dt class="mb-1.5 flex items-center gap-1.5 text-sm font-black">
        <icon name="kind-icon:compass" class="size-4 text-primary" />
        Believes in
      </dt>
      <dd class="grid gap-2 @lg:grid-cols-2">
        <p
          v-for="belief in beliefs"
          :key="belief.name"
          class="rounded-2xl bg-primary/10 px-3 py-2 text-sm"
        >
          <b class="block">{{ belief.name }}</b>
          <span v-if="belief.says" class="opacity-80">{{ belief.says }}</span>
        </p>
      </dd>
    </div>
    <div v-if="thinkers.length">
      <dt class="mb-1.5 flex items-center gap-1.5 text-sm font-black">
        <icon name="kind-icon:brain" class="size-4 text-primary" />
        Thinkers
      </dt>
      <dd class="flex flex-wrap gap-1.5">
        <span
          v-for="name in thinkers"
          :key="name"
          class="badge badge-outline h-auto py-1"
          >{{ name }}</span
        >
      </dd>
    </div>
    <div v-if="mind.education">
      <dt class="mb-1 flex items-center gap-1.5 text-sm font-black">
        <icon name="kind-icon:bookshelf" class="size-4 text-primary" />
        Education
      </dt>
      <dd class="text-sm opacity-80">{{ mind.education }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { forumBotBeliefPairs, namesIn } from '@/utils/forumBotMind'

const props = defineProps<{
  mind: {
    education?: string | null
    philosophers?: string | null
    philosophies?: string | null
  }
}>()

const beliefs = computed(() => forumBotBeliefPairs(props.mind.philosophies))
const thinkers = computed(() => namesIn(props.mind.philosophers))
</script>
