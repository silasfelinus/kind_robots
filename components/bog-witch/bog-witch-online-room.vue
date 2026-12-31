<template>
  <section
    class="flex h-full min-h-0 flex-col gap-2 p-2"
    aria-label="Online Bog Witch"
  >
    <p v-if="!store.signedIn" role="status" class="p-4">
      Sign in to invite friends to the bog. Solo play is available without an
      account.
    </p>
    <template v-else>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="store.busy || !!store.pending"
          @click="back"
        >
          Rooms
        </button>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="store.busy"
          @click="refresh"
        >
          Refresh
        </button>
        <button
          v-if="store.pending"
          type="button"
          class="btn btn-sm btn-warning"
          :disabled="store.busy"
          @click="store.retryCommand()"
        >
          Retry action
        </button>
        <span v-if="store.busy" role="status">Connecting…</span>
        <span v-if="room && showing && store.match" class="ml-auto text-sm">
          Night {{ store.match.night }} / {{ store.match.rules.nights }}
        </span>
      </div>
      <p v-if="store.notice || error" role="status" class="text-sm">
        {{ store.notice || error }}
      </p>

      <template v-if="showing && room">
        <div
          v-if="room.status === 'lobby'"
          class="kr-scroll min-h-0 flex-1 space-y-4 p-2"
        >
          <h2 class="text-lg font-bold">Private room</h2>
          <p class="text-sm">
            Send this link to the friends you invited. Only invited accounts can
            join.
          </p>
          <label class="flex flex-col gap-1 text-sm">
            Invitation link
            <input
              class="input w-full"
              readonly
              :value="shareLink"
              @focus="selectLink"
            />
          </label>
          <ol class="grid gap-2 sm:grid-cols-2" aria-label="Room seats">
            <li
              v-for="(seat, index) in room.seats"
              :key="seat.id"
              class="rounded-lg bg-base-100 p-3"
            >
              <b>{{
                seat.id === room.seatId
                  ? 'You'
                  : seat.kind === 'cpu'
                    ? 'CPU witch'
                    : 'Witch ' + (index + 1)
              }}</b>
              <p>{{ seat.accepted ? 'Ready' : 'Invited' }}</p>
            </li>
          </ol>
          <button
            v-if="!room.accepted"
            type="button"
            class="btn btn-primary"
            :disabled="store.busy"
            @click="store.lobbyAction('accept', room.id)"
          >
            Accept invitation
          </button>
          <button
            v-else-if="room.owner"
            type="button"
            class="btn btn-primary"
            :disabled="store.busy || !room.seats.every((seat) => seat.accepted)"
            @click="store.lobbyAction('start', room.id)"
          >
            Start match
          </button>
          <p v-else>Waiting for the host to start.</p>
        </div>
        <div
          v-else-if="room.status === 'playing' && store.match"
          class="min-h-0 flex-1"
        >
          <BogWitchTable online @home="back" @again="back" />
        </div>
        <div v-else class="kr-scroll min-h-0 flex-1 space-y-3 p-3">
          <h2 class="text-lg font-bold">
            {{
              room.status === 'resigned' ? 'Match ended' : 'The bog has spoken'
            }}
          </h2>
          <ol v-if="store.match" aria-label="Final Renown" class="space-y-2">
            <li
              v-for="witch in standings"
              :key="witch.seat"
              class="flex justify-between gap-2 rounded-lg bg-base-100 p-3"
            >
              <span
                >{{ witch.name
                }}{{
                  store.match.winners.includes(witch.seat) ? ' — winner' : ''
                }}</span
              >
              <b>{{ witch.renown }} Renown</b>
            </li>
          </ol>
          <button type="button" class="btn btn-primary" @click="back">
            Return to rooms
          </button>
        </div>
      </template>
      <div v-else class="kr-scroll min-h-0 flex-1 space-y-4 p-2">
        <h2 class="text-lg font-bold">Gather your coven</h2>
        <div class="grid gap-2 sm:grid-cols-3">
          <label
            v-for="(_, index) in opponents"
            :key="index"
            class="flex min-w-0 flex-col gap-1 text-sm"
          >
            Rival {{ index + 1 }}
            <select
              v-model="opponents[index]"
              class="select w-full"
              :disabled="store.busy"
            >
              <option value="">Empty seat</option>
              <option value="cpu">CPU witch</option>
              <option
                v-for="friend in store.friends"
                :key="friend.id"
                :value="friend.id"
                :disabled="
                  opponents.some(
                    (id, slot) => slot !== index && id === friend.id,
                  )
                "
              >
                {{ friend.username }}
              </option>
            </select>
          </label>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="!validOpponents.length || store.busy || !!store.pending"
          @click="create"
        >
          Create private room
        </button>
        <h2 class="font-bold">Your invitations and matches</h2>
        <p v-if="!store.rooms.length" class="text-sm">No online rooms yet.</p>
        <ul v-else class="space-y-2">
          <li v-for="entry in store.rooms" :key="entry.id">
            <button
              type="button"
              class="btn h-auto w-full justify-between py-2 text-left"
              :disabled="store.busy || !!store.pending"
              @click="openRoom(entry.id)"
            >
              <span>{{ entry.seats.length }} witches · {{ entry.status }}</span>
              <span>{{
                entry.turn === 'invited'
                  ? entry.accepted
                    ? 'Lobby'
                    : 'Invited'
                  : entry.turn === 'your-turn'
                    ? 'Your turn'
                    : entry.turn
              }}</span>
            </button>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useBogWitchOnlineStore } from '~/stores/bogWitchOnlineStore'

