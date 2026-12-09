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
      <DeepheartLeaderboard />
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

    <dialog
      ref="recordDialog"
      class="record-dialog"
      data-testid="dh-record-dialog"
    >
      <header class="record-head">
        <h2>Match record</h2>
        <button class="btn btn-sm" autofocus @click="recordDialog?.close()">
          Close
        </button>
      </header>
      <div class="record-body kr-scroll">
        <p v-if="recordSyncing">Checking online results…</p>
        <p v-else-if="recordError">
          Online results unavailable; saved records shown.
        </p>
        <article v-for="row in records" :key="row.bucket" class="record-row">
          <strong>{{ bucketLabel(row.bucket) }}</strong>
          <span>{{ recordLabel(row.stats) }}</span>
          <small
            >Best renown {{ row.stats.bestRenown ?? '—' }} · Boss kills
            {{ row.stats.bossKills ?? '—' }}</small
          >
        </article>
        <small
          >Only completed matches with available records are counted.</small
        >
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DeepheartLeaderboard from './deepheart-leaderboard.vue'
import { performFetch } from '~/stores/utils'
import {
  RECORD_BUCKETS,
  bucketLabel,
  matchRecord,
  recordLabel,
} from '~/utils/deepheart/matchRecords'
import { useDeepheartStore } from '~/stores/deepheartStore'
import { usePlaybookKitStore, type KitPane } from '~/stores/playbookKitStore'
import { useUserStore } from '~/stores/userStore'
import { CREW_DELVERS } from '~/utils/deepheart/deckbuilding/delveCatalog'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import { readVersusLedger } from '~/utils/deepheart/versusProgress'
import { DEEPHEART as spec } from '~/utils/playbookKit/games/deepheart'
import { visibleMoments } from '~/utils/playbookKit/view'

const props = defineProps<{ admin?: boolean }>()
const dh = useDeepheartStore()
const kit = usePlaybookKitStore()
const user = useUserStore()
const recordDialog = ref<HTMLDialogElement | null>(null)
const recordSyncing = ref(false)
const recordError = ref(false)
const records = computed(() =>
  RECORD_BUCKETS.map((bucket) => ({
    bucket,
    stats: matchRecord(
      dh.chronicle.matchReceipts,
      user.authenticatedUserId,
      bucket,
    ),
  })),
)
async function openRecord() {
  recordDialog.value?.showModal()
  dh.load()
  recordSyncing.value = true
  recordError.value = false
  try {
    await user.initialize()
    const owner = user.authenticatedUserId
    if (owner === null) return
    const response = await performFetch<unknown[]>('/api/online-matches')
    if (user.authenticatedUserId !== owner) return
    if (!response.success || !Array.isArray(response.data))
      throw new Error('Unavailable')
    for (const row of response.data) dh.recordOnlineMatch(row)
  } catch {
    recordError.value = true
  } finally {
    recordSyncing.value = false
  }
}

// Silas, 2026-12-07 PT: "There are still references to classic solo in
// quests, et al." Endings, secrets and the run chronicle are earned only in
// retired Classic Solo, so they leave Collections (deepheart/t-032).
const versus = computed(() => readVersusLedger(dh.chronicle.versus))
const found = (record: Record<string, string>, ids: string[]) =>
  `${ids.filter((id) => record[id]).length} of ${ids.length}`

const tiles = computed(() => {
  const pane = (id: KitPane) => () => kit.openPane(id)
  const moments = visibleMoments(spec, kit.settings).map((m) => m.id)
  return [
    {
      id: 'record',
      label: 'Match record',
      art: art('moment:empty-throne'),
      count: 'Wins, losses and renown',
      open: openRecord,
    },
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
      count: `${versus.value.delvers.length} of ${CREW_DELVERS.length} drafted`,
      open: pane('cast'),
    },
    {
      id: 'factions',
      label: 'Factions',
      art: art('faction:bone-court'),
      count: '',
      open: pane('factions'),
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
.record-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(36rem, 94vw);
  max-height: 82dvh;
  color: #fff3d6;
  background: #160f1b;
  border: 1px solid #bc9160;
  border-radius: 0.8rem;
  padding: 0.75rem;
}
.record-dialog[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}
.record-dialog::backdrop {
  background: #000b;
}
.record-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.record-body {
  min-height: 0;
  overflow: auto;
  display: grid;
  gap: 0.5rem;
}
.record-row {
  display: grid;
  gap: 0.2rem;
  padding: 0.65rem;
  border-bottom: 1px solid #765b42;
}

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
