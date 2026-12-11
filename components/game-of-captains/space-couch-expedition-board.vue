<template>
  <section
    class="tour"
    :class="{
      'tour-large-type': classic.preferences.largeText,
      'tour-calm': classic.preferences.reducedMotion,
    }"
    aria-label="Space Couch Grand Tour"
    data-testid="space-couch-expedition"
  >
    <img class="tour-sky" :src="scenery" alt="" />
    <div class="tour-sky-shade" aria-hidden="true" />

    <header class="tour-hud">
      <button
        type="button"
        class="tour-icon"
        aria-label="Back to the Space Couch menu"
        @click="emit('close')"
      >
        ◂
      </button>
      <div class="tour-title">
        <strong>SPACE COUCH</strong>
        <small>{{ networked ? 'ONLINE GRAND TOUR' : 'GRAND TOUR' }}</small>
      </div>
      <ol v-if="board" class="tour-rounds" :aria-label="roundLabel">
        <li
          v-for="n in board.rounds"
          :key="n"
          :class="{
            done: n < board.round,
            now: n === board.round && board.phase !== 'finished',
          }"
        />
      </ol>
      <span
        v-if="view && board"
        class="tour-turn"
        :class="view.status"
        data-testid="space-couch-expedition-status"
        >{{ statusLabel }}</span
      >
      <button
        type="button"
        class="tour-icon"
        aria-label="How to play the Grand Tour"
        :aria-pressed="guide"
        @click="guide = !guide"
      >
        ?
      </button>
      <button
        v-if="networked || online.signedIn"
        type="button"
        class="tour-icon"
        aria-label="Galactic turn inbox"
        :disabled="online.busy"
        @click="openInbox"
      >
        ✉
      </button>
    </header>

    <!-- How to play: a bounded overlay, not a page of text on the table. -->
    <div
      v-if="guide"
      class="tour-guide kr-scroll"
      role="dialog"
      aria-label="How to play"
    >
      <h2>The Grand Tour, in one breath</h2>
      <ol>
        <li>
          <b>Draft</b> one of two captains. Each has a power printed on the
          card.
        </li>
        <li>
          <b>Each round</b>, pick up to two crew from your couch as the away
          team (or send the captain alone), then tap a destination. Odds and
          rewards are shown before you commit.
        </li>
        <li>
          <b>Planets</b>: Claim the credits, or Aid the locals for more prestige
          and no credits. <b>Casinos</b>: cash out, wager 2, or hustle with
          crew. <b>Hazards</b> exhaust crew who fail, and strand redshirts until
          somebody goes back for them.
        </li>
        <li>
          <b>Then outfit</b>: recruit, add a seat, bolt on an attachment, rest,
          or rescue. A new seat comes with a free crew member, the first
          redshirt in the row, already sitting in it, up to five seats. Seats
          beyond three cost 1 credit of upkeep each round, but a four-seat couch
          has room for a third attachment.
        </li>
        <li>
          Your <b>secret alien</b> shows itself when you play the way its clue
          describes. After six rounds the most <b>prestige</b> wins; every
          redshirt left stranded costs 2.
        </li>
      </ol>
      <button type="button" class="tour-chip" @click="guide = false">
        Back to the table
      </button>
    </div>

    <!-- Online inbox and lobby. -->
    <div
      v-else-if="networked && (!online.signedIn || inbox || !view)"
      class="tour-panel kr-scroll"
    >
      <h2>Galactic turn inbox</h2>
      <p v-if="!online.signedIn">Sign in to play across devices.</p>
      <template v-else>
        <div class="tour-inbox">
          <button
            v-for="match in couchMatches"
            :key="match.id"
            type="button"
            class="tour-inbox-row"
            :class="match.turn"
            :disabled="online.busy"
            @click="resumeOnline(match.id)"
          >
            <span>{{ match.seats.length }} couches</span>
            <b>{{ inboxLabel(match.turn) }}</b>
          </button>
          <p v-if="!couchMatches.length">No expeditions yet.</p>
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
            class="tour-chip gold"
            :disabled="online.busy"
            @click="online.lobbyAction('accept', remote.id)"
          >
            Accept invitation
          </button>
          <button
            v-if="remote.owner"
            type="button"
            class="tour-chip gold"
            :disabled="
              online.busy || !remote.seats.every((seat) => seat.accepted)
            "
            @click="startOnline"
          >
            Launch expedition
          </button>
        </template>
        <template v-else-if="remote?.status === 'resigned'">
          <p>This expedition ended by resignation.</p>
          <button
            type="button"
            class="tour-chip"
            :disabled="online.busy"
            @click="online.lobbyAction('rematch', remote.id)"
          >
            Rematch
          </button>
        </template>
        <h3>New online expedition</h3>
        <div class="tour-seat-picker">
          <span>Couches</span>
          <button
            v-for="n in [2, 3, 4]"
            :key="n"
            type="button"
            class="tour-chip"
            :aria-pressed="onlineCount === n"
            @click="onlineCount = n"
          >
            {{ n }}
          </button>
        </div>
        <div v-for="n in onlineCount - 1" :key="n" class="tour-seat-picker">
          <span>Rival {{ n }}</span>
          <button
            type="button"
            class="tour-chip"
            :aria-pressed="opponents[n - 1] === 'cpu'"
            @click="opponents[n - 1] = 'cpu'"
          >
            CPU
          </button>
          <button
            v-for="friend in online.friends"
            :key="friend.id"
            type="button"
            class="tour-chip"
            :aria-pressed="opponents[n - 1] === friend.id"
            :disabled="
              opponents
                .slice(0, onlineCount - 1)
                .some((id, index) => index !== n - 1 && id === friend.id)
            "
            @click="opponents[n - 1] = friend.id"
          >
            {{ friend.username }}
          </button>
        </div>
        <button
          type="button"
          class="tour-chip gold"
          :disabled="online.busy || !!online.pending"
          @click="createOnline"
        >
          Create expedition
        </button>
      </template>
      <button type="button" class="tour-chip" @click="leaveOnline">
        Play on this device
      </button>
    </div>

    <div
      v-else-if="!networked && !store.loaded"
      class="tour-panel"
      role="status"
    >
      Retrieving the cushions…
    </div>

    <!-- Local setup: big painted mode tiles, not a form. -->
    <div
      v-else-if="!networked && (!store.hasMatch || setup)"
      class="tour-setup"
    >
      <h2>Race your couch around the galaxy</h2>
      <div class="tour-seat-picker" role="group" aria-label="Number of couches">
        <button
          v-for="n in [2, 3, 4]"
          :key="n"
          type="button"
          class="tour-couch-count"
          :aria-pressed="count === n"
          @click="count = n"
        >
          <span>{{ '🛋'.repeat(n) }}</span>
          <b>{{ n }} couches</b>
        </button>
      </div>
      <div class="tour-modes">
        <button type="button" class="tour-mode" @click="start('cpu')">
          <img :src="modeArt.cpu" alt="" />
          <b>Versus CPU</b>
          <small>You against {{ count - 1 }} computer captains</small>
        </button>
        <button type="button" class="tour-mode" @click="start('hotseat')">
          <img :src="modeArt.hotseat" alt="" />
          <b>Pass &amp; play</b>
          <small>Share this screen; hands stay hidden</small>
        </button>
        <button type="button" class="tour-mode" @click="openInbox">
          <img :src="modeArt.online" alt="" />
          <b>Online</b>
          <small>Friends and CPUs, one turn at a time</small>
        </button>
      </div>
      <button
        v-if="store.hasMatch"
        type="button"
        class="tour-chip gold"
        @click="setup = false"
      >
        Resume the expedition
      </button>
      <p v-if="store.hasMatch && !store.finished" class="tour-note">
        A new expedition replaces this device's expedition, not Classic Solo.
      </p>
    </div>

    <div
      v-else-if="!networked && store.handoff"
      class="tour-panel tour-handoff"
    >
      <img v-if="handoffArt" :src="handoffArt" alt="" />
      <h2>{{ seatName(store.handoff) }}, take the controls</h2>
      <p>Everyone else, look at the stars for a moment.</p>
      <button type="button" class="tour-chip gold" @click="store.reveal()">
        Reveal my couch
      </button>
    </div>

    <div v-else-if="view && !board" class="tour-panel">
      <h2>Retired prototype rules</h2>
      <p>
        This expedition was started under the prototype rules. It is kept on
        record; start a Grand Tour to play the full rules.
      </p>
      <button
        v-if="networked && remote"
        type="button"
        class="tour-chip"
        :disabled="online.busy"
        @click="resignOnline"
      >
        End this expedition
      </button>
      <button v-else type="button" class="tour-chip gold" @click="setup = true">
        New Grand Tour
      </button>
    </div>

    <template v-else-if="view && board && own">
      <!-- Rival couches: medallions, prestige and seats at a glance. -->
      <div class="tour-rivals" aria-label="Rival couches">
        <div
          v-for="rival in rivals"
          :key="rival.id"
          class="tour-rival"
          :class="{ active: board.active === rival.id }"
        >
          <img
            v-if="rival.captain && art(rival.captain)"
            :src="art(rival.captain)!"
            alt=""
          />
          <span v-else class="tour-medal-blank">?</span>
          <div>
            <b>{{ name(rival.captain) || seatName(rival.id) }}</b>
            <small
              >★ {{ rival.prestige }} · ◉ {{ rival.credits }} ·
              {{ rival.crew.length }}/{{ rival.capacity }} seats</small
            >
            <small v-if="rival.revealedAlien" class="tour-alien-tag"
              >👁 {{ name(rival.revealedAlien) }}</small
            >
            <small v-if="rival.stranded.length" class="tour-warn"
              >{{ rival.stranded.length }} stranded</small
            >
          </div>
        </div>
      </div>

      <!-- The table centre changes with the phase. -->
      <main class="tour-stage" :aria-label="phaseLabel">
        <h2 class="tour-phase">{{ phaseLabel }}</h2>

        <div v-if="board.phase === 'draft'" class="tour-hand">
          <KrChoiceHand
            v-if="draftHand.length"
            :choices="draftHand"
            :deal-key="handKey"
            :animate="!classic.preferences.reducedMotion"
            testid-prefix="space-couch-expedition-draft"
            @play="playChoice"
          />
          <p v-else class="tour-note">
            {{ waitingLabel }}
          </p>
        </div>

        <div v-else-if="board.phase === 'encounter'" class="tour-row">
          <button
            v-for="id in destinations"
            :key="id"
            type="button"
            class="tour-card destination"
            :class="[
              kindOf(id),
              { picked: picked === id, hazard: face(id)?.hazardous },
            ]"
            :aria-pressed="picked === id"
            :disabled="!myTurn"
            data-testid="space-couch-expedition-destination"
            @click="picked = picked === id ? '' : id"
          >
            <img v-if="art(id)" :src="art(id)!" alt="" />
            <span class="tour-card-kind">{{ kindLabel(id) }}</span>
            <span class="tour-card-name">{{ name(id) }}</span>
            <span class="tour-card-stats">
              <span class="tour-skill" :class="face(id)?.skill">{{
                skillShort(face(id)?.skill)
              }}</span>
              <span>⚑ {{ face(id)?.difficulty }}</span>
              <span>◉ {{ face(id)?.credits }}</span>
              <span>★ {{ face(id)?.prestige }}</span>
              <span v-if="face(id)?.hazardous" class="tour-warn">☢</span>
            </span>
          </button>
        </div>

        <div v-else-if="board.phase === 'outfit'" class="tour-hand">
          <KrChoiceHand
            :choices="marketHand"
            :deal-key="handKey"
            :animate="!classic.preferences.reducedMotion"
            testid-prefix="space-couch-expedition-market"
            @play="playChoice"
          />
        </div>

        <div
          v-else
          class="tour-podium"
          data-testid="space-couch-expedition-results"
        >
          <div
            v-for="(score, place) in board.result?.scores ?? []"
            :key="score.id"
            class="tour-podium-step"
            :class="{ winner: board.result?.winners.includes(score.id) }"
          >
            <img
              v-if="captainOf(score.id) && art(captainOf(score.id)!)"
              :src="art(captainOf(score.id)!)!"
              alt=""
            />
            <b
              >{{ place + 1 }}.
              {{ name(captainOf(score.id)) || seatName(score.id) }}</b
            >
            <small>{{
              score.id === own.id ? 'You' : seatName(score.id)
            }}</small>
            <span>★ {{ score.prestige }} prestige</span>
            <small>{{ score.discoveries }} discoveries</small>
            <small v-if="score.alien">secret alien found</small>
            <small v-if="score.stranded" class="tour-warn"
              >{{ score.stranded }} left stranded</small
            >
          </div>
        </div>

        <!-- Approach tray: the one decision for the picked destination. -->
        <div
          v-if="board.phase === 'encounter' && picked && myTurn"
          class="tour-tray"
          aria-label="How to approach"
        >
          <button
            v-for="option in approaches"
            :key="option.key"
            type="button"
            class="tour-approach"
            :class="option.tone"
            data-testid="space-couch-expedition-approach"
            @click="play(option.action)"
          >
            <b>{{ option.label }}</b>
            <span class="tour-odds">{{ option.odds }}</span>
            <small>{{ option.reward }}</small>
            <small v-if="option.risk" class="tour-warn">{{
              option.risk
            }}</small>
          </button>
        </div>
      </main>

      <!-- Dispatch: what just happened, with the dice. -->
      <div class="tour-dispatch" role="status" aria-live="polite">
        <span
          v-for="entry in dispatch"
          :key="entry.key"
          class="tour-dispatch-item"
          :class="{
            good: entry.success === true,
            bad: entry.success === false,
          }"
        >
          <img v-if="entry.image" :src="entry.image" alt="" />
          <span>{{ entry.text }}</span>
        </span>
      </div>

      <!-- Your couch: the captain, seats, attachments and secret alien. -->
      <footer class="tour-couch" aria-label="Your couch">
        <div class="tour-couch-stats">
          <b>{{ name(own.captain) || 'Your couch' }}</b>
          <span>★ {{ own.prestige }}</span>
          <span>◉ {{ own.credits }}</span>
          <span v-if="own.upkeep">upkeep {{ own.upkeep }}/round</span>
        </div>
        <div class="tour-sofa">
          <button
            type="button"
            class="tour-seat captain"
            :class="{ away: choosingTeam && !team.length }"
            :disabled="!choosingTeam"
            :aria-label="'Captain: ' + (name(own.captain) || 'not drafted')"
            :title="own.captain ? rules(own.captain) : ''"
            @click="team = []"
          >
            <img
              v-if="own.captain && art(own.captain)"
              :src="art(own.captain)!"
              alt=""
            />
            <small>Captain</small>
          </button>
          <button
            v-for="n in own.capacity"
            :key="n"
            type="button"
            class="tour-seat"
            :class="{
              away: own.crew[n - 1] && team.includes(own.crew[n - 1]!.id),
              tired: (own.crew[n - 1]?.fatigue ?? 0) >= 2,
              empty: !own.crew[n - 1],
            }"
            :disabled="
              !choosingTeam || !own.crew[n - 1] || own.crew[n - 1]!.fatigue >= 2
            "
            :aria-pressed="
              !!own.crew[n - 1] && team.includes(own.crew[n - 1]!.id)
            "
            :aria-label="
              own.crew[n - 1]
                ? name(own.crew[n - 1]!.id) +
                  ', fatigue ' +
                  own.crew[n - 1]!.fatigue +
                  ' of 2'
                : 'Empty seat'
            "
            :title="own.crew[n - 1] ? rules(own.crew[n - 1]!.id) : ''"
            data-testid="space-couch-expedition-seat"
            @click="own.crew[n - 1] && toggleTeam(own.crew[n - 1]!.id)"
          >
            <img
              v-if="own.crew[n - 1] && art(own.crew[n - 1]!.id)"
              :src="art(own.crew[n - 1]!.id)!"
              alt=""
            />
            <small>{{
              own.crew[n - 1] ? short(own.crew[n - 1]!.id) : 'empty'
            }}</small>
            <i v-if="own.crew[n - 1]?.fatigue" class="tour-zz">{{
              'z'.repeat(own.crew[n - 1]!.fatigue)
            }}</i>
          </button>
          <span
            v-for="id in own.stranded"
            :key="id"
            class="tour-seat stranded"
            :title="name(id) + ' is stranded'"
          >
            <img v-if="art(id)" :src="art(id)!" alt="" />
            <small>stranded</small>
          </span>
        </div>
        <div class="tour-backrest" aria-label="Attachments behind the backrest">
          <span
            v-for="n in own.attachmentSlots"
            :key="n"
            class="tour-attachment"
            :title="
              own.modules[n - 1]
                ? rules(own.modules[n - 1]!)
                : 'Empty attachment slot'
            "
          >
            <img
              v-if="own.modules[n - 1] && art(own.modules[n - 1]!)"
              :src="art(own.modules[n - 1]!)!"
              alt=""
            />
            <small>{{
              own.modules[n - 1] ? short(own.modules[n - 1]!) : '+'
            }}</small>
          </span>
        </div>
        <div class="tour-couch-actions">
          <p v-if="board.alienHint" class="tour-clue">
            <b>Secret alien:</b> {{ board.alienHint }}
          </p>
          <p v-else-if="own.revealedAlien" class="tour-clue found">
            👁 {{ name(own.revealedAlien) }} joined your couch.
          </p>
          <template v-if="board.phase === 'outfit' && myTurn">
            <button
              v-for="chip in shipChips"
              :key="chip.label"
              type="button"
              class="tour-chip"
              :class="chip.tone"
              :title="chip.title"
              data-testid="space-couch-expedition-ship"
              @click="play(chip.action)"
            >
              {{ chip.label }}
            </button>
          </template>
          <button
            v-if="board.phase === 'encounter' && myTurn && passAction"
            type="button"
            class="tour-chip"
            @click="play(passAction)"
          >
            Stay home
          </button>
          <button
            v-if="networked && online.pending?.id === remote?.id"
            type="button"
            class="tour-chip"
            :disabled="online.busy"
            @click="online.retryCommand()"
          >
            Retry same action
          </button>
          <button
            v-if="!networked && view.status === 'waiting'"
            type="button"
            class="tour-chip"
            @click="store.advanceCpu()"
          >
            Nudge the CPU
          </button>
          <template v-if="board.phase === 'finished'">
            <button
              v-if="networked && remote"
              type="button"
              class="tour-chip gold"
              :disabled="online.busy"
              @click="online.lobbyAction('rematch', remote.id)"
            >
              Rematch
            </button>
            <button
              v-else
              type="button"
              class="tour-chip gold"
              @click="setup = true"
            >
              New expedition
            </button>
          </template>
          <template v-else-if="networked && remote">
            <button
              type="button"
              class="tour-chip"
              :disabled="online.busy || !!online.pending"
              @click="resignConfirm = !resignConfirm"
            >
              Resign
            </button>
            <button
              v-if="resignConfirm"
              type="button"
              class="tour-chip danger"
              :disabled="online.busy"
              @click="resignOnline"
            >
              Confirm resignation
            </button>
          </template>
          <button v-else type="button" class="tour-chip" @click="setup = true">
            New match
          </button>
        </div>
      </footer>
    </template>

    <p v-if="noticeText" class="tour-notice" role="status">{{ noticeText }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useOnlineMatchStore } from '~/stores/onlineMatchStore'
