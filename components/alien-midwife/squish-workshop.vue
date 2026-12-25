<template>
  <section
    class="h-full min-h-0 overflow-y-auto overscroll-contain"
    aria-label="Squish workshop"
    data-testid="squish-workshop"
  >
    <div
      class="mx-auto grid max-w-6xl items-start gap-3 p-3 pb-10 lg:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <p
        v-if="store.trouble"
        class="alert alert-warning text-sm lg:col-span-2"
        role="alert"
      >
        {{ store.trouble }}
      </p>

      <article
        ref="card"
        class="scroll-mt-3 grid min-w-0 gap-4 rounded-2xl border border-base-300 bg-base-100 p-3 sm:p-5"
        data-testid="squish-sound"
        :data-sound="sound.id"
      >
        <header class="grid gap-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-2xl font-black leading-tight">{{ sound.name }}</h2>
            <span
              class="badge badge-sm"
              :class="BADGE[store.verdictOf(sound.id)]"
              data-testid="squish-verdict"
            >
              {{ SAID[store.verdictOf(sound.id)] }}
            </span>
          </div>
          <p class="text-sm font-bold">Stands in for: {{ sound.seat }}</p>
          <p class="text-sm">{{ sound.madeOf }}.</p>
          <p class="text-xs opacity-70">
            {{ METHODS[sound.method] }}, no instrument. {{ facts }}.
          </p>
        </header>

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="line in LINES"
            :key="line.id"
            type="button"
            class="btn btn-sm h-11"
            :class="playing === line.id ? 'btn-primary' : 'btn-outline'"
            :aria-pressed="playing === line.id"
            @click="playLine(line.id)"
          >
            {{ playing === line.id ? 'Stop' : line.label }}
          </button>
        </div>

        <div class="grid gap-2">
          <div class="flex items-center justify-between gap-2 text-sm">
            <button
              type="button"
              class="btn btn-square btn-sm h-11 w-11"
              aria-label="An octave lower"
              :disabled="root <= 36"
              @click="root -= 12"
            >
              <Icon name="kind-icon:chevron-left" class="size-5" />
            </button>
            <p class="text-center text-xs" data-testid="squish-range">
              <b>{{ noteName(root) }} to {{ noteName(root + 12) }}</b
              ><br />
              <span class="opacity-70">{{ homeWords }}</span>
            </p>
            <button
              type="button"
              class="btn btn-square btn-sm h-11 w-11"
              aria-label="An octave higher"
              :disabled="root >= 72"
              @click="root += 12"
            >
              <Icon name="kind-icon:chevron-right" class="size-5" />
            </button>
          </div>
          <div
            class="squish-keys"
            role="group"
            aria-label="Keyboard"
            data-testid="squish-keys"
          >
            <button
              v-for="key in keys"
              :key="key.note"
              type="button"
              class="squish-key"
              :class="{
                'squish-black': key.black,
                'squish-down': down.has(key.note),
              }"
              :style="{ gridColumn: key.column }"
              :aria-label="noteName(key.note)"
              @pointerdown.prevent="strike(key.note)"
              @keydown.enter.prevent="strike(key.note)"
              @keydown.space.prevent="strike(key.note)"
            >
              <span v-if="!key.black" aria-hidden="true">{{
                noteName(key.note)
              }}</span>
            </button>
          </div>
        </div>

        <fieldset class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <legend class="mb-1 flex w-full items-center gap-2 text-sm font-bold">
            Settings
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              @click="store.resetDials(sound)"
            >
              Put them back
            </button>
          </legend>
          <label
            v-for="dial in dials"
            :key="dial.key"
            class="grid gap-0.5 text-sm"
          >
            <span class="flex justify-between gap-2">
              <b>{{ dial.label }}</b>
              <span class="tabular-nums opacity-80">{{
                sayDial(dial.key, set[dial.key])
              }}</span>
            </span>
            <input
              v-model.number="set[dial.key]"
              type="range"
              class="range range-primary range-sm w-full"
              :min="dial.min"
              :max="dial.max"
              :step="dial.step"
              :aria-valuetext="sayDial(dial.key, set[dial.key])"
              @change="strike(last)"
            />
            <span class="flex justify-between text-xs opacity-60">
              <span>{{ dial.low }}</span>
              <span>{{ dial.high }}</span>
            </span>
          </label>
        </fieldset>

        <div class="grid gap-2">
          <label class="grid gap-1 text-sm font-bold">
            What works, or what is wrong with it? (You can leave this empty.)
            <textarea
              v-model="comment"
              rows="2"
              maxlength="2000"
              class="textarea textarea-bordered w-full text-base font-normal"
              data-testid="squish-comment"
            />
          </label>
          <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button
              type="button"
              class="btn btn-success h-12"
              :aria-pressed="store.verdictOf(sound.id) === 'preferred'"
              :disabled="store.busy"
              @click="judge('preferred')"
            >
              <Icon name="kind-icon:heart" class="size-5" />
              Prefer
            </button>
            <button
              type="button"
              class="btn btn-error h-12"
              :aria-pressed="store.verdictOf(sound.id) === 'rejected'"
              :disabled="store.busy"
              @click="judge('rejected')"
            >
              <Icon name="kind-icon:x" class="size-5" />
              Reject
            </button>
            <button
              v-if="store.unsaved(sound) || store.verdicts[sound.id]"
              type="button"
              class="btn btn-outline h-12"
              :disabled="store.busy || !store.unsaved(sound)"
              @click="judge(store.verdictOf(sound.id))"
            >
              {{ store.unsaved(sound) ? 'Save changes' : 'Saved' }}
            </button>
            <button
              type="button"
              class="btn h-12 sm:ml-auto"
              data-testid="squish-next"
              @click="next"
            >
              Next sound
              <Icon name="kind-icon:arrow-right" class="size-5" />
            </button>
          </div>
          <button
            v-if="store.verdictOf(sound.id) !== 'undecided'"
            type="button"
            class="btn btn-ghost btn-xs justify-self-start"
            :disabled="store.busy"
            @click="judge('undecided')"
          >
            Take my choice back
          </button>
        </div>
      </article>

      <aside class="grid min-w-0 gap-3">
        <nav
          class="grid gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
          aria-label="Sounds"
        >
          <div class="flex flex-wrap gap-1">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              class="btn btn-xs h-9"
              :class="shown === tab.id ? 'btn-primary' : 'btn-ghost'"
              :aria-pressed="shown === tab.id"
              @click="shown = tab.id"
            >
              {{ tab.label }} {{ tab.count }}
            </button>
          </div>
          <ul
            class="grid gap-1 lg:max-h-[34rem] lg:overflow-y-auto"
            data-testid="squish-list"
          >
            <li
              v-for="one in listed"
              :key="one.id"
              class="flex items-center gap-1 rounded-xl"
              :class="{ 'bg-base-300': one.id === sound.id }"
            >
              <button
                type="button"
                class="btn btn-ghost btn-square h-11 w-11 shrink-0"
                :aria-label="`Hear ${one.name}`"
                @click="sample(one)"
              >
                <Icon name="kind-icon:play" class="size-5" />
              </button>
              <button
                type="button"
                class="min-h-11 min-w-0 flex-1 py-1 pr-2 text-left leading-tight"
                :aria-current="one.id === sound.id"
                @click="open(one)"
              >
                <span class="block truncate text-sm font-bold">{{
                  one.name
                }}</span>
                <span class="block truncate text-xs opacity-70">{{
                  one.seat
                }}</span>
              </button>
              <Icon
                v-if="store.verdictOf(one.id) !== 'undecided'"
                :name="
                  store.verdictOf(one.id) === 'preferred'
                    ? 'kind-icon:heart'
                    : 'kind-icon:x'
                "
                class="mr-3 size-4 shrink-0"
                :class="
                  store.verdictOf(one.id) === 'preferred'
                    ? 'text-success'
                    : 'text-error'
                "
              />
            </li>
          </ul>
          <p v-if="!listed.length" class="p-2 text-sm opacity-70">
            Nothing here yet.
          </p>
        </nav>

        <form
          class="grid gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
          data-testid="squish-ask"
          @submit.prevent="ask"
        >
          <h3 class="font-black">Ask for a sound</h3>
          <textarea
            v-model="wanted"
            rows="2"
            maxlength="1000"
            class="textarea textarea-bordered w-full text-base"
            aria-label="The sound you would like"
            placeholder="A bassoon full of custard"
          />
          <button
            type="submit"
            class="btn btn-primary h-11"
            :disabled="store.busy || wanted.trim().length < 3"
          >
            Ask for this sound
          </button>
          <p class="text-xs opacity-70">
            Claude is told through an issue on the Kind Robots GitHub, which
            anyone can read. The sound shows up in this collection once it is
            made and the site has updated.
          </p>
          <ul v-if="store.requests.length" class="grid gap-2">
            <li
              v-for="request in store.requests"
              :key="request.id"
              class="rounded-xl bg-base-200 p-2 text-sm"
            >
              <p class="whitespace-pre-wrap break-words">{{ request.text }}</p>
              <p class="mt-1 text-xs font-bold opacity-80">
                {{ requestState(request).words }}
              </p>
              <button
                v-if="requestState(request).step === 'saved'"
                type="button"
                class="btn btn-outline btn-xs mt-1"
                :disabled="store.busy"
                @click="store.ask({ again: request.id })"
              >
                Send it now
              </button>
            </li>
          </ul>
        </form>

        <section
          class="grid gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
          data-testid="squish-patterns"
        >
          <h3 class="font-black">Why some work</h3>
          <p v-if="!pattern.length" class="text-sm opacity-80">
            Prefer three and reject three, and this compares them.
          </p>
          <table v-else class="table table-xs">
            <thead>
              <tr>
                <th></th>
                <th>Preferred</th>
                <th>Rejected</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in pattern" :key="row.label">
                <td>{{ row.label }}</td>
                <td>{{ row.kept }}</td>
                <td>{{ row.rejected }}</td>
              </tr>
            </tbody>
          </table>
          <button
            type="button"
            class="btn btn-outline h-11"
            :disabled="store.busy || !store.said.length"
            @click="store.send"
          >
            Send my choices to Claude
          </button>
          <p v-if="store.sent" class="text-sm" role="status">
            Sent as
            <a
              class="link"
              :href="store.sent.url"
              target="_blank"
              rel="noopener"
              >issue {{ store.sent.number }}</a
            >.
          </p>
          <p v-else class="text-xs opacity-70">
            Choices are saved to your account as you make them. This posts them,
            with your comments, on the same public GitHub.
          </p>
        </section>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
} from 'vue'
import { useSquishWorkshopStore } from '~/stores/squishWorkshopStore'
import { LINES, Player } from '~/utils/squishWorkshop/player'
import type { Verdict, WorkshopSound } from '~/utils/squishWorkshop/workshop'
import {
  DIALS,
  METHODS,
  SOUNDS,
  patterns,
  requestState,
  sayDial,
  sayFacts,
  saySounds,
} from '~/utils/squishWorkshop/workshop'

