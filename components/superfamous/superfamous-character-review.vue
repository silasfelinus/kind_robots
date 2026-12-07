<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto border border-primary bg-base-100 p-2"
    data-testid="superfamous-character-review"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-black">{{ npc.alias }}</h2>
      <label class="flex cursor-pointer items-center gap-1 text-xs">
        <input
          type="checkbox"
          class="checkbox checkbox-sm checkbox-primary"
          :checked="store.reviewed.includes(npc.signature)"
          @change="setChecked"
        />
        Reviewed
      </label>
    </div>
    <p class="text-xs opacity-75">
      {{ npc.realName }} · {{ npc.origin }} / {{ npc.affinity }}
    </p>
    <div class="mt-2 flex items-center gap-2">
      <span class="text-xs font-bold">Alignment</span>
      <div class="join" role="group" aria-label="Evolution alignment">
        <button
          v-for="side in sides"
          :key="side"
          type="button"
          class="btn join-item btn-xs capitalize"
          :class="alignment === side ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="alignment === side"
          @click="alignment = side"
        >
          {{ side }}
        </button>
      </div>
    </div>
    <div
      class="mt-2 grid grid-cols-3 gap-2"
      data-testid="sf-evolution-comparison"
    >
      <article v-for="entry in forms" :key="entry.form.id" class="min-w-0">
        <div class="relative aspect-[3/4] bg-base-300">
          <img
            v-if="entry.art.url"
            :src="entry.art.url"
            :alt="npc.alias + ' · ' + entry.form.name + ' · ' + alignment"
            class="size-full object-cover object-top"
          />
          <span
            v-if="entry.art.pending"
            class="absolute inset-x-0 bottom-0 bg-base-100/90 p-1 text-[0.6rem]"
          >
            {{ entry.art.url ? 'Provisional art' : 'Art needed' }}
          </span>
        </div>
        <p class="mt-1 text-xs font-bold">{{ entry.form.name }}</p>
        <p class="text-xs">{{ entry.power.name ?? 'Not written yet' }}</p>
        <p v-if="entry.effect" class="mt-1 text-[0.7rem]">{{ entry.effect }}</p>
        <p v-if="entry.biography" class="mt-2 text-xs">{{ entry.biography }}</p>
        <p v-else class="mt-2 text-xs opacity-70">
          Biography not yet authored.
        </p>
      </article>
    </div>
    <p class="mt-2 text-xs opacity-70">
      Backdraft uses the four-portrait evolution pilot when its private images
      load. Other portraits remain references until redesigned forms are
      delivered.
    </p>
    <div class="mt-3 border-t border-base-300 pt-2">
      <superfamous-review-note
        :key="npc.signature"
        kind="character"
        :signature="npc.signature"
        :role="null"
        label="Character feedback (design, powers, art or roles)"
      />
      <button
        type="button"
        class="btn mt-2 btn-xs btn-ghost"
        :disabled="store.reviewed.length === 48"
        @click="store.nextUnreviewed()"
      >
        Next unreviewed
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfPowerLine } from '~/utils/superfamous/powers'
import { sfBiography } from '~/utils/superfamous/biographies'
import { SF_FORMS, type SfSide } from '~/utils/superfamous/starter'

const store = useSuperfamousStore()
const art = useSuperfamousArtStore()
onMounted(() => art.load('forms'))
const npc = computed(() => store.selectedNpc)
const sides = ['hero', 'villain'] as const
const alignment = ref<SfSide>('hero')
const forms = computed(() => {
  const powers = sfPowerLine(npc.value.signature)
  return SF_FORMS.map((form, index) => {
    const power = powers[index]!
    const faces = power as typeof power & Partial<Record<SfSide, string>>
    return {
      form,
      art: art.formArt(npc.value.signature, form.id, alignment.value),
      power,
      effect: faces[alignment.value] ?? '',
      biography: sfBiography(npc.value.signature, form.id, alignment.value),
    }
  })
})

function setChecked(event: Event) {
  store.setReviewed(
    npc.value.signature,
    (event.target as HTMLInputElement).checked,
  )
}
</script>