import { expeditionOnlineView } from '~/utils/gameOfCaptains/multiplayer/expeditionOnlineView'
import { useSpaceCouchExpeditionStore } from '~/stores/spaceCouchExpeditionStore'
import { useGameOfCaptainsStore } from '~/stores/gameOfCaptainsStore'
import {
  GRAND_TOUR_ENGINE,
  SPACE_COUCH_RULES,
  expeditionCardFace,
  type AnyExpeditionCommand,
  type ExpeditionView,
} from '~/utils/gameOfCaptains/multiplayer/expeditionMatch'
import type {
  TourCommand,
  TourLast,
} from '~/utils/gameOfCaptains/multiplayer/expeditionGrandTour'
import type { LocalExpeditionMode } from '~/utils/gameOfCaptains/multiplayer/localExpedition'
import { warpArt } from '~/utils/gameOfCaptains/artManifest'
import { CAPTAIN_POWERS } from '~/utils/gameOfCaptains/multiplayer/expeditionPowers'
import type { CouchCue } from '~/utils/gameOfCaptains/sound'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'

const emit = defineEmits<{ close: []; cue: [cues: CouchCue[]] }>()
const store = useSpaceCouchExpeditionStore()
const classic = useGameOfCaptainsStore()
const online = useOnlineMatchStore()
const networked = ref(false)
const inbox = ref(false)
const guide = ref(false)
const onlineCount = ref(2)
const opponents = ref<(number | 'cpu')[]>(['cpu', 'cpu', 'cpu'])
const resignConfirm = ref(false)
const count = ref(2)
const setup = ref(false)
const team = ref<string[]>([])
const picked = ref('')

