<template>
  <section
    class="delve-console"
    :class="{ 'delve-setup': kind === 'setup' }"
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
          <span>{{ kind === 'solo' ? 'Solo Delve' : 'Versus' }}</span>
          <span v-if="solo"
            >Depth {{ solo.depth }} · {{ solo.hp }}/{{ solo.maxHp }} HP ·
            {{ solo.gold }} gold</span
          >
          <span v-if="board"
            >Depth {{ board.depth }} · Round {{ board.round }}</span
          >
        </div>
        <div
          v-if="kind === 'setup'"
          class="online-lobby versus-setup"
          data-testid="dh-versus-setup"
        >
          <h2>Choose your rivals</h2>
          <p>
            Seat one to three rivals. CPU delvers move at once; friends take
            their turns whenever they visit.
          </p>
          <div class="online-seats">
            <span class="seat-tag seat-you">You</span>
            <button
              v-for="(opponent, index) in opponents"
              :key="index"
              class="seat-tag seat-rival"
              :aria-label="'Remove ' + opponentName(opponent)"
              @click="opponents.splice(index, 1)"
            >
              {{ opponentName(opponent) }} ×
            </button>
            <button
              v-if="opponents.length < 3"
              class="seat-tag seat-add"
              data-testid="dh-versus-add-cpu"
              @click="opponents.push('cpu')"
            >
              + CPU
            </button>
            <select
              v-if="opponents.length < 3 && friendsAvailable.length"
              v-model="addFriend"
              class="seat-tag seat-add"
              aria-label="Seat a friend"
              @change="addOpponent"
            >
              <option :value="null">+ Friend</option>
              <option
                v-for="friend in friendsAvailable"
                :key="friend.id"
                :value="friend.id"
              >
                {{ friend.username }}
              </option>
            </select>
          </div>
          <button
            class="dh-go"
            data-testid="dh-versus-start"
            :disabled="onlineBusy || !opponents.length"
            @click="startVersus"
          >
            Begin the delve
          </button>
          <button
            v-if="hasCpuSave"
            class="seat-tag seat-add"
            data-testid="dh-versus-continue"
            @click="continueCpu"
          >
            Continue your CPU delve
          </button>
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
            <div class="online-seats">
              <button
                v-for="(opponent, index) in opponents"
                :key="index"
                class="btn btn-sm"
                :disabled="onlineBusy"
                @click="opponents.splice(index, 1)"
              >
                {{ opponentName(opponent) }} ×
              </button>
              <button
                v-if="opponents.length < 3"
                class="btn btn-sm"
                @click="opponents.push('cpu')"
              >
                + CPU
              </button>
              <select
                v-if="opponents.length < 3"
                v-model="addFriend"
                class="select select-sm"
                aria-label="Select friend"
              >
                <option :value="null">Choose friend</option>
                <option
                  v-for="friend in friendsAvailable"
                  :key="friend.id"
                  :value="friend.id"
                >
                  {{ friend.username }}
                </option>
              </select>
              <button
                v-if="addFriend !== null && opponents.length < 3"
                class="btn btn-sm"
                @click="addOpponent"
              >
                + Friend
              </button>
            </div>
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
        <div v-else-if="!solo && !record && !onlineMode" class="opening">
          <h2>
            {{ kind === 'solo' ? 'Choose your delver' : 'Choose your rivals' }}
          </h2>
          <div
            v-if="kind === 'cpu'"
            class="flex flex-wrap justify-center gap-2"
          >
            <button
              v-for="count in [2, 3, 4]"
              :key="count"
              class="btn btn-primary"
              @click="startCpu(count)"
            >
              {{ count - 1 }} CPU {{ count === 2 ? 'rival' : 'rivals' }}
            </button>
          </div>
        </div>
        <div v-else-if="solo" class="stage-focus">
          <div v-if="solo.enemy" class="enemy-focus">
            <img
              :src="enemyImage(solo.enemy.id)"
              :alt="monsterName(solo.enemy.id)"
            />
            <div class="enemy-caption">
              <strong>{{ monsterName(solo.enemy.id) }}</strong
              ><span
                >{{ solo.enemy.hp }}/{{ solo.enemy.maxHp }} HP · Incoming
                {{ solo.enemy.intent }}</span
              >
            </div>
          </div>
          <div v-else class="opening">
            <h2>{{ phaseTitle }}</h2>
            <p v-if="finished">{{ solo.defeated }} enemies defeated</p>
          </div>
        </div>
        <div v-else-if="board" class="stage-focus competitive">
          <div class="rival-strip">
            <div v-for="player in board.players" :key="player.id" class="rival">
              <img
                v-if="player.hero"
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
            </div>
          </div>
          <div v-if="onlineMatch?.status === 'resigned'" class="opening">
            <h2>Match ended by resignation</h2>
          </div>
          <div v-else-if="board.result" class="opening">
            <h2>
              {{
                board.result.winners.includes(ownSeat ?? '')
                  ? 'Victory'
                  : 'The rivals prevail'
              }}
            </h2>
            <p>
              {{
                board.result.scores
                  .map(
                    (score) =>
                      (score.id === ownSeat
                        ? 'You'
                        : 'Rival ' + score.id.slice(-1)) +
                      ': ' +
                      score.score +
                      (board?.trophies ? ' renown' : ''),
                  )
                  .join(' · ')
              }}
            </p>
          </div>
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
        <div v-if="solo?.phase === 'combat'" class="meters">
          Energy {{ solo.energy }} · Attack {{ solo.deck.attack }} · Guard
          {{ solo.deck.guard }} · XP {{ solo.deck.xp }}
        </div>
        <div
          v-else-if="board?.own"
          class="meters"
          data-testid="dh-versus-meters"
        >
          {{ board.own.phase }} · Actions {{ board.own.actions }} · Attack
          {{ board.own.attack }} · Guard {{ board.own.guard }} · Gold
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
    <div v-if="kind !== 'setup'" class="choice-deck">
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
          v-if="solo || record || onlineBoard"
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
        <button
          v-if="finished && !onlineMode"
          class="btn btn-sm btn-primary"
          @click="restart"
        >
          New run
        </button>
      </div>
      <div v-if="showDeck" class="deck-gallery">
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
      <div v-else class="deck-gallery" data-testid="dh-mode-choices">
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
import DeepheartModeHelp from './deepheart-mode-help.vue'
import {
  newDelveAudioMood,
  newDelveActionCue,
  type DeepheartMood,
  type DeepheartCue,
} from '~/utils/deepheart/sound'
import { useDeepheartStore } from '~/stores/deepheartStore'
import { useUserStore } from '~/stores/userStore'
import { useOnlineGameMatch } from '~/stores/helpers/onlineGameMatch'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import {
  CREW_DELVERS,
  COMPETITIVE_FAMILIES,
  DELVE_HEROES,
  DELVE_MONSTERS,
  trophyRenown,
} from '~/utils/deepheart/deckbuilding/delveCatalog'
import type { CardTier } from '~/utils/deepheart/deckbuilding/deckEngine'
import { CHARACTERS, ROLES } from '~/utils/deepheart/roster'
import {
  createSoloDelve,
  applySoloCommand,
  restoreSoloDelve,
  soloLegalActions,
  soloCardFace,
  type SoloCommand,
  type SoloDelveState,
} from '~/utils/deepheart/deckbuilding/soloDelve'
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

