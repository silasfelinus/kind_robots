<template>
  <section
    class="flex h-full min-h-0 flex-col overflow-hidden"
    data-testid="superfamous-online"
  >
    <header class="sf-rail shrink-0">
      <span class="sf-display">Online Versus</span>
      <button
        class="sf-ghost ml-auto"
        type="button"
        :disabled="online.busy"
        @click="refresh"
      >
        Refresh
      </button>
      <button class="sf-ghost" type="button" @click="emit('exit')">
        Leave
      </button>
    </header>
    <p
      v-if="online.notice"
      class="bg-warning px-2 text-warning-content"
      role="alert"
    >
      {{ online.notice }}
    </p>
    <div
      v-if="!online.signedIn"
      class="grid min-h-0 flex-1 place-items-center p-3 text-center"
    >
      Sign in to challenge other players. Local and Legacy games are still
      available offline.
    </div>
    <superfamous-online-board
      v-else-if="online.selected?.game && online.selected.status !== 'resigned'"
      :key="online.selected.id"
      :match="online.selected"
      :reduced-motion="props.reducedMotion"
    />
    <template v-else-if="online.selected">
      <div class="sf-rail shrink-0">
        <span
          >{{ online.selected.status }} · Seat
          {{ online.selected.seat + 1 }}</span
        >
        <button
          class="sf-ghost ml-auto"
          type="button"
          :disabled="online.busy"
          @click="online.close()"
        >
          Inbox
        </button>
      </div>
      <div class="grid shrink-0 grid-cols-4 gap-1 p-2">
        <div
          v-for="(seat, index) in online.selected.seats"
          :key="index"
          class="sf-panel p-2 text-center"
        >
          <strong>{{
            index === online.selected.seat ? 'You' : 'Seat ' + (index + 1)
          }}</strong>
          <p class="sf-t-xs">
            {{
              seat.departed
                ? 'Departed'
                : seat.picked
                  ? 'Ready'
                  : seat.accepted
                    ? 'Choosing'
                    : 'Invited'
            }}
          </p>
        </div>
      </div>
      <div
        v-if="
          online.selected.status === 'lobby' &&
          online.selected.candidates.length
        "
        class="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-2 p-2"
      >
        <button
          v-for="id in online.selected.candidates"
          :key="id"
          type="button"
          class="sf-panel relative isolate min-h-0 overflow-hidden"
          :class="{ 'ring-2 ring-primary': online.selected.pick === id }"
          :disabled="blocked"
          :aria-label="'Choose ' + sfNpc(id).alias"
          @click="online.pick(id)"
        >
          <img
            v-if="art.formArt(id, 1, 'hero').url"
            :src="art.formArt(id, 1, 'hero').url!"
            alt=""
            class="absolute inset-0 -z-10 size-full object-cover object-top"
          />
          <span
            class="absolute inset-x-0 bottom-0 bg-black/85 p-2 text-white"
            >{{ sfNpc(id).alias }}</span
          >
        </button>
      </div>
      <div
        v-else
        class="grid min-h-0 flex-1 place-items-center p-2 text-center"
      >
        {{
          online.selected.status === 'open'
            ? 'Waiting for ' +
              ((online.selected.openSeats ?? 2) -
                online.selected.seats.length) +
              ' more players'
            : online.selected.status === 'resigned'
              ? 'Challenge ended'
              : 'Accept the invitation to see your private starter hand.'
        }}
      </div>
      <footer class="sf-rail shrink-0 flex-wrap">
        <button
          v-if="
            online.selected.status === 'lobby' &&
            !online.selected.seats[online.selected.seat]?.accepted
          "
          class="sf-marquee"
          type="button"
          :disabled="blocked"
          @click="online.lobby('accept')"
        >
          Accept challenge
        </button>
        <button
          v-if="online.selected.owner && online.selected.status === 'lobby'"
          class="sf-marquee"
          type="button"
          :disabled="
            blocked ||
            !online.selected.seats.every((seat) => seat.accepted && seat.picked)
          "
          @click="online.lobby('start')"
        >
          Start match
        </button>
        <button
          v-if="online.selected.status === 'resigned' && online.selected.game"
          class="sf-marquee"
          type="button"
          :disabled="blocked"
          @click="online.lobby('rematch')"
        >
          Rematch
        </button>
        <button
          v-if="
            online.selected.status === 'lobby' ||
            online.selected.status === 'open'
          "
          class="sf-ghost"
          type="button"
          :disabled="blocked"
          @click="resign"
        >
          Withdraw
        </button>
      </footer>
    </template>
    <template v-else>
      <div class="sf-rail shrink-0 flex-wrap">
        <label
          >Players
          <select v-model.number="seatCount" class="select select-sm">
            <option v-for="n in [2, 3, 4]" :key="n" :value="n">{{ n }}</option>
          </select></label
        >
        <button
          class="sf-marquee"
          type="button"
          :disabled="blocked"
          @click="online.createOpen(seatCount)"
        >
          Open challenge
        </button>
        <button
          class="sf-ghost"
          type="button"
          :disabled="blocked || !chosen.length"
          @click="online.create([...chosen])"
        >
          Invite {{ chosen.length || '' }} friends
        </button>
      </div>
      <div class="kr-scroll grid gap-2 p-2 @container">
        <section class="sf-panel p-2">
          <h2 class="sf-display">Your matches</h2>
          <p v-if="!online.matches.length" class="sf-t-xs">No matches yet.</p>
          <button
            v-for="match in online.matches"
            :key="match.id"
            type="button"
            class="sf-ghost mt-1 flex w-full justify-between gap-2 text-left"
            :disabled="online.busy"
            @click="online.open(match.id)"
          >
            <span
              >{{
                match.status === 'lobby' && !match.seats[match.seat]?.accepted
                  ? 'Invitation'
                  : match.status
              }}
              · {{ match.seats.length }} players</span
            ><span>{{ match.round ? 'Round ' + match.round : 'Lobby' }}</span>
          </button>
        </section>
        <section class="sf-panel p-2">
          <h2 class="sf-display">Open challenges</h2>
          <p v-if="!online.challenges.length" class="sf-t-xs">
            No open seats available.
          </p>
          <button
            v-for="challenge in online.challenges"
            :key="challenge.id"
            type="button"
            class="sf-ghost mt-1 w-full"
            :disabled="blocked"
            @click="online.join(challenge)"
          >
            Join {{ challenge.joined }}/{{ challenge.seats }} players
          </button>
        </section>
        <section class="sf-panel p-2">
          <h2 class="sf-display">Invite friends</h2>
          <p v-if="!online.friends.length" class="sf-t-xs">
            Add friends through Kind Robots first.
          </p>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="friend in online.friends"
              :key="friend.id"
              class="sf-ghost flex items-center gap-1"
            >
              <input
                v-model="chosen"
                type="checkbox"
                :value="friend.id"
                :disabled="
                  blocked || (chosen.length >= 3 && !chosen.includes(friend.id))
                "
              />
              {{ friend.username }}
            </label>
          </div>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useSuperfamousOnlineStore } from '~/stores/superfamousOnlineStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { sfNpc } from '~/utils/superfamous/deck'