const remote = computed(() =>
  online.selected?.game === 'game-of-captains' ? online.selected : null,
)
const couchMatches = computed(() =>
  online.matches.filter((match) => match.game === 'game-of-captains'),
)
// The couch-in-space painting, never a conventional starship interior.
const couchSky = warpArt('front/dashboard-highlight-alt')!
const scenery = computed(() => couchSky)
const modeArt = {
  cpu: warpArt('front/dashboard-highlight')!,
  hotseat: warpArt('front/tutorial')!,
  online: couchSky,
}

type View = {
  matchId: string
  seatId: string
  revision: number
  status: string
  board: unknown
  legalActions: readonly AnyExpeditionCommand[]
}
const view = computed<View | null>(
  () =>
    (networked.value
      ? expeditionOnlineView(remote.value)
      : store.view) as View | null,
)
/** Only Grand Tour boards carry `rounds`; prototype boards are retired. */
const board = computed<ExpeditionView | null>(() => {
  const value = view.value?.board as ExpeditionView | undefined
  return value && typeof value.rounds === 'number' ? value : null
})
const legal = computed(
  () => (board.value ? view.value?.legalActions : []) as TourCommand[],
)
const own = computed(() =>
  board.value?.couches.find((couch) => couch.id === view.value?.seatId),
)
const rivals = computed(
  () =>
    board.value?.couches.filter((couch) => couch.id !== own.value?.id) ?? [],
)
const myTurn = computed(
  () =>
    view.value?.status === 'your-turn' &&
    legal.value.length > 0 &&
    (!networked.value || (!online.busy && !online.pending)),
)
const choosingTeam = computed(
  () => myTurn.value && board.value?.phase === 'encounter',
)

