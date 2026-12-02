<template>
  <section class="tower-stage sc-stage" data-testid="slime-alliance-tower">
    <SlimeCityArtwork
      class="tower-poster"
      :image-id="
        lab.towerRun?.phase === 'encounter' && lab.towerRun.chosen
          ? routeArt(lab.towerRun.chosen)
          : slimeArtId('crews', lab.towerRun?.deck.general ?? lab.activeTeam)
      "
      :fallback-image-id="
        slimeArtId('crews', lab.towerRun?.deck.general ?? lab.activeTeam)
      "
      alt="Your crew enters the rising Grand Pit"
      :fallback="lab.team.insignia"
    />
    <div class="tower-shade" aria-hidden="true"></div>
    <header class="tower-banner">
      <div>
        <small>THE GRAND PIT</small>
        <h2>THE ASCENT</h2>
        <p v-if="lab.towerRun">
          FLOOR {{ Math.min(lab.towerRun.floor + 1, TOWER_FLOORS) }} /
          {{ TOWER_FLOORS }} · {{ lab.towerRun.deck.general.toUpperCase() }} ·
          {{ lab.towerRun.deck.cards.length }} CARDS ·
          {{ lab.towerRun.currency ?? 0 }} SCRAP
        </p>
        <p v-else>One deck. One crew's power. Twelve dangerous floors.</p>
      </div>
      <SlimeCityArtwork
        class="tower-map-emblem"
        :image-id="TOWER_MAP_ART"
        :fallback-image-id="crewArt"
        alt="The Ascent: the Grand Pit tower"
        compact
      />
      <div class="tower-legacy">
        <strong>{{ lab.towerMeta.bestFloor }}/12</strong>
        <small>BEST · {{ lab.towerMeta.cinders }} CINDERS</small>
      </div>
    </header>

    <div v-if="!lab.towerRun" class="tower-content">
      <article class="tower-card tower-intro">
        <span class="tower-eyebrow">THE NEXT RUN</span>
        <h3>{{ lab.team.name }}</h3>
        <label for="tower-starter" class="tower-eyebrow">STARTING DECK</label>
        <select
          id="tower-starter"
          v-model="towerChoice"
          class="select select-sm w-full"
          data-testid="slime-tower-deck"
          @change="relicCards = []"
        >
          <option v-for="deck in savedDecks" :key="deck.id" :value="deck.id">
            {{ deck.name }}
          </option>
          <option
            v-for="team in lab.teams"
            :key="team.id"
            :value="'starter:' + team.id"
          >
            {{ team.name }} starter{{
              lab.towerMeta.starterVictories?.includes(team.id)
                ? ' · Cleared'
                : ''
            }}
          </option>
        </select>
        <p>
          Take any of your decks or a crew starter into the vertical city. Each
          fork changes the fight. Spoils and surviving relics become advantages
          for another attempt.
        </p>
        <p class="tower-hint">
          Each win climbs one floor. Leaving or refreshing a fight forfeits it.
          Card spoils and Cinders are separate Tower legacy, not Meat or account
          pack cards.
        </p>
        <div v-if="unlockedRelics.length" class="tower-relic-setup">
          <label for="tower-relic">VICTORY RELIC · EQUIP ONE</label>
          <select
            id="tower-relic"
            v-model="equippedRelic"
            class="select select-sm w-full"
            @change="relicCards = []"
          >
            <option value="">No relic</option>
            <option
              v-for="relic in unlockedRelics"
              :key="relic.id"
              :value="relic.id"
            >
              {{ relic.name }}
            </option>
          </select>
          <div v-if="selectedRelic" class="tower-token">
            <SlimeCityArtwork
              :image-id="towerTokenArt(selectedRelic.id)"
              :fallback-image-id="crewArt"
              :alt="selectedRelic.name"
              compact
            />
            <p>{{ selectedRelic.text }}</p>
          </div>
          <template v-if="selectedRelic?.count">
            <small
              >SELECT {{ selectedRelic.count }} CARDS ·
              {{ relicCards.length }} CHOSEN</small
            >
            <div class="tower-relic-cards kr-scroll">
              <button
                v-for="id in selectionDeck.cards"
                :key="id"
                type="button"
                class="tower-relic-pick"
                :aria-pressed="relicCards.includes(id)"
                :disabled="
                  !relicCards.includes(id) &&
                  relicCards.length >= selectedRelic.count
                "
                @click="toggleRelicCard(id)"
              >
                <SlimeCityArtwork
                  :image-id="
                    slimeCardArtId(
                      id,
                      equippedRelic === 'double-exposure' ? 2 : 1,
                    )
                  "
                  :alt="cardById(id).name"
                  :fallback="cardById(id).symbol"
                  compact
                />
                <small>{{ cardById(id).name }}</small>
              </button>
            </div>
          </template>
        </div>
        <div class="tower-actions">
          <button
            type="button"
            class="tower-action secondary"
            @click="openArmory"
          >
            EDIT DECKS
          </button>
          <button
            type="button"
            class="tower-action"
            data-testid="slime-tower-begin"
            :disabled="!canBegin"
            @click="
              lab.beginTower(
                equippedRelic || undefined,
                relicCards,
                starterFaction || undefined,
                starterFaction ? undefined : towerChoice,
              )
            "
          >
            ENTER THE PIT ·
            {{ equippedRelic === 'shredders-blessing' ? 17 : 20 }} CARDS
          </button>
        </div>
      </article>
    </div>

    <div
      v-else-if="lab.towerRun.phase === 'route'"
      class="tower-content tower-route-content"
    >
      <div
        v-if="lab.towerRun.path"
        class="tower-map kr-scroll"
        aria-label="Twelve floor ascent"
      >
        <div
          v-for="(floor, index) in mapFloors"
          :key="index"
          class="tower-map-row"
          :class="{ current: index === lab.towerRun.floor }"
        >
          <small>{{ index + 1 }}</small>
          <div
            v-for="route in floor"
            :key="route.id"
            class="tower-map-node"
            :class="{
              visited: visitedRoutes.has(route.id),
              locked: index > lab.towerRun.floor,
            }"
            :title="route.title"
          >
            <SlimeCityArtwork
              :image-id="routeArt(route)"
              :fallback-image-id="slimeArtId('crews', route.foe)"
              :alt="route.title"
              fallback="✦"
              compact
            />
            <small>{{ towerNodeKind(route) }}</small>
          </div>
        </div>
      </div>
      <div class="tower-route-main">
        <p v-if="lastVisit" class="tower-eyebrow">{{ lastVisit.result }}</p>
        <div class="tower-copy">
          <span class="tower-eyebrow">THE NEXT FORK</span>
          <h3>{{ floorName }}</h3>
          <p>
            {{
              lab.towerRun.relics.length
                ? 'Brass Ward follows you upward. The crowd has noticed.'
                : 'Two stairways lead to different trouble. Pick the obstacle you want to face.'
            }}
          </p>
          <small
            >SCARS {{ lab.towerRun.scars }} · GUARD {{ lab.towerRun.guard }} ·
            SPARKS {{ lab.towerRun.sparks }}</small
          >
        </div>
        <div v-if="activeRelic" class="tower-token tower-eyebrow">
          <SlimeCityArtwork
            :image-id="towerTokenArt(activeRelic.id)"
            :fallback-image-id="crewArt"
            :alt="activeRelic.name"
            compact
          />
          <span>{{ activeRelic.name }} · {{ activeRelic.text }}</span>
        </div>
        <SlimeCityTowerSlots
          v-if="slotsOpen"
          :run="lab.towerRun"
          @done="closeSlots"
        />
        <div
          v-else-if="modifiers.length"
          class="tower-modifiers"
          aria-label="Starting run modifiers"
          data-testid="slime-tower-modifiers"
        >
          <article
            v-for="modifier in modifiers"
            :key="modifier.id"
            class="tower-modifier"
            :class="{ harmful: !modifier.good }"
          >
            <SlimeCityArtwork
              :image-id="towerTokenArt(modifier.id)"
              :fallback-image-id="crewArt"
              :alt="modifier.name"
              compact
            />
            <div>
              <strong>{{ modifier.name }}</strong>
              <small>{{ modifier.text }}</small>
            </div>
          </article>
        </div>
        <KrChoiceHand
          v-if="!slotsOpen"
          :choices="routeChoices"
          :deal-key="String(lab.towerRun.seed) + ':' + lab.towerRun.floor"
          question="CHOOSE YOUR NEXT FLOOR"
          testid-prefix="slime-tower-route"
          @play="chooseRoute"
        >
          <template #art="{ choice }">
            <SlimeCityArtwork
              :image-id="routeChoiceArt(choice.id)"
              :fallback-image-id="slimeArtId('crews', routeFoe(choice.id))"
              :alt="choice.label"
              :fallback="crewSymbol(routeFoe(choice.id))"
              compact
            />
          </template>
        </KrChoiceHand>
      </div>
    </div>

    <div v-else-if="lab.towerRun.phase === 'encounter'" class="tower-content">
      <div class="tower-copy">
        <span class="tower-eyebrow"
          >{{ lab.towerRun.chosen?.kind }} ·
          {{ lab.towerRun.currency ?? 0 }} SCRAP</span
        >
        <h3>{{ lab.towerRun.chosen?.title }}</h3>
        <p>{{ lab.towerRun.chosen?.scene }}</p>
      </div>
      <KrChoiceHand
        :choices="encounterChoices"
        :deal-key="'encounter:' + lab.towerRun.seed + ':' + lab.towerRun.floor"
        question="CHOOSE AN ACTION"
        testid-prefix="slime-tower-encounter"
        @play="chooseEncounter"
      >
        <template #art="{ choice }">
          <SlimeCityClashCardFace
            v-if="encounterCard(choice.id)"
            :card-id="encounterCard(choice.id)!"
            :level="lab.towerRun.chosen?.kind === 'upgrade' ? 2 : 1"
            :preview="lab.towerRun.chosen?.kind === 'upgrade'"
          />
          <SlimeCityArtwork
            v-else
            :image-id="routeArt(lab.towerRun!.chosen!)"
            :fallback-image-id="slimeArtId('crews', lab.activeTeam)"
            :alt="choice.label"
            fallback="✦"
            compact
          />
        </template>
      </KrChoiceHand>
    </div>

    <div v-else-if="lab.towerRun.phase === 'draft'" class="tower-content">
      <div class="tower-copy">
        <span class="tower-eyebrow">VICTORY · SCAVENGE THE ARENA</span>
        <h3>TAKE ONE CARD OR WALK AWAY</h3>
        <small>Cards join this ascent only. Scrap pays at Tower shops.</small>
      </div>
      <KrChoiceHand
        v-if="draftChoices.length"
        :choices="draftChoices"
        :deal-key="'draft:' + lab.towerRun.seed + ':' + lab.towerRun.floor"
        question="CHOOSE YOUR SPOILS"
        testid-prefix="slime-tower-draft"
        @play="chooseDraft"
      >
        <template #art="{ choice }">
          <SlimeCityClashCardFace :card-id="choice.id" />
        </template>
      </KrChoiceHand>
      <button
        type="button"
        class="tower-action secondary"
        data-testid="slime-tower-draft-skip"
        @click="lab.takeTowerDraft(null)"
      >
        SKIP CARD
      </button>
    </div>

    <div v-else-if="lab.towerRun.phase === 'battle'" class="tower-content">
      <article class="tower-card">
        <span class="tower-eyebrow">FIGHT IN PROGRESS</span>
        <h3>{{ lab.towerRun.chosen?.title }}</h3>
        <p>{{ lab.towerRun.chosen?.scene }}</p>
        <button
          type="button"
          class="tower-action"
          data-testid="slime-tower-resume"
          @click="lab.resumeTowerBout()"
        >
          RETURN TO BATTLE
        </button>
      </article>
    </div>

    <div v-else class="tower-content">
      <div class="tower-copy">
        <span class="tower-eyebrow">{{
          lab.towerRun.phase === 'complete'
            ? 'THE GRAND PIT IS YOURS'
            : 'THE PIT CLAIMS THIS RUN'
        }}</span>
        <h3>{{ lab.towerRun.floor }} FLOORS CLEARED</h3>
        <div v-if="earnedRelic" class="tower-token tower-eyebrow">
          <SlimeCityArtwork
            :image-id="towerTokenArt(earnedRelic.id)"
            :fallback-image-id="crewArt"
            :alt="earnedRelic.name"
            compact
          />
          <span>
            VICTORY RELIC UNLOCKED · {{ earnedRelic.name }} ·
            {{ earnedRelic.text }}
          </span>
        </div>
        <p>
          {{
            lab.towerRewards
              ? 'The tower keeps your story in its walls. Take one card for a future ascent.'
              : 'No victories, no spoils. The pit gives nothing away.'
          }}
        </p>
        <p class="tower-meat" data-testid="slime-tower-climb-meat">
          {{ climbMeatLine }}
        </p>
        <div
          v-if="victoryClaim"
          class="tower-victory-card"
          data-testid="slime-tower-victory-card"
        >
          <SlimeCityClashCardFace
            v-if="victoryClaim.card"
            :card-id="victoryClaim.card"
          />
          <p>
            {{
              victoryClaim.status === 'claiming'
                ? 'The Tower is checking your climb…'
                : victoryClaim.message
            }}
          </p>
        </div>
        <small
          >{{ lab.towerRun.sparks }} CINDERS EARNED ·
          {{ lab.towerRun.relics.join(', ') || 'NO RELICS' }}</small
        >
      </div>
      <button
        v-if="!lab.towerRewards"
        type="button"
        class="tower-action"
        data-testid="slime-tower-retry"
        @click="lab.leaveTowerWithoutSpoils()"
      >
        TRY ANOTHER ASCENT
      </button>
      <KrChoiceHand
        v-else
        :choices="spoilChoices"
        :deal-key="'spoils:' + lab.towerRun.seed + ':' + lab.towerRun.floor"
        question="CHOOSE ONE PERMANENT TOWER CARD"
        testid-prefix="slime-tower-spoils"
        @play="chooseSpoil"
      >
        <template #art="{ choice }">
          <SlimeCityClashCardFace :card-id="choice.id" />
        </template>
      </KrChoiceHand>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import {
  TOWER_FLOORS,
  TOWER_VICTORY_RELICS,
  towerModifiers,
  towerMap,
  towerNodeKind,
  towerEncounterChoices,
  type TowerRoute,
  towerStartingDeck,
  towerRelicSelectionValid,
  type TowerRelicId,
} from '~/utils/slimeCity/allianceTower'
import { rarityOf } from '~/utils/slimeCity/progression'
import { towerEncounterArtId } from '~/utils/slimeCity/towerEncounters'
import { TOWER_MAP_ART, towerTokenArt } from '~/utils/slimeCity/towerArt'
import { slimeArtId, slimeCardArtId } from '~/utils/slimeCity/artManifest'
import { cardById, type TeamId } from '~/utils/slimeCity/prototypes'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'

