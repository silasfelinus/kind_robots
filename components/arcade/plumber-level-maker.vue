<template>
  <section class="maker-console" aria-label="Save the Plumber Level Maker">
    <div class="maker-topbar">
      <div class="maker-title">
        <strong>{{ maker.level.title }}</strong>
        <small
          >{{ maker.grid.cols }} × {{ maker.grid.rows }} · WORLD
          {{ maker.level.theme }} · {{ maker.hasChanges ? 'UNSAVED' : 'SAVED'
          }}{{
            maker.hosted ? ' · ACCOUNT ' + maker.hosted.version : ''
          }}</small
        >
      </div>
      <div class="maker-actions">
        <button type="button" class="maker-action" @click="startNew">
          ✚ NEW
        </button>
        <button type="button" class="maker-action" @click="maker.saveDraft()">
          ▣ SAVE
        </button>
        <button
          type="button"
          class="maker-action"
          title="Copy a link that holds the whole course"
          @click="maker.copyShareLink()"
        >
          ↗ SHARE
        </button>
        <button
          type="button"
          class="maker-action maker-action--play"
          data-playtest
          @click="playing ? edit() : play()"
        >
          {{ playing ? '✎ EDIT' : '▶ PLAYTEST' }}
        </button>
      </div>
    </div>

    <div class="maker-workspace" :class="{ 'maker-workspace--play': playing }">
      <ArcadePlumberMakerSidebar
        class="maker-side"
        @load-draft="openDraft($event, false)"
        @play-draft="openDraft($event, true)"
        @resize-course="maker.resize($event.cols, $event.rows)"
        @load-template="openStarter"
        @add-room="addRoom"
        @go="goTo"
        @open-course="openCourse"
        @fork-course="forkCourse"
        @play="play"
      />
      <ArcadePlumberMakerPlay
        v-if="playing"
        :key="run"
        @edit="edit"
        @panel="showPanel"
      />
      <ArcadePlumberMakerGrid v-else ref="grid" @play="play" />
    </div>

    <footer
      class="maker-footer"
      :class="{ 'maker-footer--error': maker.error }"
      role="status"
      aria-live="polite"
    >
      {{ maker.error || maker.message || 'Build, playtest, then share.' }}
    </footer>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import ArcadePlumberMakerGrid from '~/components/arcade/plumber-maker-grid.vue'
import ArcadePlumberMakerPlay from '~/components/arcade/plumber-maker-play.vue'
import ArcadePlumberMakerSidebar from '~/components/arcade/plumber-maker-sidebar.vue'
import { useSavePlumberCourseStore } from '~/stores/savePlumberCourseStore'
import {
  useSavePlumberMakerStore,
  type MakerPanel,
} from '~/stores/savePlumberMakerStore'
import {
  validateMakerLevel,
  type MakerRoom,
  type MakerTemplate,
} from '~/utils/arcade/games/savePlumberMaker'

const props = defineProps<{ shareCode?: string; courseCode?: string }>()
const maker = useSavePlumberMakerStore()
const courses = useSavePlumberCourseStore()
const playing = ref(false)
/** Counts playtests, so a course opened during one starts its own. */
const run = ref(0)
const grid = ref<InstanceType<typeof ArcadePlumberMakerGrid> | null>(null)

/** Nothing drawn since the last save goes without a word. */
function mayLeave(): boolean {
  return (
    !maker.undoStack.length ||
    !maker.hasChanges ||
    window.confirm('Leave this course? Its latest changes are not saved.')
  )
}
function play() {
  try {
    validateMakerLevel(maker.level)
    maker.error = ''
    run.value++
    playing.value = true
  } catch (cause) {
    edit()
    maker.error =
      cause instanceof Error ? cause.message : 'This course cannot be played.'
  }
}
function edit() {
  playing.value = false
}
function showPanel(panel: MakerPanel) {
  maker.panel = panel
  edit()
}
function show(andPlay: boolean) {
  if (andPlay) return play()
  edit()
  maker.panel = 'tools'
  void nextTick(() => goTo(startCell()))
}
function startCell() {
  const y = maker.level.rows.findIndex((row) => row.includes('@'))
  return { x: maker.level.rows[y]!.indexOf('@'), y }
}
function goTo(at: { x: number; y: number }) {
  edit()
  void nextTick(() => grid.value?.go(at))
}

