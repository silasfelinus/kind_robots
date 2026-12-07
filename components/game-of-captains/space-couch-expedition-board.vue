<template>
  <section
    class="expedition-board"
    :class="{ 'expedition-large-type': classic.preferences.largeText }"
    aria-label="Space Couch expedition"
    data-testid="space-couch-expedition"
  >
    <img class="expedition-scene" :src="scenery" alt="" />
    <div class="expedition-bar">
      <button type="button" class="btn btn-sm" @click="emit('close')">
        ← Menu
      </button>
      <strong>{{ networked ? 'ONLINE EXPEDITION' : 'EXPEDITION' }}</strong>
      <button
        v-if="networked"
        type="button"
        class="btn btn-xs"
        :disabled="online.busy"
        @click="openInbox"
      >
        Turn inbox
      </button>
      <span v-if="view">Round {{ view.board.round }} / 6</span>
    </div>
    <div
      v-if="networked && (!online.signedIn || inbox || !view)"
      class="expedition-center expedition-inbox kr-scroll"
    >
      <h2>Galactic turn inbox</h2>
      <button type="button" class="btn btn-sm" @click="leaveOnline">
        Local expeditions
      </button>
      <p v-if="!online.signedIn">Sign in to play across devices.</p>
      <template v-else>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="online.busy"
          @click="refreshOnline"
        >
          Refresh matches and friends
        </button>
        <div class="expedition-inbox-list">
          <button
            v-for="match in couchMatches"
            :key="match.id"
            type="button"
            class="btn btn-sm h-auto justify-between"
            :disabled="online.busy"
            @click="resumeOnline(match.id)"
          >
            {{ match.seats.length }} couches · {{ match.id.slice(0, 8) }}
            <span>{{ match.turn === 'invited' ? 'Lobby' : match.turn }}</span>
          </button>
        </div>
        <template v-if="remote?.status === 'lobby'">
          <p>
            {{ remote.seats.filter((seat) => seat.accepted).length }}/{{
              remote.seats.length
            }}
            seats ready
          </p>
          <button
            v-if="!remote.accepted"
            type="button"
            class="btn btn-primary"
            :disabled="online.busy"
            @click="online.lobbyAction('accept', remote.id)"
          >
            Accept invitation
          </button>
          <button
            v-if="remote.owner"
            type="button"
            class="btn btn-primary"
            :disabled="
              online.busy || !remote.seats.every((seat) => seat.accepted)
            "
            @click="startOnline"
          >
            Launch expedition
          </button>
        </template>
        <template v-else-if="remote?.status === 'resigned'">
          <p>This expedition has ended by resignation.</p>
          <button
            type="button"
            class="btn btn-sm"
            :disabled="online.busy"
            @click="online.lobbyAction('rematch', remote.id)"
          >
            Rematch
          </button>
        </template>
        <h3>New online expedition</h3>
        <label>
          Couches
          <select v-model.number="onlineCount" class="select select-sm">
            <option v-for="n in [2, 3, 4]" :key="n" :value="n">
              {{ n }}
            </option>
          </select>
        </label>
        <label v-for="n in onlineCount - 1" :key="n">
          Rival {{ n }}
          <select v-model="opponents[n - 1]" class="select select-sm">
            <option value="cpu">CPU</option>
            <option
              v-for="friend in online.friends"
              :key="friend.id"
              :value="friend.id"
              :disabled="
                opponents
                  .slice(0, onlineCount - 1)
                  .some((id, index) => index !== n - 1 && id === friend.id)
              "
            >
              {{ friend.username }}
            </option>
          </select>
        </label>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="online.busy || !!online.pending"
          @click="createOnline"
        >
          Create expedition
        </button>
      </template>
    </div>
    <div
      v-else-if="!networked && !store.loaded"
      class="expedition-center"
      role="status"
    >
      Retrieving the cushions…
    </div>
    <div
      v-else-if="!networked && (!store.hasMatch || setup)"
      class="expedition-center"
    >
      <h2>Race across the galaxy</h2>
      <div class="expedition-count" role="group" aria-label="Number of couches">
        <button
          v-for="n in [2, 3, 4]"
          :key="n"
          type="button"
          class="expedition-count-choice"
          :aria-pressed="count === n"
          @click="count = n"
        >
          <img :src="splash" alt="" />
          <strong>{{ n }} couches</strong>
        </button>
      </div>
      <div class="flex flex-wrap justify-center gap-2">
        <button type="button" class="btn btn-primary" @click="start('cpu')">
          Versus CPU
        </button>
        <button type="button" class="btn" @click="start('hotseat')">
          Pass &amp; play
        </button>
        <button type="button" class="btn" @click="openInbox">
          Online expedition
        </button>
        <button
          v-if="store.hasMatch"
          type="button"
          class="btn"
          @click="setup = false"
        >
          Resume expedition
        </button>
      </div>
      <p v-if="store.hasMatch && !store.finished">
        A new expedition replaces this device's expedition, not Classic Solo.
      </p>
    </div>
    <div v-else-if="!networked && store.handoff" class="expedition-center">
      <h2>Pass the controls</h2>
      <p>{{ seatName(store.handoff) }}, your turn.</p>
      <button type="button" class="btn btn-primary" @click="store.reveal()">
        Reveal my board
      </button>
    </div>
    <template v-else-if="view">
      <div class="expedition-table">
        <div class="expedition-rivals" aria-label="Rival couches">
          <div v-for="rival in rivals" :key="rival.id" class="expedition-rival">
            <img
              v-if="rival.captain && art(rival.captain)"
              :src="art(rival.captain)!"
              alt=""
            />
            <div>
              <b>{{ name(rival.captain) || seatName(rival.id) }}</b>
              <small>
                {{ rival.prestige }} prestige · {{ rival.crew.length }}/{{
                  rival.capacity
                }}
                seats
              </small>
            </div>
          </div>
        </div>
        <div v-if="own" class="expedition-couch">
          <div class="expedition-stats">
            <strong>{{ name(own.captain) || seatName(own.id) }}</strong>
            <span>{{ own.credits }} credits · {{ own.prestige }} prestige</span>
          </div>
          <div class="expedition-seats" aria-label="Your occupied seats">
            <div class="expedition-seat expedition-captain">
              <img
                v-if="own.captain && art(own.captain)"
                :src="art(own.captain)!"
                alt=""
              />
              <button
                v-if="
                  view.board.phase === 'encounter' &&
                  view.status === 'your-turn'
                "
                type="button"
                class="expedition-seat-select"
                :aria-label="'Send captain alone: ' + name(own.captain)"
                :aria-pressed="crew === ''"
                @click="crew = ''"
              >
                {{ name(own.captain) || 'Captain' }}
              </button>
              <small v-else>{{ name(own.captain) || 'Captain' }}</small>
            </div>
            <div v-for="n in own.capacity" :key="n" class="expedition-seat">
              <img
                v-if="own.crew[n - 1] && art(own.crew[n - 1]!.id)"
                :src="art(own.crew[n - 1]!.id)!"
                alt=""
              />
              <button
                v-if="
                  own.crew[n - 1] &&
                  view.board.phase === 'encounter' &&
                  view.status === 'your-turn'
                "
                type="button"
                class="expedition-seat-select"
                :disabled="own.crew[n - 1]!.fatigue >= 2"
                :aria-label="'Send ' + name(own.crew[n - 1]!.id)"
                :aria-pressed="crew === own.crew[n - 1]!.id"
                @click="crew = own.crew[n - 1]!.id"
              >
                {{ name(own.crew[n - 1]!.id) }}
                · {{ own.crew[n - 1]!.fatigue }}/2 fatigue
              </button>
              <small v-else-if="own.crew[n - 1]">
                {{ name(own.crew[n - 1]!.id) }}
                · {{ own.crew[n - 1]!.fatigue }}/2 fatigue
              </small>
              <small v-else>Empty seat</small>
            </div>
          </div>
          <div class="expedition-modules">
            <span v-for="id in own.modules" :key="id">
              <img
                v-if="art(id)"
                :src="art(id)!"
                alt=""
                class="h-10 w-10 rounded object-cover"
              />
              {{ name(id) }}
            </span>
            <small>{{ own.modules.length }}/2 attachments</small>
          </div>
          <p v-if="!finished && view.board.alienClue" class="expedition-clue">
            Secret alien clue: {{ view.board.alienClue }}
          </p>
          <p v-if="own.revealedAlien" class="expedition-clue">
            Alien discovered: {{ name(own.revealedAlien) }}
          </p>
          <p v-if="view.board.last" class="expedition-clue" role="status">
            {{ seatName(view.board.last.actor) }}: {{ view.board.last.action }}
            {{ name(view.board.last.card) }}
            <template v-if="view.board.last.success !== undefined">
              · {{ view.board.last.success ? 'Success' : 'Failed' }}
            </template>
          </p>
        </div>
      </div>
      <div v-if="finished" class="expedition-results">
        <h2>Expedition complete</h2>
        <p v-for="score in view.result?.scores" :key="score.id">
          {{ seatName(score.id) }} · {{ score.prestige }} prestige ·
          {{ score.discoveries }} discoveries
          {{ view.result?.winners.includes(score.id) ? ' · Winner' : '' }}
        </p>
        <button
          v-if="networked && remote"
          type="button"
          class="btn btn-primary"
          :disabled="online.busy"
          @click="online.lobbyAction('rematch', remote.id)"
        >
          Rematch
        </button>
        <button
          v-else
          type="button"
          class="btn btn-primary"
          @click="setup = true"
        >
          New expedition
        </button>
      </div>
      <div v-else class="expedition-actions">
        <div class="expedition-bar">
          <strong>{{ phaseLabel }}</strong>
          <template v-if="view.board.phase === 'encounter'">
            <span class="expedition-crew-label">
              {{ crew ? name(crew) : 'Captain alone' }}
            </span>
            <div role="group" aria-label="Casino approach">
              <button
                type="button"
                class="btn btn-xs"
                :class="{ 'btn-primary': casinoMode === 'safe' }"
                :aria-pressed="casinoMode === 'safe'"
                @click="casinoMode = 'safe'"
              >
                Safe
              </button>
              <button
                type="button"
                class="btn btn-xs"
                :class="{ 'btn-primary': casinoMode === 'wager' }"
                :aria-pressed="casinoMode === 'wager'"
                :disabled="(own?.credits ?? 0) < 2"
                @click="casinoMode = 'wager'"
              >
                Wager 2
              </button>
            </div>
          </template>
          <template v-if="view.board.phase === 'outfit'">
            <button
              v-for="tab in outfitTabs"
              :key="tab"
              type="button"
              class="btn btn-xs"
              :class="{ 'btn-primary': outfit === tab }"
              :aria-pressed="outfit === tab"
              @click="outfit = tab"
            >
              {{ tab }}
            </button>
          </template>
          <template v-if="networked && remote">
            <button
              type="button"
              class="btn btn-xs"
              :disabled="online.busy"
              @click="resumeOnline(remote.id)"
            >
              Refresh turn
            </button>
            <button
              type="button"
              class="btn btn-xs"
              :disabled="online.busy || !!online.pending"
              @click="resignConfirm = !resignConfirm"
            >
              Resign
            </button>
            <button
              v-if="resignConfirm"
              type="button"
              class="btn btn-xs btn-error"
              :disabled="online.busy"
              @click="resignOnline"
            >
              Confirm resignation
            </button>
          </template>
          <button v-else type="button" class="btn btn-xs" @click="setup = true">
            New match
          </button>
        </div>
        <div
          v-if="networked && remote?.recap.length"
          class="expedition-recap kr-scroll"
          aria-label="Recent public actions"
        >
          <small v-if="remote.recapOmitted">
            {{ remote.recapOmitted }} earlier actions
          </small>
          <span v-for="entry in remote.recap.slice(-4)" :key="entry.revision">
            <img
              v-if="entry.outcome?.cardId && art(entry.outcome.cardId)"
              :src="art(entry.outcome.cardId)!"
              alt=""
            />
            {{ seatName(entry.seatId) }}:
            {{ entry.outcome?.kind || 'Played a turn' }}
            {{ name(entry.outcome?.cardId) }}
          </span>
        </div>
        <button
          v-if="networked && online.pending?.id === remote?.id"
          type="button"
          class="btn btn-sm"
          :disabled="online.busy"
          @click="online.retryCommand()"
        >
          Retry same action
        </button>
        <div
          v-if="
            choicePageCount > 1 &&
            (!networked || (!online.busy && !online.pending))
          "
          class="flex items-center justify-center gap-2 p-1"
          aria-label="Expedition choice pages"
        >
          <button
            type="button"
            class="btn btn-xs"
            :disabled="choicePage === 0"
            @click="choicePage--"
          >
            Previous choices
          </button>
          <span class="text-xs"
            >{{ choicePage + 1 }} / {{ choicePageCount }}</span
          >
          <button
            type="button"
            class="btn btn-xs"
            :disabled="choicePage + 1 >= choicePageCount"
            @click="choicePage++"
          >
            Next choices
          </button>
        </div>
        <KrChoiceHand
          v-if="
            choices.length && (!networked || (!online.busy && !online.pending))
          "
          :choices="visibleChoices"
          :deal-key="dealKey + ':page:' + choicePage"
          :animate="!classic.preferences.reducedMotion"
          testid-prefix="space-couch-expedition-action"
          @play="play"
        />
        <p v-else-if="view.status === 'waiting'">
          {{ networked ? 'Waiting for the next couch.' : 'CPU is planning.' }}
          <button
            v-if="!networked"
            type="button"
            class="btn btn-xs"
            @click="store.advanceCpu()"
          >
            Resume
          </button>
        </p>
        <p v-else>No actions in this group. Choose another outfitting tab.</p>
      </div>
    </template>
    <p
      v-if="networked ? online.notice : store.notice"
      class="expedition-clue"
      role="status"
    >
      {{ networked ? online.notice : store.notice }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useOnlineMatchStore } from '~/stores/onlineMatchStore'