const lab = useSlimeCityStore()
const crewArt = computed(() =>
  slimeArtId('crews', lab.towerRun?.deck.general ?? lab.activeTeam),
)
/** One deck list (t-104): saved decks by id, or 'starter:<crew>'. */
const savedDecks = computed(() =>
  lab.library.filter((deck) => !!lab.towerDeckById(deck.id)),
)
const towerChoice = ref(
  lab.libraryId && lab.towerDeckById(lab.libraryId)
    ? lab.libraryId
    : 'starter:' + lab.activeTeam,
)
const starterFaction = computed<TeamId | ''>(() =>
  towerChoice.value.startsWith('starter:')
    ? (towerChoice.value.slice('starter:'.length) as TeamId)
    : '',
)
const equippedRelic = ref<TowerRelicId | ''>('')
const relicCards = ref<string[]>([])
const unlockedRelics = computed(() =>
  TOWER_VICTORY_RELICS.filter((relic) =>
    lab.towerMeta.victoryRelics?.includes(relic.id),
  ),
)
const selectedRelic = computed(() =>
  unlockedRelics.value.find((relic) => relic.id === equippedRelic.value),
)
const activeRelic = computed(() =>
  TOWER_VICTORY_RELICS.find(
    (relic) => relic.id === lab.towerRun?.equippedRelic,
  ),
)
const earnedRelic = computed(() =>
  TOWER_VICTORY_RELICS.find(
    (relic) => relic.id === lab.towerRun?.victoryRelicAwarded,
  ),
)
const selectionDeck = computed(() =>
  towerStartingDeck(
    (!starterFaction.value && lab.towerDeckById(towerChoice.value)) ||
      lab.playAlliance,
    lab.towerMeta,
    starterFaction.value || undefined,
  ),
)
const canBegin = computed(() =>
  towerRelicSelectionValid(
    selectionDeck.value,
    lab.towerMeta,
    equippedRelic.value || undefined,
    relicCards.value,
  ),
)
function toggleRelicCard(id: string) {
  if (relicCards.value.includes(id))
    relicCards.value = relicCards.value.filter((card) => card !== id)
  else if (relicCards.value.length < (selectedRelic.value?.count ?? 0))
    relicCards.value = [...relicCards.value, id]
}
const modifiers = computed(() =>
  lab.towerRun ? towerModifiers(lab.towerRun) : [],
)
/**
 * The slot reels spin once per climb, before the first fork. Only the reveal
 * is remembered on this device; the modifiers themselves are already saved.
 */
