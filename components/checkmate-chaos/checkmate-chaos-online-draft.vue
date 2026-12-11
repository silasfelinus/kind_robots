<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-online-draft"
  >
    <header class="flex shrink-0 flex-wrap items-center gap-2">
      <b>{{
        publicMode === 'classic'
          ? 'Classic'
          : publicMode === '960'
            ? 'Chess960'
            : publicMode === 'shared'
              ? 'Shared row'
              : constructed
                ? 'Constructed battle'
                : compact
                  ? 'Compact draft'
                  : 'Standard draft'
      }}</b>
      <button
        class="btn btn-xs"
        type="button"
        :disabled="busy"
        @click="client.refresh()"
      >
        Refresh
      </button>
      <button
        v-if="current"
        class="btn btn-xs"
        type="button"
        :disabled="busy"
        @click="client.close()"
      >
        Inbox
      </button>
      <label class="flex items-center gap-1 text-xs">
        <input v-model="live" type="checkbox" class="checkbox checkbox-xs" />
        Live head-to-head
      </label>
      <span
        v-if="live && account"
        class="text-xs"
        role="status"
        data-testid="chaos-live-connection"
      >
        {{
          connection === 'connected'
            ? 'Server connected'
            : connection === 'reconnecting'
              ? 'Reconnecting to server…'
              : 'Checking connection…'
        }}
      </span>
      <span
        v-if="
          live &&
          current &&
          (current.status === 'playing' || current.status === 'lobby') &&
          hasHumanOpponent
        "
        class="text-xs"
        role="status"
        data-testid="chaos-peer-presence"
        >{{
          connection !== 'connected' || !current.presence
            ? 'Opponent presence unknown'
            : current.presence.some((seat) => seat.recent)
              ? 'Opponent active recently'
              : 'Opponent not seen recently'
        }}</span
      >
      <span v-if="busy" role="status">Contacting server…</span>
    </header>
    <p v-if="error" role="alert" class="text-sm text-warning">{{ error }}</p>
    <p v-if="!account">Sign in to play online.</p>
    <div
      v-else-if="!current"
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
    >
      <label class="flex items-center gap-2">
        Opponent
        <select v-model="opponent" class="select select-bordered">
          <option value="cpu">Computer</option>
          <option
            v-for="friend in friends"
            :key="friend.id"
            :value="String(friend.id)"
          >
            {{ friend.username }}
          </option>
        </select>
      </label>
      <button
        type="button"
        class="btn btn-primary"
        :disabled="busy || !user.isAdmin"
        @click="create"
      >
        Create private match
      </button>
      <p class="text-xs">
        Live play checks for committed turns every 1.5 seconds. Turn it off to
        continue asynchronously; the same match and invitation remain valid.
      </p>
      <h3 class="font-bold">Your matches</h3>
      <p v-if="!inbox.length">No matches in this format yet.</p>
      <button
        v-for="match in inbox"
        :key="match.id"
        type="button"
        class="btn"
        :disabled="busy"
        @click="client.open(match.id)"
      >
        {{ match.seatId === 'seat-0' ? 'White' : 'Black' }} · {{ match.turn }} ·
        #{{ match.id.slice(0, 8) }}
      </button>
    </div>
    <div
      v-else-if="current.status === 'lobby'"
      class="kr-scroll grid min-h-0 flex-1 content-start justify-items-center gap-2 overflow-y-auto p-2 text-center"
    >
      <h3 class="text-xl font-bold">Private invitation</h3>
      <label
        v-if="
          current.owner &&
          current.seats.some((seat) => seat.kind === 'human' && !seat.accepted)
        "
        class="text-xs"
      >
        Invitation link (only the invited account can enter)
        <input
          :value="inviteLink"
          readonly
          class="input input-bordered w-full"
          @focus="selectLink"
        />
      </label>
      <p v-for="seat in current.seats" :key="seat.id">
        {{ seat.id === 'seat-0' ? 'White' : 'Black' }} ·
        {{
          seat.kind === 'cpu'
            ? 'Computer'
            : seat.accepted
              ? 'Accepted'
              : 'Invited'
        }}
      </p>
      <button
        v-if="!current.accepted"
        type="button"
        class="btn btn-primary"
        :disabled="busy"
        @click="client.lifecycle('accept')"
      >
        Accept
      </button>
      <div
        v-if="props.constructed && current.accepted"
        class="space-y-2 rounded-xl bg-base-200 p-3"
      >
        <label class="flex flex-col gap-1 text-left">
          Your deck
          <select v-model="deckChoice" class="select select-sm select-bordered">
            <option value="">Choose a deck</option>
            <option
              v-for="deck in deckOptions"
              :key="deck.value"
              :value="deck.value"
            >
              {{ deck.label }}
            </option>
          </select>
        </label>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="busy || !deckChoice"
          @click="lockDeck"
        >
          Confirm deck
        </button>
        <p class="text-xs" role="status">
          {{
            current.deckSelection
              ? 'Selected: ' + current.deckSelection.id
              : 'Choose a deck to join the battle.'
          }}
          · {{ current.decksReady ? 'Both decks ready' : 'Waiting for decks' }}
        </p>
        <button
          type="button"
          class="btn btn-xs"
          :disabled="collection.busy"
          @click="collection.load()"
        >
          Refresh saved decks
        </button>
      </div>
      <button
        v-if="current.owner"
        type="button"
        class="btn btn-primary"
        :disabled="
          busy ||
          !current.seats.every((seat) => seat.accepted) ||
          (props.constructed && !current.decksReady)
        "
        @click="client.lifecycle('start')"
      >
        {{
          props.constructed || props.publicMode ? 'Start battle' : 'Start draft'
        }}
      </button>
      <button type="button" class="btn" :disabled="busy" @click="resign">
        Leave invitation
      </button>
    </div>
    <div
      v-else-if="current.status !== 'playing'"
      class="grid flex-1 place-content-center gap-2 text-center"
    >
      <h3 class="text-xl font-bold">{{ resultText }}</h3>
      <button
        type="button"
        class="btn btn-primary"
        :disabled="busy"
        @click="client.lifecycle('rematch')"
      >
        Rematch
      </button>
    </div>
    <div
      v-else-if="draft"
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
    >
      <p class="font-bold">
        {{ sideName }} · {{ draft.picks.length }}/{{ draft.limits.size }} cards
        · {{ points }}/{{ draft.limits.points }} points
      </p>
      <p>
        {{ draft.otherReady ? 'Opponent ready' : 'Opponent drafting' }} ·
        Maximum {{ draft.limits.copies }} copies
      </p>
      <p v-if="draft.ready">Deck locked. Waiting for opponent.</p>
      <template v-else>
        <KrChoiceHand
          :choices="draftChoices"
          :deal-key="String(current.revision) + ':' + page"
          :animate="false"
          testid-prefix="chaos-online-pick"
          @play="pick"
        />
        <div class="flex items-center justify-center gap-2">
          <button
            type="button"
            class="btn btn-xs"
            :disabled="page === 0"
            @click="page--"
          >
            Previous
          </button>
          <span>{{ page + 1 }} / {{ pageCount }}</span>
          <button
            type="button"
            class="btn btn-xs"
            :disabled="page + 1 >= pageCount"
            @click="page++"
          >
            Next
          </button>
        </div>
      </template>
      <details class="rounded-lg bg-base-200 p-2">
        <summary>Your picks</summary>
        <span
          v-for="card in draft.picks"
          :key="card.instanceId"
          class="badge badge-outline"
          >{{ cardById(card.cardId)?.title }}</span
        >
      </details>
      <button
        type="button"
        class="btn btn-xs self-end"
        :disabled="busy"
        @click="resign"
      >
        Resign
      </button>
    </div>
    <div v-else-if="battle && position" class="online-layout min-h-0 flex-1">
      <div class="board-wrap">
        <div
          class="board"
          :style="settings.style"
          aria-label="Online chess board"
        >
          <button
            v-for="square in squares"
            :key="square"
            type="button"
            class="square"
            :class="{
              dark: ((square >> 4) + (square & 7)) % 2 === 1,
              selected: origin === square,
              target: destinations.includes(square),
            }"
            :aria-label="squareName(square) + ' ' + (position.b[square] ?? '.')"
            :disabled="!canAct"
            @click="selectSquare(square)"
          >
            <span :style="settings.pieceArt(position.b[square] ?? '.')">{{
              settings.piece(position.b[square] ?? '.', glyphs)
            }}</span
            ><small v-if="settings.preferences.coordinates">{{
              squareName(square)
            }}</small>
          </button>
        </div>
      </div>
      <aside class="battle-console">
        <p class="shrink-0 text-sm font-bold" role="status">
          {{ sideName }} · {{ canAct ? 'Your turn' : 'Waiting for opponent' }}
        </p>
        <div
          v-if="!orthodox"
          class="battle-hand grid shrink-0 grid-cols-3 gap-1"
          data-testid="chaos-primary-hand"
        >
          <button
            v-for="card in battle.hand"
            :key="card.instanceId"
            type="button"
            class="rounded border p-1 text-xs"
            :aria-pressed="selectedCard === card.instanceId"
            :disabled="!canAct"
            @click="selectCard(card.instanceId)"
          >
            <img
              :src="cardArt(cardById(card.cardId)?.artPath ?? '')"
              alt=""
              class="hand-art w-full object-cover"
            />{{ cardById(card.cardId)?.title }}
          </button>
        </div>
        <template v-if="canAct">
          <button
            v-if="!orthodox"
            type="button"
            class="btn btn-xs"
            @click="selectCard('')"
          >
            Move without card
          </button>
          <label v-if="selectedCard" class="flex flex-col text-xs">
            Card effect and targets
            <select
              v-model="planKey"
              class="select select-sm select-bordered"
              @change="clearMove"
            >
              <option value="" disabled>Choose legal effect</option>
              <option v-for="plan in plans" :key="plan.key" :value="plan.key">
                {{ plan.label }}
              </option>
            </select>
          </label>
          <div
            v-if="finalChoices.length"
            class="flex shrink-0 flex-wrap gap-1"
            data-testid="chaos-confirm-actions"
          >
            <button
              v-for="choice in finalChoices"
              :key="choice.index"
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="busy"
              @click="client.command(choice.command)"
            >
              {{ choice.label }}
            </button>
          </div>
        </template>
        <div
          class="kr-scroll battle-detail flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
          aria-label="Battle details"
        >
          <div class="flex flex-wrap gap-2 text-xs" aria-label="Battle seats">
            <span v-for="seat in current.seats" :key="seat.id">
              {{ seat.id === 'seat-0' ? 'White' : 'Black' }} ·
              {{
                seat.id === current.seatId
                  ? 'You'
                  : seat.kind === 'cpu'
                    ? 'Computer'
                    : 'Friend'
              }}
            </span>
          </div>
          <p v-if="!orthodox" class="text-xs">
            {{ props.publicMode === 'shared' ? 'Public row' : 'Private hand' }}
            · {{ battle.counts[color].deck }} cards in deck
          </p>
          <div
            v-if="definition"
            class="flex items-start gap-2 rounded border p-2"
            aria-label="Selected card details"
          >
            <img
              :src="cardArt(definition.artPath)"
              :alt="definition.title"
              class="h-32 w-24 shrink-0 rounded object-contain"
            />
            <div class="min-w-0 text-xs">
              <p class="font-bold">
                {{ definition.title }} · {{ definition.points }} pts
              </p>
              <p>{{ definition.rules }}</p>
              <p class="capitalize opacity-70">{{ definition.timing }}</p>
            </div>
          </div>
          <template v-if="canAct">
            <div
              v-if="!selectedCard && !props.publicMode"
              class="flex flex-wrap gap-2 text-xs"
            >
              <label v-for="card in battle.hand" :key="card.instanceId">
                <input
                  v-model="discards"
                  type="checkbox"
                  class="checkbox checkbox-xs"
                  :value="card.instanceId"
                  @change="clearMove"
                />
                Discard {{ cardById(card.cardId)?.title }}
              </label>
            </div>
            <p class="text-xs">
              Select a piece, destination, then confirm the turn.
            </p>
            <button
              v-for="(claim, index) in drawClaims"
              :key="'claim-' + index"
              type="button"
              class="btn btn-sm"
              :disabled="busy"
              @click="client.command(claim)"
            >
              {{
                claim.intendedMove
                  ? 'Claim draw after selected move'
                  : 'Claim draw'
              }}
            </button>
          </template>
          <div
            v-if="current.seats.every((seat) => seat.kind === 'human')"
            class="flex flex-wrap gap-1"
            aria-label="Draw agreement"
          >
            <template v-if="current.drawOffer">
              <p
                v-if="current.drawOffer.seatId === current.seatId"
                class="text-xs"
                role="status"
              >
                Draw offered. Waiting for opponent.
              </p>
              <template v-else>
                <button
                  type="button"
                  class="btn btn-xs"
                  :disabled="busy"
                  @click="client.draw('accept-draw')"
                >
                  Accept draw
                </button>
                <button
                  type="button"
                  class="btn btn-xs"
                  :disabled="busy"
                  @click="client.draw('decline-draw')"
                >
                  Decline draw
                </button>
              </template>
            </template>
            <button
              v-else
              type="button"
              class="btn btn-xs"
              :disabled="busy"
              @click="client.draw('offer-draw')"
            >
              Offer draw
            </button>
          </div>
          <CheckmateChaosMoveLog :moves="battle.publicMoves" />
          <CheckmateChaosEffectLanes v-if="!orthodox" :board="battle.board" />
          <button
            type="button"
            class="btn btn-xs"
            :disabled="busy"
            @click="resign"
          >
            Resign
          </button>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { useCheckmateChaosSoundStore } from '~/stores/checkmateChaosSound'
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import CheckmateChaosMoveLog from './checkmate-chaos-move-log.vue'
import CheckmateChaosEffectLanes from './checkmate-chaos-effect-lanes.vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import {
  createOnlineMatchClient,
  type OnlineMatchRequest,
} from '~/utils/multiplayer/onlineMatchClient'
import type {
  OnlineCheckmateView,
  OnlineCheckmateCommand,
  OnlinePublicMode,
} from '~/utils/checkmateChaos/onlinePublic'
import { cardById, deckCost, STARTER_DECKS } from '~/utils/checkmateChaos/cards'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { savedDeckCards } from '~/utils/checkmateChaos/deckBuilder'
import { prepareCard, type CardPlay } from '~/utils/checkmateChaos/variantTurns'
import { squareName } from '~/utils/chessweeper/chessEngine'
import { chaosTurnCue, newCardPlayed } from '~/utils/checkmateChaos/sound'

