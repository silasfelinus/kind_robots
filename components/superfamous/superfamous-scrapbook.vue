<template>
  <section
    class="kr-scroll h-full min-h-0 overflow-y-auto p-3"
    aria-label="Superfamous scrapbook"
  >
    <h2 class="sf-display text-xl">Career scrapbook</h2>
    <p>Souvenirs of finished careers. Nothing carries into a new match.</p>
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
import { onMounted, ref } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { sfNpc } from '~/utils/superfamous/deck'
import {
  SF_SCRAPBOOK_KEY,
  sfReadScrapbook,
  type SfScrapbookPage,
} from '~/utils/superfamous/scrapbook'
const art = useSuperfamousArtStore()
const pages = ref<SfScrapbookPage[]>([])
onMounted(() => {
  try {
    pages.value = sfReadScrapbook(localStorage.getItem(SF_SCRAPBOOK_KEY))
  } catch {
    pages.value = []
  }
  art.load('forms')
})
</script>
