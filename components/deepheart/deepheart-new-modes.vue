<template>
  <section
    class="delve-console"
    :class="{
      'delve-setup': kind === 'setup',
      'delve-complete': board?.result || board?.classDraft,
      'delve-v6': board?.fourClassCrew && !board.classDraft && !board.result,
    }"
    data-testid="dh-new-modes"
  >
    <div class="delve-stage">
      <img v-if="sceneArt" :src="sceneArt" alt="" class="scene-art" />
      <div class="scene-shade" />
      <div class="stage-content">
        <div class="status-line">
          <button class="btn btn-sm btn-ghost" @click="emit('back')">
            ◀ Menu
          </button>
          <button
            class="btn btn-sm btn-ghost"
            data-testid="dh-mode-help"
            @click="helpOpen = true"
          >
            How to play
          </button>
          <span>Versus</span>
          <span v-if="board" class="turn-ribbon" data-testid="dh-turn-ribbon">
            <template v-if="board.round"
              >Round {{ board.round }}/9 · Layer {{ board.depth }} ·
            </template>
            {{
              board.result
                ? 'Finished'
                : board.active
                  ? recapName(board.active) +
                    (board.active === ownSeat ? 'r turn' : '’s turn')
                  : 'Drafting'
            }}
          </span>
        </div>
        <div
          v-if="kind === 'setup'"
          class="online-lobby versus-setup"
          data-testid="dh-versus-setup"
        >
          <header class="setup-head">
            <h2>Choose your rivals</h2>
            <p>Tap a seat: empty, CPU delver or friend.</p>
          </header>
          <DeepheartSeatSplit
            v-model:seats="seats"
            class="setup-split"
            :friends="friends"
            :you-name="userStore.username"
            :you-avatar="userStore.avatarImage"
            :busy="onlineBusy"
          />
          <div class="setup-actions">
            <button
              class="dh-go"
              data-testid="dh-versus-start"
              :disabled="onlineBusy || !opponents.length"
              @click="startVersus"
            >
              Begin the delve · {{ opponents.length + 1 }} seats
            </button>
            <button
              v-if="hasCpuSave"
              class="setup-continue"
              data-testid="dh-versus-continue"
              @click="continueCpu"
            >
              Continue your CPU delve
            </button>
          </div>
          <p v-if="online.account.value === null">
            Sign in to delve against CPU rivals or friends.
          </p>
          <template v-if="inbox.length">
            <h3>Your expeditions</h3>
            <div class="online-inbox kr-scroll">
              <button
                v-for="match in inbox"
                :key="match.id"
                class="seat-tag"
                :disabled="onlineBusy"
                @click="openOnline(match.id)"
              >
                {{ matchLabel(match.turn) }} · {{ match.seats.length }} seats ·
                Move {{ match.revision }}
              </button>
            </div>
          </template>
        </div>
        <div
          v-else-if="
            onlineMode && (!onlineMatch || onlineMatch.status === 'lobby')
          "
          class="online-lobby"
        >
          <template v-if="online.account.value === null">
            <h2>Online Delve</h2>
            <p>Sign in to invite friends and resume your games.</p>
          </template>
          <template v-else-if="!onlineMatch">
            <h2>Choose your rivals</h2>
            <DeepheartSeatSplit
              v-model:seats="seats"
              class="setup-split"
              :friends="friends"
              :you-name="userStore.username"
              :you-avatar="userStore.avatarImage"
              :busy="onlineBusy"
            />
            <button
              class="btn btn-sm btn-primary"
              :disabled="onlineBusy || !opponents.length"
              @click="online.create(opponents)"
            >
              Create expedition
            </button>
            <h3>Match inbox</h3>
            <div class="online-inbox kr-scroll">
              <button
                v-for="match in inbox"
                :key="match.id"
                class="btn btn-sm btn-outline"
                :disabled="onlineBusy"
                @click="online.open(match.id)"
              >
                {{ matchLabel(match.turn) }} · {{ match.seats.length }} seats ·
                Move {{ match.revision }}
              </button>
              <p v-if="!inbox.length">No matches yet.</p>
            </div>
          </template>
          <template v-else>
            <h2>Gather your party</h2>
            <div class="online-seats">
              <span
                v-for="seat in onlineMatch.seats"
                :key="seat.id"
                class="seat-tag"
                >{{
                  seat.id === onlineMatch.seatId
                    ? 'You'
                    : seat.kind === 'cpu'
                      ? 'CPU'
                      : 'Friend'
                }}
                · {{ seat.accepted ? 'Ready' : 'Invited' }}</span
              >
            </div>
            <button
              v-if="!onlineMatch.accepted"
              class="btn btn-primary"
              :disabled="onlineBusy"
              @click="online.lifecycle('accept')"
            >
              Accept invitation
            </button>
            <button
              v-if="onlineMatch.owner"
              class="btn btn-primary"
              :disabled="onlineBusy || !lobbyReady"
              @click="online.lifecycle('start')"
            >
              Start match
            </button>
            <p v-if="!lobbyReady">
              The host starts when all invited players accept.
            </p>
            <button
              class="btn btn-sm"
              :disabled="onlineBusy"
              @click="closeOnline"
            >
              Back to inbox
            </button>
          </template>
        </div>
        <div
          v-else-if="!record && !onlineMode"
          class="online-lobby versus-setup"
        >
          <header class="setup-head">
            <h2>Choose your rivals</h2>
            <p>Tap a seat to fill or empty it.</p>
          </header>
          <DeepheartSeatSplit
            v-model:seats="seats"
            class="setup-split"
            :friends="[]"
            :you-name="userStore.username"
            :you-avatar="userStore.avatarImage"
          />
          <div class="setup-actions">
            <button
              class="dh-go"
              data-testid="dh-cpu-start"
              @click="startCpu(opponents.length + 1)"
            >
              Begin the delve · {{ opponents.length + 1 }} seats
            </button>
          </div>
        </div>
        <div
          v-else-if="board?.classDraft && onlineMatch?.status !== 'resigned'"
          class="class-draft"
          data-testid="dh-class-draft"
        >
          <header>
            <h2>Choose your crew · {{ board.classDraft.picked.length }}/4</h2>
            <p>
              {{
                board.active === ownSeat
                  ? 'Pick one delver per class'
                  : 'Waiting for rivals'
              }}
            </p>
          </header>
          <div class="class-columns kr-scroll">
            <section
              v-for="column in draftColumns"
              :key="column.crewClass"
              class="class-column"
            >
              <h3>{{ column.crewClass }}</h3>
              <div v-if="column.picked" class="draft-delver">
                <img
                  :src="art(column.picked.artKey)"
                  :alt="column.picked.name"
                />
                <strong>{{ column.picked.name }} · Selected</strong>
              </div>
              <button
                v-for="delver in column.options"
                :key="delver.id"
                class="draft-delver"
                :disabled="busy || onlineBusy || board.active !== ownSeat"
                @click="
                  choose({
                    key: delver.id,
                    title: delver.name,
                    detail: '',
                    command: { type: 'hero', id: delver.id },
                  })
                "
              >
                <img :src="art(delver.artKey)" :alt="delver.name" />
                <strong>{{ delver.name }}</strong>
                <small
                  >{{ delver.signature.name }} ·
                  {{
                    delver.signature.effects
                      .map(
                        (effect) => '+' + effect.amount + ' ' + effect.resource,
                      )
                      .join(' · ')
                  }}</small
                >
                <small>2 × {{ V6_STAPLES[delver.crewClass].name }}</small>
                <small>{{
                  passiveText(delver.passive.key, delver.passive.amount)
                }}</small>
              </button>
            </section>
          </div>
          <p v-if="error || onlineError" role="alert">
            {{ error || onlineError }}
          </p>
        </div>
        <div v-else-if="board" class="stage-focus competitive">
          <div
            v-if="!board.result"
            class="rival-strip"
            data-testid="dh-rival-strip"
            aria-label="Crew standings"
          >
            <button
              v-for="player in board.players"
              :key="player.id"
              type="button"
              class="rival"
              :class="{ 'rival-active': board.active === player.id }"
              :aria-label="
                recapName(player.id) +
                ' · ' +
                player.score +
                (board.trophies ? ' renown' : ' points')
              "
              :aria-current="board.active === player.id ? 'true' : undefined"
              @click="openRival(player.id)"
            >
              <span v-if="board.fourClassCrew" class="crew-portraits">
                <img
                  v-for="id in player.crew"
                  :key="id"
                  :src="art('cast:' + id)"
                  alt=""
                />
              </span>
              <img
                v-else-if="player.hero"
                :src="art('cast:' + player.hero)"
                alt=""
              />
              <span
                >{{
                  player.id === ownSeat ? 'You' : 'Rival ' + player.id.slice(-1)
                }}
                · {{ player.score }}
                {{ board.trophies ? 'renown' : 'pts' }}</span
              >
            </button>
          </div>
          <div
            v-if="!board.result && rivalFeed.length"
            class="rival-feed"
            data-testid="dh-rival-feed"
            aria-live="polite"
          >
            <span v-for="entry in rivalFeed" :key="entry.revision">
              {{ recapName(entry.seatId) }} {{ describeDelveAction(entry) }}
            </span>
          </div>
          <div v-if="onlineMatch?.status === 'resigned'" class="opening">
            <h2>Match ended by resignation</h2>
          </div>
          <div
            v-else-if="board.result"
            class="results-panel"
            data-testid="dh-results"
          >
            <header class="results-title">
              <h2>{{ resultHeadline }}</h2>
              <p v-if="board.resultDetails">
                {{
                  board.resultDetails.reason === 'hollow-king'
                    ? 'The Hollow King fell'
                    : board.resultDetails.reason === 'dungeon-empty'
                      ? 'Dungeon cleared'
                      : 'The lanterns burned out'
                }}
                · Round {{ board.resultDetails.round }}
              </p>
            </header>
            <div class="podium kr-scroll">
              <article
                v-for="score in board.result.scores"
                :key="score.id"
                class="podium-seat"
                :class="{
                  'podium-winner': board.result.winners.includes(score.id),
                }"
              >
                <div class="podium-portraits">
                  <img
                    v-for="hero in resultCrew(score.id)"
                    :key="hero"
                    :src="art('cast:' + hero)"
                    :alt="
                      CHARACTERS.find((character) => character.id === hero)
                        ?.name ?? hero
                    "
                  />
                </div>
                <strong>{{ recapName(score.id) }}</strong>
                <span v-if="board.result.winners.includes(score.id)">
                  {{
                    board.result.winners.length > 1 ? 'Joint winner' : 'Winner'
                  }}
                </span>
                <b class="podium-score"
                  >{{ score.score }} {{ board.trophies ? 'renown' : 'pts' }}</b
                >
                <template v-if="board.trophies && resultDetail(score.id)">
                  <div class="renown-breakdown">
                    <span
                      v-for="layer in resultDetail(score.id)?.layers"
                      :key="layer.depth"
                      >L{{ layer.depth }} · {{ layer.renown }}</span
                    >
                    <span
                      >Bosses · {{ resultDetail(score.id)?.bossRenown }}</span
                    >
                    <template v-if="board.fourClassCrew">
                      <span data-testid="dh-gear-renown"
                        >Gear · {{ resultDetail(score.id)?.gearRenown }}</span
                      >
                      <span data-testid="dh-magic-renown"
                        >Magic · {{ resultDetail(score.id)?.magicRenown }}</span
                      >
                    </template>
                  </div>
                  <div class="result-highlights">
                    <span
                      v-for="(trophy, index) in resultDetail(score.id)
                        ?.highlights"
                      :key="trophy.id + '-' + index"
                      :title="trophy.name + ' · ' + trophy.renown + ' renown'"
                    >
                      <img :src="art(trophy.artKey)" :alt="trophy.name" />
                      <small>+{{ trophy.renown }}</small>
                    </span>
                  </div>
                </template>
              </article>
            </div>
            <footer class="result-actions">
              <span
                v-if="resultRecord"
                class="result-record"
                data-testid="dh-result-record"
              >
                Record: {{ recordLabel(resultRecord) }}
              </span>
              <button
                v-if="onlineMode"
                class="btn btn-primary"
                :disabled="onlineBusy"
                @click="online.lifecycle('rematch')"
              >
                Rematch
              </button>
              <button v-else class="btn btn-primary" @click="playAgain">
                Play again
              </button>
              <button class="btn" @click="emit('back')">Back</button>
            </footer>
          </div>
          <DeepheartV6Table
            v-else-if="board.fourClassCrew"
            :board="board"
            :commands="tableCommands"
            :disabled="busy || onlineBusy"
            @command="chooseTableCommand"
            @inspect="inspect = $event"
          />
          <div v-else class="monster-row">
            <div
              v-for="enemy in board.monsters"
              :key="enemy.id"
              class="enemy-focus"
            >
              <img :src="enemyImage(enemy.id)" :alt="enemy.name" />
              <div class="enemy-caption">
                <strong>{{ enemy.name }}</strong
                ><span v-if="board.trophies"
                  >Strength {{ enemy.hp }} · {{ enemy.renown }} renown{{
                    enemy.prize ? ' · free upgrade' : ''
                  }}</span
                ><span v-else
                  >{{ enemy.hp }} HP · {{ enemy.attack }} attack</span
                >
              </div>
            </div>
          </div>
        </div>
        <div
          v-if="board?.own && !board.result"
          class="meters"
          data-testid="dh-versus-meters"
        >
          {{ board.fourClassCrew ? 'Free turn order' : board.own.phase }} ·
          Actions {{ board.own.actions }} · Attack {{ board.own.attack }} ·
          Guard {{ board.own.guard }} · Gold
          {{ board.own.gold }}
          <template v-if="board.trophies">
            · Buys {{ board.own.buys }} · Renown {{ ownPlayer?.score ?? 0
            }}<template v-if="ownPlayer?.upgrades">
              · Free upgrades {{ ownPlayer.upgrades }}</template
            >
          </template>
          <template v-else> · XP {{ board.own.xp }}</template>
        </div>
      </div>
    </div>
    <div
      v-if="
        kind !== 'setup' &&
        !board?.result &&
        (!board?.classDraft || onlineMatch?.status === 'resigned')
      "
      class="choice-deck"
      :class="{ 'v6-controls': board?.fourClassCrew }"
    >
      <div class="deck-controls">
        <template v-if="onlineMode && onlineMatch">
          <span
            >{{ matchLabel(onlineMatch.turn) }} · Move
            {{ onlineMatch.revision }}</span
          >
          <button
            v-if="online.recap.value.length"
            class="btn btn-xs"
            data-testid="dh-online-recap"
            @click="recapOpen = true"
          >
            Catch up ({{ online.recap.value.length }})
          </button>
          <button
            class="btn btn-xs"
            :disabled="onlineBusy"
            @click="closeOnline"
          >
            Inbox
          </button>
          <button
            v-if="finished"
            class="btn btn-xs btn-primary"
            :disabled="onlineBusy"
            @click="online.lifecycle('rematch')"
          >
            Rematch
          </button>
          <button
            v-else-if="!resignConfirm"
            class="btn btn-xs"
            @click="resignConfirm = true"
          >
            Resign / decline
          </button>
          <template v-else>
            <button
              class="btn btn-xs btn-error"
              :disabled="onlineBusy"
              @click="confirmResign"
            >
              Confirm
            </button>
            <button class="btn btn-xs" @click="resignConfirm = false">
              Cancel
            </button>
          </template>
        </template>
        <template v-if="!board?.fourClassCrew">
          <button class="btn btn-xs" :disabled="page === 0" @click="page--">
            ◀
          </button>
          <span>{{ page + 1 }}/{{ pageCount }}</span>
          <button
            class="btn btn-xs"
            :disabled="page + 1 >= pageCount"
            @click="page++"
          >
            ▶
          </button>
          <button
            v-if="record || onlineBoard"
            class="btn btn-xs btn-ghost"
            @click="showDeck = !showDeck"
          >
            <img
              :src="art('deckbuilding/cards/player-back')"
              alt=""
              class="h-6 w-4 rounded-sm object-cover"
            />
            {{ showDeck ? 'Actions' : 'Deck / tiers' }}
          </button>
        </template>
        <button
          v-if="finished && !onlineMode"
          class="btn btn-sm btn-primary"
          @click="restart"
        >
          New run
        </button>
      </div>
      <div v-if="!board?.fourClassCrew && showDeck" class="deck-gallery">
        <button
          v-for="card in visibleCollection"
          :key="card.id"
          class="game-card"
          @click="inspect = card.family"
        >
          <img
            v-if="cardArt(card.family, card.tier)"
            :src="cardArt(card.family, card.tier)"
            alt=""
          />
          <span v-else class="unrendered">Art rendering</span>
          <span class="card-label"
            >{{ face(card.family, card.tier).name }} · {{ card.tier }}</span
          >
        </button>
      </div>
      <div
        v-else-if="!board?.fourClassCrew"
        class="deck-gallery"
        data-testid="dh-mode-choices"
      >
        <button
          v-for="choice in visibleChoices"
          :key="choice.key"
          class="game-card"
          :disabled="busy || onlineBusy"
          @click="choose(choice)"
        >
          <img
            v-if="choice.image"
            :src="choice.image"
            alt=""
            :class="{ portrait: choice.portrait }"
          />
          <span v-else class="unrendered">{{
            choice.family ? 'Art rendering' : 'Choose'
          }}</span>
          <span class="card-label"
            ><strong>{{ choice.title }}</strong
            ><small>{{ choice.detail }}</small></span
          >
        </button>
      </div>
      <p v-if="error || onlineError" role="alert" class="error-line">
        {{ error || onlineError }}
      </p>
    </div>
    <DeepheartRivalDialog
      :rival="selectedRival"
      :name="selectedRival ? recapName(selectedRival.id) : ''"
      :trophies="!!board?.trophies"
      @close="rivalId = null"
    />
    <DeepheartModeHelp
      v-if="helpOpen"
      :mode="kind === 'setup' ? 'cpu' : kind"
      @close="helpOpen = false"
    />
    <DeepheartOnlineRecap
      v-if="onlineMatch"
      :key="onlineMatch.id"
      :open="recapOpen"
      :entries="online.recap.value"
      :omitted="online.recapOmitted.value"
      :portrait="recapArt"
      :seat-name="recapName"
      @close="closeRecap"
    />
    <div
      v-if="inspect"
      class="tier-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Card evolutions"
    >
      <div class="tier-panel">
        <button class="btn btn-sm" @click="inspect = null">Close</button>
        <div class="tier-grid">
          <div v-for="tier in tiers" :key="tier" class="tier-card">
            <img
              v-if="cardArt(inspect, tier)"
              :src="cardArt(inspect, tier)"
              alt=""
            />
            <div v-else class="unrendered">Art rendering</div>
            <strong>{{ face(inspect, tier).name }}</strong>
            <small>Tier {{ tier }} · {{ effects(inspect, tier) }}</small>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { describeDelveAction } from '~/utils/deepheart/turnRecap'
