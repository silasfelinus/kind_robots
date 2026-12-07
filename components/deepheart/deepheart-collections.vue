<template>
  <section
    class="dh-collections"
    data-testid="dh-collections"
    :aria-label="admin ? 'Deepheart admin' : 'Deepheart collections'"
  >
    <header class="dh-col-head">
      <button
        type="button"
        class="dh-col-back"
        data-testid="dh-collections-back"
        @click="dh.screen = 'title'"
      >
        ◀ Title
      </button>
      <h2>{{ admin ? 'Admin' : 'Collections' }}</h2>
    </header>

    <div v-if="!admin" class="dh-col-grid">
      <button
        v-for="tile in tiles"
        :key="tile.id"
        type="button"
        class="dh-col-tile"
        :data-testid="'dh-col-' + tile.id"
        @click="tile.open()"
      >
        <img v-if="tile.art" :src="tile.art" alt="" loading="lazy" />
        <span class="dh-col-label">
          <strong>{{ tile.label }}</strong>
          <small v-if="tile.count">{{ tile.count }}</small>
        </span>
      </button>
      <DeepheartQuestMenu button-class="dh-col-tile">
        <img :src="art('moment:lantern-seed')" alt="" loading="lazy" />
        <span class="dh-col-label">
          <strong>Quests</strong>
          <small>Daily, weekly, any time</small>
        </span>
      </DeepheartQuestMenu>
    </div>

    <!--
      Silas, 2026-12-06 PT: "Art bible should be a conditional link to admin,
      only shown if I am admin. It should include more than art portal
      though." Every Deepheart tool an administrator needs, in one place.
    -->
    <div v-else class="dh-col-grid" data-testid="dh-admin-tools">
      <NuxtLink
        v-for="tool in adminTools"
        :key="tool.id"
        :to="tool.to"
        class="dh-col-tile"
        :data-testid="'dh-admin-' + tool.id"
      >
        <img v-if="tool.art" :src="tool.art" alt="" loading="lazy" />
        <span class="dh-col-label">
          <strong>{{ tool.label }}</strong>
          <small>{{ tool.detail }}</small>
        </span>
      </NuxtLink>
      <button
        type="button"
        class="dh-col-tile"
        data-testid="dh-admin-classic"
        @click="dh.canContinue ? dh.continueRun() : dh.newGame()"
      >
        <img :src="art('cast:aldous')" alt="" loading="lazy" />
        <span class="dh-col-label">
          <strong>Classic Solo (retired)</strong>
          <small>{{
            dh.canContinue
              ? 'Continue the saved party crawl'
              : 'The four-companion party crawl, for reference'
          }}</small>
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDeepheartStore } from '~/stores/deepheartStore'
import { usePlaybookKitStore, type KitPane } from '~/stores/playbookKitStore'
import { useUserStore } from '~/stores/userStore'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import { DEEPHEART as spec } from '~/utils/playbookKit/games/deepheart'
import { visibleMoments } from '~/utils/playbookKit/view'

const props = defineProps<{ admin?: boolean }>()
const dh = useDeepheartStore()
const kit = usePlaybookKitStore()
const user = useUserStore()

const found = (record: Record<string, string>, ids: string[]) =>
  `${ids.filter((id) => record[id]).length} of ${ids.length}`

const tiles = computed(() => {
  const pane = (id: KitPane) => () => kit.openPane(id)
  const moments = visibleMoments(spec, kit.settings).map((m) => m.id)
  return [
    {
      id: 'scrapbook',
      label: 'Scrapbook',
      art: art('moment:full-party'),
      count: found(kit.progress.moments, moments),
      open: pane('scrapbook'),
    },
    {
      id: 'achievements',
      label: 'Achievements',
      art: art('achievement:deepheart-hollow-king'),
      count: '',
      open: pane('achievements'),
    },
    {
      id: 'cast',
      label: 'Delvers',
      art: art('cast:idris'),
      count: `${dh.chronicle.met.length} of 50 met`,
      open: pane('cast'),
    },
    {
      id: 'secrets',
      label: 'Secrets',
      art: art('court:aveline'),
      count: found(
        kit.progress.reveals,
        spec.reveals.map((r) => r.id),
      ),
      open: pane('secrets'),
    },
    {
      id: 'endings',
      label: 'Endings',
      art: art('ending:dawnbringer'),
      count: found(
        kit.progress.endings,
        spec.endings.map((e) => e.id),
      ),
      open: pane('endings'),
    },
    {
      id: 'factions',
      label: 'Factions',
      art: art('faction:bone-court'),
      count: '',
      open: pane('factions'),
    },
    {
      id: 'chronicle',
      label: 'Chronicle',
      art: art('moment:forty-years'),
      count: dh.chronicle.delves ? `${dh.chronicle.delves} delves` : '',
      open: () => {
        dh.screen = 'chronicle'
      },
    },
  ]
})

const adminTools = computed(() =>
  props.admin
    ? [
        {
          id: 'deck-review',
          label: 'Deck review',
          detail: 'Every card family and tier; send notes to Conductor',
          to: '/admin/deepheart/deck-review',
          art: art('deckbuilding/cards/strike-2'),
        },
        {
          id: 'bible',
          label: 'Art bible',
          detail: user.showMature
            ? 'Painted delvers, the twelve gods, private repaints'
            : 'Needs mature content on in your account settings',
          to: '/admin/deepheart/bible',
          art: art('court:ilex'),
        },
        {
          id: 'art-slots',
          label: 'Art slots',
          detail: 'Pick and approve Deepheart renders',
          to: '/admin/art-slots?projectSlug=deepheart',
          art: art('moment:keystone'),
        },
        {
          id: 'artjob',
          label: 'Art queue',
          detail: 'ArtJob queue and render status',
          to: '/artjob',
          art: art('room:treasure'),
        },
      ]
    : [],
)
</script>

<style scoped>
.dh-collections {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 0.75rem;
  height: 100%;
  min-height: 0;
  padding: 0.75rem;
  border-radius: var(--radius-box);
  background:
    radial-gradient(80% 60% at 50% 0%, #4a2a1e66, transparent 70%), #160f1bf2;
  color: #ffe6b0;
}
.dh-col-head {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.dh-col-head h2 {
  font-family: var(--pf-display, ui-serif, Georgia, serif);
  font-size: clamp(1.3rem, 3cqw, 2rem);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.dh-col-back {
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  border: 1px solid #c99a5a99;
}
.dh-col-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
  grid-auto-rows: minmax(9rem, 1fr);
  gap: 0.75rem;
  min-height: 0;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
:deep(.dh-col-tile) {
  position: relative;
  display: grid;
  min-height: 9rem;
  overflow: hidden;
  border: 1px solid #96754b;
  border-radius: 0.9rem;
  background: #30232e;
  color: #fff3d6;
  text-align: left;
  transition:
    transform 0.12s ease,
    border-color 0.12s ease;
}
:deep(.dh-col-tile img) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}
:deep(.dh-col-tile:hover),
:deep(.dh-col-tile:focus-visible) {
  transform: translateY(-2px);
  border-color: #ffe09a;
  outline: none;
}
:deep(.dh-col-label) {
  position: relative;
  align-self: end;
  display: grid;
  padding: 1.5rem 0.7rem 0.55rem;
  background: linear-gradient(transparent, #120c17ee 55%);
}
:deep(.dh-col-label strong) {
  font-family: var(--pf-display, ui-serif, Georgia, serif);
  font-size: 1.05rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
:deep(.dh-col-label small) {
  font-size: 0.75rem;
  opacity: 0.8;
}
</style>