/** t-106: the full-climb card, once the server verifies the climb. */
const victoryClaim = computed(() =>
  lab.towerRun?.phase === 'complete' &&
  lab.towerVictoryClaim?.seed === lab.towerRun.seed
    ? lab.towerVictoryClaim
    : null,
)
/** Every floor fight is a server bout, so even a failed climb pays Meat. */
const climbMeatLine = computed(() => {
  const climb = lab.towerClimbMeat
  const paid = climb && climb.seed === lab.towerRun?.seed ? climb.meat : 0
  if (lab.progressBusy) return 'Settling this climb’s Meat…'
  if (paid)
    return paid + ' MEAT EARNED THIS CLIMB · win or lose, every floor pays'
  return lab.boutUnrewarded || 'Sign in to earn Meat for every floor you fight.'
})
const SLOTS_SEEN_KEY = 'kr-slime-city-tower-slots-seen'
const slotsSeen = ref<number | null>(null)
try {
  const seen = Number(globalThis.localStorage?.getItem(SLOTS_SEEN_KEY))
  slotsSeen.value = Number.isSafeInteger(seen) ? seen : null
} catch {
  slotsSeen.value = null
}
const slotsOpen = computed(
  () =>
    !!lab.towerRun &&
    lab.towerRun.version === 4 &&
    lab.towerRun.phase === 'route' &&
    lab.towerRun.floor === 0 &&
    slotsSeen.value !== lab.towerRun.seed,
)
function closeSlots() {
  slotsSeen.value = lab.towerRun?.seed ?? null
  try {
    globalThis.localStorage?.setItem(SLOTS_SEEN_KEY, String(slotsSeen.value))
  } catch {
    // Private windows keep the reveal for this visit only.
  }
}
const floorName = computed(
  () =>
    ['THE UNDERCITY', 'THE FOUNDRY', 'THE SPIRE'][
      Math.min(2, Math.floor((lab.towerRun?.floor ?? 0) / 4))
    ],
)
const routeChoices = computed<KrHandChoice[]>(() =>
  (lab.towerOptions ?? []).map((route) => ({
    id: route.id,
    label: route.title,
    badge: (route.kind ?? route.hazard).toUpperCase(),
    chip: route.reward,
    details: [route.scene],
  })),
)
const draftChoices = computed<KrHandChoice[]>(() =>
  lab.towerDraft.map((card) => ({
    id: card.id,
    label: card.name,
    chip: rarityOf(card).toUpperCase(),
    details: [card.text],
  })),
)
const mapFloors = computed(() => (lab.towerRun ? towerMap(lab.towerRun) : []))
const visitedRoutes = computed(
  () => new Set(lab.towerRun?.path?.map((visit) => visit.route) ?? []),
)
const lastVisit = computed(() => lab.towerRun?.path?.at(-1))
const encounterOptions = computed(() =>
  lab.towerRun ? towerEncounterChoices(lab.towerRun) : [],
)
const encounterChoices = computed<KrHandChoice[]>(() =>
  encounterOptions.value.map((choice) => ({
    id: choice.id,
    label: choice.label,
    chip: choice.chip,
    disabled: choice.disabled,
    hint: choice.disabled ? 'Unavailable' : undefined,
  })),
)
function encounterCard(id: string) {
  return encounterOptions.value.find((choice) => choice.id === id)?.cardId
}
function chooseEncounter(choice: KrHandChoice) {
  lab.takeTowerEncounter(choice.id)
}
function routeArt(route: TowerRoute) {
  const districts = {
    merchant: 'redline',
    destroyer: 'foundry',
    clinic: 'chimera',
    modifier: 'needles',
    narrative: 'redline',
    gift: 'crown',
    upgrade: 'foundry',
  } as const
  const kind = towerNodeKind(route)
  return (
    towerEncounterArtId(route.encounterKey) ??
    (kind === 'battle' || kind === 'boss'
      ? slimeArtId('crews', route.foe)
      : slimeArtId('districts', districts[kind]))
  )
}
function routeChoiceArt(id: string) {
  const route = lab.towerOptions?.find((entry) => entry.id === id)
  return route ? routeArt(route) : null
}
function chooseDraft(choice: KrHandChoice) {
  lab.takeTowerDraft(choice.id)
}
const spoilChoices = computed<KrHandChoice[]>(() =>
  (lab.towerRewards ?? []).map((card) => ({
    id: card.id,
    label: card.name,
    chip: rarityOf(card).toUpperCase(),
    badge: 'TOWER LEGACY',
    details: [card.text],
  })),
)
function routeFoe(id: string): TeamId {
  return (
    lab.towerOptions?.find((route) => route.id === id)?.foe ?? lab.activeTeam
  )
}
function crewSymbol(id: TeamId): string {
  return lab.teams.find((team) => team.id === id)?.insignia ?? '✦'
}
function chooseRoute(choice: KrHandChoice) {
  lab.chooseTowerFloor(choice.id)
}
function chooseSpoil(choice: KrHandChoice) {
  lab.takeTowerSpoil(choice.id)
}
function openArmory() {
  lab.showCards()
}
</script>

