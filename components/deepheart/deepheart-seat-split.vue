<template>
  <!--
    Silas, 2026-12-07 PT (deepheart/t-037): "This screen needs to be much
    better designed. Come on. Four way screen split. Large, easy to read.
    Whole space. Friend avatars and or some coy filler images."
    You hold one quadrant; each rival quadrant is Empty, a CPU delver or a
    friend. Tapping a rival quadrant toggles Empty and CPU.
  -->
  <section class="seat-split" data-testid="dh-seat-split">
    <div class="seat seat-you" data-testid="dh-seat-you">
      <img :src="youArt" alt="" class="seat-art" />
      <div class="seat-caption">
        <strong>You</strong>
        <small>{{ youName }}</small>
      </div>
    </div>
    <div
      v-for="(seat, index) in seats"
      :key="index"
      class="seat"
      :class="'seat-' + seatKind(seat)"
      role="button"
      tabindex="0"
      :data-testid="'dh-seat-' + (index + 1)"
      :aria-label="'Seat ' + (index + 2) + ': ' + seatTitle(seat, index)"
      @click="toggle(index)"
      @keydown.enter.prevent="toggle(index)"
      @keydown.space.prevent="toggle(index)"
    >
      <img
        v-if="seatArt(seat, index)"
        :src="seatArt(seat, index)"
        alt=""
        class="seat-art"
        :class="{ 'seat-art-avatar': typeof seat === 'number' }"
      />
      <div class="seat-caption">
        <strong>{{ seatTitle(seat, index) }}</strong>
        <small>{{ seatLine(seat, index) }}</small>
      </div>
      <div class="seat-actions" @click.stop>
        <button
          type="button"
          :class="{ on: seat === null }"
          :disabled="busy || (seat !== null && filled === 1)"
          @click="set(index, null)"
        >
          Empty
        </button>
        <button
          type="button"
          :class="{ on: seat === 'cpu' }"
          :data-testid="'dh-seat-cpu-' + (index + 1)"
          :disabled="busy"
          @click="set(index, 'cpu')"
        >
          CPU
        </button>
        <button
          v-if="friends.length"
          type="button"
          :class="{ on: typeof seat === 'number' }"
          :data-testid="'dh-seat-friend-' + (index + 1)"
          :disabled="busy"
          @click="picking = picking === index ? null : index"
        >
          Friend
        </button>
      </div>
      <div
        v-if="picking === index"
        class="friend-pick kr-scroll"
        data-testid="dh-friend-pick"
        @click.stop
      >
        <button
          v-for="friend in pickable(index)"
          :key="friend.id"
          type="button"
          class="friend"
          @click="set(index, friend.id)"
        >
          <img
            v-if="avatar(friend.avatarImage)"
            :src="avatar(friend.avatarImage)!"
            alt=""
          />
          <span v-else class="initial">{{ friend.username.slice(0, 1) }}</span>
          <span class="friend-name">{{ friend.username }}</span>
        </button>
        <button
          type="button"
          class="friend friend-cancel"
          @click="picking = null"
        >
          Back
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'

export type Seat = number | 'cpu' | null

type SeatFriend = {
  id: number
  username: string
  avatarImage?: string | null
}

const props = defineProps<{
  seats: Seat[]
  friends: SeatFriend[]
  youName: string
  youAvatar?: string | null
  busy?: boolean
}>()
const emit = defineEmits<{ 'update:seats': [seats: Seat[]] }>()
const picking = ref<number | null>(null)
const filled = computed(
  () => props.seats.filter((seat) => seat !== null).length,
)

const CPU_ART = ['cast:corvin', 'cast:pip', 'cast:oona']
const CPU_NAMES = ['Corvin', 'Pip', 'Oona']
// Coy filler for an empty stool, one per seat.
const EMPTY = [
  { art: 'room:camp', line: 'Saving a seat by the fire.' },
  { art: 'moment:lantern-seed', line: 'A lantern left burning on the stair.' },
  { art: 'moment:weeping-door', line: 'Someone might still knock.' },
]

/** Only real uploaded images, never the 'default' placeholder name. */
function avatar(value: string | null | undefined): string | null {
  return value && /^(\/|https?:)/.test(value) ? value : null
}
const youArt = computed(() => avatar(props.youAvatar) ?? art('cast:idris'))
const friendOf = (id: number) => props.friends.find((entry) => entry.id === id)
const seatKind = (seat: Seat) =>
  seat === null ? 'empty' : seat === 'cpu' ? 'cpu' : 'friend'