import type { OnlineRecapEntry } from '~/utils/multiplayer/onlineMatchClient'
import DeepheartModeHelp from './deepheart-mode-help.vue'
import DeepheartRivalDialog from './deepheart-rival-dialog.vue'
import DeepheartSeatSplit, { type Seat } from './deepheart-seat-split.vue'
import DeepheartV6Table from './deepheart-v6-table.vue'
import {
  newDelveAudioMood,
  newDelveActionCue,
  type DeepheartMood,
  type DeepheartCue,
} from '~/utils/deepheart/sound'
import { useDeepheartStore } from '~/stores/deepheartStore'
import {
  matchRecord,
  recordLabel,
  type RecordBucket,
} from '~/utils/deepheart/matchRecords'
import { useUserStore } from '~/stores/userStore'
import { useOnlineGameMatch } from '~/stores/helpers/onlineGameMatch'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import {
  CREW_DELVERS,
  DELVE_HEROES,
  DELVE_MONSTERS,
  trophyRenown,
} from '~/utils/deepheart/deckbuilding/delveCatalog'
import {
  V6_CREW,
  V6_STAPLES,
  v6SpecialText,
} from '~/utils/deepheart/deckbuilding/v6Catalog'
import {
  V6_CLASSES,
  v6Card,
  V6_PLAYABLE_FAMILIES,
} from '~/utils/deepheart/deckbuilding/v6Crew'
import type { CardTier } from '~/utils/deepheart/deckbuilding/deckEngine'
import { CHARACTERS, ROLES } from '~/utils/deepheart/roster'
import {
  competitiveRulesFor,
  UPGRADE_GOLD,
  type DelveCommand,
} from '~/utils/deepheart/deckbuilding/competitiveDelve'
import {
  createMatch,
  applyHumanCommand,
  applyNextCpuCommand,
  matchPlayerView,
  replayMatch,
  type MatchConfig,
} from '~/utils/multiplayer/match'