<style scoped>
.tower-stage {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  background: #0c111d;
  color: #f5f4e8;
}
.tower-poster {
  position: absolute;
  inset: 0;
  z-index: -2;
  opacity: 0.8;
}
.tower-shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    linear-gradient(90deg, #080d18e8, #080d1888 55%, #050910aa),
    linear-gradient(0deg, #070911ed, transparent 75%);
}
.tower-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: clamp(0.7rem, 2cqw, 1.25rem);
}
.tower-banner h2 {
  font-weight: 950;
  font-size: clamp(1.5rem, 4cqw, 3rem);
  letter-spacing: 0.07em;
  line-height: 1;
}
.tower-banner small,
.tower-victory-card {
  display: grid;
  grid-template-columns: minmax(0, 7rem) minmax(0, 1fr);
  gap: 0.6rem;
  align-items: center;
  margin: 0.4rem 0;
  padding: 0.5rem;
  border: 2px solid #ffd34d;
  border-radius: 0.6rem;
  background: #1f1a08;
  color: #ffe9a8;
}
.tower-meat {
  margin: 0.3rem 0;
  color: #ffd34d;
  font-weight: 800;
}
.tower-eyebrow {
  color: #ceff72;
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  font-weight: 800;
}
.tower-banner p {
  color: #efdfd1;
  font-size: 0.8rem;
  margin-top: 0.35rem;
}
.tower-map-emblem {
  width: clamp(3rem, 9cqw, 6rem);
  aspect-ratio: 1;
  height: auto;
  border-radius: 0.5rem;
  margin-left: auto;
  flex-shrink: 0;
}
.tower-token {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.tower-token > :first-child {
  flex: 0 0 3rem;
  height: 3rem;
  border-radius: 0.4rem;
}
.tower-legacy {
  text-align: right;
  white-space: nowrap;
}
.tower-legacy strong {
  display: block;
  font-size: 1.5rem;
}
.tower-legacy small {
  display: block;
}
.tower-content {
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: end;
  padding: clamp(0.7rem, 2cqw, 1.3rem);
  gap: 0.75rem;
}
.tower-route-content {
  display: grid;
  grid-template-columns: minmax(110px, 22%) minmax(0, 1fr);
  align-items: stretch;
}
.tower-route-main {
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: end;
  gap: 0.6rem;
}
.tower-map {
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column-reverse;
  gap: 0.25rem;
  padding: 0.35rem;
  background: #081019db;
  border-radius: 0.8rem;
}
.tower-map-row {
  display: grid;
  grid-template-columns: 1.1rem 1fr 1fr;
  align-items: center;
  gap: 0.2rem;
  flex-shrink: 0;
}
.tower-map-node {
  position: relative;
  height: 2.4rem;
  border: 1px solid #65736a;
  border-radius: 0.35rem;
  overflow: hidden;
}
.tower-map-node small {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: #081019df;
  font-size: 0.55rem;
  text-align: center;
}
.tower-map-node.locked {
  opacity: 0.45;
}
.tower-map-node.visited {
  border-color: #bdfc7a;
}
.tower-map-row.current {
  outline: 2px solid #ceff72;
}
@media (max-width: 600px) {
  .tower-route-content {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 4rem) minmax(0, 1fr);
  }
  .tower-map {
    flex-direction: row;
    overflow-x: auto;
  }
  .tower-map-row {
    width: 6rem;
  }
}
.tower-copy,
.tower-card {
  max-width: 44rem;
  border: 1px solid #8aa88370;
  background: #081019db;
  border-radius: 1rem;
  padding: clamp(0.9rem, 2cqw, 1.3rem);
  backdrop-filter: blur(12px);
}
.tower-card {
  margin: auto 0 0;
}
.tower-copy h3,
.tower-card h3 {
  font-size: clamp(1.3rem, 2.7cqw, 2rem);
  font-weight: 850;
}
.tower-copy p,
.tower-card p {
  font-size: clamp(0.88rem, 1.5cqw, 1rem);
  line-height: 1.45;
}
.tower-copy small,
.tower-hint {
  color: #d0e7c1;
  font-size: 0.76rem;
}
.tower-modifiers {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
}
.tower-modifier {
  display: grid;
  grid-template-columns: minmax(0, 2.5rem) minmax(0, 1fr);
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  padding: 0.5rem;
  border: 1px solid #bdfc7a;
  background: #10201e;
  border-radius: 0.5rem;
  font-size: 0.8rem;
}
.tower-modifier > :first-child {
  aspect-ratio: 1;
  height: auto;
  border-radius: 0.3rem;
}
.tower-modifier strong,
.tower-modifier small {
  display: block;
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .tower-modifier {
    grid-template-columns: minmax(0, 1fr);
  }
  .tower-modifier > :first-child {
    width: 2rem;
  }
  .tower-map-emblem {
    width: 2.5rem;
  }
}
.tower-modifier.harmful {
  border-color: #ff429d;
  background: #371529;
}
.tower-relic-setup {
  display: grid;
  gap: 0.4rem;
  margin-top: 0.6rem;
  font-size: 0.8rem;
}
.tower-relic-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
  max-height: min(24vh, 10rem);
  overflow: auto;
  gap: 0.3rem;
}
.tower-relic-pick {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
  border: 2px solid transparent;
  border-radius: 0.5rem;
  overflow: hidden;
  background: #142327;
}
.tower-relic-pick > :first-child {
  aspect-ratio: 4 / 3;
}
.tower-relic-pick[aria-pressed='true'] {
  border-color: #bdfc7a;
}
.tower-action:disabled,
.tower-relic-pick:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.tower-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1rem;
}
.tower-action {
  border: 1px solid #bdfc7a;
  border-radius: 0.7rem;
  background: #bdfc7a;
  color: #11200f;
  font-weight: 900;
  padding: 0.8rem 1rem;
  cursor: pointer;
}
.tower-action.secondary {
  background: #1b2a29;
  color: #e5f5d8;
}
.tower-action:focus-visible {
  outline: 3px solid white;
  outline-offset: 2px;
}
@media (max-width: 600px) {
  .tower-banner {
    align-items: start;
  }
  .tower-banner h2 {
    font-size: 1.55rem;
  }
  .tower-legacy strong {
    font-size: 1.1rem;
  }
  .tower-content {
    padding: 0.55rem;
  }
  .tower-copy,
  .tower-card {
    padding: 0.7rem;
  }
}
</style>
