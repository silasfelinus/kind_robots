<template>
  <section class="space-daily" data-testid="space-couch-daily-console">
    <div class="daily-stage-art" aria-hidden="true">
      <img :src="backdrop" alt="" />
    </div>
    <header class="daily-opening">
      <img
        :src="backdrop"
        alt="The red couch sails inside its protective bubble"
      />
      <div class="daily-opening-content">
        <span class="daily-eyebrow"
          >SPACE COUCH PRESENTS · EPISODE {{ run.chapter }} · SHIP DAY
          {{ run.day ?? run.chapter }}</span
        >
        <h2>
          {{
            majorDone && !showQuestBoard
              ? 'The Plot Thickens'
              : 'Assign the Cast'
          }}
        </h2>
        <p>{{ episodeIncitingEvent(run) }}</p>
      </div>
      <span class="daily-on-air">● ON AIR</span>
    </header>
    <SpaceCouchCloneLab
      :run="run"
      @advance="emit('cloneAdvance', $event)"
      @print="emit('clonePrint', $event)"
    />

    <template v-if="!majorDone || showQuestBoard">
      <div class="daily-body">
        <aside
          class="daily-cast"
          data-testid="space-couch-redshirt-dorm"
          aria-label="Personnel cards"
        >
          <div class="daily-section-head">
            <strong>THE CAST</strong>
            <span
              >{{ (run.redshirtRoster ?? []).length }} ACTIVE ·
              {{ recruitedOriginals(run) }}/{{
                REDSHIRT_QUARTERS.recruitmentLimit
              }}
              RECRUITED</span
            >
          </div>
          <p class="daily-instruction">
            Pick a personnel card, then put it on a quest. Each card takes one
            round. Redshirt skills unlock one assignment at a time, even across
            voyages.
          </p>
          <div
            class="daily-cast-stack"
            role="group"
            aria-label="Available personnel cards"
          >
            <button
              v-for="actor in actors"
              :key="actor.id"
              type="button"
              class="daily-actor"
              :class="{
                selected: selectedLead === actor.id,
                busy: busyLeads.includes(actor.id),
              }"
              :disabled="busyLeads.includes(actor.id)"
              :aria-pressed="selectedLead === actor.id"
              data-testid="space-couch-expedition-lead"
              @click="selectedLead = actor.id"
            >
              <span class="daily-actor-face">
                <img
                  v-if="actor.image && !brokenArtwork.includes(actor.image)"
                  :src="actor.image"
                  alt=""
                  @error="onEpisodeArtworkError"
                />
                <span v-else>{{ actor.initial }}</span>
              </span>
              <span class="daily-actor-text">
                <b>{{ actor.name }}</b>
                <small>{{ actor.subtitle }}</small>
              </span>
              <b class="daily-actor-stats">{{
                actor.revealed ? actor.rank : '??'
              }}</b>
            </button>
          </div>
          <button
            type="button"
            class="daily-hire"
            data-testid="space-couch-hire"
            :disabled="
              (run.redshirtRoster ?? []).length >= REDSHIRT_QUARTERS.bunks ||
              recruitedOriginals(run) >= REDSHIRT_QUARTERS.recruitmentLimit ||
              (run.supplies < 1 && (run.redshirtRoster ?? []).length > 0)
            "
            @click="emit('hire')"
          >
            + RECRUIT ·
            {{
              (run.redshirtRoster ?? []).length ? '1 SUPPLY' : 'FREE EMERGENCY'
            }}
          </button>
          <SpaceCouchCastIntro
            v-if="cameoFor"
            :key="cameoFor"
            cameo
            :name="REDSHIRT_BY_ID[cameoFor]?.name ?? 'Redshirt'"
            :still="redshirtPortrait(cameoFor)"
            :credit="redshirtCredit(cameoFor)"
            :reduced-motion="store.preferences.reducedMotion"
            @done="cameoFor = null"
          />
        </aside>

        <section
          class="daily-quest-zone"
          data-testid="space-couch-encounter-board"
          aria-label="Quest assignment board"
        >
          <div class="daily-section-head">
            <strong>QUESTS ON THE BOARD</strong>
            <span
              >{{ completeCount }}/{{ encounters.length }} RESOLVED ·
              {{ majorCount }} MAIN</span
            >
          </div>
          <div
            v-if="scoutedEncounter"
            class="daily-scout"
            data-testid="space-couch-scout-console"
            aria-label="Compare the cast for this mission"
          >
            <header class="daily-scout-head">
              <button
                type="button"
                data-testid="space-couch-scout-back"
                @click="scoutingQuestId = null"
              >
                ← QUEST BOARD
              </button>
              <span
                >CASTING OFFICE //
                {{ scoutedEncounter.skill.toUpperCase() }}</span
              >
              <h3>{{ scoutedEncounter.title }}</h3>
              <p>{{ scoutedEncounter.setup }}</p>
            </header>
            <div class="daily-scout-roster">
              <button
                v-for="actor in actors"
                :key="actor.id"
                type="button"
                class="daily-scout-actor"
                :class="{
                  'daily-scout-assigned':
                    assignments[scoutedEncounter.id] === actor.id,
                }"
                :disabled="busyLeads.includes(actor.id)"
                :aria-label="
                  'Place ' + actor.name + ' on ' + scoutedEncounter.title
                "
                data-testid="space-couch-scout-actor"
                @click="chooseScoutActor(scoutedEncounter.id, actor.id)"
              >
                <span class="daily-actor-face">
                  <img
                    v-if="actor.image && !brokenArtwork.includes(actor.image)"
                    :src="actor.image"
                    alt=""
                    @error="onEpisodeArtworkError"
                  />
                  <span v-else>{{ actor.initial }}</span>
                </span>
                <span class="daily-scout-actor-name">
                  <strong>{{ actor.name }}</strong>
                  <small>{{
                    actorAssignment(actor.id) || actor.subtitle
                  }}</small>
                </span>
                <b>{{
                  scoutOdds(actor.id) === null
                    ? 'CLASSIFIED'
                    : scoutOdds(actor.id) + '%'
                }}</b>
              </button>
            </div>
            <p class="daily-scout-help">
              Known forecasts are shown. Untried redshirt skills stay
              classified; field experience may reveal them. Moving a character
              between cards swaps their existing assignment instead of
              abandoning it. Every redshirt also faces a separate fatality roll:
              1-in-5 without relevant expertise, 1-in-10 when their matching
              skill is at least 4. Even a successful mission can cost a life.
            </p>
          </div>
          <div v-else class="daily-quest-grid">
            <div
              v-for="enc in encounters"
              :key="enc.id"
              class="daily-quest-tile"
            >
              <button
                type="button"
                class="daily-quest"
                :class="{
                  'daily-major': enc.priority === 'major',
                  'daily-resolved': completed(enc.id),
                  'daily-planned': !!assignments[enc.id],
                }"
                :disabled="completed(enc.id) || !selectedLead"
                :aria-label="
                  'Assign ' +
                  (selectedLead ? actorName(selectedLead) : 'personnel') +
                  ' to ' +
                  enc.title
                "
                data-testid="space-couch-encounter"
                @click="assign(enc.id)"
              >
                <span class="daily-quest-top">
                  <span>{{
                    enc.priority === 'major' ? '★ FEATURE QUEST' : '✦ SIDE PLOT'
                  }}</span>
                  <b>1 ROUND</b>
                </span>
                <strong>{{ enc.title }}</strong>
                <p>{{ enc.setup }}</p>
                <span class="daily-skill"
                  >REQUIRES {{ enc.skill.toUpperCase() }}</span
                >
                <span
                  class="daily-slot"
                  :class="{ 'daily-slot-filled': !!assignments[enc.id] }"
                >
                  <img
                    v-if="
                      !completed(enc.id) &&
                      assignments[enc.id] &&
                      actorImage(assignments[enc.id]!)
                    "
                    class="daily-slot-face"
                    :src="actorImage(assignments[enc.id]!)!"
                    alt=""
                    @error="onEpisodeArtworkError"
                  />
                  <template v-if="completed(enc.id)">
                    <b>{{ completionResult(enc.id) }}</b>
                    <small>{{
                      (
                        run.expeditionVisit?.results.find(
                          (r) => r.encounterId === enc.id,
                        )?.outcome ?? ''
                      ).slice(0, 125)
                    }}</small>
                  </template>
                  <template v-else>
                    <b>{{
                      assignments[enc.id]
                        ? actorName(assignments[enc.id]!)
                        : '+ PLACE CARD HERE'
                    }}</b>
                    <small>
                      {{
                        assignments[enc.id]
                          ? questOdds(
                              run,
                              enc,
                              assignments[enc.id]!,
                              knowledge,
                            ) === null
                            ? 'SUCCESS ODDS CLASSIFIED · FIELD TEST REQUIRED'
                            : 'FORECAST ' +
                              questOdds(
                                run,
                                enc,
                                assignments[enc.id]!,
                                knowledge,
                              ) +
                              '%'
                          : 'Tap with a personnel card selected'
                      }}
                    </small>
                  </template>
                </span>
              </button>
              <div v-if="!completed(enc.id)" class="daily-quest-tools">
                <button
                  type="button"
                  data-testid="space-couch-compare-cast"
                  @click="scoutingQuestId = enc.id"
                >
                  ◈ COMPARE CAST
                </button>
                <button
                  v-if="assignments[enc.id]"
                  type="button"
                  data-testid="space-couch-clear-cast"
                  @click="clearPlan(enc.id)"
                >
                  ✕ REMOVE
                </button>
              </div>
            </div>
          </div>
          <footer class="daily-action-row">
            <span
              >{{
                pendingMain === 0
                  ? 'Main assignments ready'
                  : pendingMain + ' main quests need a card'
              }}
              · Side quests optional</span
            >
            <button
              v-if="lastPlan"
              type="button"
              class="daily-undo"
              data-testid="space-couch-undo-cast"
              @click="undoPlan"
            >
              ↶ UNDO LAST MOVE
            </button>
            <button
              v-if="majorDone"
              type="button"
              class="daily-return-to-plot"
              data-testid="space-couch-return-to-plot"
              @click="returnToDecks"
            >
              RETURN TO PLOT CARDS
            </button>
            <button
              type="button"
              data-testid="space-couch-expedition-deploy"
              :disabled="!batchReady"
              @click="dispatchAll"
            >
              SEND THE CAST <span>➜</span>
            </button>
          </footer>
        </section>
      </div>
    </template>

    <template v-else>
      <section class="daily-decks" data-testid="space-couch-daily-decks">
        <div class="daily-section-head">
          <strong>SOLAR-SYSTEM ENCOUNTERS · LOCAL & PLOT</strong>
          <span>ONE ROUND EACH · DRAW IN ORDER</span>
        </div>
        <button
          v-if="openSideCount > 0"
          type="button"
          class="daily-sidequest-reopen"
          data-testid="space-couch-return-to-side-quests"
          @click="reopenSideQuests"
        >
          ✦ {{ openSideCount }} OPTIONAL FIELD QUEST{{
            openSideCount === 1 ? '' : 'S'
          }}
          REMAIN · REOPEN REDSHIRT BOARD
        </button>
        <div
          class="daily-deck-row"
          role="group"
          aria-label="Episode encounter decks"
        >
          <button
            v-for="(deck, index) in requiredDecks"
            :key="deck"
            type="button"
            class="daily-deck"
            :class="{
              'daily-deck-turned': episodeDeckDone(run, deck),
              'daily-deck-next': nextDeck === deck,
            }"
            :disabled="
              !!flipped || episodeDeckDone(run, deck) || nextDeck !== deck
            "
            :aria-label="'Draw ' + deckName(deck) + ' encounter'"
            :data-testid="
              deck === 'casino'
                ? 'space-couch-casino-quest'
                : deck === 'serendipity'
                  ? 'space-couch-serendipity-quest'
                  : 'space-couch-deck-' + deck
            "
            @click="revealDeck(deck)"
          >
            <span class="daily-deck-number">{{
              String(index + 1).padStart(2, '0')
            }}</span>
            <span class="daily-deck-symbol">{{ deckSymbol(deck) }}</span>
            <strong>{{ deckName(deck) }}</strong>
            <small>{{
              episodeDeckDone(run, deck)
                ? '✓ RESOLVED'
                : nextDeck === deck
                  ? 'TURN THIS CARD'
                  : 'FACE DOWN'
            }}</small>
          </button>
        </div>
        <article
          v-if="flipped && nextDeck === flipped"
          class="daily-reveal"
          aria-live="polite"
        >
          <div
            class="daily-reveal-art"
            data-testid="space-couch-blue-giant-casino"
          >
            <img
              v-if="
                flipped !== 'casino' ||
                !franchiseImage ||
                brokenArtwork.includes(franchiseImage)
              "
              :src="revealPainting || backdrop"
              alt="Space Couch episode backdrop"
              @error="onEpisodeArtworkError"
            />
            <img
              v-else
              :src="franchiseImage"
              alt="A Serendipity venue built inside a casino on a living blue giant"
              @error="onEpisodeArtworkError"
            />
          </div>
          <div class="daily-reveal-content">
            <span class="daily-eyebrow"
              >{{ deckName(flipped) }} · THE DAY'S RANDOM DRAW</span
            >
            <h3>{{ episodeCard(run, flipped).title }}</h3>
            <p>{{ episodeCard(run, flipped).setup }}</p>
            <small>{{ episodeCard(run, flipped).link }}</small>
            <div
              class="daily-plot-staff"
              data-testid="space-couch-plot-assignment"
            >
              <div class="daily-section-head">
                <strong>CAST THIS ENCOUNTER · 1 ROUND</strong>
                <span
                  >{{ plotCast.length }}/{{
                    episodePlotSeats(run, flipped)
                  }}
                  SLOTS</span
                >
              </div>
              <p>
                Assign your captain or one of three officers. Some encounters
                allow a second specialist. Redshirts handle expedition quests.
              </p>
              <div
                class="daily-plot-roster"
                role="group"
                aria-label="Captain and three crew for this encounter"
              >
                <button
                  v-for="actor in commandActors"
                  :key="actor.id"
                  type="button"
                  :aria-pressed="plotCast.includes(actor.id)"
                  :class="{ selected: plotCast.includes(actor.id) }"
                  :disabled="
                    !plotCast.includes(actor.id) &&
                    plotCast.length >= episodePlotSeats(run, flipped)
                  "
                  data-testid="space-couch-plot-officer"
                  @click="togglePlotCast(actor.id)"
                >
                  <span>{{ actor.initial }}</span>
                  <b>{{ actor.name }}</b>
                  <small v-if="plotCast.includes(actor.id)">{{
                    plotCast.indexOf(actor.id) === 0 ? 'LEAD' : 'SUPPORT'
                  }}</small>
                </button>
              </div>
              <small v-if="plotCast.length">
                {{ episodePlotSkill(run, flipped).toUpperCase() }} ·
                {{ episodePlotOdds(run, flipped, plotCast) }}% forecast ·
                {{ plotCast.length === 2 ? 'TEAMWORK' : 'SOLO' }}
              </small>
              <small v-if="episodePlotConnection(run, flipped, plotCast)">
                ✦ CREW CONNECTION ·
                {{ episodePlotConnection(run, flipped, plotCast) }}
              </small>
              <small v-if="episodeDuoExperience(run, plotCast) > 0">
                ✦ FAMILIAR PARTNERS ·
                {{ episodeDuoExperience(run, plotCast) }} previous success(es)
              </small>
              <small v-else-if="!plotCast.length"
                >Choose at least one command card to unlock a decision.</small
              >
            </div>
            <div class="daily-decisions">
              <SpaceCouchChoiceHand
                :choices="decisionCards"
                :deal-key="`${flipped}:${episodeCard(run, flipped!).id}`"
                testid-prefix="space-couch-choose"
                @play="(picked) => decide(flipped!, picked.id as EpisodeChoice)"
              />
            </div>
          </div>
        </article>
        <div v-else-if="lastDraw" class="daily-recap" aria-live="polite">
          <img
            v-if="resultPainting"
            class="daily-recap-art"
            :src="resultPainting"
            :alt="'Painted outcome: ' + lastDraw.cardId"
            data-testid="space-couch-episode-result-art"
            @error="onEpisodeArtworkError"
          />
          <strong>PREVIOUSLY, ON SPACE COUCH...</strong>
          <p>{{ lastDraw.result }}</p>
          <p v-if="lastDraw.cast?.length">
            CAST: {{ lastDraw.cast.map(actorName).join(' + ') }} ·
            {{ lastDraw.successful ? 'OBJECTIVE MET' : 'COMPLICATION' }} ·
            {{ lastDraw.chance }}% forecast
          </p>
          <span
            >{{ episodeDraws(run).length }} / {{ requiredDecks.length }} DECKS
            RESOLVED</span
          >
        </div>
        <div v-else class="daily-recap">
          <strong>AND NOW, THE SECOND HALF OF TONIGHT'S PROGRAM</strong>
          <p>
            The planet, casino and Serendipity each have a separate deck. The
            recurring villain gets a guest-star credit every other episode.
          </p>
        </div>
        <footer class="daily-action-row">
          <span>{{ episodeStinger(run) }}</span>
          <button
            type="button"
            data-testid="space-couch-expedition-finish"
            :disabled="!episodeDecksDone(run)"
            @click="emit('finish')"
          >
            {{
              episodeDecksDone(run)
                ? 'CONTINUE THE VOYAGE ➜'
                : 'FINISH THE DECKS FIRST'
            }}
          </button>
        </footer>
      </section>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import SpaceCouchCloneLab from '~/components/gameOfCaptains/clone-lab.vue'
