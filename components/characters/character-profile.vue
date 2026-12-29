<!-- /components/characters/character-profile.vue -->
<!-- Everything there is to know about one character, in the order you would ask
     it: who they are, their story, what shaped them, what they make, and who
     they are on Rainbow Butterflies. On the back of the card and on the page. -->
<template>
  <article class="@container flex flex-col gap-4">
    <p v-if="who.length" class="text-sm font-semibold opacity-75">
      {{ who.join(' · ') }}
    </p>
    <div v-if="story.length" class="flex flex-col gap-3 text-sm">
      <p
        v-for="part in story"
        :key="part.label"
        class="whitespace-pre-line break-words"
      >
        <b v-if="part.label" class="block">{{ part.label }}</b>
        <span class="opacity-85">{{ part.text }}</span>
      </p>
    </div>
    <blockquote
      v-if="character.sampleResponse"
      class="border-s-4 border-primary/50 ps-3 text-sm italic"
    >
      {{ character.sampleResponse }}
    </blockquote>
    <character-rainbow :partner="{ kind: 'CHARACTER', id: character.id }" />
    <dl
      v-if="stats.length"
      class="flex flex-wrap gap-1.5 text-xs"
      aria-label="Stats"
    >
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="flex gap-1 rounded-full bg-base-300/60 px-2.5 py-1"
      >
        <dt class="opacity-70">{{ stat.label }}</dt>
        <dd class="font-bold capitalize">{{ stat.value }}</dd>
      </div>
    </dl>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Character } from '@/stores/characterStore'

const props = defineProps<{ character: Character }>()

const STATS = ['charm', 'empathy', 'grace', 'luck', 'might', 'wits'] as const

const who = computed(() => {
  const { title, role, species, alignment } = props.character
  return [
    ...new Set(
      [title, role, props.character.class, species, alignment].flatMap(
        (part) => part?.trim() || [],
      ),
    ),
  ]
})

const story = computed(() => {
  const { backstory, personality, drive, quirks } = props.character
  const told: string[] = []
  return [
    { label: '', text: backstory },
    { label: 'Personality', text: personality },
    { label: 'Wants', text: drive },
    { label: 'Quirks', text: quirks },
  ].flatMap(({ label, text }) => {
    const clean = text?.trim()
    if (!clean || told.some((other) => other.includes(clean))) return []
    told.push(clean)
    return [{ label, text: clean }]
  })
})

/** Everyone starts out common at everything, which says nothing. */
const stats = computed(() => {
  const all = STATS.map((key) => ({
    label: key[0]!.toUpperCase() + key.slice(1),
    value: (props.character[key] ?? 'COMMON').toLowerCase(),
  }))
  return all.every((stat) => stat.value === 'common') ? [] : all
})
</script>