type Tab = 'undecided' | 'preferred' | 'rejected' | 'all'

const SAID: Record<Verdict, string> = {
  preferred: 'Preferred',
  rejected: 'Rejected',
  undecided: 'Not judged yet',
}
const BADGE: Record<Verdict, string> = {
  preferred: 'badge-success',
  rejected: 'badge-error',
  undecided: 'badge-ghost',
}
const NOTES = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const COLUMNS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 15]
const LETTERS = 'awsedftgyhujk'
const noteName = (n: number) => `${NOTES[n % 12]}${Math.floor(n / 12) - 1}`

const store = useSquishWorkshopStore()
const player = new Player()
const sound = shallowRef<WorkshopSound>(SOUNDS[0] as WorkshopSound)
const card = ref<HTMLElement | null>(null)
const root = ref(48)
const last = ref(60)
const shown = ref<Tab>('all')
const playing = ref('')
const wanted = ref('')
const down = reactive(new Set<number>())
const timers = new Set<ReturnType<typeof setTimeout>>()

const set = computed(() => store.dialsOf(sound.value))
const facts = computed(() => sayFacts(sound.value.facts))
const dials = computed(() =>
  DIALS.filter((d) => d.key !== 'squish' || sound.value.flesh),
)
const comment = computed({
  get: () => store.commentOf(sound.value.id),
  set: (text: string) => {
    store.comments[sound.value.id] = text
  },
})
const keys = computed(() =>
  Array.from({ length: 13 }, (_, i) => {
    return {
      note: root.value + i,
      black: [1, 3, 6, 8, 10].includes(i),
      column: `${COLUMNS[i] ?? 1} / span 2`,
    }
  }),
)
const homeWords = computed(() => {
  const [low = 36, high = 84] = sound.value.home
  const where =
    low === high
      ? `Recorded around ${noteName(low)}`
      : `Most itself from ${noteName(low)} to ${noteName(high)}`
  return [where, saySounds(sound.value.sounds)].filter(Boolean).join('. ')
})
const pattern = computed(() => patterns(store.said))
const of = (tab: Tab) =>
  SOUNDS.filter((s) => tab === 'all' || store.verdictOf(s.id) === tab)