// 'versus' opens the rival-seat screen (Silas, 2026-12-06 PT: "Versus delve
// and online are the same, you can choose humans or cpus, the next screen
// should handle that"); all-CPU seats play locally, any friend goes online.
// 'cpu' and 'online' still enter those boards directly.
const props = defineProps<{ mode: 'solo' | 'versus' | 'cpu' | 'online' }>()
const kind = ref<'solo' | 'setup' | 'cpu' | 'online'>(
  props.mode === 'versus' ? 'setup' : props.mode,
)
const hasCpuSave = ref(false)
const emit = defineEmits<{
  back: []
  mood: [mood: DeepheartMood]
  cue: [cue: DeepheartCue]
}>()
const helpOpen = ref(false)
const solo = shallowRef<SoloDelveState | null>(null)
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
const opponents = ref<(number | 'cpu')[]>(['cpu'])
const friendsAvailable = computed(() =>
  friends.value.filter((friend) => !opponents.value.includes(friend.id)),
)
const addFriend = ref<number | null>(null)
function addOpponent() {
  if (
    opponents.value.length < 3 &&
    addFriend.value !== null &&
    !opponents.value.includes(addFriend.value)
  )
    opponents.value.push(addFriend.value)
  addFriend.value = null
}
function opponentName(id: number | 'cpu') {
  return id === 'cpu'
    ? 'CPU delver'
    : (friends.value.find((friend) => friend.id === id)?.username ?? 'Friend')
}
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
  return DELVE_HEROES.find((entry) => entry.id === hero)?.name ?? 'Rival'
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
const ownPlayer = computed(() =>
  board.value?.players.find((entry) => entry.id === ownSeat.value),
)
const finished = computed(
  () =>
    solo.value?.phase === 'victory' ||
    solo.value?.phase === 'defeat' ||
    !!board.value?.result ||
    (onlineMode.value &&
      ['finished', 'resigned'].includes(onlineMatch.value?.status ?? '')),
)
watch(
  () => newDelveAudioMood(solo.value, board.value, finished.value),
  (mood) => emit('mood', mood),
  { immediate: true },
)
function actionCue(command: string) {
  const outcome =
    solo.value?.phase === 'victory'
      ? 'victory'
      : solo.value?.phase === 'defeat'
        ? 'defeat'
        : board.value?.result
          ? board.value.result.winners.includes(ownSeat.value ?? '')
            ? 'victory'
            : 'defeat'
          : null
  emit('cue', newDelveActionCue(command, outcome))
}
const phaseTitle = computed(
  () =>
    ({
      route: 'Choose your path',
      combat: 'Fight',
      reward: 'Claim a reward',
      shop: 'The merchant',
      camp: 'Rest or evolve',
      puzzle: 'A sealed passage',
      treasure: 'Hidden treasure',
      victory: 'The heart is yours',
      defeat: 'The dungeon claims another',
    })[solo.value?.phase ?? 'route'],
)
const sceneArt = computed(() =>
  art(
    solo.value?.phase === 'camp'
      ? 'room:camp'
      : solo.value?.phase === 'puzzle'
        ? 'room:puzzle'
        : solo.value?.phase === 'treasure' || solo.value?.phase === 'reward'
          ? 'room:treasure'
          : solo.value?.enemy || record.value || onlineBoard.value
            ? 'room:fight'
            : 'premise',
  ),
)
const family = (id: string) =>
  COMPETITIVE_FAMILIES.find((entry) => entry.id === id)!
