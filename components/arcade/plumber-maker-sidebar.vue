<template>
  <aside class="maker-sidebar">
    <div class="maker-tabs" role="group" aria-label="Maker panels">
      <button
        v-for="tab in panels"
        :key="tab.id"
        type="button"
        :aria-pressed="maker.panel === tab.id"
        @click="maker.panel = tab.id"
      >
        {{ tab.icon }} <span>{{ tab.label }}</span>
      </button>
    </div>

    <div v-if="maker.panel === 'tools'" class="maker-tools kr-scroll">
      <ArcadePlumberMakerGadget />
      <div class="maker-switch" role="group" aria-label="What to place">
        <button
          type="button"
          :aria-pressed="maker.palette === 'tiles'"
          @click="maker.chooseTile(maker.selectedTile)"
        >
          ▦ TILES
        </button>
        <button
          type="button"
          :aria-pressed="maker.palette === 'gadgets'"
          @click="showGadgets"
        >
          ⚙ GADGETS
        </button>
      </div>
      <template v-if="maker.palette === 'tiles'">
        <div class="maker-groups" role="group" aria-label="Tile categories">
          <button
            v-for="group in MAKER_GROUPS"
            :key="group.name"
            type="button"
            :aria-pressed="maker.selectedGroup === group.name"
            @click="maker.selectedGroup = group.name"
          >
            <span aria-hidden="true">{{ group.icon }}</span
            ><small>{{ group.name }}</small>
          </button>
        </div>
        <div class="maker-tiles" role="group" :aria-label="maker.selectedGroup">
          <button
            v-for="tile in selectedTiles"
            :key="tile.key"
            type="button"
            class="maker-tile"
            :aria-pressed="maker.selectedTile === tile.key"
            @click="maker.chooseTile(tile.key)"
          >
            <span class="maker-glyph" aria-hidden="true">{{ tile.icon }}</span>
            <span>{{ tile.label }}</span>
          </button>
        </div>
      </template>
      <template v-else>
        <div class="maker-groups" role="group" aria-label="Gadget categories">
          <button
            v-for="group in GADGET_GROUPS"
            :key="group.name"
            type="button"
            :aria-pressed="maker.gadgetGroup === group.name"
            @click="maker.chooseGadgetGroup(group.name)"
          >
            <span aria-hidden="true">{{ group.icon }}</span
            ><small>{{ group.name }}</small>
          </button>
        </div>
        <div class="maker-tiles" role="group" :aria-label="maker.gadgetGroup">
          <button
            v-for="gadget in gadgetsIn(maker.gadgetGroup)"
            :key="gadget.kind"
            type="button"
            class="maker-tile"
            :aria-pressed="maker.selectedGadget === gadget.kind"
            :title="gadget.help"
            :data-gadget="gadget.kind"
            @click="maker.chooseGadget(gadget.kind)"
          >
            <span class="maker-glyph" aria-hidden="true">{{
              gadget.icon
            }}</span>
            <span>{{ gadget.name }}</span>
          </button>
        </div>
        <p v-if="!maker.level.gadgets?.length" class="maker-help">
          {{ gadgetDef(maker.selectedGadget).help }}
        </p>
        <div v-if="maker.gadgetGroup === 'Routes'" class="maker-rooms">
          <p class="maker-head">ADD A SUB-AREA AT THE CURSOR</p>
          <div class="maker-row">
            <button
              v-for="room in ROOMS"
              :key="room.id"
              type="button"
              :data-room="room.id"
              @click="emit('add-room', room.id)"
            >
              ⌂ {{ room.label }}
            </button>
          </div>
        </div>
      </template>
    </div>

    <div v-else-if="maker.panel === 'library'" class="maker-library kr-scroll">
      <p class="maker-head">ON THIS DEVICE · {{ maker.drafts.length }}/24</p>
      <p v-if="!maker.drafts.length" class="maker-help">
        Build a course and choose SAVE to keep it here.
      </p>
      <div v-for="draft in maker.drafts" :key="draft.id" class="maker-draft">
        <ArcadePlumberMakerMap
          :level="draft.level"
          :theme="draft.level.theme"
        />
        <strong>{{ draft.level.title }}</strong>
        <small
          >WORLD {{ draft.level.theme }} · {{ draft.level.rows[0]?.length }} ×
          {{ draft.level.rows.length
          }}{{ draft.hosted ? ' · ON YOUR ACCOUNT' : '' }}</small
        >
        <div class="maker-row">
          <button type="button" @click="emit('load-draft', draft.id)">
            ✎ EDIT
          </button>
          <button type="button" @click="emit('play-draft', draft.id)">
            ▶ PLAY
          </button>
          <button
            type="button"
            :aria-label="'Delete ' + draft.level.title"
            @click="removeDraft(draft.id)"
          >
            ✕
          </button>
        </div>
      </div>
      <p class="maker-head">START FROM A STARTER</p>
      <div class="maker-starters" role="group" aria-label="Starter courses">
        <button
          v-for="starter in starterCourses"
          :key="starter.id"
          type="button"
          :title="starter.description"
          @click="emit('load-template', starter.id)"
        >
          <ArcadePlumberMakerMap
            :level="starter.level"
            :theme="starter.level.theme"
          />
          <strong>{{ starter.icon }} {{ starter.name }}</strong>
        </button>
      </div>
    </div>

    <div
      v-else-if="maker.panel === 'check'"
      class="maker-check-panel kr-scroll"
      data-check-panel
    >
      <p class="maker-head">CAN SHE FINISH IT?</p>
      <p v-if="maker.checked && !maker.findings.length" class="maker-good">
        ✓ Nothing found. There is a way from the start to the finish.
      </p>
      <article
        v-for="(finding, at) in maker.findings"
        :key="at"
        class="maker-finding"
        :data-weight="finding.weight"
      >
        <span aria-hidden="true">{{ FINDING_ICONS[finding.weight] }}</span>
        <p>{{ finding.text }}</p>
        <button v-if="finding.at" type="button" @click="emit('go', finding.at)">
          SHOW
        </button>
      </article>
      <p class="maker-help">
        The check knows jumps, water, lifts and rides, not enemies or timing.
        Your own clear is the real proof.
      </p>
    </div>

    <ArcadePlumberMakerCourses
      v-else-if="maker.panel === 'courses'"
      @open="emit('open-course', $event)"
      @fork="emit('fork-course', $event)"
      @play="emit('play')"
    />

    <div v-else-if="maker.panel === 'reviews'" class="maker-reviews kr-scroll">
      <p class="maker-head">PLAYER REVIEWS</p>
      <p class="maker-review-summary">
        ★ {{ maker.ratingCount ? maker.ratingAverage.toFixed(1) : 'UNRATED' }}
        <small
          >({{ maker.ratingCount }} player{{
            maker.ratingCount === 1 ? '' : 's'
          }})</small
        >
      </p>
      <button
        type="button"
        class="maker-review-refresh"
        :disabled="maker.reviewsBusy"
        @click="maker.fetchReviews()"
      >
        {{ maker.reviewsBusy ? 'LOADING…' : '↻ REFRESH' }}
      </button>
      <p v-if="!maker.reviews.length" class="maker-help">
        No reviews yet for this exact course version. Complete the level to
        leave the first one.
      </p>
      <button
        v-if="hidesReviews && maker.reviews.length"
        type="button"
        class="maker-review-refresh"
        @click="reveal = maker.courseId"
      >
        COMMENTS MAY GIVE IT AWAY · SHOW THEM
      </button>
      <article
        v-for="review in hidesReviews ? [] : maker.reviews"
        :key="review.id"
        class="maker-review"
      >
        <div>
          <strong>{{ review.username }}</strong
          ><span
            >{{ '★'.repeat(review.rating)
            }}{{ '☆'.repeat(5 - review.rating) }}</span
          >
        </div>
        <p v-if="review.comment">{{ review.comment }}</p>
      </article>
    </div>

    <div v-else class="maker-settings kr-scroll">
      <label
        >COURSE NAME
        <input
          :value="maker.level.title"
          maxlength="64"
          @change="changeTitle($event)"
        />
      </label>
      <label
        >BUILDER
        <input
          :value="maker.level.author"
          maxlength="32"
          @change="changeAuthor($event)"
        />
      </label>
      <label
        >WORLD ART + BOSS
        <select :value="maker.level.theme" @change="changeTheme($event)">
          <option
            v-for="world in PLUMBER_WORLDS"
            :key="world.id"
            :value="world.id"
          >
            {{ world.id }} · {{ world.name }}
          </option>
        </select>
      </label>
      <div
        class="maker-size-settings"
        role="group"
        aria-label="Course dimensions"
      >
        <label>
          WIDTH · {{ MAKER_MIN_COLS }}–{{ MAKER_MAX_COLS }}
          <input
            type="number"
            :min="MAKER_MIN_COLS"
            :max="MAKER_MAX_COLS"
            step="1"
            :value="maker.level.rows[0]!.length"
            @change="changeWidth"
          />
        </label>
        <label>
          HEIGHT · {{ MAKER_MIN_ROWS }}–{{ MAKER_MAX_ROWS }}
          <input
            type="number"
            :min="MAKER_MIN_ROWS"
            :max="MAKER_MAX_ROWS"
            step="1"
            :value="maker.level.rows.length"
            @change="changeHeight"
          />
        </label>
      </div>
      <p class="maker-help">
        Width grows to the right, height grows into the sky. Trimming never
        erases what you placed.
      </p>
      <label class="maker-check">
        <input
          type="checkbox"
          :checked="maker.level.dark"
          @change="changeDark($event)"
        />
        DARK / LANTERN MODE
      </label>
      <label class="maker-check">
        <input
          type="checkbox"
          :checked="maker.level.snow === true"
          @change="changeSnow"
        />
        ❄ SNOWSTORM / WINTER WEATHER
      </label>
      <label class="maker-check">
        <input
          type="checkbox"
          :checked="maker.level.space === true"
          @change="changeSpace"
        />
        ✧ ZERO GRAVITY / AIR JET
      </label>
      <label class="maker-check">
        <input
          type="checkbox"
          :checked="!!maker.level.autoScroll"
          @change="toggleAutoScroll"
        />
        FORCED SCROLL
      </label>
      <label v-for="rule in RULES" :key="rule.id" class="maker-check">
        <input
          type="checkbox"
          :checked="maker.level.rules?.includes(rule.id) === true"
          @change="toggleRule(rule.id)"
        />
        {{ rule.name.toUpperCase() }}
      </label>
      <template v-if="maker.level.autoScroll">
        <div
          class="maker-size-settings"
          role="group"
          aria-label="Forced scroll columns"
        >
          <label>
            START COLUMN
            <input
              type="number"
              min="0"
              :max="maker.level.autoScroll.to - 1"
              step="1"
              :value="maker.level.autoScroll.from"
              @change="changeScroll('from', $event)"
            />
          </label>
          <label>
            END COLUMN
            <input
              type="number"
              :min="maker.level.autoScroll.from + 1"
              :max="maker.level.rows[0]!.length - 2"
              step="1"
              :value="maker.level.autoScroll.to"
              @change="changeScroll('to', $event)"
            />
          </label>
        </div>
        <label>
          CAMERA SPEED
          <input
            type="number"
            min="0.25"
            max="2.5"
            step="0.25"
            :value="maker.level.autoScroll.speed"
            @change="changeScroll('speed', $event)"
          />
        </label>
        <p class="maker-help">
          Columns start at 0. Keep moving when the camera starts chasing you.
          Leave a safe route past the end column.
        </p>
      </template>
      <p v-if="maker.level.space === true" class="maker-help">
        AIR-JET RULES: Aim your travel direction with arrows, hold C to blast
        air in the opposite direction, release to coast, hold A to brake. Each
        thrust spends pressure. Collect cyan canisters (◉), approach golden
        charging docks (▣), or touch checkpoints to refill. Gravity wells tug
        you inward. In space, shoot jet exhaust backward into valve switches
        (◈). All switches must activate before the matching airlock walls (▥)
        open.
      </p>
      <p class="maker-help">
        All 8 world styles use the same playable mechanics. A boss uses the
        selected world's moveset. Place one start, one finish, and matching pipe
        pairs.
      </p>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import ArcadePlumberMakerCourses from '~/components/arcade/plumber-maker-courses.vue'