// Solo Delve is retired (Silas, 2026-12-07 PT: "We should just kill solo
// delve"); single matches against CPUs or friends are the game.
// 'versus' opens the rival-seat screen (Silas, 2026-12-06 PT: "Versus delve
// and online are the same, you can choose humans or cpus, the next screen
// should handle that"); all-CPU seats play locally, any friend goes online.
// 'cpu' and 'online' still enter those boards directly.
const props = defineProps<{ mode: 'versus' | 'cpu' | 'online' }>()
const kind = ref<'setup' | 'cpu' | 'online'>(
  props.mode === 'versus' ? 'setup' : props.mode,
)
const hasCpuSave = ref(false)
const emit = defineEmits<{
  back: []
  mood: [mood: DeepheartMood]
  cue: [cue: DeepheartCue]
}>()
const helpOpen = ref(false)
type LocalMatch = ReturnType<typeof newCpuMatch>
const record = shallowRef<LocalMatch | null>(null)
const activeRules = computed(() => competitiveRulesFor(record.value?.config))
const page = ref(0)
const busy = ref(false)
const error = ref('')
const showDeck = ref(false)
const inspect = ref<string | null>(null)
const tiers = [1, 2, 3] as const
const PAGE_SIZE = 5
const store = useDeepheartStore()
const userStore = useUserStore()
const playerId = computed(() => userStore.authenticatedUserId)
const onlineRules = competitiveRulesFor()
const online = useOnlineGameMatch<
  ReturnType<typeof onlineRules.playerView>,
  DelveCommand
