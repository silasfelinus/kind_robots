<template>
  <button
    type="button"
    class="dh-col-tile"
    data-testid="dh-col-leaderboard"
    @click="open"
  >
    <img :src="art('moment:empty-throne')" alt="" loading="lazy" />
    <span class="dh-col-label">
      <strong>Leaderboard</strong>
      <small>Verified online victories</small>
    </span>
  </button>
  <dialog ref="dialog" class="leaderboard" data-testid="dh-leaderboard">
    <header class="heading">
      <h2>Hall of Renown</h2>
      <button
        type="button"
        class="btn btn-sm"
        autofocus
        @click="dialog?.close()"
      >
        Close
      </button>
    </header>
    <div class="filters">
      <label>
        <span>Players</span>
        <select v-model="scope" @change="reset">
          <option value="global">Global</option>
          <option value="friends">Friends</option>
        </select>
      </label>
      <label>
        <span>Rank by</span>
        <select v-model="metric" @change="reset">
          <option value="wins">Wins</option>
          <option value="winRate">Win rate</option>
          <option value="bestRenown">Best renown</option>
        </select>
      </label>
    </div>
    <div class="rankings kr-scroll" aria-live="polite">
      <p v-if="loading">Loading rankings…</p>
      <p v-else-if="guest">Sign in to view online rankings.</p>
      <div v-else-if="failed">
        <p>Rankings are unavailable.</p>
        <button type="button" class="btn btn-sm" @click="load">Retry</button>
      </div>
      <p v-else-if="!rows.length">No completed online matches in this view.</p>
      <article
        v-for="row in rows"
        v-else
        :key="row.rank"
        class="rank-row"
        data-testid="dh-rank-row"
      >
        <strong class="rank">{{ row.rank }}.</strong>
        <div class="player">
          <strong>{{ row.username }}</strong>
          <small
            >{{ row.wins }} W · {{ row.losses }} L · {{ row.ties }} T</small
          >
        </div>
        <span>{{ (row.winRate * 100).toFixed(1) }}%</span>
        <span>{{ row.bestRenown ?? '—' }} renown</span>
      </article>
    </div>
    <footer>
      <div class="pages">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="loading || skip === 0"
          @click="page(-1)"
        >
          Previous
        </button>
        <span>Page {{ skip / take + 1 }}</span>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="loading || !hasNext"
          @click="page(1)"
        >
          Next
        </button>
      </div>
      <small
        >Verified online matches only. Local CPU results stay in Match
        record.</small
      >
    </footer>
  </dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'

type Rank = {
  rank: number
  username: string
  wins: number
  losses: number
  ties: number
  winRate: number
  bestRenown: number | null
}
const user = useUserStore()
const dialog = ref<HTMLDialogElement | null>(null)
const scope = ref<'global' | 'friends'>('global')
const metric = ref<'wins' | 'winRate' | 'bestRenown'>('wins')
const take = 10
const skip = ref(0)
const total = ref(0)
const rows = ref<Rank[]>([])
const loading = ref(false)
const failed = ref(false)
const guest = ref(false)
const hasNext = computed(() => skip.value + take < total.value)
let request = 0

watch(
  () => user.authenticatedUserId,
  () => {
    // Invalidate responses and private friend rankings on account changes.
    request++
    rows.value = []
    total.value = 0
    loading.value = false
    if (dialog.value?.open) dialog.value.close()
  },
)

async function load() {
  const serial = ++request
  rows.value = []
  total.value = 0
  loading.value = true
  failed.value = false
  guest.value = false
  try {
    await user.initialize()
    const owner = user.authenticatedUserId
    if (serial !== request) return
    if (owner === null) {
      guest.value = true
      return
    }
    const query = new URLSearchParams({
      scope: scope.value,
      metric: metric.value,
      take: String(take),
      skip: String(skip.value),
    })
    const response = await performFetch<Rank[], { total: number }>(
      '/api/deepheart/leaderboard?' + query.toString(),
    )
    if (serial !== request || user.authenticatedUserId !== owner) return
    if (!response.success || !Array.isArray(response.data))
      throw new Error('Rankings unavailable')
    rows.value = response.data
    total.value = response.meta?.total ?? skip.value + rows.value.length
  } catch {
    if (serial === request) failed.value = true
  } finally {
    if (serial === request) loading.value = false
  }
}
function reset() {
  skip.value = 0
  void load()
}
function page(direction: number) {
  skip.value = Math.max(0, skip.value + direction * take)
  void load()
}
function open() {
  dialog.value?.showModal()
  reset()
}
</script>

<style scoped>
.leaderboard {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(42rem, 94vw);
  max-height: 82dvh;
  padding: 0.8rem;
  border: 1px solid #bc9160;
  border-radius: 0.8rem;
  background: #160f1b;
  color: #fff3d6;
}
.leaderboard[open] {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  gap: 0.7rem;
}
.leaderboard::backdrop {
  background: #000b;
}
.heading,
.filters,
.pages {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.filters label {
  display: grid;
  flex: 1;
  min-width: 0;
  font-size: 0.8rem;
}
.filters select {
  width: 100%;
  min-height: 2rem;
  color: #fff3d6;
  background: #30232e;
  border: 1px solid #96754b;
  border-radius: 0.4rem;
  padding: 0.2rem;
}
.rankings {
  overflow: auto;
  min-height: 0;
}
.rank-row {
  display: grid;
  grid-template-columns: 1.7rem minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 0.45rem;
  padding: 0.55rem 0;
  border-bottom: 1px solid #765b42;
  font-size: clamp(0.72rem, 2.5vw, 0.95rem);
}
.rank {
  color: #ffd27a;
}
.player {
  display: grid;
  overflow-wrap: anywhere;
  min-width: 0;
}
footer {
  display: grid;
  gap: 0.4rem;
}
</style>