const props = defineProps<{ invite: string }>()
const store = useBogWitchOnlineStore()
const opponents = ref<(number | 'cpu' | '')[]>(['cpu', '', ''])
const validOpponents = computed(() =>
  opponents.value.filter((id): id is number | 'cpu' => id !== ''),
)
const showing = ref(false)
const error = ref('')
const room = computed(() => store.selectedRoom)
const origin = ref('')
const shareLink = computed(() =>
  room.value
    ? origin.value +
      '/play/bog-witch?match=' +
      encodeURIComponent(room.value.id)
    : '',
)
const standings = computed(() =>
  [...(store.match?.witches ?? [])].sort((a, b) => b.renown - a.renown),
)
let timer: ReturnType<typeof setInterval> | undefined
let stopped = false

function selectLink(event: FocusEvent) {
  if (event.target instanceof HTMLInputElement) event.target.select()
}

async function openRoom(id: string) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    error.value = 'This invitation link is not valid.'
    return
  }
  error.value = ''
  await store.open(id)
  if (stopped) return
  showing.value = room.value?.id === id
  if (!showing.value)
    error.value = 'This room is not available to your account.'
}

async function create() {
  error.value = ''
  await store.create('bog-witch', validOpponents.value)
  if (!stopped && !store.notice && room.value) showing.value = true
}

async function refresh() {
  if (!store.signedIn || store.busy) return
  if (showing.value && room.value) await store.open(room.value.id)
  else {
    await store.refreshInbox()
    if (!stopped) await store.refreshFriends()
  }
}

async function back() {
  showing.value = false
  error.value = ''
  await refresh()
}

async function enter() {
  showing.value = false
  error.value = ''
  if (!store.signedIn) return
  if (props.invite) await openRoom(props.invite)
  else if (store.pending && room.value) showing.value = true
  else await refresh()
}

onMounted(() => {
  origin.value = window.location.origin
  void enter()
  timer = setInterval(() => {
    if (!store.signedIn || store.busy || store.pending || store.notice) return
    if (
      showing.value &&
      room.value &&
      (room.value.status === 'lobby' ||
        (room.value.status === 'playing' && room.value.turn !== 'your-turn'))
    ) {
      void store.open(room.value.id)
    } else if (!showing.value) void store.refreshInbox()
  }, 4000)
})
watch(
  () => [props.invite, store.signedIn] as const,
  () => {
    void enter()
  },
)
onBeforeUnmount(() => {
  stopped = true
  if (timer) clearInterval(timer)
})
</script>