function startNew() {
  if (!mayLeave()) return
  maker.newDraft()
  show(false)
}
function openDraft(id: string, andPlay: boolean) {
  if (mayLeave() && maker.loadDraft(id)) show(andPlay)
}
function openStarter(name: MakerTemplate) {
  if (!mayLeave()) return
  maker.loadTemplate(name)
  show(false)
}
async function openCourse(course: {
  code: string
  version?: number
  play?: boolean
}) {
  if (mayLeave() && (await courses.openCourse(course.code, course.version)))
    show(course.play === true)
}
async function forkCourse(code: string) {
  if (mayLeave() && (await courses.fork(code))) show(false)
}
function addRoom(size: MakerRoom) {
  const at = grid.value?.cursor ?? startCell()
  const room = maker.addRoom(size, at)
  if (room) goTo({ x: room.x1 + 3, y: room.y2 - 2 })
}

/** A course link may need the account, which can sign in after the page opens. */
let waiting = props.courseCode
async function openLinked() {
  const code = waiting
  if (!code) return
  waiting = undefined
  if (await courses.openCourse(code)) play()
  else {
    if (!courses.signedIn) waiting = code
    maker.error = courses.error
  }
}
watch(() => courses.signedIn, openLinked)
onMounted(() => {
  maker.initialize(props.shareCode)
  if (props.shareCode && !maker.error) play()
  else {
    void maker.fetchReviews()
    void openLinked()
  }
})
</script>

<style scoped>
.maker-console {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  font:
    700 0.78rem system-ui,
    sans-serif;
  color: #f8f4d8;
  background: #091c2a;
  border: 2px solid #759c91;
  border-radius: 1rem;
}
.maker-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.4rem 0.7rem;
  background: #142d3e;
}
.maker-title {
  display: grid;
  min-width: 0;
}
.maker-title strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: clamp(0.95rem, 1.65vw, 1.4rem);
}
.maker-title small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.68rem;
  letter-spacing: 0.05em;
  color: #a5cec7;
}
.maker-actions {
  display: flex;
  gap: 0.3rem;
}
.maker-action {
  min-height: 2.3rem;
  padding: 0.3rem 0.65rem;
  white-space: nowrap;
  font: inherit;
  color: #fff7df;
  background: #25495c;
  border: 1px solid #69949f;
  border-radius: 0.45rem;
  cursor: pointer;
}
.maker-action:focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: 2px;
}
.maker-action--play {
  color: #152a35;
  background: #e5ad59;
  border-color: #ffeab1;
}
.maker-workspace {
  display: grid;
  grid-template-columns: clamp(13rem, 25%, 20rem) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
}
.maker-footer {
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0.35rem 0.7rem;
  font-size: 0.74rem;
  color: #f9dca0;
  background: #142d3e;
}
.maker-footer--error {
  color: #fff;
  background: #7a3434;
}
@media (max-width: 760px) {
  .maker-topbar {
    flex-wrap: wrap;
    gap: 0.25rem;
    padding: 0.3rem;
  }
  .maker-title {
    width: 100%;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 0.4rem;
  }
  .maker-actions {
    width: 100%;
  }
  .maker-action {
    flex: 1;
    padding: 0.3rem 0.2rem;
  }
  .maker-workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) minmax(9rem, 40%);
  }
  .maker-side {
    grid-row: 2;
  }
  .maker-workspace--play {
    grid-template-rows: minmax(0, 1fr);
  }
  .maker-workspace--play .maker-side {
    display: none;
  }
}
@media (max-height: 570px) {
  .maker-workspace--play {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .maker-workspace--play .maker-side {
    display: none;
  }
  .maker-topbar {
    padding: 0.15rem 0.5rem;
  }
  .maker-action {
    min-height: 1.9rem;
  }
  .maker-footer:not(.maker-footer--error) {
    display: none;
  }
}
</style>