const seatName = (id: string) => id.replace('couch-', 'Couch ')
const name = (id?: string | null) =>
  id ? (expeditionCardFace(id)?.name ?? id) : ''
const short = (id: string) =>
  name(id)
    .replace(/^(Captain|Dr\.|Bosun) /, '')
    .split(' ')[0] ?? ''
const rules = (id: string) => expeditionCardFace(id)?.rules ?? ''
type FaceExtras = {
  kind?: 'planet' | 'casino' | 'other'
  skill?: 'science' | 'diplomacy' | 'engineering' | 'nerve'
  difficulty?: number
  credits?: number
  prestige?: number
  hazardous?: boolean
  cost?: number
}
const face = (id: string) =>
  expeditionCardFace(id) as
    (ReturnType<typeof expeditionCardFace> & FaceExtras) | null
const kindOf = (id: string) => face(id)?.kind ?? 'other'
const kindLabel = (id: string) =>
  ({ planet: 'PLANET', casino: 'CASINO', other: 'ENCOUNTER' })[kindOf(id)]
const skillShort = (skill?: string) =>
  ({ science: 'SCI', diplomacy: 'DIP', engineering: 'ENG', nerve: 'NRV' })[
    skill ?? ''
  ] ?? ''
const captainOf = (seat: string) =>
  board.value?.couches.find((couch) => couch.id === seat)?.captain ?? null

function art(id: string): string | null {
  const card = expeditionCardFace(id)
  if (!card) return null
  if (card.art.kind === 'shipped') return card.art.url
  if (card.art.kind === 'existing-slot')
    return (
      classic.onboardingArt[card.art.key] ||
      classic.alienArtwork[card.art.key] ||
      null
    )
  return null
}

const roundLabel = computed(() =>
  board.value ? `Round ${board.value.round} of ${board.value.rounds}` : '',
)
const phaseLabel = computed(() => {
  switch (board.value?.phase) {
    case 'draft':
      return 'Draft your captain'
    case 'encounter':
      return myTurn.value
        ? team.value.length
          ? 'Away team chosen. Pick a destination'
          : 'Choose an away team, then a destination'
        : 'Destinations this round'
    case 'outfit':
      return 'Outfit your couch'
    default:
      return 'The Grand Tour is over'
  }
})
const waitingLabel = computed(() =>
  board.value?.active
    ? `${name(captainOf(board.value.active)) || seatName(board.value.active)} is plotting a course…`
    : '',
)
const statusLabel = computed(() => {
  if (board.value?.phase === 'finished')
    return board.value.result?.winners.includes(own.value?.id ?? '')
      ? 'You win!'
      : 'Finished'
  return view.value?.status === 'your-turn' ? 'Your turn' : waitingLabel.value
})
const inboxLabel = (turn: string) =>
  ({
    'your-turn': 'Your turn',
    waiting: 'Waiting',
    finished: 'Finished',
    invited: 'Lobby',
  })[turn] ?? turn

const draftActions = computed(() =>
  legal.value.filter(
    (action): action is TourCommand & { type: 'captain'; card: string } =>
      action.type === 'captain',
  ),
)
const destinations = computed(() =>
  board.value
    ? [
        ...board.value.rows.planets,
        ...board.value.rows.casinos,
        ...board.value.rows.encounters,
      ]
    : [],
)
const passAction = computed(() => legal.value.find((a) => a.type === 'pass'))

