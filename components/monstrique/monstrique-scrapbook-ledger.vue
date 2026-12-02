<template>
  <section
    class="ml-ledger"
    aria-label="Monstrique case ledger"
    data-testid="monstrique-ledger"
  >
    <p class="ml-intro">
      {{ found }} of {{ LEDGER_PAGES.length }} pages filled. Pages fill in from
      evidence in every chapter and stay in this scrapbook for every case after.
    </p>
    <div class="ml-chips" role="group" aria-label="Ledger sections">
      <button
        v-for="section in sections"
        :key="section.id"
        type="button"
        :aria-pressed="active === section.id"
        :data-testid="'monstrique-ledger-' + section.id"
        @click="active = section.id"
      >
        {{ section.title }} ({{ section.found }}/{{ section.total }})
      </button>
    </div>
    <p class="ml-blurb">{{ current.blurb }}</p>

    <ol v-if="active !== 'aftermath'" class="ml-grid">
      <li
        v-for="page in current.pages"
        :key="page.id"
        class="ml-page"
        :class="{ 'is-locked': !kit.isUnlocked('moments', page.id) }"
        data-testid="monstrique-ledger-page"
      >
        <span class="ml-art">
          <PlaybookKitArt
            :art="artFor(page)"
            :tone="TONES[page.section]"
            :icon="ICONS[page.section]"
            class="absolute inset-0"
          />
          <span v-if="page.section === 'eras'" class="ml-year">{{
            page.eyebrow.slice(0, 4)
          }}</span>
        </span>
        <span class="ml-copy">
          <template v-if="kit.isUnlocked('moments', page.id)">
            <span class="ml-eyebrow">{{ page.eyebrow }}</span>
            <strong>{{ page.title }}</strong>
            <span class="ml-text">{{ page.text }}</span>
          </template>
          <template v-else>
            <span class="ml-eyebrow">Chapter {{ page.chapter }}</span>
            <strong>{{
              page.section === 'cast' || page.section === 'eras'
                ? page.title
                : 'Not yet found'
            }}</strong>
            <span class="ml-text ml-hint">
              <img
                v-if="lockArt"
                :src="lockArt"
                alt=""
                class="size-5 shrink-0 object-contain"
              />
              <Icon v-else name="kind-icon:lock" class="size-3.5 shrink-0" />
              {{ page.hint }}
            </span>
          </template>
        </span>
      </li>
    </ol>

    <ol v-else class="ml-aftermath" data-testid="monstrique-ledger-aftermath">
      <li
        v-for="front in fronts"
        :key="front.id"
        class="ml-front"
        :class="{ 'is-locked': !front.open }"
      >
        <span
          v-if="front.open && front.art?.src"
          class="ml-front-art"
          data-testid="monstrique-ledger-plate"
        >
          <PlaybookKitArt
            :art="front.art"
            tone="accent"
            icon="kind-icon:news"
            class="absolute inset-0"
          />
        </span>
        <p class="ml-eyebrow">Chapter Six · front page</p>
        <h3>{{ front.title }}</h3>
        <template v-if="front.open">
          <p class="ml-ethic">{{ front.ethic }}</p>
          <dl class="ml-cards">
            <template v-for="card in front.cards" :key="card.id">
              <dt>{{ card.heading }}</dt>
              <dd>{{ card.text }}</dd>
            </template>
          </dl>
        </template>
        <p v-else class="ml-text ml-hint">
          <img
            v-if="lockArt"
            :src="lockArt"
            alt=""
            class="size-5 shrink-0 object-contain"
          />
          <Icon v-else name="kind-icon:lock" class="size-3.5 shrink-0" />
          {{ front.hint }}
        </p>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import {
  LEDGER_PAGES,
  LEDGER_SECTIONS,
  ledgerSection,
  type LedgerPage,
  type LedgerSection,
} from '~/utils/monstressConvention/scrapbookLedger'
import {
  CHAPTER_SIX_ENDINGS,
  CHAPTER_SIX_ENDING_TITLES,
} from '~/utils/monstressConvention/chapterSix'
import {
  epilogueEthic,
  epilogueFor,
} from '~/utils/monstressConvention/epilogues'
import {
  portraitFor,
  scrapbookArt,
  uiIconArt,
} from '~/utils/monstrique/stageArt'
import { MONSTRESS_CONVENTION } from '~/utils/playbookKit/games/monstressConvention'
import type { KitArt, KitTone } from '~/utils/playbookKit/types'

const lockArt = uiIconArt('button:locked')?.src ?? null

type LedgerTab = LedgerSection | 'aftermath'

const kit = usePlaybookKitStore()
const active = ref<LedgerTab>('eras')

