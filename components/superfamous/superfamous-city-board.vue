<template>
  <div class="sf-city-shell">
    <section
      class="sf-city-grid"
      :style="{ backgroundImage: artStore.cssImage('board') }"
      aria-label="Seven city locations and public villain scheme"
      :data-reduced-motion="reducedMotion"
      data-testid="superfamous-city-board"
    >
      <article
        v-for="location in SF_ACTIVITY_BOARD"
        :key="location.id"
        class="sf-city-location"
        :class="{
          'is-selected': selected === location.id,
          'is-restored': restoredLanes?.includes(location.id),
        }"
        :data-status="sfThreatStatus(threats[location.id])"
        :data-testid="'superfamous-location-' + location.id"
      >
        <img
          v-if="artStore.src(`location-${location.id}`)"
          :src="artStore.src(`location-${location.id}`) ?? undefined"
          alt=""
          class="sf-city-scene"
        />
        <button
          type="button"
          class="sf-city-select"
          :aria-pressed="selected === location.id"
          :disabled="readOnly"
          :aria-label="
            location.title +
            ', ' +
            sfThreatStatus(threats[location.id]) +
            ', ' +
            sfActivityCapacity(location.id, seats) +
            ' reward spaces' +
            (incidentLane === location.id ? ', active Doom incident' : '') +
            (readTokens(location.id) === undefined
              ? ''
              : ', psychic read: ' + readTokens(location.id) + ' rival tokens')
          "
          @click="emit('select', location.id)"
        >
          <span class="sf-city-heading">
            <img
              v-if="artStore.src(`stat-${location.stat}`)"
              :src="artStore.src(`stat-${location.stat}`) ?? undefined"
              alt=""
            />
            <span>{{ location.title }}</span>
            <span
              v-if="incidentLane === location.id"
              class="sf-t-xs"
              title="Active Doom incident"
              data-testid="superfamous-doom-incident"
              >⚠</span
            >
            <img
              v-if="artStore.src(deckBack(location.id))"
              :src="artStore.src(deckBack(location.id)) ?? undefined"
              alt=""
              class="sf-deck-back"
            />
          </span>
          <span v-if="overlay(location.id)" class="sf-city-occupant">
            <img
              v-if="overlayArt(location.id)"
              :src="overlayArt(location.id) ?? undefined"
              alt=""
            />
            <span>{{ overlay(location.id)?.title }}</span>
          </span>
          <span class="sf-city-footer">
            <span
              class="sf-city-capacity"
              :aria-label="`${sfActivityCapacity(location.id, seats)} reward spaces`"
              data-testid="superfamous-reward-spaces"
            >
              <span>{{ location.stat }}</span>
              <span
                v-for="space in sfActivityCapacity(location.id, seats)"
                :key="space"
                class="sf-city-space"
                aria-hidden="true"
              />
            </span>
            <span class="sf-city-threat">
              <img
                v-if="artStore.src(threatIcon(location.id))"
                :src="artStore.src(threatIcon(location.id)) ?? undefined"
                alt=""
              />
              {{ threats[location.id].count }} ·
              {{ sfThreatStatus(threats[location.id]) }}
              <span v-if="threats[location.id].destroyed">
                · Repairs next round</span
              >
              <span v-else-if="restoredLanes?.includes(location.id)">
                · Restored</span
              >
            </span>
            <span
              v-if="readTokens(location.id) !== undefined"
              class="sf-city-psychic"
              data-testid="superfamous-psychic-tokens"
            >
              <span aria-hidden="true">✦</span> Read:
              {{ readTokens(location.id) }}
            </span>
            <span
              v-if="allocation(location.id)"
              :key="`${allocation(location.id)?.tokens ?? 0}:${allocation(location.id)?.armor ?? 0}`"
              class="sf-city-bid"
            >
              <img
                v-if="artStore.src('piece-action')"
                :src="artStore.src('piece-action') ?? undefined"
                alt=""
              />
              {{ allocation(location.id)?.tokens }}
              <img
                v-if="artStore.src('resource-plot-armor')"
                :src="artStore.src('resource-plot-armor') ?? undefined"
                alt=""
              />
              {{ allocation(location.id)?.armor }}
              <span
                v-if="allocation(location.id)?.signature"
                title="Signature power marked"
                >✦</span
              >
            </span>
          </span>
        </button>
      </article>
      <aside
        v-if="scheme"
        class="sf-city-location sf-city-scheme"
        data-testid="superfamous-scheme-space"
        aria-label="Public villain scheme, not a bidding location"
      >
        <img
          v-if="schemeArt"
          :src="schemeArt"
          alt=""
          class="sf-city-scene"
        />
        <div class="sf-city-select">
          <span class="sf-city-heading">
            <img
              v-if="artStore.src('role-grand-villain')"
              :src="artStore.src('role-grand-villain') ?? undefined"
              alt=""
              data-testid="superfamous-grand-villain-icon"
            />
            Grand Villain · {{ scheme.title }}
          </span>
          <span class="sf-city-footer">
            <span>{{ scheme.scheme }}</span>
            <span>Doom {{ scheme.pressure }} · No bid</span>
            <span
              v-if="scheme.recentContribution"
              data-testid="superfamous-finale-credit"
              title="At each reveal lose one recent credit per player, gain one per cleared location and two for Foil; Hijack adds no recent credit. Lifetime contribution remains in your dossier."
            >
              Finale
              {{
                scheme.recentContribution.reduce(
                  (sum, points) => sum + points,
                  0,
                )
              }}/{{ scheme.recentTarget }} · Decays each round
            </span>
          </span>
        </div>
      </aside>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import {
  SF_ACTIVITY_BOARD,
  sfActivityCapacity,
  sfThreatStatus,
  type SfActivityId,
  type SfThreatBoard,
} from '~/utils/superfamous/locations'
import type { SfDraftAllocation } from '~/utils/superfamous/draftMatch'
import type { SfBoardArtKey } from '~/utils/superfamous/boardArt'
import type { sfVillainView } from '~/utils/superfamous/draftVillain'
import { sfLaneCardBack } from '~/utils/superfamous/cardArt'