import SpaceCouchCastIntro from '~/components/gameOfCaptains/couch-cast-intro.vue'
import { redshirtCredit } from '~/utils/gameOfCaptains/castCredits'
import { useGameOfCaptainsStore } from '~/stores/gameOfCaptainsStore'
import {
  cloneGeneration,
  cloneFieldTrait,
  type CloneChoice,
} from '~/utils/gameOfCaptains/cloneSaga'
import type { VoyageRun, CrewId } from '~/utils/gameOfCaptains/rules'
import { CAPTAINS, CREW } from '~/utils/gameOfCaptains/rules'
import {
  CAPTAIN_STATS,
  CREW_PROFILES,
} from '~/utils/gameOfCaptains/crewAssignments'
import { REDSHIRT_BY_ID } from '~/utils/gameOfCaptains/redshirts'
import {
  knownRedshirtSkills,
  type RedshirtKnowledge,
} from '~/utils/gameOfCaptains/redshirtKnowledge'
import {
  currentExpedition,
  expeditionBusy,
  recruitedOriginals,
  REDSHIRT_QUARTERS,
} from '~/utils/gameOfCaptains/expedition'
import { warpArt } from '~/utils/gameOfCaptains/artManifest'
import {
  episodeArtworkCardId,
  episodeRevealArtKey,
  episodeResultArtKey,
} from '~/utils/gameOfCaptains/episodeArtwork'
import {
  planEpisodeAssignment,
  removeEpisodeAssignment,
} from '~/utils/gameOfCaptains/episodePlanner'
import {
  EPISODE_CHOICES,
  episodeChoiceStakes,
  episodeChoiceLabel,
  episodeCard,
  episodeDecks,
  episodeDeckDone,
  episodeDecksDone,
  episodeDraws,
  episodeIncitingEvent,
  episodeMajorComplete,
  episodeStinger,
  episodePlotSkill,
  episodePlotConnection,
  episodeDuoExperience,
  episodePlotSeats,
  episodePlotOdds,
  questOdds,
  type EpisodeAssignment,
  type EpisodeChoice,
  type EpisodeDeck,
  type EpisodeQuestResult,
} from '~/utils/gameOfCaptains/episodeConsole'