import ArcadePlumberMakerGadget from '~/components/arcade/plumber-maker-gadget.vue'
import ArcadePlumberMakerMap from '~/components/arcade/plumber-maker-map.vue'
import { useSavePlumberCourseStore } from '~/stores/savePlumberCourseStore'
import {
  useSavePlumberMakerStore,
  type MakerPanel,
} from '~/stores/savePlumberMakerStore'
import {
  MAKER_GROUPS,
  MAKER_MAX_COLS,
  MAKER_MAX_ROWS,
  MAKER_MIN_COLS,
  MAKER_MIN_ROWS,
  makerTemplate,
  type MakerRoom,
  type MakerTemplate,
} from '~/utils/arcade/games/savePlumberMaker'
import {
  GADGET_GROUPS,
  MAKER_RULES,
  gadgetDef,
  gadgetsIn,
  type MakerRule,
} from '~/utils/arcade/games/savePlumberMakerCatalog'
import { PLUMBER_WORLDS } from '~/utils/arcade/games/savePlumberWorlds'

const maker = useSavePlumberMakerStore()
const courses = useSavePlumberCourseStore()
const emit = defineEmits<{
  (event: 'load-draft' | 'play-draft' | 'fork-course', id: string): void
  (event: 'resize-course', dimensions: { cols: number; rows: number }): void
  (event: 'load-template', name: MakerTemplate): void
  (event: 'add-room', size: MakerRoom): void
  (event: 'go', at: { x: number; y: number }): void
  (
    event: 'open-course',
    course: { code: string; version?: number; play?: boolean },
  ): void
  (event: 'play'): void
}>()
const ROOMS: { id: MakerRoom; label: string }[] = [
  { id: 'small', label: 'SMALL' },
  { id: 'wide', label: 'WIDE' },
  { id: 'tall', label: 'TALL' },
]
const RULES = (Object.keys(MAKER_RULES) as MakerRule[]).map((id) => ({
  id,
  name: MAKER_RULES[id].name,
}))
const FINDING_ICONS = { stop: '⛔', warn: '⚠', tip: '✦' } as const
const STARTERS: {
  id: MakerTemplate
  icon: string
  name: string
  description: string
}[] = [
  {
    id: 'harbor',
    icon: '🌊',
    name: 'HARBOR',
    description: 'Rafts, water hazards and a marina crossing',
  },
  {
    id: 'snowfield',
    icon: '❄',
    name: 'FROST',
    description: 'Slippery ice, winter weather and giant foes',
  },
  {
    id: 'skybridge',
    icon: '☁',
    name: 'SKY',
    description: 'Suspended platforms and aerial enemies',
  },
  {
    id: 'spacewalk',
    icon: '✧',
    name: 'SPACE',
    description: 'Zero gravity, air propulsion and gravity wells',
  },
  {
    id: 'orbital-salvage',
    icon: '◌',
    name: 'SALVAGE',
    description: 'Navigate asteroids using pressure docks and canisters',
  },
  {
    id: 'pressure-lock',
    icon: '◈',
    name: 'LOCK',
    description: 'Use reverse jet exhaust to open two airlock valves',
  },
]
const starterCourses = STARTERS.map((starter) => ({
  ...starter,
  level: makerTemplate(starter.id),
}))
const panels: { id: MakerPanel; icon: string; label: string }[] = [
  { id: 'tools', icon: '▦', label: 'BUILD' },
  { id: 'settings', icon: '⚙', label: 'OPTIONS' },
  { id: 'check', icon: '✓', label: 'CHECK' },
  { id: 'library', icon: '▣', label: 'FILES' },
  { id: 'courses', icon: '⌂', label: 'COURSES' },
  { id: 'reviews', icon: '★', label: 'REVIEWS' },
]
const selectedTiles = computed(
  () =>
    MAKER_GROUPS.find((group) => group.name === maker.selectedGroup)?.tiles ??
    MAKER_GROUPS[0]!.tiles,
)
function showGadgets() {
  maker.palette = 'gadgets'
  maker.chooseGadget(maker.selectedGadget)
}
function removeDraft(id: string) {
  if (window.confirm('Delete this course from this device?'))
    maker.deleteDraft(id)
}
function toggleRule(rule: MakerRule) {
  const on = maker.level.rules ?? []
  maker.updateSettings({
    rules: on.includes(rule)
      ? on.filter((other) => other !== rule)
      : [...on, rule],
  })
}