>(onlineRules.game)
const {
  current: onlineMatch,
  inbox,
  friends,
  busy: onlineBusy,
  error: onlineError,
} = online
const onlineMode = computed(() => kind.value === 'online')
const onlineBoard = computed(() =>
  onlineMode.value ? (onlineMatch.value?.board ?? null) : null,
)
const ownSeat = computed(() =>
  onlineMode.value ? onlineMatch.value?.seatId : 'human',
)
// deepheart/t-037: three rival quadrants, each Empty, CPU or a friend.
const seats = ref<Seat[]>(['cpu', null, null])
const opponents = computed(() =>
  seats.value.filter((seat): seat is number | 'cpu' => seat !== null),
)
function matchLabel(turn: string) {
  return turn === 'your-turn'
    ? 'Your turn'
    : turn === 'waiting'
      ? 'Waiting for rivals'
      : turn === 'invited'
        ? 'Invitation / lobby'
        : 'Finished'
}
const lobbyReady = computed(
  () =>
    !!onlineMatch.value?.owner &&
    onlineMatch.value.seats.every((seat) => seat.accepted),
)
const recapOpen = ref(false)
function closeRecap() {
  recapOpen.value = false
  online.dismissRecap()
}
function recapArt(seatId: string) {
  const hero = board.value?.players.find((player) => player.id === seatId)?.hero
  return hero ? art('cast:' + hero) : art('deckbuilding/cards/encounter-back')
}
function recapName(seatId: string) {
  if (seatId === ownSeat.value) return 'You'
  const hero = board.value?.players.find((player) => player.id === seatId)?.hero
  return CHARACTERS.find((entry) => entry.id === hero)?.name ?? 'Rival'
}
watch(
  () => onlineMatch.value?.id,
  () => {
    recapOpen.value = false
  },
)
const resignConfirm = ref(false)
function confirmResign() {
  resignConfirm.value = false
  void online.lifecycle('resign')
}
const board = computed(() =>
  onlineMode.value
    ? onlineBoard.value
    : record.value && playerId.value !== null
      ? (matchPlayerView(record.value, activeRules.value, playerId.value)
          ?.board ?? null)
      : null,
)
watch(
  onlineMatch,
  (match) => {
    if (match?.status === 'finished') store.recordOnlineMatch(match)
  },
  { immediate: true },
)
const rivalId = ref<string | null>(null)
const selectedRival = computed(() =>
  board.value?.players.find((player) => player.id === rivalId.value),
)
function openRival(id: string) {
  rivalId.value = id
}
const localFeed = shallowRef<OnlineRecapEntry[]>([])
const onlineFeed = shallowRef<OnlineRecapEntry[]>([])
const meaningful = (entry: OnlineRecapEntry) =>
  !!entry.outcome && !['end', 'draft'].includes(entry.outcome.kind)
watch(
  () => onlineMatch.value?.id,
  () => {
    onlineFeed.value = []
  },
)
watch(online.recap, (entries) => {
  const fresh = entries.filter(
    (entry) => entry.seatId !== ownSeat.value && meaningful(entry),
  )
  if (fresh.length)
    onlineFeed.value = [
      ...new Map(
        [...onlineFeed.value, ...fresh].map((entry) => [entry.revision, entry]),
      ).values(),
    ].slice(-3)
})
const rivalFeed = computed(() =>
  onlineMode.value ? onlineFeed.value : localFeed.value.slice(-3),
)
const resultRecord = computed(() => {
  if (!board.value?.result || playerId.value === null) return null
  const bucket: RecordBucket = onlineMode.value
    ? 'online'
    : (('cpu-' + (record.value?.config.seats.length ?? 2)) as RecordBucket)
  return matchRecord(store.chronicle.matchReceipts, playerId.value, bucket)
})
const resultHeadline = computed(() => {
  const result = board.value?.result
  if (!result) return ''
  if (!result.winners.includes(ownSeat.value ?? '')) return 'The rivals prevail'
  return result.winners.length > 1 ? 'A shared victory' : 'Victory'
})
const resultCrew = (id: string) =>
  board.value?.players.find((player) => player.id === id)?.crew ?? []