const props = defineProps<{
  threats: SfThreatBoard
  seats: number
  allocations: readonly SfDraftAllocation[]
  selected: SfActivityId | null
  restoredLanes?: readonly SfActivityId[]
  reducedMotion?: boolean
  readOnly?: boolean
  psychicTokens?: readonly { id: SfActivityId; tokens: number }[]
  incidentLane?: SfActivityId
  overlays?: ReturnType<typeof sfVillainView>['overlays']
  scheme?: Pick<
    ReturnType<typeof sfVillainView>,
    'title' | 'scheme' | 'pressure' | 'recentContribution' | 'recentTarget'
  > & Partial<Pick<ReturnType<typeof sfVillainView>, 'boss'>>
}>()
const emit = defineEmits<{ select: [id: SfActivityId] }>()
const artStore = useSuperfamousArtStore()
const schemeArt = computed(() => props.scheme?.boss ? artStore.formArt(props.scheme.boss, 3, 'villain').url ?? artStore.src('event-scheme') : artStore.src('event-scheme'))
const overlay = (id: SfActivityId) =>
  props.overlays?.find((item) => item.lane === id)
function overlayArt(id: SfActivityId) {
  const item = overlay(id)
  return item?.npc
    ? (artStore.formArt(item.npc, 2, 'villain').url ?? item.art)
    : artStore.src('card-threat-front')
}
const readTokens = (id: SfActivityId) =>
  props.psychicTokens?.find((entry) => entry.id === id)?.tokens
const allocation = (id: SfActivityId) =>
  props.allocations.find((entry) => entry.id === id)
function threatIcon(id: SfActivityId): SfBoardArtKey {
  const status = sfThreatStatus(props.threats[id])
  if (status === 'destroyed') return 'piece-destroyed'
  if (status === 'warning' || status === 'occupied') return 'piece-blocked'
  return 'resource-threat'
}
const deckBack = (id: SfActivityId) =>
  sfLaneCardBack(id, props.threats[id].count >= 3)
onMounted(() => {
  artStore.load('board')
  artStore.load('cards')
  if (props.scheme) {
    artStore.load('events')
    artStore.load('forms')
  }
})
</script>