function toggleTeam(id: string) {
  team.value = team.value.includes(id)
    ? team.value.filter((entry) => entry !== id)
    : [...team.value, id].slice(-2)
}

const percent = (chance: number) => Math.round(chance * 100) + '%'
const approaches = computed(() => {
  const couch = own.value
  if (!couch || !picked.value) return []
  const crew = [...team.value].sort()
  const same = (a: string[]) =>
    a.length === crew.length && a.every((v, i) => v === crew[i])
  return legal.value
    .filter(
      (action): action is Extract<TourCommand, { type: 'encounter' }> =>
        action.type === 'encounter' &&
        action.card === picked.value &&
        (action.mode !== 'normal' || same([...action.crew].sort())),
    )
    .map((action) => {
      const plan = GRAND_TOUR_ENGINE.preview(couch, action)
      const label =
        action.mode === 'safe'
          ? 'Cash out'
          : action.mode === 'wager'
            ? 'Wager 2'
            : action.stance === 'claim'
              ? 'Claim'
              : action.stance === 'aid'
                ? 'Aid the locals'
                : kindOf(action.card) === 'casino'
                  ? 'Hustle'
                  : 'Launch'
      const parts = []
      if (plan.credits) parts.push('◉ ' + plan.credits)
      if (plan.prestige) parts.push('★ ' + plan.prestige)
      const risk =
        plan.failure === 'strand'
          ? 'Fail: redshirts stranded, crew exhausted'
          : plan.failure === 'exhaust'
            ? 'Fail: away team exhausted'
            : plan.failure === 'fee'
              ? 'Fail: lose 1 credit'
              : action.mode === 'wager'
                ? 'Stake 2 credits'
                : ''
      return {
        key: SPACE_COUCH_RULES.commandKey(action) ?? label,
        label,
        odds: plan.chance >= 1 ? 'sure thing' : percent(plan.chance),
        reward: parts.join('  ') || 'no reward',
        risk,
        tone:
          plan.chance >= 0.67 ? 'good' : plan.chance >= 0.34 ? 'even' : 'long',
        action: action as AnyExpeditionCommand,
      }
    })
})

const market = computed(() => {
  const couch = own.value
  if (!board.value || !couch) return []
  const buy = (type: 'recruit' | 'module', card: string) =>
    legal.value.find((a) => a.type === type && 'card' in a && a.card === card)
  return [
    ...board.value.rows.crew.map((card) => ({
      card,
      kind: 'crew',
      kindLabel: 'CREW',
      cost: GRAND_TOUR_ENGINE.recruitCost(couch, card),
      action: buy('recruit', card),
    })),
    ...board.value.rows.redshirts.map((card) => ({
      card,
      kind: 'redshirt',
      kindLabel: 'R-SHIRT',
      cost: GRAND_TOUR_ENGINE.recruitCost(couch, card),
      action: buy('recruit', card),
    })),
    ...board.value.rows.modules.map((card) => ({
      card,
      kind: 'module',
      kindLabel: 'GEAR',
      cost: GRAND_TOUR_ENGINE.moduleCost(couch, card),
      action: buy('module', card),
    })),
  ].map((item) => ({
    ...item,
    action: myTurn.value
      ? (item.action as AnyExpeditionCommand | undefined)
      : undefined,
  }))
})
const handKey = computed(() =>
  [view.value?.matchId, view.value?.revision, board.value?.phase].join(':'),
)
const draftHand = computed<KrHandChoice[]>(() =>
  draftActions.value.map((action) => ({
    id: action.card,
    label: name(action.card),
    hint: rules(action.card),
    details: [rules(action.card)],
    image: art(action.card),
    icon: '🧑‍🚀',
    badge: CAPTAIN_POWERS[action.card]
      ? '◉ ' + CAPTAIN_POWERS[action.card]!.credits
      : undefined,
  })),
)
const marketHand = computed<KrHandChoice[]>(() =>
  market.value.map((item) => ({
    id: item.card,
    label: name(item.card),
    chip: '◉ ' + item.cost,
    hint: rules(item.card),
    details: [rules(item.card)],
    badge: item.kindLabel,
    image: art(item.card),
    icon: item.kind === 'module' ? '🛠' : item.kind === 'redshirt' ? '🔴' : '🧑‍🚀',
    disabled: !item.action,
  })),
)
function playChoice(choice: KrHandChoice) {
  const action =
    draftActions.value.find((a) => a.card === choice.id) ??
    market.value.find((item) => item.card === choice.id)?.action
  if (action) play(action)
}

const shipChips = computed(() => {
  const couch = own.value
  if (!couch) return []
  const chips: {
    label: string
    tone: string
    title?: string
    action: AnyExpeditionCommand
  }[] = []
  for (const action of legal.value) {
    if (action.type === 'expand') {
      // expedition-4: the new seat arrives with a free crew member in it.
      const joins = couch.expansionCrew
      chips.push({
        label: joins
          ? `Add a seat + free ${short(joins)} · ◉ ${couch.expansionCost}`
          : `Add a seat · ◉ ${couch.expansionCost}`,
        tone: '',
        title: joins
          ? `${name(joins)} takes the new seat for free. ${rules(joins)}`
          : undefined,
        action,
      })
    }
    if (action.type === 'rest')
      chips.push({ label: 'Rest the crew', tone: '', action })
    if (action.type === 'rescue')
      chips.push({
        label: `Rescue ${short(action.card)} · ◉ ${couch.rescueCost}`,
        tone: 'gold',
        action,
      })
    if (action.type === 'pass')
      chips.push({ label: 'Done outfitting', tone: '', action })
  }
  return chips
})