const resultDetail = (id: string) =>
  board.value?.resultDetails?.crews.find((entry) => entry.id === id)
function playAgain() {
  const count = record.value?.config.seats.length
  if (!count) return
  page.value = 0
  showDeck.value = false
  startCpu(count)
}
const draftColumns = computed(() => {
  const draft = board.value?.classDraft
  if (!draft) return []
  return V6_CLASSES.map((crewClass) => {
    const picked = V6_CREW.find(
      (delver) =>
        delver.crewClass === crewClass && draft.picked.includes(delver.id),
    )
    return {
      crewClass,
      picked,
      options: picked
        ? []
        : V6_CREW.filter((delver) =>
            draft.offers[crewClass].includes(delver.id),
          ),
    }
  })
})
function passiveText(key: string, amount: number) {
  const [, kind, resource] = key.split('-')
  return 'First ' + kind + ' each turn: +' + amount + ' ' + resource
}
const ownPlayer = computed(() =>
  board.value?.players.find((entry) => entry.id === ownSeat.value),
)
const finished = computed(
  () =>
    !!board.value?.result ||
    (onlineMode.value &&
      ['finished', 'resigned'].includes(onlineMatch.value?.status ?? '')),
)
watch(
  () => newDelveAudioMood(board.value, finished.value),
  (mood) => emit('mood', mood),
  { immediate: true },
)
function actionCue(command: string) {
  const outcome = board.value?.result
    ? board.value.result.winners.includes(ownSeat.value ?? '')
      ? 'victory'
      : 'defeat'
    : null
  emit('cue', newDelveActionCue(command, outcome))
}
const sceneArt = computed(() =>
  art(
    (record.value || onlineBoard.value) && !board.value?.classDraft
      ? 'room:fight'
      : 'premise',
  ),
)
const family = (id: string) =>
  V6_PLAYABLE_FAMILIES.find((entry) => entry.id === id)!
const face = (id: string, tier: CardTier) => family(id).tiers[tier - 1]!
const cardArt = (id: string, tier: CardTier) => art(face(id, tier).artKey)
const effects = (id: string, tier: CardTier) =>
  [
    ...face(id, tier).effects.map(
      (effect) => '+' + effect.amount + ' ' + effect.resource,
    ),
    v6SpecialText(v6Card(id)),
  ]
    .filter(Boolean)
    .join(' · ') || 'No effect'
const monsterName = (id: string) =>
  DELVE_MONSTERS.find((entry) => entry.id === id)?.name ?? id