const listed = computed(() => of(shown.value))
const tabs = computed(() =>
  (
    [
      ['all', 'All'],
      ['undecided', 'To judge'],
      ['preferred', 'Preferred'],
      ['rejected', 'Rejected'],
    ] as const
  ).map(([id, label]) => ({ id, label, count: of(id).length })),
)

function later(run: () => void, seconds: number) {
  const timer = setTimeout(() => {
    timers.delete(timer)
    run()
  }, seconds * 1000)
  timers.add(timer)
}
function hush() {
  for (const timer of timers) clearTimeout(timer)
  timers.clear()
  down.clear()
  playing.value = ''
  player.hush()
}
async function ready(one: WorkshopSound) {
  player.wake()
  try {
    return await player.load(one)
  } catch {
    store.trouble =
      'That sound did not arrive. Check the connection and press it again.'
    return null
  }
}
async function strike(note: number) {
  const one = sound.value
  last.value = note
  down.add(note)
  later(() => down.delete(note), 0.2)
  const kit = await ready(one)
  if (kit && sound.value === one) player.note(one, kit, note, set.value)
}
async function perform(one: WorkshopSound, id: string) {
  const line = LINES.find((l) => l.id === id)
  if (!line) return
  playing.value = id
  const kit = await ready(one)
  if (!kit) {
    playing.value = ''
    return
  }
  if (playing.value !== id || sound.value !== one) return
  const start = root.value
  for (const [step, at] of line.line) {
    player.note(one, kit, start + step, set.value, at * line.beat)
    later(() => {
      down.add(start + step)
      later(() => down.delete(start + step), line.beat * 0.7)
    }, at * line.beat)
  }
  const end = Math.max(...line.line.map(([, at]) => at)) * line.beat + 1
  later(() => {
    playing.value = ''
  }, end)
}
function playLine(id: string) {
  const again = playing.value === id
  hush()
  if (!again) void perform(sound.value, id)
}
function choose(one: WorkshopSound) {
  hush()
  sound.value = one
  void ready(one)
}
function sample(one: WorkshopSound) {
  choose(one)
  void perform(one, 'lullaby')
}
function look() {
  card.value?.scrollIntoView({ block: 'start' })
}
function open(one: WorkshopSound) {
  choose(one)
  look()
}
function next() {
  const at = SOUNDS.indexOf(sound.value)
  const round = [...SOUNDS.slice(at + 1), ...SOUNDS.slice(0, at)]
  const one =
    round.find((s) => store.verdictOf(s.id) === 'undecided') ?? round[0]
  if (!one) return
  sample(one)
  look()
}
const judge = (verdict: Verdict) => store.judge(sound.value, verdict)
async function ask() {
  if (await store.ask({ text: wanted.value })) wanted.value = ''
}
function typed(event: KeyboardEvent) {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
  const on = event.target
  if (on instanceof Element && on.closest('input, textarea, select')) return
  const step = LETTERS.indexOf(event.key.toLowerCase())
  if (step >= 0 && event.key.length === 1) void strike(root.value + step)
}

onMounted(() => {
  void store.load()
  window.addEventListener('keydown', typed)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', typed)
  hush()
  player.close()
})
</script>

<style scoped>
.squish-keys {
  position: relative;
  display: grid;
  height: 9.5rem;
  grid-template-columns: repeat(16, minmax(0, 1fr));
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
.squish-key {
  display: flex;
  grid-row: 1;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 0.4rem;
  border: 1px solid color-mix(in oklab, currentColor 30%, transparent);
  border-radius: 0 0 0.6rem 0.6rem;
  background: #fdf3ea;
  color: #4a2b2b;
  font-size: 0.7rem;
}
.squish-black {
  z-index: 1;
  height: 60%;
  margin: 0 12%;
  background: #6b2137;
}
.squish-down {
  background: #f2a0a8;
}
.squish-key:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 1px;
}
</style>