const props = defineProps<{
  compact?: boolean
  constructed?: boolean
  publicMode?: OnlinePublicMode
  initialMatchId?: string
}>()
const user = useUserStore()
const settings = useCheckmateChaosSettingsStore()
const sound = useCheckmateChaosSoundStore()
const art = useCheckmateChaosArtStore()
const account = computed(() =>
  user.authenticatedUserId === 10 ? null : (user.authenticatedUserId ?? null),
)
const game = props.publicMode
  ? 'checkmate-chaos-' + props.publicMode
  : props.constructed
    ? 'checkmate-chaos-constructed'
    : props.compact
      ? 'checkmate-chaos-compact-draft'
      : 'checkmate-chaos-draft'
async function request<T>(url: string, body?: OnlineMatchRequest): Promise<T> {
  const result = await performFetch<T>(
    url,
    body
      ? { method: 'POST', body: JSON.stringify(body), cache: 'no-store' }
      : { cache: 'no-store' },
  )
  if (!result.success || result.data === undefined)
    throw new Error(result.message || 'Match unavailable')
  return result.data
}
const live = ref(true)
const client = createOnlineMatchClient<
  OnlineCheckmateView,
  OnlineCheckmateCommand
>(game, account, async () => {}, request, { live })
const { current, inbox, friends, busy, error, connection } = client
const collection = useCheckmateChaosCollectionStore()
const deckChoice = ref('')
const deckOptions = computed(() => {
  const snapshot = collection.snapshot
  const starters = STARTER_DECKS.map((deck) => ({
    value: 'starter:' + deck.id,
    label: deck.title + ' (starter)',
    selection: { kind: 'starter' as const, id: deck.id },
  }))
  const saved = snapshot
    ? Object.keys(snapshot.decks)
        .filter((id) => savedDeckCards(snapshot.state, snapshot.decks, id))
        .map((id) => ({
          value: 'saved:' + id,
          label: id + ' (saved)',
          selection: { kind: 'saved' as const, id },
        }))
    : []
  return [...starters, ...saved]
})
function lockDeck() {
  const option = deckOptions.value.find(
    (deck) => deck.value === deckChoice.value,
  )
  if (option) void client.selectDeck(option.selection)
}
watch(
  [account, () => current.value?.id],
  () => {
    deckChoice.value = ''
    if (props.constructed && account.value) void collection.load()
  },
  { immediate: true },
)
function cardArt(path: string) {
  return art.matchSource(path, current.value?.id ?? '')
}
watch(
  [account, current],
  () => {
    if (props.publicMode !== 'classic' && props.publicMode !== '960')
      void art.loadMatch(account.value ? (current.value?.id ?? '') : '')
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => art.clearMatch())
const inviteLink = computed(() =>
  current.value && import.meta.client
    ? window.location.origin +
      '/checkmate-chaos-invite/' +
      encodeURIComponent(current.value.id)
    : '',
)
function selectLink(event: FocusEvent) {
  ;(event.target as HTMLInputElement).select()
}
const opponent = ref('cpu')
const draft = computed(() =>
  current.value?.board?.phase === 'draft' ? current.value.board.draft : null,
)
const battle = computed(() =>
  current.value?.board?.phase === 'battle' ? current.value.board.match : null,
)
watch([() => current.value?.id, battle], ([id, next], [previousId, prior]) => {
  if (
    !id ||
    id !== previousId ||
    !next ||
    !prior ||
    (next.board.ply <= prior.board.ply &&
      Boolean(next.result) === Boolean(prior.result))
  )
    return
  sound.cue(
    chaosTurnCue({
      before: prior.board.position,
      after: next.board.position,
      card: newCardPlayed(prior.publicMoves, next.publicMoves),
      result: next.result,
      human: color.value,
    }),
  )
})
const color = computed<1 | -1>(() =>
  current.value?.seatId === 'seat-1' ? -1 : 1,
)
const sideName = computed(() => (color.value === 1 ? 'White' : 'Black'))
const hasHumanOpponent = computed(() => {
  const game = current.value
  return Boolean(
    game?.seats.some(
      (seat) => seat.id !== game.seatId && seat.kind === 'human',
    ),
  )
})
const canAct = computed(
  () => current.value?.turn === 'your-turn' && !busy.value,
)
const page = ref(0)
const pageCount = computed(() =>
  Math.max(1, Math.ceil((draft.value?.options.length ?? 0) / 4)),
)
const points = computed(() =>
  deckCost(draft.value?.picks.map((card) => card.cardId) ?? []),
)
const draftChoices = computed(() =>
  (draft.value?.options ?? [])
    .slice(page.value * 4, page.value * 4 + 4)
    .map((option) => {
      const card = cardById(option.cardId)!
      return {
        id: option.instanceId,
        label: card.title,
        image: cardArt(card.artPath),
        chip: card.points + ' pts',
        hint: option.enabled ? card.rules : 'Cannot finish within budget',
        disabled: !option.enabled || !canAct.value,
      }
    }),
)
function pick(choice: { id: string }) {
  if (!canAct.value) return
  const command = current.value?.legalActions.find(
    (action) => action.kind === 'pick' && action.instanceId === choice.id,
  )
  if (command) void client.command(command)
}
function create() {
  if (opponent.value === 'cpu') void client.create(['cpu'])
  else if (friends.value.some((friend) => String(friend.id) === opponent.value))
    void client.create([Number(opponent.value)])
}
function resign() {
  if (window.confirm('Resign this match?')) void client.lifecycle('resign')
}
const resultText = computed(() => {
  if (current.value?.status === 'resigned')
    return current.value.resignedSeat === current.value.seatId
      ? 'You resigned'
      : 'Opponent resigned'
  if (
    current.value?.status === 'finished' &&
    (current.value.result as { reason?: string } | null)?.reason === 'agreement'
  )
    return 'Draw · agreement'
  const result = battle.value?.result
  return result?.kind === 'checkmate'
    ? result.winner === color.value
      ? 'Victory!'
      : 'Defeat'
    : 'Draw · ' + (result?.kind === 'draw' ? result.reason : 'Match complete')
})
const orthodox = computed(
  () => props.publicMode === 'classic' || props.publicMode === '960',
)
const selectedCard = ref('')
const planKey = ref('')
const discards = ref<string[]>([])
const origin = ref<number | null>(null)
const destination = ref<number | null>(null)
const actions = computed(() =>
  (current.value?.legalActions ?? []).filter(
    (action): action is Extract<OnlineCheckmateCommand, { kind: 'turn' }> =>
      action.kind === 'turn',
  ),
)
const drawClaims = computed(() =>
  (current.value?.legalActions ?? []).filter(
    (
      action,
    ): action is Extract<OnlineCheckmateCommand, { kind: 'claim-draw' }> =>
      action.kind === 'claim-draw' &&
      (!action.intendedMove ||
        (action.intendedMove.from === origin.value &&
          action.intendedMove.to === destination.value)),
  ),
)
const definition = computed(() =>
  cardById(
    battle.value?.hand.find((card) => card.instanceId === selectedCard.value)
      ?.cardId ?? '',
  ),
)
function describePlay(play: CardPlay) {
  const effectName = (id: string) => {
    const slot = battle.value?.board.slots.find(
      (entry) => entry.instanceId === id,
    )
    return slot ? (cardById(slot.cardId)?.title ?? slot.cardId) : 'effect'
  }
  return (
    [
      play.targets?.squares?.map(squareName).join(', '),
      play.targets?.transformTo?.toUpperCase(),
      play.replaceId ? 'Replace ' + effectName(play.replaceId) : '',
      play.retireId ? 'Retire ' + effectName(play.retireId) : '',
    ]
      .filter(Boolean)
      .join(' · ') || 'Play card'
  )
}
const plans = computed(() => {
  const unique = new Map<string, CardPlay>()
  for (const action of actions.value) {
    const play = action.turn.card
    if (play && play.instanceId === selectedCard.value)
      unique.set(JSON.stringify(play), play)
  }
  return [...unique].map(([key, play]) => ({
    key,
    play,
    label: describePlay(play),
  }))
})
const filtered = computed(() =>
  actions.value.filter(({ turn }) =>
    selectedCard.value
      ? Boolean(
          planKey.value &&
          turn.card &&
          JSON.stringify(turn.card) === planKey.value,
        )
      : !turn.card &&
        JSON.stringify([...(turn.discardIds ?? [])].sort()) ===
          JSON.stringify([...discards.value].sort()),
  ),
)
const position = computed(() => {
  if (!battle.value) return null
  const play = plans.value.find((plan) => plan.key === planKey.value)?.play
  try {
    return prepareCard(battle.value.board, play).state.position
  } catch {
    return battle.value.board.position
  }
})
const squares = computed(() => {
  const list = Array.from(
    { length: 64 },
    (_, i) => Math.floor(i / 8) * 16 + (i % 8),
  )
  return color.value === -1 ? list.reverse() : list
})
const destinations = computed(() => [
  ...new Set(
    filtered.value
      .filter(({ turn }) => turn.move.from === origin.value)
      .map(({ turn }) => turn.move.to),
  ),
])
function clearMove() {
  origin.value = null
  destination.value = null
}
function selectCard(id: string) {
  selectedCard.value = id
  discards.value = []
  planKey.value = plans.value.length === 1 ? plans.value[0]!.key : ''
  clearMove()
}
function selectSquare(square: number) {
  if (!canAct.value) return
  if (destinations.value.includes(square)) destination.value = square
  else {
    origin.value = filtered.value.some(({ turn }) => turn.move.from === square)
      ? square
      : null
    destination.value = null
  }
}
const finalChoices = computed(() =>
  filtered.value
    .filter(
      ({ turn }) =>
        turn.move.from === origin.value && turn.move.to === destination.value,
    )
    .map((command, index) => {
      const { turn } = command
      return {
        command,
        index,
        label:
          'Confirm ' +
          squareName(turn.move.from) +
          ' → ' +
          squareName(turn.move.to) +
          (turn.move.promotion
            ? ' · ' + turn.move.promotion.toUpperCase()
            : '') +
          (turn.move.castle ? ' · Castle' : '') +
          (turn.pawnSquare !== undefined
            ? ' · Pawn ' + squareName(turn.pawnSquare)
            : ''),
      }
    }),
)
const glyphs: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
  '.': '',
}
watch(pageCount, (count) => {
  page.value = Math.min(page.value, count - 1)
})
watch([() => current.value?.id, () => current.value?.revision, account], () => {
  selectCard('')
  page.value = 0
})
watch(account, () => {
  opponent.value = 'cpu'
})
onMounted(async () => {
  await client.initialize()
  if (props.initialMatchId) await client.open(props.initialMatchId)
  void art.load()
})
</script>