const props = defineProps<{
  run: VoyageRun
  backdrop: string
  franchiseImage: string | null
  artwork?: Record<string, string>
  redshirtArtwork?: Record<string, string>
  knowledge: RedshirtKnowledge
}>()
const emit = defineEmits<{
  hire: []
  dispatch: [assignments: EpisodeAssignment[]]
  draw: [deck: EpisodeDeck, choice: EpisodeChoice, cast: string[]]
  finish: []
  cloneAdvance: [choice: CloneChoice]
  clonePrint: [id: string]
}>()
const selectedLead = ref<string>('captain')
const assignments = ref<Record<string, string>>({})
const lastPlan = ref<Record<string, string> | null>(null)
const scoutingQuestId = ref<string | null>(null)
const plotCast = ref<string[]>([])
const flipped = ref<EpisodeDeck | null>(null)
const showQuestBoard = ref(false)
watch(
  () => props.run.chapter,
  () => {
    assignments.value = {}
    lastPlan.value = null
    scoutingQuestId.value = null
    plotCast.value = []
    flipped.value = null
    showQuestBoard.value = false
    selectedLead.value = 'captain'
  },
)
const encounters = computed(() => currentExpedition(props.run))
const scoutedEncounter = computed(() =>
  encounters.value.find((enc) => enc.id === scoutingQuestId.value),
)
const knowledge = computed(() => props.knowledge)
const busyLeads = computed(() => expeditionBusy(props.run))
const majorDone = computed(() => episodeMajorComplete(props.run))
const majorCount = computed(
  () => encounters.value.filter((enc) => enc.priority === 'major').length,
)
const completeCount = computed(
  () => props.run.expeditionVisit?.results.length ?? 0,
)
const openSideCount = computed(
  () =>
    encounters.value.filter(
      (enc) => enc.priority === 'minor' && !completed(enc.id),
    ).length,
)
const requiredDecks = computed(() => episodeDecks(props.run))
const nextDeck = computed(() =>
  requiredDecks.value.find((deck) => !episodeDeckDone(props.run, deck)),
)
const lastDraw = computed(() => episodeDraws(props.run).at(-1))
const brokenArtwork = ref<string[]>([])
watch(
  () => [props.artwork, props.franchiseImage, props.backdrop],
  () => {
    brokenArtwork.value = []
  },
)
function onEpisodeArtworkError(event: Event) {
  const url = (event.target as HTMLImageElement).getAttribute('src')
  if (url && !brokenArtwork.value.includes(url))
    brokenArtwork.value = [...brokenArtwork.value, url]
}
const revealPainting = computed(() => {
  if (!flipped.value) return null
  const cardId = episodeCard(props.run, flipped.value).id
  const key = episodeRevealArtKey(
    episodeArtworkCardId(props.run, flipped.value, cardId),
  )
  const url = props.artwork?.[key]
  return url && !brokenArtwork.value.includes(url) ? url : null
})
const decisionCards = computed<KrHandChoice[]>(() => {
  const deck = flipped.value
  if (!deck) return []
  const ready = plotCast.value.length > 0
  return EPISODE_CHOICES.map((choice, index) => {
    return {
      id: choice.id,
      label: episodeChoiceLabel(props.run, deck, choice.id),
      hint: ready
        ? episodeChoiceStakes(props.run, deck, choice.id)
        : 'Choose a command card first',
      details: ready ? [] : [episodeChoiceStakes(props.run, deck, choice.id)],
      disabled: !ready,
      image: index === 0 ? revealPainting.value : null,
      icon: deckSymbol(deck),
    }
  })
})
const resultPainting = computed(() => {
  if (!lastDraw.value) return null
  const draw = lastDraw.value
  const key = episodeResultArtKey({
    ...draw,
    cardId: episodeArtworkCardId(
      { seed: props.run.seed, chapter: draw.chapter },
      draw.deck,
      draw.cardId,
    ),
  })
  const url = key ? props.artwork?.[key] : null
  return url && !brokenArtwork.value.includes(url) ? url : null
})
function castPortrait(portraitKey: string): string | null {
  const candidates = [
    warpArt('portraits/v2/' + portraitKey),
    warpArt('portraits/' + portraitKey),
  ]
  return (
    candidates.find((url) => url && !brokenArtwork.value.includes(url)) ?? null
  )
}
const store = useGameOfCaptainsStore()
const cameoFor = ref<string | null>(null)
watch(
  () => [...(props.run.redshirtRoster ?? [])],
  (roster, before) => {
    if (before && roster.length === before.length + 1)
      cameoFor.value = roster[roster.length - 1] ?? null
  },
)
function redshirtPortrait(id: string): string | null {
  const key = 'redshirts/portraits/' + id
  const reviewed = props.redshirtArtwork?.[key]
  if (reviewed && !brokenArtwork.value.includes(reviewed)) return reviewed
  const shipped = warpArt(key)
  return shipped && !brokenArtwork.value.includes(shipped) ? shipped : null
}
const actors = computed(() => [
  {
    id: 'captain',
    name: CAPTAINS.find((c) => c.id === props.run.captain)?.name ?? 'Captain',
    subtitle: 'COMMAND · FULL DOSSIER',
    image: castPortrait('captain-' + props.run.captain),
    revealed: true,
    rank: String(Math.max(...Object.values(CAPTAIN_STATS[props.run.captain]))),
    initial: '★',
  },
  ...CREW.filter((crew) => props.run.crew.includes(crew.id)).map((crew) => ({
    id: crew.id,
    name: crew.name,
    subtitle: crew.role.toUpperCase() + ' · ' + crew.talent,
    image: castPortrait(crew.portraitKey),
    revealed: true,
    rank: String(
      Math.max(
        ...Object.values(CREW_PROFILES.find((p) => p.id === crew.id)!.stats),
      ),
    ),
    initial: crew.monogram,
  })),
  ...(props.run.redshirtRoster ?? []).map((id) => {
    const person = REDSHIRT_BY_ID[id]!
    const known = knownRedshirtSkills(props.run, props.knowledge, id)
    const revealed = known.length > 0
    const generation = cloneGeneration(props.run, id)
    const signature = cloneFieldTrait(props.run, id)
    return {
      id,
      name: generation ? person.name + ' · GEN ' + generation : person.name,
      subtitle:
        (generation ? 'CLONE · ' : 'REDSHIRT · ') +
        (revealed
          ? 'FIELD REPORTS · ' +
            known
              .map((skill) => skill.toUpperCase() + ' ' + person.stats[skill])
              .join(' · ')
          : 'APTITUDE SEALED') +
        (signature ? ' · ' + signature.name.toUpperCase() : ''),
      // Only liked, public ArtSlot replacements override shipped files.
      image: redshirtPortrait(id),
      revealed,
      rank: revealed ? known.length + '/6' : '??',
      initial: '✦',
    }
  }),
])
const commandActors = computed(() =>
  actors.value.filter(
    (actor) =>
      actor.id === 'captain' || props.run.crew.includes(actor.id as CrewId),
  ),
)
function togglePlotCast(id: string) {
  if (plotCast.value.includes(id)) {
    plotCast.value = plotCast.value.filter((actor) => actor !== id)
  } else if (
    flipped.value &&
    plotCast.value.length < episodePlotSeats(props.run, flipped.value)
  ) {
    plotCast.value = [...plotCast.value, id]
  }
}
function actorName(id: string): string {
  return actors.value.find((actor) => actor.id === id)?.name ?? id
}
/** A placed officer's painted portrait, so a filled slot reads as casting. */
function actorImage(id: string): string | null {
  const image = actors.value.find((actor) => actor.id === id)?.image
  return image && !brokenArtwork.value.includes(image) ? image : null
}
function completed(id: string): boolean {
  return !!props.run.expeditionVisit?.results.some(
    (record) => record.encounterId === id,
  )
}
function completionResult(id: string) {
  const item = props.run.expeditionVisit?.results.find(
    (record) => record.encounterId === id,
  ) as
    | (NonNullable<VoyageRun['expeditionVisit']>['results'][number] &
        EpisodeQuestResult)
    | undefined
  return (
    (item?.successful ? '✓ SUCCESS' : '✕ COMPLICATION') +
    ' · ' +
    actorName(item?.lead ?? '') +
    ' · ' +
    '1 ROUND'
  )
}
function actorAssignment(id: string): string | null {
  const questId = Object.keys(assignments.value).find(
    (encounterId) => assignments.value[encounterId] === id,
  )
  if (!questId) return null
  const quest = encounters.value.find((enc) => enc.id === questId)
  return quest ? 'ON BOARD: ' + quest.title : null
}
function scoutOdds(id: string): number | null {
  return scoutedEncounter.value
    ? questOdds(props.run, scoutedEncounter.value, id, knowledge.value)
    : null
}
function assign(encounterId: string, chosen = selectedLead.value) {
  if (!chosen || busyLeads.value.includes(chosen) || completed(encounterId))
    return
  lastPlan.value = { ...assignments.value }
  assignments.value = planEpisodeAssignment(
    assignments.value,
    encounterId,
    chosen,
  )
  selectedLead.value = chosen
}
function chooseScoutActor(encounterId: string, actorId: string) {
  assign(encounterId, actorId)
  scoutingQuestId.value = null
}
function clearPlan(encounterId: string) {
  if (!assignments.value[encounterId]) return
  lastPlan.value = { ...assignments.value }
  assignments.value = removeEpisodeAssignment(assignments.value, encounterId)
}
function undoPlan() {
  if (!lastPlan.value) return
  assignments.value = lastPlan.value
  lastPlan.value = null
}
const pendingMain = computed(
  () =>
    encounters.value.filter(
      (enc) =>
        enc.priority === 'major' &&
        !completed(enc.id) &&
        !assignments.value[enc.id],
    ).length,
)
const batchReady = computed(
  () =>
    pendingMain.value === 0 &&
    Object.keys(assignments.value).some((id) => !completed(id)),
)
function dispatchAll() {
  if (!batchReady.value) return
  const batch = encounters.value
    .filter((enc) => !completed(enc.id) && assignments.value[enc.id])
    .map((enc) => ({ encounterId: enc.id, lead: assignments.value[enc.id]! }))
  emit('dispatch', batch)
  assignments.value = {}
  lastPlan.value = null
  scoutingQuestId.value = null
  showQuestBoard.value = false
}
function reopenSideQuests() {
  scoutingQuestId.value = null
  showQuestBoard.value = true
  flipped.value = null
  plotCast.value = []
}
function returnToDecks() {
  showQuestBoard.value = false
  assignments.value = {}
  lastPlan.value = null
  scoutingQuestId.value = null
  flipped.value = null
}
function deckName(deck: EpisodeDeck) {
  return {
    planet: 'THE PLANET',
    casino: 'SPACE CASINO',
    serendipity: 'SERENDIPITY',
    constellation: 'YOUR STAR SIGN QUEST',
    nemesis: 'SPECIAL GUEST VILLAIN',
  }[deck]
}
function deckSymbol(deck: EpisodeDeck) {
  return {
    planet: '◉',
    casino: '♢',
    serendipity: '✦',
    constellation: '✧',
    nemesis: '☠',
  }[deck]
}
function revealDeck(deck: EpisodeDeck) {
  flipped.value = deck
  plotCast.value = []
}
function decide(deck: EpisodeDeck, choice: EpisodeChoice) {
  if (!plotCast.value.length) return
  emit('draw', deck, choice, [...plotCast.value])
  plotCast.value = []
  flipped.value = null
}
</script>