const enemyImage = (id: string) => art('enemy:' + id) ?? art('boss-plate:' + id)
const collection = computed(() => board.value?.own?.collection ?? [])
const visibleCollection = computed(() =>
  collection.value.slice(page.value * PAGE_SIZE, (page.value + 1) * PAGE_SIZE),
)
type Choice = {
  key: string
  title: string
  detail: string
  image?: string
  family?: string
  command?: DelveCommand
  portrait?: boolean
}
/** Role and the two cards that set this delver's deck apart. */
function heroDetail(id: string): string {
  const hero = DELVE_HEROES.find((entry) => entry.id === id)
  const role = CHARACTERS.find((entry) => entry.id === id)?.role
  const signature = (hero?.starter.slice(-2) ?? [])
    .map((card) => face(card, 1).name)
    .join(', ')
  return [role ? ROLES[role].label : '', signature].filter(Boolean).join(' · ')
}
function crewDetail(id: string): string {
  const delver = CREW_DELVERS.find((entry) => entry.id === id)
  if (!delver) return heroDetail(id)
  const cards = delver.starter.map((card) => face(card, 1).name).join(', ')
  return ROLES[delver.role].label + ' · ' + cards
}
function cardChoice(
  command: DelveCommand,
  id: string,
  tier: CardTier,
  prefix = '',
  detail?: string,
): Choice {
  return {
    key: JSON.stringify(command),
    title: prefix + face(id, tier).name,
    detail: detail ?? effects(id, tier),
    image: cardArt(id, tier),
    family: id,
    command,
  }
}
const choices = computed<Choice[]>(() => {
  if (!onlineMode.value && !record.value) return []
  const view = onlineMode.value
    ? onlineMatch.value
    : record.value && playerId.value !== null
      ? matchPlayerView(record.value, activeRules.value, playerId.value)
      : null
  if (!view) return []
  return view.legalActions.map((command) => {
    if (command.type === 'hero') {
      if (view.board?.fourClassCrew) {
        const delver = V6_CREW.find((entry) => entry.id === command.id)!
        return {
          key: command.id,
          title: delver.name,
          detail:
            delver.signature.name + ' · ' + V6_STAPLES[delver.crewClass].name,
          image: art(delver.artKey),
          portrait: true,
          command,
        }
      }
      const hero = DELVE_HEROES.find((entry) => entry.id === command.id)!
      const crewDraft = !!view.board?.crewDraft
      const picked =
        view.board?.players.find((entry) => entry.id === view.seatId)?.crew
          .length ?? 0
      return {
        key: command.id,
        title: crewDraft
          ? hero.name + ' · crew ' + (picked + 1) + '/2'
          : hero.name,
        detail: crewDraft ? crewDetail(hero.id) : heroDetail(hero.id),
        image: art(hero.artKey),
        portrait: true,
        command,
      }
    }
    if (command.type === 'magic') {
      const item = v6Card(command.id)!
      return cardChoice(
        command,
        item.id,
        1,
        'Claim ',
        (view.board?.own?.magicPrice
          ? view.board.own.magicPrice + ' gold · '
          : 'Boss reward · ') +
          (item.magic?.effect.replaceAll('-', ' ') ?? '') +
          ' · ' +
          item.renown +
          ' renown',
      )
    }
    if (command.type === 'decline-magic')
      return {
        key: command.type,
        title: 'Decline magic item',
        detail: 'Keep your current deck',
        command,
      }
    if (command.type === 'spell-trash') {
      const card = collection.value.find((entry) => entry.id === command.id)!
      return cardChoice(
        command,
        card.family,
        card.tier,
        'Spell trash ',
        'Free · permanently remove',
      )
    }
    if (command.type === 'trash' || command.type === 'burn') {
      const card = collection.value.find((entry) => entry.id === command.id)!
      return cardChoice(
        command,
        card.family,
        card.tier,
        command.type === 'burn' ? 'Burn ' : 'Trash ',
        command.type === 'burn'
          ? '+' +
              (v6Card(card.family)?.burnGold ?? 0) +
              ' gold · permanently remove'
          : 'Pay 1 gold · permanently remove',
      )
    }
    if (command.type === 'play' || command.type === 'evolve') {
      const card = collection.value.find((entry) => entry.id === command.id)!
      const trophies = !!view.board?.trophies
      if (command.type === 'evolve' && trophies)
        return cardChoice(
          command,
          card.family,
          card.tier,
          'Upgrade ',
          (ownPlayer.value?.upgrades
            ? 'Free prize'
            : UPGRADE_GOLD[card.tier as 1 | 2] + ' gold + a buy') +
            ' → tier ' +
            (card.tier + 1) +
            ': ' +
            effects(card.family, (card.tier + 1) as CardTier),
        )
      return cardChoice(
        command,
        card.family,
        card.tier,
        command.type === 'evolve' ? 'Evolve ' : '',
        command.type === 'play' && trophyRenown(card.family)
          ? trophyRenown(card.family) +
              ' renown · free · ' +
              effects(card.family, card.tier)
          : undefined,
      )
    }
    if (command.type === 'buy')
      return cardChoice(
        command,
        command.id,
        1,
        'Buy ',
        family(command.id).cost +
          ' gold · ' +
          effects(command.id, 1) +
          ((v6Card(command.id)?.renown ?? 0)
            ? ' · ' + v6Card(command.id)!.renown + ' renown'
            : ''),
      )
    if (command.type === 'fight') {
      const target = view.board?.monsters.find(
        (entry) => entry.id === command.id,
      )
      return {
        key: command.id,
        title: 'Defeat ' + monsterName(command.id),
        detail:
          view.board?.trophies && target
            ? 'Spend ' +
              target.hp +
              ' attack · +' +
              target.renown +
              ' renown trophy · +' +
              Math.floor(target.loot / 2) +
              ' gold' +
              (target.prize ? ' · free upgrade' : '')
            : 'Attack monster',
        image: enemyImage(command.id),
        command,
      }
    }
    if (command.type === 'room') {
      const target = board.value?.rooms.find((entry) => entry.id === command.id)
      return {
        key: command.id,
        title:
          board.value?.rooms.find((entry) => entry.id === command.id)?.name ??
          command.id,
        detail:
          target && 'effect' in target
            ? 'Spend ' +
              target.guard +
              ' guard · ' +
              target.effect.replaceAll('-', ' ')
            : 'Explore room',
        image: art(
          target && 'artKey' in target ? target.artKey : 'room:choice',
        ),
        command,
      }
    }
    return {
      key: command.type,
      title: command.type === 'end' ? 'End turn' : 'Next phase',
      detail: 'Continue',
      image: art('room:choice'),
      command,
    }
  })
})
const tableCommands = computed(() =>
  choices.value.flatMap((choice) => (choice.command ? [choice.command] : [])),
)
function chooseTableCommand(command: DelveCommand) {
  const choice = choices.value.find(
    (entry) => JSON.stringify(entry.command) === JSON.stringify(command),
  )
  if (choice) void choose(choice)
}
const pageCount = computed(() =>
  Math.max(
    1,
    Math.ceil(
      (showDeck.value ? collection.value.length : choices.value.length) /
        PAGE_SIZE,
    ),
  ),
)
const visibleChoices = computed(() =>
  choices.value.slice(page.value * PAGE_SIZE, (page.value + 1) * PAGE_SIZE),
)
watch([pageCount, showDeck], () => {
  page.value = 0
})
function newCpuMatch(count: number, seed = Date.now()) {
  const userId = playerId.value
  if (userId === null) throw new Error('Sign in to start a competitive delve.')
  const rules = competitiveRulesFor()
  const config: MatchConfig = {
    id: 'local-delve-' + seed,
    game: rules.game,
    rulesVersion: rules.rulesVersion,
    contentVersion: rules.contentVersion,
    seed,
    seats: [
      { id: 'human', kind: 'human', userId },
      ...Array.from({ length: count - 1 }, (_, i) => ({
        id: 'cpu-' + (i + 1),
        kind: 'cpu' as const,
      })),
    ],
  }
  return createMatch(config, rules)
}
function save() {
  if (kind.value === 'online' || kind.value === 'setup') return
  try {
    store.writeModeSave(kind.value, record.value)
  } catch {
    error.value = 'Unable to save on this device.'
  }
}
function startCpu(count: number) {
  if (playerId.value === null) {
    error.value = 'Sign in to start a competitive delve.'
    return
  }
  localFeed.value = []
  record.value = newCpuMatch(count)
  save()
}
function restart() {
  localFeed.value = []
  record.value = null
  page.value = 0
  showDeck.value = false
  save()
}
function cpuTurns() {
  for (let i = 0; i < 1500 && record.value; i++) {
    const result = applyNextCpuCommand(record.value, activeRules.value)
    if (!result) return
    if (!result.ok) throw new Error(result.error)
    const event = result.record.events.at(-1)
    if (event) {
      const entry = {
        revision: event.revision,
        seatId: event.seatId,
        outcome:
          activeRules.value.publicActionRecap?.(result.record.state, event) ??
          null,
      }
      if (meaningful(entry))
        localFeed.value = [...localFeed.value, entry].slice(-3)
    }
    record.value = result.record
    save()
  }
}
async function choose(choice: Choice) {
  if (busy.value || onlineBusy.value) return
  if (onlineMode.value) {
    if (
      choice.command &&
      (await online.command(choice.command as DelveCommand))
    ) {
      page.value = 0
      actionCue(choice.command.type)
    }
    return
  }
  busy.value = true
  error.value = ''
  try {
    if (record.value && choice.command) {
      const current = record.value
      if (playerId.value === null) throw new Error('Sign in to continue.')
      const rules = competitiveRulesFor(current.config)
      const next = applyHumanCommand(current, rules, playerId.value, {
        matchId: current.config.id,
        game: rules.game,
        expectedRevision: current.revision,
        requestId: 'local-' + current.revision,
        command: choice.command,
      })
      if (!next.ok) throw new Error(next.error)
      record.value = next.record
      save()
      cpuTurns()
    }
    page.value = 0
    save()
    actionCue(choice.command?.type ?? 'hero')
  } catch (reason) {
    error.value =
      reason instanceof Error ? reason.message : 'Unable to play that move.'
  } finally {
    busy.value = false
  }
}
function cpuSaveRunning(): boolean {
  try {
    const raw = store.readModeSave('cpu')
    const saved = raw && raw !== 'null' ? JSON.parse(raw) : null
    return !!saved?.config && !saved.state?.finished
  } catch {
    return false
  }
}
async function startVersus() {
  error.value = ''
  if (opponents.value.every((seat) => seat === 'cpu')) {
    kind.value = 'cpu'
    startCpu(opponents.value.length + 1)
    return
  }
  kind.value = 'online'
  await online.create(opponents.value)
}
async function continueCpu() {
  kind.value = 'cpu'
  await restoreLocal()
}
async function openOnline(id: string) {
  kind.value = 'online'
  await online.open(id)
}
function closeOnline() {
  online.close()
  if (props.mode === 'versus') {
    kind.value = 'setup'
    hasCpuSave.value = cpuSaveRunning()
  }
}
async function restoreLocal() {
  try {
    if (kind.value === 'cpu') await userStore.initialize()
    const raw = store.readModeSave('cpu')
    if (!raw || raw === 'null') return
    const saved = JSON.parse(raw) as LocalMatch
    if (
      playerId.value === null ||
      !saved.config.seats.some(
        (seat) =>
          seat.kind === 'human' &&
          seat.id === 'human' &&
          seat.userId === playerId.value,
      )
    ) {
      error.value =
        'Sign in as the original player or start a new competitive delve.'
      return
    }
    record.value = replayMatch(
      saved.config,
      competitiveRulesFor(saved.config),
      saved.events,
    )
    cpuTurns()
    save()
  } catch {
    error.value = 'This local save is incompatible. Start a new run.'
  }
}
onMounted(async () => {
  if (kind.value === 'online') {
    await online.initialize()
    return
  }
  if (kind.value === 'setup') {
    await userStore.initialize()
    hasCpuSave.value = cpuSaveRunning()
    if (online.account.value !== null) await online.initialize()
    return
  }
  await restoreLocal()
})
</script>