<style scoped>
.sf-city-psychic {
  display: inline-flex;
  gap: 0.2rem;
  align-items: center;
  padding: 0.1rem 0.3rem;
  border: 1px solid #c7a3ff;
  border-radius: 0.3rem;
  background: #31204e;
  color: #f5e9ff;
  animation: sf-piece-place 420ms ease-out;
}
.sf-city-bid {
  animation: sf-piece-place 180ms ease-out;
}
.sf-city-location.is-restored {
  animation: sf-piece-place 420ms ease-out;
}
@keyframes sf-piece-place {
  from {
    opacity: 0.65;
  }
  to {
    opacity: 1;
  }
}
[data-reduced-motion='true'] :is(.sf-city-bid, .sf-city-psychic, .is-restored) {
  animation: none;
}
@media (prefers-reduced-motion: reduce) {
  .sf-city-bid,
  .sf-city-psychic,
  .sf-city-location.is-restored {
    animation: none;
  }
}
.sf-city-shell {
  container-type: size;
  height: 100%;
  min-height: 0;
  min-width: 0;
}
.sf-city-grid {
  display: grid;
  height: 100%;
  min-height: 0;
  min-width: 0;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: clamp(3px, 0.65vw, 10px);
  padding: clamp(3px, 0.65vw, 10px);
  background: #151021 center / cover;
}
.sf-city-location {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-width: 0;
  min-height: 0;
  border: 1px solid #ad8b54;
  border-radius: 0.45rem;
  background: #241b35;
}
.sf-city-scheme {
  border-color: #e3759c;
}
.sf-city-scheme .sf-city-select {
  background: linear-gradient(
    180deg,
    rgb(35 9 31 / 0.94),
    transparent 48%,
    rgb(35 9 31 / 0.96)
  );
}
.sf-city-scheme .sf-city-footer {
  color: #ffd5e3;
}
.sf-city-location.is-selected {
  outline: 2px solid #ffe6a6;
  outline-offset: -2px;
}
.sf-city-location[data-status='destroyed'] .sf-city-scene {
  filter: grayscale(1) brightness(0.5);
}
.sf-city-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sf-city-select {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  min-width: 0;
  background: linear-gradient(
    180deg,
    rgb(10 6 18 / 0.9),
    transparent 40%,
    transparent 52%,
    rgb(10 6 18 / 0.95)
  );
  color: #fff4df;
  text-align: left;
}
.sf-city-heading,
.sf-city-footer {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  padding: 0.25rem;
  font-size: clamp(0.64rem, 1.6cqw, 1rem);
}
.sf-city-heading {
  font-weight: 850;
  line-height: 1.15;
}
.sf-city-footer {
  flex-wrap: wrap;
  font-size: clamp(0.6rem, 1.25cqw, 0.82rem);
  text-transform: capitalize;
}
.sf-city-footer > span:first-child {
  width: 100%;
}
.sf-city-capacity {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.sf-city-capacity > span:first-child {
  margin-right: auto;
}
.sf-city-space {
  width: 0.75em;
  height: 0.75em;
  flex-shrink: 0;
  border: 1px solid #f3d997;
  border-radius: 50%;
  background: rgb(15 10 25 / 0.75);
}
.sf-city-threat,
.sf-city-bid {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
}
.sf-city-heading img,
.sf-city-footer img {
  width: 1.25em;
  height: 1.25em;
  object-fit: contain;
  border-radius: 50%;
}
.sf-city-heading .sf-deck-back {
  margin-left: auto;
  flex-shrink: 0;
  border-radius: 0.1rem;
  width: 0.9em;
  height: 1.25em;
  object-fit: cover;
}
.sf-city-occupant {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.2rem;
  padding: 0.15rem;
  background: rgb(10 6 18 / 0.78);
  font-size: clamp(0.55rem, 1.2cqw, 0.75rem);
}
.sf-city-occupant img {
  width: 1.8em;
  height: 1.8em;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 50%;
}
.sf-city-occupant span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sf-city-select:focus-visible {
  outline: 2px solid white;
  outline-offset: -3px;
}
@container (max-width: 480px) and (min-height: 360px) {
  .sf-city-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(4, minmax(0, 1fr));
  }
}
</style>