const TONES: Record<LedgerSection, KitTone> = {
  eras: 'accent',
  cast: 'primary',
  secrets: 'secondary',
  deals: 'warning',
}
const ICONS: Record<LedgerSection, string> = {
  eras: 'kind-icon:music',
  cast: 'kind-icon:user',
  secrets: 'kind-icon:eye',
  deals: 'kind-icon:news',
}

const found = computed(
  () =>
    LEDGER_PAGES.filter((page) => kit.isUnlocked('moments', page.id)).length,
)

const fronts = computed(() =>
  CHAPTER_SIX_ENDINGS.map((id) => ({
    id,
    title: CHAPTER_SIX_ENDING_TITLES[id],
    open: kit.isUnlocked('endings', id),
    art: kit.isUnlocked('endings', id)
      ? MONSTRESS_CONVENTION.endings.find((ending) => ending.id === id)?.art
      : undefined,
    ethic: epilogueEthic(id),
    cards: epilogueFor(id, null, { audience: 'general', romance: false }),
    hint:
      MONSTRESS_CONVENTION.endings.find((ending) => ending.id === id)?.hint ??
      'Chapter Six.',
  })),
)

const sections = computed(() => [
  ...LEDGER_SECTIONS.map((section) => {
    const pages = ledgerSection(section.id)
    return {
      ...section,
      pages,
      total: pages.length,
      found: pages.filter((page) => kit.isUnlocked('moments', page.id)).length,
    }
  }),
  {
    id: 'aftermath' as const,
    title: 'Aftermath',
    blurb:
      'What happened after each Chapter Six front page, kept once you have printed it.',
    pages: [] as LedgerPage[],
    total: fronts.value.length,
    found: fronts.value.filter((front) => front.open).length,
  },
])

const current = computed(
  () =>
    sections.value.find((section) => section.id === active.value) ??
    sections.value[0]!,
)

function artFor(page: LedgerPage): KitArt {
  if (!kit.isUnlocked('moments', page.id)) return { brief: page.title }
  const painted = page.character
    ? portraitFor(page.character)
    : scrapbookArt(page.id)
  return painted
    ? { brief: page.title, src: painted.src, alt: painted.alt }
    : { brief: page.title }
}
</script>

<style scoped>
.ml-ledger {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
  color: #fbe7ed;
}
.ml-intro,
.ml-blurb {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.85;
}
.ml-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.ml-chips button {
  border: 1px solid #e2a5ba66;
  border-radius: 999px;
  padding: 0.3rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 700;
  background: #2a1f33;
  color: inherit;
}
.ml-chips button[aria-pressed='true'] {
  background: #ff8eae;
  border-color: #ff8eae;
  color: #1c1424;
}
.ml-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ml-page {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 0.6rem;
  border: 1px solid #e2a5ba55;
  border-radius: 1rem;
  background: #2a1f33d9;
  padding: 0.5rem;
}
.ml-page.is-locked {
  border-style: dashed;
  opacity: 0.8;
}
.ml-art {
  position: relative;
  display: block;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  border-radius: 0.7rem;
}
.ml-page.is-locked .ml-art {
  filter: grayscale(1) brightness(0.6);
}
.ml-year {
  position: absolute;
  inset: auto 0 0.3rem;
  text-align: center;
  font:
    800 1rem/1 Georgia,
    serif;
  color: #fffc;
  text-shadow: 0 1px 4px #000d;
}
.ml-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.15rem;
}
.ml-copy strong {
  font-size: 0.95rem;
  line-height: 1.2;
}
.ml-eyebrow {
  margin: 0;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #8ce0e2;
}
.ml-text {
  font-size: 0.8rem;
  line-height: 1.45;
}
.ml-hint {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  font-style: italic;
  opacity: 0.85;
}
.ml-aftermath {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ml-front {
  border: 1px solid #e2a5ba55;
  border-radius: 1rem;
  background: #2a1f33d9;
  padding: 0.75rem;
}
.ml-front.is-locked {
  border-style: dashed;
}
.ml-front-art {
  position: relative;
  display: block;
  aspect-ratio: 16 / 9;
  margin-bottom: 0.6rem;
  overflow: hidden;
  border-radius: 0.75rem;
}
.ml-front h3 {
  margin: 0.15rem 0 0.35rem;
  font:
    800 1.1rem/1.15 Georgia,
    serif;
}
.ml-ethic {
  margin: 0 0 0.5rem;
  font-style: italic;
  font-size: 0.85rem;
}
.ml-cards {
  display: grid;
  gap: 0.2rem 0.75rem;
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.45;
}
.ml-cards dt {
  font-weight: 800;
  color: #ff8eae;
}
.ml-cards dd {
  margin: 0 0 0.35rem;
}
</style>