<style scoped>
.delve-console {
  container-type: size;
  position: relative;
  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(108px, 40%);
  gap: 0.35rem;
  height: 100%;
  min-height: 0;
  color: #fff3d6;
  background: #160f1b;
  border: 1px solid #765b42;
  border-radius: 0.8rem;
  overflow: clip;
}
.delve-v6 {
  grid-template-rows: minmax(0, 1fr) auto;
}
.v6-controls {
  grid-template-rows: auto;
  padding: 0.15rem;
}
.delve-setup,
.delve-complete {
  grid-template-rows: minmax(0, 1fr);
}
.class-draft {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.4rem;
}
.class-draft header {
  text-align: center;
  text-shadow: 0 1px 4px #000;
}
.class-columns {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.4rem;
  overflow: auto;
  min-height: 0;
}
.class-column {
  display: grid;
  align-content: start;
  gap: 0.35rem;
  min-width: 0;
}
.class-column h3 {
  text-transform: capitalize;
  text-align: center;
  background: #160f1be8;
  padding: 0.25rem;
}
.draft-delver {
  display: grid;
  gap: 0.2rem;
  padding: 0.3rem;
  border: 1px solid #bc9160;
  border-radius: 0.4rem;
  background: #160f1be8;
  text-align: center;
  font-size: 0.75rem;
}
.draft-delver img {
  width: 100%;
  height: clamp(4rem, 15cqh, 9rem);
  object-fit: cover;
  object-position: center 25%;
  border-radius: 0.25rem;
}
.draft-delver small {
  font-size: 0.65rem;
}
.draft-delver:disabled {
  opacity: 0.7;
}
@container (max-width: 520px) {
  .class-columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.results-panel {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.45rem;
}
.results-title {
  text-align: center;
  text-shadow: 0 2px 6px #000;
}
.results-title h2 {
  font-family: Georgia, serif;
  font-size: clamp(1.25rem, 4cqw, 2.5rem);
}
.podium {
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  align-content: safe center;
  gap: 0.5rem;
}
.podium-seat {
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 0.25rem;
  padding: 0.5rem;
  border: 1px solid #765b42;
  border-radius: 0.65rem;
  background: #160f1be8;
  text-align: center;
}
.podium-winner {
  border-color: #f4cc7d;
}
.podium-portraits {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(2rem, 1fr));
  gap: 0.2rem;
}
.podium-portraits img {
  width: 100%;
  aspect-ratio: 3/4;
  max-height: 23cqh;
  object-fit: cover;
  object-position: center 25%;
  border-radius: 0.25rem;
}
.podium-score {
  color: #f4cc7d;
  font-size: clamp(1rem, 3cqw, 1.65rem);
}
.renown-breakdown {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem;
  font-size: 0.75rem;
}
.result-highlights {
  display: flex;
  justify-content: center;
  gap: 0.25rem;
}
.result-highlights span {
  position: relative;
  min-width: 0;
  width: 2.75rem;
}
.result-highlights img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 0.2rem;
}
.result-highlights small {
  position: absolute;
  bottom: 0;
  right: 0;
  background: #160f1be8;
  padding: 0 0.2rem;
}
.result-record {
  align-self: center;
  font-size: 0.8rem;
}
.result-actions {
  flex-wrap: wrap;
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

.delve-stage {
  position: relative;
  min-height: 0;
  overflow: hidden;
}
.scene-art,
.scene-shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.scene-shade {
  background: linear-gradient(#120c17b0, transparent 35%, #120c17c9);
}
.stage-content {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: 0.3rem;
  padding: 0.35rem 0.55rem;
}
.status-line,
.meters,
.deck-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.25rem;
  font-size: clamp(0.65rem, 2cqw, 0.9rem);
}
.status-line,
.meters {
  text-shadow: 0 1px 4px #000;
}
.stage-focus,
.opening {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}
.opening h2 {
  font-family: Georgia, serif;
  font-size: clamp(1.15rem, 4cqw, 2.2rem);
  text-shadow: 0 2px 8px #000;
}
.opening p {
  font-size: 0.8rem;
}
.enemy-focus {
  position: relative;
  min-height: 0;
  height: 100%;
  aspect-ratio: 2/3;
  max-width: 100%;
  border: 1px solid #bc9160;
  overflow: hidden;
}
.enemy-focus img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.enemy-caption {
  position: absolute;
  inset: auto 0 0;
  background: #140c16df;
  display: grid;
  padding: 0.2rem;
  font-size: clamp(0.6rem, 1.7cqw, 0.9rem);
  line-height: 1.15;
}
.competitive {
  align-items: stretch;
}
.delve-v6 .rival {
  min-width: 0;
  justify-content: center;
  border: 1px solid #765b42;
  border-radius: 0.3rem;
  padding: 0.2rem;
  line-height: 1.2;
}
.delve-v6 .rival-strip {
  gap: 0.25rem;
}
.delve-v6 .rival-strip > button {
  flex: 1;
}
.crew-portraits {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.1rem;
  width: 100%;
  min-width: 0;
}
.delve-v6 .crew-portraits img {
  display: block;
  width: 100%;
  height: clamp(1rem, 3.8cqh, 2.4rem);
  object-fit: cover;
  object-position: center 20%;
}
@container (min-width: 660px) {
  .delve-v6 .competitive {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(7rem, 16cqw, 12rem);
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 0.35rem;
    justify-content: stretch;
    align-items: stretch;
  }
  .delve-v6 .competitive > :deep(.delve-table),
  .delve-v6 .competitive > .opening {
    grid-area: 1 / 1;
  }
  .delve-v6 .rival-strip {
    grid-area: 1 / 2;
    flex-direction: column;
    justify-content: flex-start;
    align-self: stretch;
  }
  .delve-v6 .rival-strip > button {
    flex: 0 1 auto;
    flex-direction: column;
    min-height: 0;
  }
  .delve-v6 .rival-feed {
    grid-area: 2 / 1 / 3 / 3;
  }
}
@container (max-width: 659px) {
  .delve-v6 .rival-strip > button {
    flex-direction: column;
    font-size: 0.65rem;
  }
}
.turn-ribbon {
  color: #ffe1a3;
  font-weight: 700;
}
.rival-active {
  outline: 1px solid #f4cc7d;
}
.rival-feed {
  flex: none;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.2rem 0.7rem;
  padding: 0.15rem;
  background: #160f1bd9;
  font-size: clamp(0.62rem, 1.5cqw, 0.8rem);
}
.rival-strip {
  display: flex;
  gap: 0.4rem;
  justify-content: center;
  flex: none;
}
.rival {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  background: #140c16c9;
  font-size: 0.7rem;
}
.rival img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: cover;
}
.monster-row {
  flex: 1;
  min-height: 0;
  display: flex;
  justify-content: center;
  gap: 0.4rem;
}
.choice-deck {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.25rem;
  min-height: 0;
  padding: 0.3rem;
  background: linear-gradient(#30202b, #160f1b);
}
.deck-controls {
  justify-content: center;
}
.deck-gallery {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  justify-items: center;
  min-height: 0;
  gap: 0.25rem;
}
.game-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  width: 100%;
  max-width: 156px;
  background: #30232e;
  border: 1px solid #96754b;
  border-radius: 0.25rem;
  overflow: hidden;
  text-align: center;
  color: inherit;
}
.game-card:hover,
.game-card:focus-visible {
  border-color: #ffe09a;
  outline: 2px solid #ffe09a;
}
.game-card img,
.game-card .unrendered {
  width: 100%;
  flex: 1;
  min-height: 0;
  object-fit: cover;
}
/* Cast paintings put the face in the upper third; a wide, short card slot
   cropped them at the centre and cut heads off (Silas, 2026-12-06 PT). */