function describe(last: TourLast): string {
  const who =
    last.actor === own.value?.id
      ? 'You'
      : name(captainOf(last.actor)) || seatName(last.actor)
  switch (last.action) {
    case 'captain':
      return `${who} took command as ${name(last.card)}.`
    case 'encounter': {
      const dice =
        last.roll !== undefined
          ? ` Rolled ${last.roll}${last.reroll !== undefined ? ', rerolled ' + last.reroll : ''}${last.bonus ? ' +' + last.bonus : ''} vs ${last.target}.`
          : ''
      const outcome = last.success
        ? ` Success${last.prestige ? ': ★' + last.prestige : ''}${last.credits ? ' ◉' + last.credits : ''}.`
        : ' Failed.'
      const extra = [
        last.nudged ? 'Improbably, it worked anyway.' : '',
        last.stranded?.length
          ? last.stranded.map(short).join(', ') + ' stranded!'
          : '',
        last.revealed ? `Secret alien revealed: ${name(last.revealed)}!` : '',
      ]
        .filter(Boolean)
        .join(' ')
      const how =
        last.mode === 'safe'
          ? 'cashed out at'
          : last.mode === 'wager'
            ? 'wagered at'
            : last.stance === 'aid'
              ? 'went to help at'
              : 'went to'
      return `${who} ${how} ${name(last.card)}.${dice}${outcome} ${extra}`.trim()
    }
    case 'recruit':
      return `${who} recruited ${name(last.card)}.`
    case 'module':
      return `${who} bolted on the ${name(last.card)}.`
    case 'rescue':
      return `${who} went back for ${name(last.card)}. ★1`
    case 'expand':
      return last.card
        ? `${who} added a seat; ${name(last.card)} joined free and sat down.`
        : `${who} added a seat to the couch.`
    case 'rest':
      return `${who} let the crew nap.`
    default:
      return `${who} passed.`
  }
}
watch(
  () => [view.value?.matchId, view.value?.revision] as const,
  ([match, revision], [previousMatch, previousRevision]) => {
    const last = board.value?.last
    if (!last || match !== previousMatch || revision === previousRevision)
      return
    if (board.value?.phase === 'finished') return emit('cue', ['ending'])
    if (last.stranded?.length) emit('cue', ['redshirt-lost'])
    else if (last.success === true) emit('cue', ['result-success'])
    else if (last.success === false) emit('cue', ['result-disaster'])
    else if (last.action === 'recruit') emit('cue', ['crew-joined'])
    else if (last.action === 'captain') emit('cue', ['launch'])
  },
)

const dispatch = computed(() => {
  if (!board.value) return []
  const entries: {
    key: string
    text: string
    image: string | null
    success?: boolean
  }[] = []
  if (networked.value && remote.value?.recap.length) {
    for (const entry of remote.value.recap.slice(-4))
      entries.push({
        key: 'r' + entry.revision,
        text:
          seatName(entry.seatId) +
          ': ' +
          (entry.outcome?.kind ?? 'turn') +
          ' ' +
          name(entry.outcome?.cardId) +
          (entry.outcome?.success === undefined
            ? ''
            : entry.outcome.success
              ? ' ✓'
              : ' ✗'),
        image: entry.outcome?.cardId ? art(entry.outcome.cardId) : null,
        success: entry.outcome?.success,
      })
  } else if (!networked.value && store.recent.length) {
    for (const entry of store.recent.slice(-3))
      entries.push({
        key: 'l' + entry.revision,
        text: describe(entry.last),
        image: entry.last.card ? art(entry.last.card) : null,
        success: entry.last.success,
      })
  } else if (board.value.last) {
    entries.push({
      key: 'last',
      text: describe(board.value.last),
      image: board.value.last.card ? art(board.value.last.card) : null,
      success: board.value.last.success,
    })
  }
  if (networked.value && board.value.last)
    entries.push({
      key: 'detail',
      text: describe(board.value.last),
      image: null,
      success: board.value.last.success,
    })
  return entries
})
const handoffArt = computed(() => {
  const seat = store.handoff
  const captain = seat ? captainOf(seat) : null
  return captain ? art(captain) : couchSky
})
const noticeText = computed(() =>
  networked.value ? online.notice : store.notice,
)

