<template>
  <section
    class="kr-scroll h-full min-h-0 overflow-y-auto p-3"
    aria-label="Superfamous scrapbook"
  >
    <h2 class="sf-display text-xl">Career scrapbook</h2>
    <p>Souvenirs of finished careers. Nothing carries into a new match.</p>
    <details open class="@container my-3 border border-current/20 p-2">
      <summary class="cursor-pointer font-bold">
        Characters discovered · {{ collection.characters.length }}/48
      </summary>
      <div class="mt-2 grid grid-cols-4 gap-2 @lg:grid-cols-8">
        <div
          v-for="npc in SF_NPC_DECK"
          :key="npc.signature"
          class="text-center text-xs"
        >
          <img
            v-if="art.formArt(npc.signature, 1, 'hero').url"
            :src="art.formArt(npc.signature, 1, 'hero').url!"
            :alt="found(npc.signature) ? npc.alias : 'Undiscovered character'"
            :class="{ 'brightness-0': !found(npc.signature) }"
            class="aspect-[2/3] w-full rounded bg-base-300 object-cover"
          />
          <span>{{ found(npc.signature) ? npc.alias : 'Locked' }}</span>
        </div>
      </div>
    </details>
    <details open class="@container my-3 border border-current/20 p-2">
      <summary class="cursor-pointer font-bold">
        Ending illustrations · {{ collection.endings.length }}/5
      </summary>
      <div class="mt-2 grid grid-cols-2 gap-2 @lg:grid-cols-5">
        <div v-for="(ending, id) in SF_SCRAPBOOK_ENDINGS" :key="id">
          <img
            v-if="ending.art"
            :src="ending.art"
            :alt="
              collection.endings.includes(id)
                ? ending.title
                : 'Undiscovered ending'
            "
            :class="{ 'brightness-0': !collection.endings.includes(id) }"
            class="aspect-[3/2] w-full rounded bg-base-300 object-cover"
          />
          <p class="text-center text-xs">
            {{ collection.endings.includes(id) ? ending.title : 'Locked' }}
          </p>
        </div>
      </div>
    </details>
    <h3 class="font-bold">Recent career dossiers</h3>
    <p v-if="!pages.length" class="p-4 text-center">
      Finish a City match or Legacy career to collect your first dossier.
    </p>
    <div v-else class="grid gap-3 @container">
      <article
        v-for="page in pages"
        :key="page.id"
        class="sf-panel flex gap-3 p-2"
        data-testid="superfamous-scrapbook-page"
      >
        <img
          v-if="art.formArt(page.identity, page.form, page.face).url"
          :src="art.formArt(page.identity, page.form, page.face).url!"
          alt=""
          class="aspect-[2/3] w-24 shrink-0 self-start rounded object-cover"
        />
        <div class="min-w-0 flex-1">
          <h3 class="sf-display">{{ sfNpc(page.identity).alias }}</h3>
          <p>
            {{
              page.mode === 'legacy'
                ? 'Legacy'
                : page.mode === 'online'
                  ? 'Online Versus'
                  : 'City Versus'
            }}
            ·
            {{ page.ending.replaceAll('-', ' ') }}
          </p>
          <p>
            {{ page.renown }} Renown · Final place {{ page.placement }} · Form
            {{ page.form }}
          </p>
          <p>
            <strong>Villains faced:</strong>
            {{ page.villains.map((id) => sfNpc(id).villainAlias).join(', ') }}
          </p>
          <p
            v-for="(headline, index) in page.headlines"
            :key="index"
            class="text-sm"
          >
            {{ headline }}
          </p>
          <p v-if="page.cast.length" class="text-sm">
            {{ page.cast.join(' · ') }}
          </p>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { sfNpc, SF_NPC_DECK } from '~/utils/superfamous/deck'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  SF_SCRAPBOOK_KEY,
  SF_SCRAPBOOK_ENDINGS,
  sfReadCollection,
} from '~/utils/superfamous/scrapbook'
const art = useSuperfamousArtStore()
const collection = ref(sfReadCollection(null))
const pages = computed(() => collection.value.pages)
const found = (id: SignaturePowerId) => collection.value.characters.includes(id)
onMounted(() => {
  try {
    collection.value = sfReadCollection(localStorage.getItem(SF_SCRAPBOOK_KEY))
  } catch {
    collection.value = sfReadCollection(null)
  }
  art.load('forms')
})
</script>