import { expeditionOnlineView } from '~/utils/gameOfCaptains/multiplayer/expeditionOnlineView'
import { useSpaceCouchExpeditionStore } from '~/stores/spaceCouchExpeditionStore'
import { useGameOfCaptainsStore } from '~/stores/gameOfCaptainsStore'
import {
  SPACE_COUCH_RULES,
  expeditionCardFace,
} from '~/utils/gameOfCaptains/multiplayer/expeditionMatch'
import type { LocalExpeditionMode } from '~/utils/gameOfCaptains/multiplayer/localExpedition'
import { warpArt } from '~/utils/gameOfCaptains/artManifest'

const emit = defineEmits<{ close: [] }>()
const store = useSpaceCouchExpeditionStore()
const classic = useGameOfCaptainsStore()
const online = useOnlineMatchStore()
const networked = ref(false)
const inbox = ref(false)
const onlineCount = ref(2)
const opponents = ref<(number | 'cpu')[]>(['cpu', 'cpu', 'cpu'])
const resignConfirm = ref(false)
const remote = computed(() =>
  online.selected?.game === 'game-of-captains' ? online.selected : null,
)
const couchMatches = computed(() =>
  online.matches.filter((match) => match.game === 'game-of-captains'),
)
const count = ref(2)
const setup = ref(false)
const crew = ref('')
const casinoMode = ref<'safe' | 'wager'>('safe')
const outfitTabs = ['Recruit', 'Modules', 'Ship'] as const
const outfit = ref<(typeof outfitTabs)[number]>('Recruit')
const splash = warpArt('front/splash')!
const scenery = computed(
  () => classic.onboardingArt['opening/01-cold-open'] || splash,
)
const view = computed(() =>
  networked.value ? expeditionOnlineView(remote.value) : store.view,
)
const finished = computed(() =>
  networked.value ? remote.value?.status === 'finished' : store.finished,
)
const own = computed(() =>
  view.value?.board.couches.find((couch) => couch.id === view.value?.seatId),
)
const rivals = computed(
  () =>
    view.value?.board.couches.filter((couch) => couch.id !== own.value?.id) ??
    [],
)
const phaseLabel = computed(() => {
  switch (view.value?.board.phase) {
    case 'draft':
      return 'Draft your captain'
    case 'encounter':
      return 'Choose a destination'
    default:
      return 'Outfit your couch'
  }
})
const dealKey = computed(
  () =>
    (view.value?.matchId ?? '') +
    ':' +
    (view.value?.revision ?? 0) +
    ':' +
    crew.value +
    ':' +
    casinoMode.value +
    ':' +
    outfit.value,
)
const name = (id?: string | null) =>
  id ? (expeditionCardFace(id)?.name ?? id) : ''