/** A spoiler course's comments wait for a clear, or for a yes. */
const reveal = ref('')
const hidesReviews = computed(() => {
  const course = courses.playing
  return (
    !!course?.spoiler &&
    !course.mine &&
    !course.cleared &&
    reveal.value !== maker.courseId
  )
})

let waiting: ReturnType<typeof setTimeout> | undefined
function checkSoon() {
  clearTimeout(waiting)
  if (maker.panel === 'check')
    waiting = setTimeout(() => void maker.check(), maker.checked ? 0 : 250)
}
watch([() => maker.panel, () => maker.level], checkSoon)
onMounted(checkSoon)
onUnmounted(() => clearTimeout(waiting))
function changeWidth(event: Event) {
  const input = event.target as HTMLInputElement
  emit('resize-course', {
    cols: Number(input.value),
    rows: maker.level.rows.length,
  })
  input.value = String(maker.level.rows[0]!.length)
}
function changeHeight(event: Event) {
  const input = event.target as HTMLInputElement
  emit('resize-course', {
    cols: maker.level.rows[0]!.length,
    rows: Number(input.value),
  })
  input.value = String(maker.level.rows.length)
}
function changeTitle(e: Event) {
  maker.updateSettings({ title: (e.target as HTMLInputElement).value })
}
function changeAuthor(e: Event) {
  maker.updateSettings({ author: (e.target as HTMLInputElement).value })
}
function changeTheme(e: Event) {
  maker.updateSettings({ theme: Number((e.target as HTMLSelectElement).value) })
}
function changeSnow(e: Event) {
  maker.updateSettings({
    snow: (e.target as HTMLInputElement).checked ? true : undefined,
  })
}
function changeSpace(e: Event) {
  maker.updateSettings({
    space: (e.target as HTMLInputElement).checked ? true : undefined,
  })
}
function toggleAutoScroll(event: Event) {
  const input = event.target as HTMLInputElement
  maker.updateSettings({
    autoScroll: input.checked
      ? { from: 8, to: maker.level.rows[0]!.length - 6, speed: 1 }
      : undefined,
  })
  input.checked = !!maker.level.autoScroll
}
function changeScroll(key: 'from' | 'to' | 'speed', event: Event) {
  const input = event.target as HTMLInputElement
  const rail = maker.level.autoScroll
  if (!rail) return
  maker.updateSettings({ autoScroll: { ...rail, [key]: input.valueAsNumber } })
  input.value = String(maker.level.autoScroll?.[key] ?? rail[key])
}
function changeDark(e: Event) {
  maker.updateSettings({ dark: (e.target as HTMLInputElement).checked })
}
</script>