<style scoped>
.online-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(12rem, 22rem);
  gap: 0.75rem;
}
.battle-console {
  display: flex;
  min-height: 0;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
  overflow: hidden;
}
.hand-art {
  height: clamp(2rem, 10vh, 5.5rem);
}
.battle-hand button {
  min-width: 0;
  line-height: 1.1;
}
.battle-detail {
  overscroll-behavior: contain;
}
@media (max-height: 480px) and (orientation: landscape) {
  .hand-art {
    height: 2rem;
  }
}
.board-wrap {
  display: grid;
  min-height: 0;
  min-width: 0;
  place-items: center;
  container-type: size;
}
.board {
  display: grid;
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  border: 3px solid var(--chaos-edge, #b68f53);
}
.square {
  position: relative;
  display: grid;
  place-items: center;
  color: var(--chaos-ink, #171221);
  background: var(--chaos-tile-light, var(--chaos-light, #eedcb9));
  font-size: min(
    calc(var(--chaos-piece-size, 9) * 1cqw),
    calc(var(--chaos-piece-size, 9) * 1cqh)
  );
  line-height: 1;
}
.square.dark {
  background: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
.square.selected {
  box-shadow: inset 0 0 0 4px var(--chaos-selected, #f3c44d);
}
.square.target {
  box-shadow: inset 0 0 0 3px var(--chaos-target, #288b70);
}
.square small {
  position: absolute;
  bottom: 2px;
  left: 2px;
  font-size: 8px;
}
@media (orientation: portrait) {
  .online-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) minmax(0, 42%);
  }
}
</style>