const seatName = (id: string) => id.replace('couch-', 'Couch ')
function art(id: string): string | null {
  const face = expeditionCardFace(id)
  if (!face) return null
  if (face.art.kind === 'shipped') return face.art.url
  if (face.art.kind === 'existing-slot')
    return (
      classic.onboardingArt[face.art.key] ||
      classic.alienArtwork[face.art.key] ||
      null
    )
  return null
}
const commands = computed(() =>
  (view.value?.legalActions ?? []).filter((action) => {
    if (action.type === 'captain') return true
    if (view.value?.board.phase === 'encounter') {
      if (action.type === 'pass') return true
      return (
        action.type === 'encounter' &&
        (action.mode === 'normal'
          ? action.crew === (crew.value || null)
          : action.mode === casinoMode.value ||
            (action.mode === 'safe' && (own.value?.credits ?? 0) < 2))
      )
    }
    if (outfit.value === 'Recruit') return action.type === 'recruit'
    if (outfit.value === 'Modules') return action.type === 'module'
    return ['expand', 'rest', 'pass'].includes(action.type)
  }),
)
const choices = computed(() =>
  commands.value.map((action, index) => {
    const id = 'card' in action ? action.card : null
    const face = id ? expeditionCardFace(id) : null
    const labels = { expand: 'Add a seat', rest: 'Rest the crew', pass: 'Pass' }
    const label =
      face?.name ??
      (action.type in labels
        ? labels[action.type as keyof typeof labels]
        : action.type)
    const hint =
      action.type === 'expand'
        ? 'Cost: ' + (3 + (own.value?.capacity ?? 2)) + ' credits'
        : action.type === 'rest'
          ? 'Clear crew fatigue'
          : action.type === 'pass'
            ? 'Finish this step'
            : action.type === 'encounter' && action.mode !== 'normal'
              ? action.mode === 'safe'
                ? 'Guaranteed credits'
                : 'Risk 2 credits'
              : undefined
    return {
      id: dealKey.value + ':' + index,
      label,
      image: id ? art(id) : null,
      icon: id ? '✦' : '＋',
      hint,
      chip: face?.rarity,
      details: face ? [face.rules, face.flavor] : [],
    }
  }),
)
const choicePage = ref(0)
const CHOICES_PER_PAGE = 3
const choicePageCount = computed(() =>
  Math.ceil(choices.value.length / CHOICES_PER_PAGE),
)
const visibleChoices = computed(() =>
  choices.value.slice(
    choicePage.value * CHOICES_PER_PAGE,
    (choicePage.value + 1) * CHOICES_PER_PAGE,
  ),
)
watch(dealKey, () => {
  choicePage.value = 0
})
function play(choice: { id: string }) {
  const prefix = dealKey.value + ':'
  if (!choice.id.startsWith(prefix)) return
  const action = commands.value[Number(choice.id.slice(prefix.length))]
  if (!action) return
  if (networked.value) {
    const key = SPACE_COUCH_RULES.commandKey(action)
    const index =
      remote.value?.legalActions.findIndex(
        (entry) => SPACE_COUCH_RULES.commandKey(entry) === key,
      ) ?? -1
    if (index >= 0 && remote.value)
      void online.play(index, remote.value.revision)
  } else store.play(action)
}
async function refreshOnline() {
  await online.refreshInbox()
  await online.refreshFriends()
}
function openInbox() {
  networked.value = true
  inbox.value = true
  resignConfirm.value = false
  void refreshOnline()
}
function leaveOnline() {
  networked.value = false
  setup.value = true
}
async function resumeOnline(id: string) {
  resignConfirm.value = false
  await online.open(id)
  inbox.value = !expeditionOnlineView(remote.value)
}
async function startOnline() {
  if (!remote.value) return
  await online.lobbyAction('start', remote.value.id)
  inbox.value = !expeditionOnlineView(remote.value)
}
async function createOnline() {
  await online.create(
    'game-of-captains',
    opponents.value.slice(0, onlineCount.value - 1),
  )
}
async function resignOnline() {
  if (!remote.value) return
  resignConfirm.value = false
  await online.lobbyAction('resign', remote.value.id)
  inbox.value = true
}
function start(mode: LocalExpeditionMode) {
  store.begin(mode, count.value)
  setup.value = false
}
watch(
  () => [view.value?.matchId, view.value?.revision],
  () => {
    crew.value = ''
    casinoMode.value = 'safe'
    outfit.value = 'Recruit'
  },
)
onMounted(() => {
  store.load()
  void classic.loadOnboardingArt()
  void classic.loadAlienArtwork()
})
onBeforeUnmount(() => store.conceal())
</script>