<style scoped>
.maker-sidebar {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  background: #102538;
  border-right: 2px solid #416a77;
}
button {
  font: inherit;
  cursor: pointer;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
:is(button, input, select):focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: -2px;
}
.maker-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.maker-tabs button {
  min-width: 0;
  min-height: 2.2rem;
  padding: 0.2rem 0.1rem;
  font-size: 0.65rem;
  color: #b9d3d0;
  background: #1b3446;
  border-bottom: 2px solid transparent;
}
.maker-tabs button[aria-pressed='true'] {
  color: #fff2be;
  background: #254c5b;
  border-bottom-color: #ffd78a;
}
.maker-sidebar > div:not(.maker-tabs) {
  min-height: 0;
  overflow: auto;
  padding: 0.6rem;
}
.maker-library,
.maker-settings,
.maker-reviews,
.maker-check-panel {
  display: grid;
  align-content: start;
  gap: 0.6rem;
}
.maker-switch,
.maker-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
.maker-switch {
  margin-bottom: 0.45rem;
}
.maker-switch button,
.maker-row button,
.maker-finding button,
.maker-review-refresh {
  flex: 1;
  min-height: 2.2rem;
  padding: 0.25rem 0.45rem;
  font-size: 0.7rem;
  color: #fff7df;
  background: #25495c;
  border: 1px solid #69949f;
  border-radius: 0.45rem;
}
.maker-switch button[aria-pressed='true'] {
  color: #152a35;
  background: #e5ad59;
  border-color: #ffeab1;
}
.maker-groups,
.maker-tiles,
.maker-starters {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(4.4rem, 1fr));
  gap: 0.3rem;
}
.maker-tiles {
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 1px solid #365d66;
}
.maker-groups button,
.maker-tile {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 0.1rem;
  min-width: 0;
  min-height: 2.9rem;
  padding: 0.25rem 0.1rem;
  font-size: 0.65rem;
  line-height: 1.15;
  text-align: center;
  color: #e6f4e8;
  background: #1e3c4b;
  border: 1px solid #365d66;
  border-radius: 0.45rem;
}
.maker-groups small {
  font-size: 0.62rem;
}
.maker-groups span,
.maker-glyph {
  font-size: 1.25rem;
}
.maker-groups button[aria-pressed='true'],
.maker-tile[aria-pressed='true'] {
  background: #5c6041;
  border-color: #ffd684;
  box-shadow: inset 0 0 0 1px #ffdf91;
}
.maker-head {
  margin: 0.4rem 0 0.2rem;
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  color: #e9d4a0;
}
.maker-help {
  margin: 0.4rem 0 0;
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.45;
  color: #c3dfda;
}
.maker-draft {
  display: grid;
  gap: 0.3rem;
  padding: 0.5rem;
  overflow-wrap: anywhere;
  background: #244253;
  border-radius: 0.55rem;
}
.maker-draft small {
  font-size: 0.68rem;
  color: #b7d8d4;
}
.maker-starters {
  grid-template-columns: repeat(auto-fill, minmax(6.2rem, 1fr));
}
.maker-starters button {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
  padding: 0.3rem;
  font-size: 0.68rem;
  color: #faf0d0;
  background: #214457;
  border: 1px solid #4b8496;
  border-radius: 0.55rem;
}
.maker-settings label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.72rem;
  color: #dfd49d;
}
.maker-settings input,
.maker-settings select {
  width: 100%;
  min-width: 0;
  min-height: 2.2rem;
  padding: 0.35rem;
  color: #162c38;
  background: #eaf2e4;
  border: 1px solid #9db9b2;
  border-radius: 0.35rem;
}
.maker-settings .maker-check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 1.8rem;
}
.maker-settings .maker-check input {
  flex: none;
  width: 1.2rem;
  min-height: 1.2rem;
}
.maker-size-settings {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}
.maker-good {
  margin: 0;
  color: #b8f0c4;
}
.maker-finding {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem;
  background: #244253;
  border-left: 4px solid #8fd0dd;
  border-radius: 0.45rem;
}
.maker-finding[data-weight='stop'] {
  border-left-color: #ff8471;
}
.maker-finding[data-weight='warn'] {
  border-left-color: #ffd078;
}
.maker-finding p {
  margin: 0;
  font-size: 0.74rem;
  font-weight: 500;
  line-height: 1.35;
}
.maker-review-summary {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  margin: 0;
  font-size: 1.4rem;
  color: #ffe199;
}
.maker-review-summary small {
  font-size: 0.7rem;
  color: #bcdbd6;
}
.maker-review {
  padding: 0.5rem;
  overflow-wrap: anywhere;
  background: #244253;
  border-radius: 0.5rem;
}
.maker-review div {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}
.maker-review span {
  color: #ffe199;
}
.maker-review p {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.4;
  white-space: pre-wrap;
}
@media (max-width: 760px) {
  .maker-sidebar {
    border-top: 2px solid #416a77;
    border-right: 0;
  }
  .maker-tabs {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
  .maker-tabs button {
    display: grid;
    place-items: center;
    font-size: 0.8rem;
    line-height: 1.1;
  }
  .maker-tabs span {
    font-size: 0.55rem;
  }
}
</style>