import { sfOnlineId } from '~/utils/superfamous/onlineClient'

const props = defineProps<{ initialMatch?: string; reducedMotion?: boolean }>()
const emit = defineEmits<{ exit: [] }>()
const online = useSuperfamousOnlineStore()
const art = useSuperfamousArtStore()
const chosen = ref<number[]>([])
const seatCount = ref(2)
const blocked = computed(() => online.busy || online.needsRefresh)
function refresh() {
  return online.refresh()
}
function refreshWhenVisible() {
  if (
    online.signedIn &&
    !online.busy &&
    document.visibilityState === 'visible' &&
    navigator.onLine
  )
    void online.refresh()
}
let refreshTimer: number | undefined
function resign() {
  if (window.confirm('Withdraw from this challenge?'))
    void online.lobby('resign')
}
function initial() {
  chosen.value = []
  if (!online.signedIn) return
  if (sfOnlineId(props.initialMatch)) void online.open(props.initialMatch)
  else void online.inbox()
}
watch(() => online.owner, initial)
watch(() => props.initialMatch, initial)
onMounted(() => {
  online.clear()
  art.load('forms')
  initial()
  refreshTimer = window.setInterval(refreshWhenVisible, 15_000)
  document.addEventListener('visibilitychange', refreshWhenVisible)
  window.addEventListener('online', refreshWhenVisible)
})
onUnmounted(() => {
  window.clearInterval(refreshTimer)
  document.removeEventListener('visibilitychange', refreshWhenVisible)
  window.removeEventListener('online', refreshWhenVisible)
  online.clear()
})
</script>