<style scoped>
.expedition-board {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: #fff2de;
  background: #101827;
  container-type: inline-size;
}
.expedition-scene {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.5;
}
.expedition-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem;
  padding: 0.3rem 0.5rem;
  background: #101827e8;
}
.expedition-center,
.expedition-results {
  display: grid;
  gap: 0.45rem;
  padding: 0.75rem;
  text-align: center;
  background: #101827e8;
}
.expedition-center {
  grid-row: 2;
  align-self: center;
  justify-self: center;
  max-width: min(95%, 34rem);
  border: 1px solid #efd4a2;
  border-radius: 1rem;
}
.expedition-center h2,
.expedition-results h2 {
  font-size: clamp(1.1rem, 4cqi, 1.8rem);
  font-weight: 800;
}
.expedition-table {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 0.2rem;
  min-height: 0;
  padding: 0.3rem;
}
.expedition-rivals {
  display: flex;
  gap: 0.3rem;
  justify-content: center;
}
.expedition-rival {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  max-width: 13rem;
  gap: 0.3rem;
  padding: 0.25rem;
  border: 1px solid #a7c6d0;
  border-radius: 0.45rem;
  background: #101827e8;
  font-size: clamp(0.6rem, 1.7cqi, 0.85rem);
}
.expedition-rival img {
  width: 2rem;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 0.2rem;
}
.expedition-rival small {
  display: block;
}
.expedition-couch {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 0;
  gap: 0.2rem;
  margin-inline: auto;
  width: min(100%, 46rem);
}
.expedition-stats {
  display: flex;
  justify-content: space-between;
  gap: 0.3rem;
  font-size: clamp(0.7rem, 2cqi, 1rem);
  text-shadow: 0 2px 4px #000;
}
.expedition-seats {
  display: flex;
  justify-content: center;
  flex: 1;
  min-height: 0;
  max-height: 11rem;
  gap: 0.2rem;
  padding: 0.4rem;
  border: 2px solid #e6ad8c;
  border-radius: 1rem 1rem 0.5rem 0.5rem;
  background: linear-gradient(#7c292a, #b7453c 70%, #602129);
}
.expedition-seat {
  position: relative;
  display: flex;
  align-items: end;
  justify-content: center;
  flex: 1;
  min-width: 0;
  min-height: 2.5rem;
  max-width: 7rem;
  overflow: hidden;
  border: 1px solid #db9380;
  border-radius: 0.55rem;
  background: #631d24;
  text-align: center;
}
.expedition-captain {
  border-color: #ffe2ac;
}
.expedition-seat img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 25%;
}
.expedition-seat small {
  position: relative;
  width: 100%;
  padding: 0.1rem;
  background: #101827dd;
  font-size: clamp(0.52rem, 1.5cqi, 0.75rem);
  line-height: 1.1;
}
.expedition-modules {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  justify-content: center;
  font-size: 0.7rem;
}
.expedition-modules span {
  border: 1px solid #a7c6d0;
  border-radius: 0.3rem;
  padding: 0.15rem 0.3rem;
  background: #142c41;
}
.expedition-clue {
  padding: 0.15rem 0.4rem;
  background: #101827e8;
  font-size: clamp(0.6rem, 1.6cqi, 0.8rem);
}
.expedition-actions {
  min-width: 0;
  background: #101827e8;
  --hand-card-max: 9rem;
  --hand-card-vh: 22vh;
  --hand-focus-scale: 1.1;
}
.expedition-bar label {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  font-size: 0.7rem;
}
.expedition-count {
  display: flex;
  justify-content: center;
  gap: 0.35rem;
}
.expedition-count-choice {
  position: relative;
  flex: 1;
  min-width: 0;
  max-width: 8rem;
  border: 2px solid #a7c6d0;
  border-radius: 0.5rem;
  overflow: hidden;
  background: #101827;
}
.expedition-count-choice img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}
.expedition-count-choice strong {
  display: block;
  padding: 0.25rem;
}
.expedition-count-choice[aria-pressed='true'],
.expedition-seat:has([aria-pressed='true']) {
  border-color: #ffe2ac;
  box-shadow: inset 0 0 0 2px #ffe2ac;
}
.expedition-seat-select {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: end;
  justify-content: center;
  padding: 0.15rem;
  background: linear-gradient(transparent 45%, #101827 88%);
  font-size: clamp(0.52rem, 1.5cqi, 0.75rem);
  line-height: 1.1;
  text-align: center;
}
.expedition-seat-select:disabled {
  opacity: 0.7;
}
.expedition-crew-label {
  font-size: 0.75rem;
}
.expedition-inbox {
  min-height: 0;
  max-height: 100%;
  overflow-y: auto;
  width: min(95%, 34rem);
}
.expedition-inbox-list {
  display: grid;
  gap: 0.25rem;
}
.expedition-recap {
  display: flex;
  gap: 0.3rem;
  overflow-x: auto;
  padding: 0.25rem;
  font-size: 0.7rem;
}
.expedition-recap span {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  flex: 0 0 auto;
}
.expedition-recap img {
  width: 1.75rem;
  height: 2rem;
  object-fit: cover;
}
.expedition-large-type .expedition-clue,
.expedition-large-type .expedition-seat-select,
.expedition-large-type .expedition-seat small,
.expedition-large-type .expedition-rival {
  font-size: 0.85rem;
}
@container (max-width: 500px) {
  .expedition-rival img {
    display: none;
  }
  .expedition-actions {
    --hand-card-max: 6rem;
    --hand-focus-scale: 1.05;
  }
}
</style>