.game-card img.portrait {
  object-position: 50% 12%;
}
/* deepheart/t-037: the setup is the whole stage. A short header, the
   four-way seat split, then one large action bar. */
.versus-setup {
  align-items: stretch;
  overflow: hidden;
}
.setup-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  gap: 0.2rem 0.8rem;
}
.setup-head p {
  margin: 0;
  opacity: 0.85;
}
.setup-split {
  flex: 1;
  width: 100%;
  min-height: min(26rem, 60vh);
}
.setup-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
.setup-actions .dh-go {
  flex: 1 1 16rem;
  max-width: 32rem;
  min-height: 3.25rem;
  font-size: clamp(1.05rem, 2.6cqmin, 1.4rem);
}
.setup-continue {
  min-height: 3.25rem;
  padding: 0.4rem 1.2rem;
  border: 2px solid #c99a5a;
  border-radius: 0.8rem;
  background: #2b1d2a;
  color: #ffe6b0;
  font-weight: 700;
}
.versus-setup > p {
  margin: 0;
  opacity: 0.85;
}
.versus-setup .online-inbox {
  flex: none;
  max-height: 6rem;
}
.seat-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 2.25rem;
  padding: 0.3rem 0.85rem;
  border: 1px solid #96754b;
  border-radius: 999px;
  background: #30232ecc;
  color: inherit;
  font-weight: 600;
}
.seat-you {
  border-color: #ffe09a;
  color: #ffe09a;
}
.seat-rival:hover,
.seat-add:hover {
  border-color: #ffe09a;
}
.seat-add {
  border-style: dashed;
}
.dh-go {
  min-height: 2.75rem;
  padding: 0.5rem 1.75rem;
  border-radius: 999px;
  border: 1px solid #ffd27a;
  background: linear-gradient(#f6a43a, #c4521f);
  color: #2a1208;
  font-weight: 800;
  letter-spacing: 0.04em;
  box-shadow: 0 0 22px -4px #f08a3a;
}
.dh-go:disabled {
  opacity: 0.5;
}
.unrendered {
  display: grid;
  place-items: center;
  background: radial-gradient(#624655, #281a2a);
  font-size: 0.65rem;
  padding: 0.1rem;
}
.card-label {
  display: grid;
  padding: 0.2rem;
  font-size: clamp(0.58rem, 1.8cqw, 0.9rem);
  line-height: 1.1;
  overflow-wrap: anywhere;
}
.card-label small {
  font-size: 0.75em;
}
.error-line {
  font-size: 0.75rem;
  color: #ffb5b5;
}
.tier-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: #110c17ed;
  display: grid;
  place-items: center;
  padding: 0.5rem;
}
.tier-panel {
  width: min(100%, 650px);
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 0.5rem;
}
.tier-panel > button {
  justify-self: end;
}
.tier-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
  min-height: 0;
}
.tier-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  text-align: center;
  font-size: 0.8rem;
}
.tier-card img,
.tier-card .unrendered {
  flex: 1;
  min-height: 0;
  width: 100%;
  object-fit: contain;
}
@container (max-width: 520px) {
  .deck-gallery {
    gap: 0.12rem;
  }
  .card-label {
    padding: 0.12rem;
  }
  .rival > img {
    display: none;
  }
}
.online-lobby {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem;
  text-align: center;
  background: #160f1bc9;
}
.online-lobby h2 {
  font-family: Georgia, serif;
  font-size: clamp(1.1rem, 4cqw, 2rem);
}
.online-seats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
}
.seat-tag {
  border: 1px solid #bc9160;
  padding: 0.25rem;
  font-size: 0.8rem;
}
.online-inbox {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-height: 0;
  overflow: auto;
  max-width: 100%;
}
</style>