<style scoped>
.space-daily {
  position: relative;
  height: 100%;
  min-height: 0;
  width: 100%;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #f9e9d3;
  background: radial-gradient(
    ellipse at 65% 0,
    #33466c 0,
    #12182f 47%,
    #080d20 100%
  );
  font-family: system-ui, sans-serif;
}
.daily-opening {
  position: relative;
  flex: 0 0 auto;
  min-height: clamp(7rem, 19cqi, 11rem);
  max-height: 27%;
  overflow: hidden;
  border-bottom: 2px solid #dbab72;
  background: #1b2544;
}
.daily-opening > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 44%;
  opacity: 0.54;
}
.daily-opening::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    #0e1228f5 0,
    #0e1228d0 46%,
    transparent 100%
  );
  pointer-events: none;
}
.daily-opening-content {
  position: relative;
  z-index: 1;
  padding: clamp(0.7rem, 2.5cqi, 1.6rem);
  max-width: min(70%, 50rem);
}
.daily-eyebrow,
.daily-on-air,
.daily-section-head,
.daily-quest-top,
.daily-skill {
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.daily-eyebrow {
  color: #ffe0a2;
}
.daily-opening h2 {
  font:
    900 clamp(1.45rem, 4cqi, 3rem)/1 Georgia,
    serif;
  margin: 0.35rem 0 0.45rem;
  text-transform: uppercase;
  letter-spacing: -0.04em;
}
.daily-opening p {
  font-size: clamp(0.7rem, 1.25cqi, 0.94rem);
  line-height: 1.4;
  max-width: 65ch;
  margin: 0;
}
.daily-on-air {
  position: absolute;
  right: 1rem;
  top: 1rem;
  z-index: 1;
  color: #ff9a82;
  text-shadow: 0 0 18px #fa3c66;
}
.daily-body {
  display: grid;
  grid-template-columns: minmax(11rem, 25%) minmax(0, 1fr);
  gap: 0.7rem;
  flex: 1 1 auto;
  min-height: 0;
  padding: 0.75rem;
}
.daily-cast,
.daily-quest-zone,
.daily-decks {
  min-height: 0;
  border: 1px solid #7d819c;
  border-radius: 0.7rem;
  background: #101b36e8;
}
.daily-cast,
.daily-quest-zone {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.daily-cast {
  position: relative;
}
.daily-section-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.4rem;
  padding: 0.65rem 0.8rem;
  color: #ffd9aa;
  border-bottom: 1px solid #8c83a077;
  background: #2d274c;
}
.daily-section-head span {
  color: #bfd0e5;
}
.daily-instruction {
  margin: 0.55rem 0.75rem;
  color: #ccd8e6;
  font-size: 0.7rem;
  line-height: 1.4;
}
.daily-cast-stack {
  overflow-y: auto;
  min-height: 0;
  display: grid;
  align-content: start;
  gap: 0.4rem;
  padding: 0.55rem;
}
.daily-actor {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid #697b99;
  border-radius: 0.4rem;
  background: #222945;
  text-align: left;
  color: #fff4dc;
  cursor: pointer;
}
.daily-actor.selected {
  border-color: #ffc67c;
  box-shadow: inset 0 0 0 2px #ffc67c;
  background: #553a46;
}
.daily-actor.busy {
  opacity: 0.4;
  cursor: not-allowed;
}
.daily-actor-face {
  flex: 0 0 2.7rem;
  height: 2.7rem;
  display: grid;
  place-items: center;
  border-radius: 0.25rem;
  background: #a84a4a;
  font-size: 1.4rem;
  overflow: hidden;
}
.daily-actor-face img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.daily-actor-text {
  display: grid;
  gap: 0.18rem;
  flex: 1;
  min-width: 0;
}
.daily-actor-text b {
  font-size: 0.77rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.daily-actor-text small {
  font-size: 0.61rem;
  color: #b5d6e7;
}
.daily-actor-stats {
  font-size: 0.75rem;
  color: #ffe09d;
}
.daily-hire {
  margin: 0.5rem;
  flex: 0 0 auto;
  border: 1px solid #e79a84;
  border-radius: 0.4rem;
  padding: 0.5rem;
  background: #532938;
  color: #ffe4c5;
  font-size: 0.68rem;
  font-weight: 900;
}
.daily-quest-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
  padding: 0.55rem;
  overflow-y: auto;
  min-height: 0;
  flex: 1;
  align-content: start;
}
.daily-quest-tile {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
}
.daily-quest-tile > .daily-quest {
  flex: 1;
  width: 100%;
}
.daily-quest-tools {
  display: flex;
  gap: 0.35rem;
  justify-content: space-between;
  padding: 0.3rem;
  border: 1px solid #68768f;
  border-top: 0;
  border-radius: 0 0 0.45rem 0.45rem;
  background: #17243f;
}
.daily-quest-tools button,
.daily-undo {
  min-height: 2rem;
  color: #ffe2b3;
  border: 1px solid #876e64;
  border-radius: 0.3rem;
  padding: 0.28rem 0.45rem;
  font-size: clamp(0.61rem, 0.78cqi, 0.74rem);
  font-weight: 800;
}
.daily-quest-tools button:hover,
.daily-undo:hover {
  background: #44506d;
  border-color: #f6cc8e;
}
.daily-scout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.5rem;
  padding: 0.6rem;
  overflow: hidden;
}
.daily-scout-head {
  display: grid;
  gap: 0.3rem;
  min-height: 0;
  color: #f7d8ab;
}
.daily-scout-head > button {
  justify-self: start;
  border: 1px solid #aa9d9c;
  padding: 0.3rem 0.5rem;
  border-radius: 0.3rem;
  font-size: 0.68rem;
  font-weight: 900;
}
.daily-scout-head > span {
  font-size: 0.62rem;
  letter-spacing: 0.12em;
  font-weight: 900;
  color: #a4dee8;
}
.daily-scout-head h3 {
  font:
    bold clamp(0.95rem, 1.9cqi, 1.4rem)/1.08 Georgia,
    serif;
}
.daily-scout-head p,
.daily-scout-help {
  color: #d7e2ed;
  font-size: clamp(0.66rem, 0.9cqi, 0.78rem);
  line-height: 1.3;
}
.daily-scout-roster {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 0.35rem;
  min-height: 0;
  overflow-y: auto;
  padding: 0.2rem;
}
.daily-scout-actor {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  padding: 0.3rem;
  border: 1px solid #667e9a;
  border-radius: 0.45rem;
  background: #27364e;
  color: #f3e6d8;
  text-align: left;
}
.daily-scout-actor:hover:not(:disabled),
.daily-scout-actor:focus-visible {
  border-color: #fac693;
  background: #43546a;
}
.daily-scout-assigned {
  border-color: #f9d395;
  box-shadow: inset 0 0 0 1px #f9d395;
}
.daily-scout-actor:disabled {
  opacity: 0.4;
}
.daily-scout-actor .daily-actor-face {
  flex: 0 0 2.2rem;
  height: 2.2rem;
}
.daily-scout-actor-name {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 0.2rem;
}
.daily-scout-actor-name strong,
.daily-scout-actor-name small {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.daily-scout-actor-name strong {
  font-size: 0.74rem;
}
.daily-scout-actor-name small {
  font-size: 0.62rem;
  color: #abcddd;
}
.daily-scout-actor > b {
  white-space: nowrap;
  font-size: 0.67rem;
  color: #f5d6a7;
}
.daily-scout-help {
  margin: 0;
}
@container (max-width: 620px) {
  .daily-scout-roster {
    grid-template-columns: 1fr;
  }
  .daily-scout-help {
    display: none;
  }
  .daily-quest-tools button {
    font-size: 0.6rem;
  }
}
.daily-quest {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-height: 11rem;
  padding: 0.65rem;
  border: 1px solid #68768f;
  border-top: 4px solid #7592be;
  border-radius: 0.5rem;
  background: linear-gradient(153deg, #2d3559, #17233c);
  color: #f6ebdc;
  text-align: left;
  cursor: pointer;
}
.daily-quest.daily-major {
  border-top-color: #f7ac68;
}
.daily-quest.daily-planned {
  box-shadow: inset 0 0 0 1px #ffc682;
}
.daily-quest.daily-resolved {
  border-top-color: #78bd9c;
  background: #213a3c;
}
.daily-quest-top {
  display: flex;
  justify-content: space-between;
  gap: 0.4rem;
  color: #ffc794;
}
.daily-quest > strong {
  font:
    bold 1.05rem/1.2 Georgia,
    serif;
}
.daily-quest p {
  font-size: 0.72rem;
  line-height: 1.4;
  color: #d2dce8;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0;
}
.daily-skill {
  color: #a7d9ea;
  margin-top: auto;
}
.daily-slot {
  display: grid;
  gap: 0.18rem;
  padding: 0.55rem;
  border: 1px dashed #f2c07b;
  border-radius: 0.3rem;
  background: #11152690;
}
.daily-slot b {
  font-size: 0.73rem;
  color: #ffe3b2;
}
.daily-slot small {
  font-size: 0.64rem;
  line-height: 1.3;
  color: #d2dce8;
}
.daily-action-row {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 0.7rem;
  border-top: 1px solid #a6a9b37b;
  padding: 0.6rem 0.8rem;
  background: #181c32;
}
.daily-action-row span {
  font-size: 0.7rem;
  color: #c7d9e8;
  line-height: 1.4;
}
.daily-action-row button {
  flex: 0 0 auto;
  background: #ebae73;
  color: #1c1b2a;
  border-radius: 0.35rem;
  font-weight: 900;
  padding: 0.7rem 0.9rem;
  font-size: 0.7rem;
}
.daily-action-row button:disabled,
.daily-hire:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.daily-decks {
  flex: 1;
  margin: 0.75rem;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.daily-deck-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.6rem;
  padding: 0.7rem;
}
.daily-deck {
  display: grid;
  place-items: center;
  gap: 0.3rem;
  min-height: 7.5rem;
  padding: 0.5rem;
  border-radius: 0.5rem;
  border: 2px solid #997b92;
  background: repeating-linear-gradient(
    135deg,
    #2a3454 0,
    #2a3454 8px,
    #38456e 8px,
    #38456e 10px
  );
  color: #ffe1a9;
  text-align: center;
}
.daily-deck:disabled {
  opacity: 0.52;
}
.daily-deck.daily-deck-next {
  border-color: #ffc57d;
  opacity: 1;
  box-shadow: 0 0 13px #ecaa7a88;
}
.daily-deck.daily-deck-turned {
  border-color: #7fc8a8;
  background: #203c3b;
  opacity: 0.8;
}
.daily-deck-number {
  justify-self: start;
  font-size: 0.6rem;
}
.daily-deck-symbol {
  font-size: 2rem;
}
.daily-deck strong {
  font-size: 0.74rem;
}
.daily-deck small {
  font-size: 0.6rem;
}
.daily-reveal {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 35%) minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0 0.75rem 0.75rem;
}
.daily-reveal-art {
  min-height: 0;
  overflow: hidden;
  border-radius: 0.6rem;
  background: #131e34;
}
.daily-reveal-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.daily-reveal-content {
  overflow-y: auto;
  min-height: 0;
  padding: 0.5rem;
}
.daily-reveal-content h3 {
  font:
    900 clamp(1.2rem, 2.8cqi, 2rem)/1.08 Georgia,
    serif;
  margin: 0.5rem 0;
}
.daily-reveal-content p {
  font-size: 0.87rem;
  line-height: 1.5;
}
.daily-reveal-content small {
  color: #a6d6e5;
}
.daily-decisions {
  margin-top: 1rem;
}
.daily-recap-art {
  width: 100%;
  max-height: 16rem;
  object-fit: cover;
  border-radius: 0.5rem;
  margin-bottom: 0.75rem;
}
.daily-recap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1.2rem;
  display: grid;
  align-content: center;
  gap: 0.6rem;
  text-align: center;
}
.daily-recap strong {
  font:
    900 clamp(1rem, 2.2cqi, 1.55rem) Georgia,
    serif;
}
.daily-recap p {
  font-size: 0.86rem;
  line-height: 1.5;
  color: #d1e4eb;
  max-width: 75ch;
  margin: auto;
}
.daily-recap span {
  font-size: 0.7rem;
  color: #ffe1ac;
}
@container (max-width: 740px) {
  .daily-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(8rem, 28%) minmax(0, 1fr);
    padding: 0.45rem;
    gap: 0.45rem;
  }
  /* Phone and tablet: the cast is one swipeable row. Its header and the
     recruit button stay compact so each card keeps room for name and role. */
  .daily-cast-stack {
    display: flex;
    flex: 1 0 auto;
    flex-wrap: nowrap;
    align-items: stretch;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 0.35rem 0.45rem;
  }
  .daily-cast .daily-section-head {
    padding: 0.35rem 0.6rem;
  }
  .daily-hire {
    margin: 0 0.45rem 0.35rem;
    padding: 0.3rem;
  }
  .daily-actor-text {
    gap: 0.05rem;
  }
  .daily-actor-text small {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .daily-cast {
    min-height: 0;
  }
  .daily-actor {
    min-width: 8.8rem;
    max-width: 10.5rem;
    padding: 0.25rem 0.4rem;
  }
  .daily-actor-face {
    flex-basis: 2rem;
    height: 2rem;
  }
  .daily-instruction {
    display: none;
  }
  .daily-quest {
    min-height: 9rem;
  }
  .daily-opening-content {
    max-width: 86%;
  }
  .daily-deck {
    min-height: 5.5rem;
  }
  .daily-deck-symbol {
    font-size: 1.3rem;
  }
  .daily-deck strong {
    font-size: 0.59rem;
  }
  .daily-reveal {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
  .daily-reveal-art {
    max-height: 7rem;
    min-height: 5rem;
  }
}
@container (max-width: 420px) {
  .daily-opening {
    min-height: 6rem;
    max-height: 20%;
  }
  .daily-opening-content {
    padding: 0.45rem;
  }
  .daily-opening h2 {
    font-size: 1.3rem;
  }
  .daily-opening p {
    font-size: 0.64rem;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .daily-on-air {
    display: none;
  }
  .daily-section-head {
    font-size: 0.53rem;
    padding: 0.35rem 0.45rem;
  }
  .daily-quest-grid {
    gap: 0.3rem;
    padding: 0.3rem;
  }
  .daily-quest {
    padding: 0.35rem;
    min-height: 8rem;
  }
  .daily-quest > strong {
    font-size: 0.8rem;
  }
  .daily-quest p {
    font-size: 0.62rem;
    -webkit-line-clamp: 2;
  }
  .daily-quest-top,
  .daily-skill,
  .daily-slot small {
    font-size: 0.52rem;
  }
  .daily-slot {
    padding: 0.3rem;
  }
  .daily-action-row {
    padding: 0.35rem;
  }
  .daily-action-row span {
    font-size: 0.58rem;
  }
  .daily-action-row button {
    font-size: 0.62rem;
    padding: 0.5rem;
  }
  .daily-deck-row {
    gap: 0.25rem;
    padding: 0.3rem;
  }
  .daily-deck {
    padding: 0.2rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .daily-deck,
  .daily-actor {
    transition: none;
  }
}
.daily-plot-staff {
  margin: 0.7rem 0;
  padding: 0.65rem;
  border: 1px solid #c6a47699;
  border-radius: 0.65rem;
  background: #15283ddb;
}
.daily-plot-staff p {
  font-size: 0.7rem;
  line-height: 1.4;
  margin: 0.4rem 0;
}
.daily-plot-staff > small {
  display: block;
  color: #f4d5a8;
  font-weight: 800;
  margin-top: 0.4rem;
}
.daily-plot-roster {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.3rem;
}
.daily-plot-roster button {
  min-width: 0;
  border: 1px solid #8da7ba;
  border-radius: 0.5rem;
  background: #344766;
  color: #f9e5c9;
  padding: 0.45rem 0.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.58rem;
  line-height: 1.2;
}
.daily-plot-roster button.selected {
  border-color: #ffe0aa;
  background: #8e5f59;
}
.daily-plot-roster button:disabled {
  opacity: 0.38;
}
.daily-decisions button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
@container (max-width: 440px) {
  .daily-plot-roster {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.daily-sidequest-reopen,
.daily-return-to-plot {
  border: 1px solid #e5b58e;
  color: #ffe3c1;
  background: #315068;
  border-radius: 0.45rem;
  padding: 0.55rem 0.8rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  font-size: 0.65rem;
  text-align: center;
  cursor: pointer;
}
.daily-sidequest-reopen {
  margin: 0.35rem 0.7rem 0;
  text-align: left;
}
.daily-sidequest-reopen:hover,
.daily-return-to-plot:hover {
  background: #57728b;
}
/* ------------------------------------------------------------------------
   Console art pass (Silas 2026-11-22 PT: "much more art forward ... a AAA
   console game experience, not a webapp"). The episode painting fills the
   whole screen; panels are glass over it; officers are painted cards. */
.daily-stage-art {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}
.daily-stage-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 40%;
  filter: saturate(1.08);
  transform: scale(1.03);
}
.daily-stage-art::after {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 70% 18%, transparent 0, #070b1a66 55%),
    linear-gradient(180deg, #070b1a1a 0, #070b1a80 38%, #070b1ad0 100%);
}
.space-daily > :not(.daily-stage-art) {
  position: relative;
  z-index: 1;
}
.daily-opening {
  border-bottom: 0;
  background: transparent;
}
.daily-opening > img,
.daily-opening::after {
  display: none;
}
.daily-opening h2 {
  font-size: clamp(1.8rem, 5.2cqi, 3.8rem);
  text-shadow:
    0 3px 0 #0008,
    0 10px 40px #000c;
}
.daily-opening p {
  text-shadow: 0 2px 10px #000;
}
.daily-cast,
.daily-quest-zone,
.daily-decks {
  border-color: #ffffff26;
  border-radius: 1rem;
  background: #0a10247a;
  backdrop-filter: blur(14px) saturate(1.25);
  box-shadow: 0 20px 60px -20px #000c;
}
.daily-section-head {
  border-bottom-color: #ffffff1f;
  background: transparent;
}
.daily-instruction {
  display: none;
}
.daily-cast-stack {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
}
.daily-actor {
  position: relative;
  display: block;
  height: clamp(8rem, 14cqi, 11.5rem);
  padding: 0;
  overflow: hidden;
  border: 2px solid #ffffff2e;
  border-radius: 0.8rem;
  background: #10162c;
  transition:
    transform 160ms ease,
    border-color 160ms ease,
    box-shadow 160ms ease;
}
.daily-actor:hover:not(:disabled),
.daily-actor:focus-visible {
  transform: translateY(-3px);
  border-color: #ffd39a;
}
.daily-actor.selected {
  border-color: #ffc67c;
  box-shadow:
    0 0 0 2px #ffc67c,
    0 0 28px #ffb2667a;
  background: #10162c;
}
.daily-actor-face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 0;
  font:
    900 2.4rem Georgia,
    serif;
  background: linear-gradient(160deg, #a84a4a, #4a2235);
}
.daily-actor-face img {
  object-position: center 22%;
}
.daily-actor-text {
  position: absolute;
  inset: auto 0 0;
  padding: 1.6rem 0.5rem 0.45rem;
  background: linear-gradient(180deg, transparent, #070b1af0 60%);
}
.daily-actor-text b {
  font:
    700 clamp(0.78rem, 1.2cqi, 0.95rem) / 1.1 Georgia,
    serif;
}
.daily-actor-text small {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.daily-actor-stats {
  position: absolute;
  top: 0.35rem;
  right: 0.35rem;
  min-width: 1.6rem;
  padding: 0.12rem 0.35rem;
  border-radius: 999px;
  background: #070b1acc;
  text-align: center;
  font-size: 0.8rem;
}
.daily-hire {
  border-radius: 0.7rem;
  background: #53293899;
}
.daily-quest {
  border: 1px solid #ffffff24;
  border-top: 4px solid #7592be;
  border-radius: 0.9rem;
  background: linear-gradient(160deg, #2a3358d9, #121a33e6);
  box-shadow: 0 12px 30px -16px #000;
}
.daily-quest > strong {
  font-size: clamp(1.05rem, 1.7cqi, 1.3rem);
}
.daily-quest-tools {
  border: 0;
  background: transparent;
}
.daily-slot {
  position: relative;
  min-height: 3.4rem;
  overflow: hidden;
  border-radius: 0.6rem;
}
.daily-slot-filled {
  padding-left: 3.6rem;
  border-style: solid;
  border-color: #ffc67c;
  background: #2b1f2ccc;
}
.daily-slot-face {
  position: absolute;
  inset: 0 auto 0 0;
  width: 3.2rem;
  height: 100%;
  object-fit: cover;
  object-position: center 22%;
}
.daily-action-row {
  border-top-color: #ffffff1f;
  background: #070b1ab3;
}
.daily-action-row [data-testid='space-couch-expedition-deploy'] {
  padding: 0.85rem 1.3rem;
  border-radius: 0.6rem;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  background: linear-gradient(90deg, #f6c58c, #ea8f78);
  box-shadow: 0 0 26px #f0a46a66;
}
@container (max-width: 740px) {
  .daily-body {
    grid-template-rows: minmax(11rem, 35%) minmax(0, 1fr);
  }
  .daily-cast-stack {
    display: flex;
    flex: 0 0 auto;
    height: 6rem;
  }
  .daily-actor {
    flex: 0 0 4.8rem;
    min-width: 4.8rem;
    max-width: 4.8rem;
    height: 100%;
    padding: 0;
  }
  .daily-actor-face {
    flex-basis: auto;
    height: 100%;
  }
  .daily-actor-text {
    padding: 1.1rem 0.3rem 0.25rem;
  }
  .daily-actor-text b {
    font-size: 0.66rem;
  }
  .daily-actor-text small {
    display: none;
  }
  .daily-actor-stats {
    top: 0.2rem;
    right: 0.2rem;
    min-width: 1.2rem;
    font-size: 0.66rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .daily-actor {
    transition: none;
  }
  .daily-stage-art img {
    transform: none;
  }
}
</style>