function play(action: AnyExpeditionCommand) {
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
  guide.value = false
  resignConfirm.value = false
  void refreshOnline()
}
function leaveOnline() {
  networked.value = false
  setup.value = !store.hasMatch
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
    team.value = []
    picked.value = ''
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
.tour {
  --velvet: #8d1424;
  --velvet-hi: #c8283e;
  --brass: #e8b45a;
  --ink: #fff4e2;
  --night: #0b1020;
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto auto auto;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--ink);
  background: var(--night);
  container-type: size;
  font-family: inherit;
}
.tour-large-type {
  font-size: 1.12em;
}
.tour-sky {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
}
.tour-sky-shade {
  position: absolute;
  z-index: -1;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% 40%, transparent 20%, rgb(5 8 20 / 0.7) 80%),
    linear-gradient(
      180deg,
      rgb(5 8 20 / 0.55),
      rgb(5 8 20 / 0.15) 30%,
      rgb(5 8 20 / 0.85)
    );
}
button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}
button:disabled {
  cursor: default;
}
.tour-hud {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
}
.tour-icon {
  display: grid;
  place-items: center;
  width: 2.2rem;
  height: 2.2rem;
  flex: none;
  border: 2px solid var(--brass);
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #3a1a22, #12070b);
  font-weight: 800;
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.5);
}
.tour-icon[aria-pressed='true'] {
  background: var(--brass);
  color: #2a0d12;
}
.tour-title {
  display: grid;
  line-height: 1;
  margin-right: auto;
}
.tour-title strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.15rem;
  letter-spacing: 0.06em;
  color: #ffd9a3;
  text-shadow: 0 0 12px rgb(255 80 80 / 0.5);
}
.tour-title small {
  font-size: 0.62rem;
  letter-spacing: 0.22em;
  color: var(--brass);
}
.tour-rounds {
  display: flex;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.tour-rounds li {
  width: 0.7rem;
  height: 0.7rem;
  border: 2px solid var(--brass);
  border-radius: 50%;
}
.tour-rounds li.done {
  background: var(--brass);
}
.tour-rounds li.now {
  background: var(--velvet-hi);
  box-shadow: 0 0 8px var(--velvet-hi);
}
.tour-turn {
  max-width: 11rem;
  padding: 0.2rem 0.55rem;
  overflow: hidden;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.5);
  font-size: 0.72rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tour-turn.your-turn {
  background: var(--velvet-hi);
  font-weight: 800;
}
.tour-rivals {
  display: flex;
  justify-content: center;
  gap: 0.4rem;
  padding: 0 0.5rem;
}
.tour-rival {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  padding: 0.2rem 0.6rem 0.2rem 0.2rem;
  border: 1px solid rgb(232 180 90 / 0.4);
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    rgb(141 20 36 / 0.85),
    rgb(20 10 20 / 0.8)
  );
  font-size: 0.7rem;
}
.tour-rival.active {
  border-color: var(--brass);
  box-shadow: 0 0 10px rgb(232 180 90 / 0.6);
}
.tour-rival img,
.tour-medal-blank {
  width: 2.2rem;
  height: 2.2rem;
  flex: none;
  border: 2px solid var(--brass);
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
}
.tour-medal-blank {
  display: grid;
  place-items: center;
}
.tour-rival div {
  display: grid;
  min-width: 0;
  line-height: 1.15;
}
.tour-rival b {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tour-alien-tag {
  color: #9ff0d0;
}
.tour-warn {
  color: #ffb199;
}
.tour-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 0;
  padding: 0.2rem 0.5rem;
}
.tour-phase {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  letter-spacing: 0.04em;
  text-shadow: 0 2px 6px #000;
}
.tour-hand {
  --hand-accent: #f3d7a2;
  --hand-accent-2: #86c9d2;
  --hand-band: #5a1020;
  --hand-band-ink: #fcf1e4;
  --hand-card-max: 10.5rem;
  --hand-card-vh: 30vh;
  container-type: inline-size;
  box-sizing: border-box;
  width: 100%;
  min-height: 0;
  padding-inline: 0.5rem;
}
.tour-hand :deep(.krh-title strong),
.tour-hand :deep(.krh-detail strong) {
  font-family: Georgia, serif;
}
.tour-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
}
.tour-card {
  position: relative;
  /* Own stacking context: the painting sits at z-index -2 and the shade at
     -1 INSIDE the card, above its background. Without it they fall behind
     the opaque card background and the card reads blank until hovered. */
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: clamp(6.2rem, 15cqw, 10.5rem);
  aspect-ratio: 5 / 7;
  max-height: 42cqh;
  padding: 0.35rem;
  overflow: hidden;
  border: 3px solid #f3d7a2;
  border-radius: 0.7rem;
  background: #241018;
  text-align: left;
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.55);
  transition:
    transform 160ms ease,
    box-shadow 160ms ease;
}
.tour-card img {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 25%;
}
.tour-card::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 40% 0 0;
  background: linear-gradient(180deg, transparent, rgb(10 4 8 / 0.92));
}
.tour-card:not(:disabled):hover,
.tour-card.picked {
  transform: translateY(-4px) rotate(-1deg);
  box-shadow:
    0 10px 22px rgb(0 0 0 / 0.6),
    0 0 0 3px var(--velvet-hi);
}
.tour-calm .tour-card {
  transition: none;
}
.tour-card:disabled:not(.destination) {
  filter: grayscale(0.7) brightness(0.65);
}
.tour-card.planet {
  border-color: #9fd8ff;
}
.tour-card.casino {
  border-color: #ffcf5a;
}
.tour-card.hazard {
  border-style: double;
  border-width: 5px;
}
.tour-card-kind {
  position: absolute;
  top: 0.3rem;
  left: 0.3rem;
  padding: 0 0.35rem;
  border-radius: 0.3rem;
  background: rgb(0 0 0 / 0.6);
  font-size: 0.55rem;
  letter-spacing: 0.12em;
}
.tour-card-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.8rem;
  font-weight: 700;
  line-height: 1.05;
  text-shadow: 0 1px 3px #000;
}
.tour-card-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.2rem 0.35rem;
  font-size: 0.66rem;
  font-weight: 700;
}
.tour-skill {
  padding: 0 0.25rem;
  border-radius: 0.25rem;
  background: #445;
}
.tour-skill.science {
  background: #2f7fbf;
}
.tour-skill.diplomacy {
  background: #3d9a63;
}
.tour-skill.engineering {
  background: #b46b22;
}
.tour-skill.nerve {
  background: #a3264a;
}
.tour-tray {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
}
.tour-approach {
  display: grid;
  min-width: 6.5rem;
  padding: 0.35rem 0.7rem;
  border: 2px solid var(--brass);
  border-radius: 0.8rem;
  background: linear-gradient(180deg, var(--velvet-hi), var(--velvet));
  line-height: 1.15;
  box-shadow: 0 4px 12px rgb(0 0 0 / 0.5);
}
.tour-approach.good .tour-odds {
  color: #a6f5b5;
}
.tour-approach.long .tour-odds {
  color: #ffb199;
}
.tour-odds {
  font-size: 1.1rem;
  font-weight: 900;
}
.tour-approach small {
  font-size: 0.64rem;
}
.tour-podium {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: center;
  gap: 0.6rem;
}
.tour-podium-step {
  display: grid;
  justify-items: center;
  min-width: 6.5rem;
  padding: 0.5rem;
  border: 2px solid rgb(232 180 90 / 0.5);
  border-radius: 0.8rem;
  background: rgb(20 8 14 / 0.8);
  text-align: center;
  font-size: 0.75rem;
}
.tour-podium-step.winner {
  border-color: var(--brass);
  box-shadow: 0 0 18px rgb(232 180 90 / 0.7);
  transform: translateY(-0.6rem);
}
.tour-podium-step img {
  width: 4.2rem;
  height: 4.2rem;
  border: 3px solid var(--brass);
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
}
.tour-dispatch {
  display: flex;
  justify-content: center;
  gap: 0.35rem;
  min-height: 0;
  padding: 0 0.5rem;
  overflow: hidden;
}
.tour-dispatch-item {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  max-width: 30rem;
  padding: 0.15rem 0.5rem 0.15rem 0.15rem;
  border-radius: 0.6rem;
  background: rgb(0 0 0 / 0.6);
  font-size: 0.68rem;
  line-height: 1.15;
}
.tour-dispatch-item.good {
  box-shadow: inset 3px 0 0 #7fe39a;
}
.tour-dispatch-item.bad {
  box-shadow: inset 3px 0 0 #ff7b7b;
}
.tour-dispatch-item img {
  width: 1.9rem;
  height: 1.9rem;
  flex: none;
  border-radius: 0.4rem;
  object-fit: cover;
}
.tour-couch {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'stats stats'
    'backrest backrest'
    'sofa sofa'
    'actions actions';
  gap: 0.25rem;
  justify-self: center;
  width: min(100% - 1rem, 58rem);
  margin: 0.2rem 0 0.4rem;
  padding: 0.35rem 0.5rem 0.45rem;
  border: 2px solid rgb(232 180 90 / 0.6);
  border-radius: 1.4rem 1.4rem 0.8rem 0.8rem;
  background:
    radial-gradient(
        circle at 12% 30%,
        rgb(255 255 255 / 0.09) 0 2px,
        transparent 3px
      )
      0 0 / 1.6rem 1.6rem,
    linear-gradient(180deg, var(--velvet-hi), var(--velvet) 55%, #4a0a14);
  box-shadow:
    0 0 0 4px rgb(140 220 255 / 0.18),
    0 0 28px rgb(140 220 255 / 0.25),
    0 10px 24px rgb(0 0 0 / 0.6);
}
.tour-couch-stats {
  grid-area: stats;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 0.8rem;
}
.tour-couch-stats b {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.95rem;
}
.tour-sofa {
  grid-area: sofa;
  display: flex;
  justify-content: center;
  gap: 0.3rem;
}
.tour-seat {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  width: clamp(3.1rem, 10cqw, 5.4rem);
  aspect-ratio: 4 / 5;
  max-height: 16cqh;
  overflow: hidden;
  border: 2px solid rgb(0 0 0 / 0.35);
  border-radius: 0.9rem 0.9rem 0.4rem 0.4rem;
  background: radial-gradient(circle at 50% 30%, #b0223a, #5c0c18);
  box-shadow: inset 0 -6px 10px rgb(0 0 0 / 0.35);
}
.tour-seat img {
  position: absolute;
  z-index: 0;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
.tour-seat small {
  position: relative;
  z-index: 1;
  width: 100%;
  overflow: hidden;
  background: rgb(0 0 0 / 0.6);
  font-size: 0.58rem;
  text-align: center;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tour-seat.captain {
  border-color: var(--brass);
}
.tour-seat.away {
  border-color: #9ff0ff;
  box-shadow:
    0 0 0 3px rgb(159 240 255 / 0.5),
    0 0 14px #9ff0ff;
  transform: translateY(-4px);
}
.tour-seat.tired img {
  filter: grayscale(0.8) brightness(0.6);
}
.tour-seat.empty small {
  background: none;
  opacity: 0.7;
}
.tour-seat.stranded {
  opacity: 0.55;
  border-style: dashed;
  border-color: #ff7b7b;
}
.tour-zz {
  position: absolute;
  z-index: 1;
  top: 0.1rem;
  right: 0.25rem;
  font-weight: 900;
  color: #cfe8ff;
  text-shadow: 0 0 4px #000;
}
.tour-backrest {
  grid-area: backrest;
  display: flex;
  justify-content: center;
  gap: 0.3rem;
}
.tour-attachment {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  height: 1.7rem;
  padding: 0 0.4rem 0 0.15rem;
  border: 1px dashed rgb(232 180 90 / 0.7);
  border-radius: 999px;
  background: rgb(0 0 0 / 0.35);
  font-size: 0.6rem;
}
.tour-attachment img {
  width: 1.4rem;
  height: 1.4rem;
  border-radius: 50%;
  object-fit: cover;
}
.tour-couch-actions {
  grid-area: actions;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
}
.tour-clue {
  margin: 0;
  max-width: 100%;
  font-size: 0.66rem;
  font-style: italic;
  text-align: center;
}
.tour-clue.found {
  color: #9ff0d0;
}
.tour-chip {
  padding: 0.3rem 0.75rem;
  border: 2px solid var(--brass);
  border-radius: 999px;
  background: rgb(20 8 14 / 0.85);
  font-size: 0.75rem;
  font-weight: 700;
}
.tour-chip.gold,
.tour-chip[aria-pressed='true'] {
  background: var(--brass);
  color: #2a0d12;
}
.tour-chip.danger {
  border-color: #ff7b7b;
  background: #7a1020;
}
.tour-chip:disabled {
  opacity: 0.5;
}
.tour-panel,
.tour-setup,
.tour-guide {
  grid-row: 2 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 0;
  margin: 0.4rem;
  padding: 0.8rem;
  border: 2px solid rgb(232 180 90 / 0.5);
  border-radius: 1rem;
  background: rgb(8 6 16 / 0.82);
  text-align: center;
}
.tour-panel h2,
.tour-setup h2,
.tour-guide h2 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.15rem;
}
.tour-guide {
  justify-content: flex-start;
  overflow-y: auto;
  text-align: left;
}
.tour-guide ol {
  display: grid;
  gap: 0.4rem;
  max-width: 36rem;
  margin: 0;
  padding-left: 1.2rem;
  font-size: 0.85rem;
}
.tour-handoff img {
  width: 7rem;
  height: 7rem;
  border: 3px solid var(--brass);
  border-radius: 50%;
  object-fit: cover;
  object-position: top;
}
.tour-seat-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
}
.tour-couch-count {
  display: grid;
  min-width: 5.5rem;
  padding: 0.35rem 0.6rem;
  border: 2px solid rgb(232 180 90 / 0.5);
  border-radius: 0.8rem;
  background: rgb(141 20 36 / 0.5);
}
.tour-couch-count[aria-pressed='true'] {
  border-color: var(--brass);
  background: var(--velvet-hi);
}
.tour-modes {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
}
.tour-mode {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: clamp(8rem, 26cqw, 15rem);
  aspect-ratio: 4 / 3;
  padding: 0.5rem;
  overflow: hidden;
  border: 3px solid var(--brass);
  border-radius: 1rem;
  text-align: left;
  box-shadow: 0 8px 20px rgb(0 0 0 / 0.6);
}
.tour-mode img {
  position: absolute;
  z-index: -2;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.tour-mode::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: 45% 0 0;
  background: linear-gradient(180deg, transparent, rgb(10 4 8 / 0.95));
}
.tour-mode b {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1rem;
}
.tour-mode small {
  font-size: 0.66rem;
}
.tour-note {
  margin: 0;
  font-size: 0.72rem;
  opacity: 0.85;
}
.tour-inbox {
  display: grid;
  gap: 0.3rem;
  width: min(100%, 26rem);
}
.tour-inbox-row {
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0.7rem;
  border: 1px solid rgb(232 180 90 / 0.5);
  border-radius: 0.6rem;
  background: rgb(20 8 14 / 0.8);
}
.tour-inbox-row.your-turn {
  border-color: var(--brass);
  background: var(--velvet);
}
.tour-notice {
  position: absolute;
  bottom: 0.4rem;
  left: 50%;
  margin: 0;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.75);
  font-size: 0.72rem;
  transform: translateX(-50%);
}
@container (max-width: 560px) {
  .tour-title small,
  .tour-rounds {
    display: none;
  }
  .tour-rival {
    padding-right: 0.35rem;
  }
  .tour-rival img,
  .tour-medal-blank {
    width: 1.7rem;
    height: 1.7rem;
  }
  .tour-card {
    width: clamp(5rem, 29cqw, 7rem);
  }
  .tour-dispatch-item:not(:last-child) {
    display: none;
  }
}
@container (max-height: 620px) {
  .tour-card {
    max-height: 34cqh;
  }
  .tour-seat {
    max-height: 13cqh;
  }
}
</style>
