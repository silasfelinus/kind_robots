<template>
  <section
    class="@container kr-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3"
    data-testid="villain-tactics-title"
  >
    <div
      class="relative grid min-h-48 flex-1 grid-cols-4 overflow-hidden rounded-3xl bg-base-300"
    >
      <img
        v-if="splashArt"
        :src="splashArt"
        alt="Backdraft and Dr. Frog face Sterling across the academy quad"
        class="col-span-4 size-full object-cover"
      />
      <template v-else>
        <img
          v-for="face in splash"
          :key="face.signature"
          :src="face.art ?? undefined"
          :alt="face.alias"
          class="size-full object-cover object-top"
        />
      </template>
      <div
        class="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-base-300 via-base-300/40 to-transparent p-4"
      >
        <p class="text-xs font-bold uppercase tracking-[0.35em] text-accent">
          Capes &amp; Tassels
        </p>
        <h1 class="text-4xl font-black leading-none sm:text-6xl">
          Villain Tactics
        </h1>
        <p class="mt-1 max-w-xl text-sm opacity-85">
          Forty-eight people, every one of them somebody's villain. Three quests
          a round, cards played in secret, and every card you play comes back
          stronger.
        </p>
      </div>
    </div>

    <div class="grid gap-2 @min-[40rem]:grid-cols-3">
      <button
        v-if="store.canResume"
        type="button"
        class="btn btn-accent h-auto min-h-16 flex-col gap-0 py-2"
        @click="resume"
      >
        <span class="text-base font-black">Continue</span>
        <span class="text-xs font-normal opacity-80">{{ resumeLabel }}</span>
      </button>
      <button
        type="button"
        class="btn btn-primary h-auto min-h-16 flex-col gap-0 py-2"
        data-testid="villain-tactics-open-versus"
        @click="store.open('versus')"
      >
        <span class="text-base font-black">Versus</span>
        <span class="text-xs font-normal opacity-80">
          Hero &amp; sidekick vs villain &amp; henchman
        </span>
      </button>
      <button
        type="button"
        class="btn btn-warning h-auto min-h-16 flex-col gap-0 py-2"
        data-testid="villain-tactics-open-graduation"
        @click="store.runActive ? store.resumeRun() : store.open('graduation')"
      >
        <span class="text-base font-black">Road to Graduation</span>
        <span class="text-xs font-normal opacity-80">
          {{
            store.runActive
              ? 'Continue your semester'
              : 'Mysteries, monsters and a mad science lab'
          }}
        </span>
      </button>
    </div>

    <div class="flex flex-wrap gap-2 text-xs">
      <span class="badge">Wins {{ store.record.wins }}</span>
      <span class="badge">Losses {{ store.record.losses }}</span>
      <span v-if="store.record.draws" class="badge">
        Draws {{ store.record.draws }}
      </span>
      <span v-if="store.runMeta.graduations" class="badge badge-warning">
        Graduations {{ store.runMeta.graduations }}
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useEveryVillainTacticsArtStore } from '~/stores/everyVillainTacticsArtStore'
import { vtArtId } from '~/utils/villainTactics/artManifest'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'
import { vtFighter } from '~/utils/villainTactics/roster'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'

const store = useVillainTacticsStore()
const artStore = useEveryVillainTacticsArtStore()
const splashId = vtArtId('key-art/title-splash')
onMounted(() => artStore.ensure(splashId))
const splashArt = computed(() => {
  const loaded = splashId ? artStore.images[splashId] : null
  return loaded?.status === 'loaded' ? loaded.src : null
})
const SPLASH: [SignaturePowerId, 'hero' | 'villain'][] = [
  ['accident-fire', 'hero'],
  ['tech-birthright', 'villain'],
  ['mutant-earth', 'hero'],
  ['psychic-social', 'villain'],
]
const splash = computed(() =>
  SPLASH.map(([signature, side]) => vtFighter(signature, side)),
)

const resumeLabel = computed(() => {
  const battle = store.battle
  if (!battle) return ''
  return `${battle.sides.player.lead.alias} vs ${battle.sides.rival.lead.alias} · round ${battle.round}`
})

function resume() {
  store.open('battle')
}
</script>