const face = (id: string, tier: CardTier) => family(id).tiers[tier - 1]!
const cardArt = (id: string, tier: CardTier) => art(face(id, tier).artKey)
const effects = (id: string, tier: CardTier) =>
  face(id, tier)
    .effects.map((effect) => '+' + effect.amount + ' ' + effect.resource)
    .join(' · ') || 'No effect'
const monsterName = (id: string) =>
  DELVE_MONSTERS.find((entry) => entry.id === id)?.name ?? id
const enemyImage = (id: string) => art('enemy:' + id) ?? art('boss-plate:' + id)
const collection = computed(() =>
  solo.value
    ? (['hand', 'draw', 'discard', 'played'] as const).flatMap(
        (zone) => solo.value!.deck.zones[zone],
      )
    : (board.value?.own?.collection ?? []),
)
const visibleCollection = computed(() =>
  collection.value.slice(page.value * PAGE_SIZE, (page.value + 1) * PAGE_SIZE),
)
type Choice = {
  key: string
  title: string
  detail: string
  image?: string
  family?: string
  command?: SoloCommand | DelveCommand
  hero?: string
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
  command: SoloCommand | DelveCommand,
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
  if (!onlineMode.value && !solo.value && !record.value)
    return kind.value === 'solo'
      ? DELVE_HEROES.map((hero) => ({
          key: hero.id,
          hero: hero.id,
          title: hero.name,
          detail: heroDetail(hero.id),
          image: art(hero.artKey),
          portrait: true,
        }))
      : []
  if (solo.value) {
    const state = solo.value
    return soloLegalActions(state).map((command) => {
      if (command.type === 'door') {
        const door = state.doors.find((entry) => entry.id === command.id)!
        return {
          key: command.id,
          title: door.monster ? monsterName(door.monster) : door.kind,
          detail: door.kind,
          image: door.monster
            ? enemyImage(door.monster)
            : art('room:' + (door.kind === 'shop' ? 'choice' : door.kind)),
          command,
        }
      }
      if (
        command.type === 'play' ||
        command.type === 'remove' ||
        command.type === 'evolve'
      ) {
        const card = collection.value.find((entry) => entry.id === command.id)!
        return cardChoice(
          command,
          card.family,
          card.tier,
          command.type === 'play' ? '' : command.type + ' ',
          command.type === 'play'
            ? (soloCardFace(state, card.id)?.energy ?? 0) +
                ' energy · ' +
                effects(card.family, card.tier)
            : undefined,
        )
      }
      if (command.type === 'take' || command.type === 'buy')
        return cardChoice(
          command,
          command.id,
          1,
          command.type === 'buy' ? 'Buy ' : '',
          command.type === 'buy'
            ? family(command.id).cost + 2 + ' gold · ' + effects(command.id, 1)
            : undefined,
        )
      return {
        key: command.type,
        title:
          (
            {
              'end-turn': 'Resolve combat',
              leave: 'Continue',
              heal: 'Heal 14 HP',
              solve: 'Solve safely',
              force: 'Force passage',
              open: 'Open treasure',
            } as Record<string, string>
          )[command.type] ?? command.type,
        detail: command.type === 'end-turn' ? 'Attack, block, draw' : '',
        image: art(
          command.type === 'heal'
            ? 'room:camp'
            : command.type === 'open'
              ? 'room:treasure'
              : command.type === 'solve' || command.type === 'force'
                ? 'room:puzzle'
                : 'room:choice',
        ),
        command,
      }
    })
  }
  const view = onlineMode.value
    ? onlineMatch.value
    : record.value && playerId.value !== null
      ? matchPlayerView(record.value, activeRules.value, playerId.value)
      : null
  if (!view) return []
  return view.legalActions.map((command) => {
    if (command.type === 'hero') {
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
        family(command.id).cost + ' gold · ' + effects(command.id, 1),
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
        detail: 'Explore room',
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
    store.writeModeSave(
      kind.value,
      kind.value === 'solo' ? solo.value : record.value,
    )
  } catch {
    error.value = 'Unable to save on this device.'
  }
}
function startCpu(count: number) {
  if (playerId.value === null) {
    error.value = 'Sign in to start a competitive delve.'
    return
  }
  record.value = newCpuMatch(count)
  save()
}
function restart() {
  solo.value = null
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
    if (choice.hero) solo.value = createSoloDelve(Date.now(), choice.hero)
    else if (solo.value && choice.command)
      solo.value = applySoloCommand(solo.value, choice.command as SoloCommand)
    else if (record.value && choice.command) {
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
    const mode = kind.value === 'solo' ? 'solo' : 'cpu'
    const raw = store.readModeSave(mode)
    if (!raw || raw === 'null') return
    if (mode === 'solo') solo.value = restoreSoloDelve(JSON.parse(raw))
    else {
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
    }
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
.delve-setup {
  grid-template-rows: minmax(0, 1fr);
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
.versus-setup p {
  max-width: 34rem;
  opacity: 0.85;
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
  .rival img {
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