function seatArt(seat: Seat, index: number) {
  if (seat === 'cpu') return art(CPU_ART[index]!)
  if (typeof seat === 'number')
    return avatar(friendOf(seat)?.avatarImage) ?? art('moment:duo')
  return art(EMPTY[index]!.art)
}
function seatTitle(seat: Seat, index: number) {
  if (seat === 'cpu') return 'CPU rival'
  if (typeof seat === 'number') return friendOf(seat)?.username ?? 'Friend'
  return index === 0 ? 'Open seat' : 'Empty seat'
}
function seatLine(seat: Seat, index: number) {
  if (seat === 'cpu') return CPU_NAMES[index] + ' delves at once.'
  if (typeof seat === 'number') return 'Takes their turns whenever they visit.'
  return EMPTY[index]!.line
}
function pickable(index: number) {
  return props.friends.filter(
    (entry) =>
      props.seats[index] === entry.id || !props.seats.includes(entry.id),
  )
}
function set(index: number, seat: Seat) {
  const next = [...props.seats]
  next[index] = seat
  picking.value = null
  // At least one rival always sits at the table.
  if (next.every((entry) => entry === null)) return
  emit('update:seats', next)
}
function toggle(index: number) {
  if (props.busy) return
  set(index, props.seats[index] === null ? 'cpu' : null)
}
</script>

<style scoped>
.seat-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.seat {
  container-type: size;
  position: relative;
  display: grid;
  align-content: end;
  min-height: 0;
  overflow: hidden;
  border: 2px solid #96754b;
  border-radius: 1rem;
  background: #241722;
  color: #fff3d6;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.15s ease,
    transform 0.15s ease;
}
.seat:hover,
.seat:focus-visible {
  border-color: #ffe09a;
  outline: none;
}
.seat-you {
  cursor: default;
  border-color: #ffd27a;
  box-shadow: inset 0 0 0 1px #ffd27a55;
}
.seat-cpu {
  border-color: #c99a5a;
}
.seat-friend {
  border-color: #8fd0ff;
}
.seat-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 15%;
}
.seat-empty .seat-art {
  filter: saturate(0.55) brightness(0.6);
}
.seat-art-avatar {
  object-position: 50% 30%;
}
.seat-caption {
  position: relative;
  display: grid;
  gap: 0.1rem;
  padding: 2.5rem 0.9rem 0.4rem;
  background: linear-gradient(transparent, #120c17f0 45%);
}
.seat-caption strong {
  font-family: var(--pf-display, ui-serif, Georgia, serif);
  font-size: clamp(1.15rem, 4.2cqmin, 2.1rem);
  letter-spacing: 0.04em;
  line-height: 1.1;
}
.seat-caption small {
  font-size: clamp(0.85rem, 2.4cqmin, 1.1rem);
  opacity: 0.85;
}
.seat-actions {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0 0.9rem 0.8rem;
  background: #120c17f0;
}
.seat-actions button {
  min-height: 2.5rem;
  padding: 0.3rem 0.9rem;
  border: 1px solid #c99a5a99;
  border-radius: 0.6rem;
  background: #2b1d2a;
  color: #ffe6b0;
  font-weight: 700;
  font-size: clamp(0.85rem, 2.2cqmin, 1.05rem);
}
.seat-actions button.on {
  border-color: #ffd27a;
  background: linear-gradient(#f6a43a, #b9461c);
  color: #2a1208;
}
.seat-actions button:disabled {
  opacity: 0.45;
}
.friend-pick {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
  align-content: start;
  gap: 0.5rem;
  padding: 0.75rem;
  overflow-y: auto;
  background: #120c17f2;
  cursor: default;
}
.friend {
  display: grid;
  justify-items: center;
  gap: 0.25rem;
  padding: 0.4rem;
  border: 1px solid #8fd0ff66;
  border-radius: 0.75rem;
  background: #1d2433;
  color: #eaf6ff;
}
.friend img,
.friend .initial {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 999px;
  object-fit: cover;
}
.friend .initial {
  display: grid;
  place-items: center;
  background: #2f4058;
  font-size: 1.5rem;
  font-weight: 800;
  text-transform: uppercase;
}
.friend-name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.85rem;
  font-weight: 700;
}
.friend-cancel {
  align-content: center;
  border-color: #c99a5a99;
  background: #2b1d2a;
  color: #ffe6b0;
}
</style>
