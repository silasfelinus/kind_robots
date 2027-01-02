<template>
  <section
    v-if="abode.room"
    class="abode-designer"
    :class="{ 'is-photo': abode.photoMode }"
    data-testid="abode-designer"
    aria-label="Room designer"
    :style="{ '--accent': abode.theme.accent }"
  >
    <abode-catalog
      class="area-catalog"
      :class="{ 'is-open': mobilePane === 'catalog' }"
    />

    <div class="designer-stage">
      <abode-stage ref="stage" :room="abode.room" interactive />
      <div
        v-if="abode.photoMode"
        class="photo-bar"
        data-testid="abode-photo-bar"
      >
        <button
          type="button"
          class="shutter"
          aria-label="Take photo"
          data-testid="abode-shutter"
          @click="stage?.takePhoto()"
        />
        <button
          type="button"
          class="hint-cancel"
          @click="abode.setPhotoMode(false)"
        >
          Done
        </button>
      </div>
      <div v-if="!abode.photoMode" class="room-bar" data-testid="abode-rooms">
        <button
          v-for="(entry, index) in abode.home?.rooms ?? []"
          :key="index"
          type="button"
          class="room-tab"
          :class="{ active: abode.roomIndex === index }"
          :data-testid="'abode-room-' + index"
          @click="abode.switchRoom(index)"
        >
          {{ entry.name }}
        </button>
        <button
          type="button"
          class="room-tab add"
          :title="
            (abode.home?.rooms.length ?? 0) < abode.roomLimit
              ? 'Add a room'
              : 'Unlock more rooms in the Boutique'
          "
          data-testid="abode-add-room"
          @click="abode.openSheet('home')"
        >
          {{
            (abode.home?.rooms.length ?? 0) < abode.roomLimit
              ? '+ Room'
              : 'Rooms'
          }}
        </button>
        <span class="coin-chip" title="Coins"
          ><abode-icon name="coin" label="Coins" />
          {{ abode.progress.coins }}</span
        >
        <button
          type="button"
          class="quest-chip"
          data-testid="abode-quests-chip"
          @click="abode.openSheet('quests')"
        >
          Quests<span v-if="abode.questsReady" class="ready">{{
            abode.questsReady
          }}</span>
        </button>
      </div>
      <div
        v-if="!abode.photoMode"
        class="stage-toolbar"
        role="toolbar"
        aria-label="Room tools"
      >
        <button
          type="button"
          class="tool"
          title="Back to title (saves)"
          data-testid="abode-menu"
          @click="abode.backToTitle()"
        >
          <icon name="kind-icon:home" class="tool-icon" /><span
            class="tool-label"
            >Menu</span
          >
        </button>
        <button
          type="button"
          class="tool"
          title="Undo (Ctrl+Z)"
          :disabled="!abode.canUndo"
          data-testid="abode-undo"
          @click="abode.undo()"
        >
          <icon name="kind-icon:undo" class="tool-icon" /><span
            class="tool-label"
            >Undo</span
          >
        </button>
        <button
          type="button"
          class="tool"
          title="Redo (Ctrl+Y)"
          :disabled="!abode.canRedo"
          @click="abode.redo()"
        >
          <icon name="kind-icon:refresh" class="tool-icon" /><span
            class="tool-label"
            >Redo</span
          >
        </button>
        <button
          type="button"
          class="tool"
          title="Turn (R)"
          :disabled="!abode.selected && !abode.placing"
          data-testid="abode-rotate"
          @click="abode.rotateSelected()"
        >
          <icon name="kind-icon:rotate" class="tool-icon" /><span
            class="tool-label"
            >Turn</span
          >
        </button>
        <button
          type="button"
          class="tool"
          :class="{ on: abode.settings.showGrid }"
          title="Grid (G)"
          @click="abode.updateSettings({ showGrid: !abode.settings.showGrid })"
        >
          <icon name="kind-icon:grid" class="tool-icon" /><span
            class="tool-label"
            >Grid</span
          >
        </button>
        <button
          type="button"
          class="tool"
          :title="'Lighting: ' + abode.room.lighting"
          data-testid="abode-lighting"
          @click="cycleLighting"
        >
          <icon :name="lightIcon" class="tool-icon" /><span
            class="tool-label"
            >{{ lightLabel }}</span
          >
        </button>
        <button
          type="button"
          class="tool"
          title="Photo mode (P)"
          data-testid="abode-photo"
          @click="abode.setPhotoMode(true)"
        >
          <icon name="kind-icon:camera" class="tool-icon" /><span
            class="tool-label"
            >Photo</span
          >
        </button>
        <button
          type="button"
          class="tool"
          title="Share to the gallery"
          data-testid="abode-share"
          @click="abode.openSheet('share')"
        >
          <icon name="kind-icon:users" class="tool-icon" /><span
            class="tool-label"
            >Share</span
          >
        </button>
        <button
          type="button"
          class="tool is-save"
          title="Save (Ctrl+S)"
          data-testid="abode-save"
          @click="abode.openSheet('load')"
        >
          <icon name="kind-icon:save" class="tool-icon" /><span
            class="tool-label"
            >{{ abode.dirty ? 'Save*' : 'Saved' }}</span
          >
        </button>
      </div>
      <div
        v-if="abode.placing"
        class="placing-hint"
        data-testid="abode-placing"
      >
        Tap {{ placingWhere }} to place <strong>{{ placingTitle }}</strong>
        <button
          type="button"
          class="hint-cancel"
          @click="abode.cancelPlacing()"
        >
          Cancel
        </button>
      </div>
      <transition name="abode-toast">
        <div
          v-if="toastVisible"
          class="stage-toast"
          role="status"
          data-testid="abode-toast"
        >
          {{ abode.toast?.text }}
        </div>
      </transition>
    </div>

    <abode-inspector
      class="area-panel"
      :class="{ 'is-open': mobilePane === 'panel' }"
    />

    <div class="mobile-switch" role="tablist" aria-label="Designer panels">
      <button
        type="button"
        :class="{ active: mobilePane === 'catalog' }"
        @click="mobilePane = 'catalog'"
      >
        Catalog
      </button>
      <button
        type="button"
        :class="{ active: mobilePane === 'panel' }"
        @click="mobilePane = 'panel'"
      >
        {{ abode.selected ? 'Item' : 'Room' }}
      </button>
    </div>

    <ol
      class="starter-strip"
      :class="{ done: abode.starterDone }"
      data-testid="abode-starter"
      aria-label="Starter steps"
    >
      <li v-if="abode.starterDone" class="starter-complete">
        ✦ Starter complete — your abode is yours. More quests are on the way.
      </li>
      <template v-else>
        <li
          v-for="step in abode.starterSteps"
          :key="step.key"
          :class="{ done: step.done }"
          :data-step="step.key"
        >
          <span class="step-mark">{{ step.done ? '✓' : '' }}</span
          >{{ step.title }}
        </li>
      </template>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import { useGameExperienceStore } from '@/stores/gameExperienceStore'
import { ABODE_ITEM_MAP } from '~/utils/bespokeAbode/catalog'
import type { AbodeLighting } from '~/utils/bespokeAbode/save'

const abode = useBespokeAbodeStore()
const experience = useGameExperienceStore()
const mobilePane = ref<'catalog' | 'panel'>('catalog')
const now = ref(Date.now())
let clock: ReturnType<typeof setInterval> | null = null

const LIGHT_ORDER: AbodeLighting[] = ['day', 'dusk', 'night']

const stage = ref<{ takePhoto: () => string | null } | null>(null)

const placingWhere = computed(() => {
  const mount = abode.placing ? ABODE_ITEM_MAP[abode.placing]?.mount : null
  if (mount === 'wall') return 'a wall'
  if (mount === 'surface') return 'a table or the floor'
  return 'the floor'
})

const placingTitle = computed(() =>
  abode.placing ? (ABODE_ITEM_MAP[abode.placing]?.title ?? '') : '',
)
const lightLabel = computed(
  () =>
    ({ day: 'Day', dusk: 'Dusk', night: 'Night' })[
      abode.room?.lighting ?? 'day'
    ],
)
const lightIcon = computed(() =>
  abode.room?.lighting === 'night' ? 'kind-icon:moon' : 'kind-icon:sun',
)
const toastVisible = computed(
  () => !!abode.toast && now.value - abode.toast.at < 2600,
)

function cycleLighting() {
  const current = abode.room?.lighting ?? 'day'
  abode.setLighting(
    LIGHT_ORDER[(LIGHT_ORDER.indexOf(current) + 1) % LIGHT_ORDER.length]!,
  )
}

function onKey(event: KeyboardEvent) {
  if (abode.screen !== 'designer' || abode.sheet || experience.guideOpen) return
  const target = event.target as HTMLElement | null
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  const mod = event.ctrlKey || event.metaKey
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    if (event.shiftKey) abode.redo()
    else abode.undo()
    return
  }
  if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault()
    abode.redo()
    return
  }
  if (mod && event.key.toLowerCase() === 's') {
    event.preventDefault()
    abode.saveToSlot()
    return
  }
  if (mod) return
  const moves: Record<string, [number, number]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  }
  if (moves[event.key] && abode.selected) {
    event.preventDefault()
    abode.nudgeSelected(...moves[event.key]!)
  } else if (event.key === 'r' || event.key === 'R') {
    abode.rotateSelected()
  } else if (event.key === 'f' || event.key === 'F') {
    abode.flipView()
  } else if (event.key === 'p' || event.key === 'P') {
    abode.setPhotoMode(!abode.photoMode)
  } else if (event.key === ' ' && abode.photoMode) {
    event.preventDefault()
    stage.value?.takePhoto()
  } else if (event.key === 'g' || event.key === 'G') {
    abode.updateSettings({ showGrid: !abode.settings.showGrid })
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    if (abode.selected) {
      event.preventDefault()
      abode.removeSelected()
    }
  } else if (event.key === 'Escape') {
    if (abode.photoMode) abode.setPhotoMode(false)
    else if (abode.placing) abode.cancelPlacing()
    else abode.select(null)
  }
}

watch(
  () => abode.selectedUid,
  (uid) => {
    if (uid) mobilePane.value = 'panel'
  },
)
watch(
  () => abode.placing,
  (item) => {
    if (item) mobilePane.value = 'catalog'
  },
)

onMounted(() => {
  window.addEventListener('keydown', onKey)
  clock = setInterval(() => (now.value = Date.now()), 400)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (clock) clearInterval(clock)
})
</script>

<style scoped>
.area-catalog {
  grid-area: catalog;
}
.area-panel {
  grid-area: panel;
}
.abode-designer {
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(13rem, 16rem) minmax(0, 1fr) minmax(
      14rem,
      17rem
    );
  grid-template-rows: minmax(0, 1fr) auto;
  grid-template-areas:
    'catalog stage panel'
    'starter starter starter';
  gap: 0.6rem;
  padding: 0.6rem;
  background: radial-gradient(circle at 50% 40%, #2f2040 0%, #120b1c 75%);
  color: #fff7ee;
}
.designer-stage {
  grid-area: stage;
  position: relative;
  min-height: 0;
  border-radius: 1.2rem;
  overflow: hidden;
  background: radial-gradient(
    circle at 50% 55%,
    rgba(255, 255, 255, 0.06),
    rgba(0, 0, 0, 0) 60%
  );
}
.stage-toolbar {
  position: absolute;
  top: 0.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.25rem;
  padding: 0.3rem;
  border-radius: 999px;
  background: rgba(16, 10, 26, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(6px);
  max-width: calc(100% - 1rem);
  overflow-x: auto;
}
.tool {
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  color: inherit;
  font-size: calc(0.72rem * var(--abode-text, 1));
  white-space: nowrap;
}
.tool:hover:not(:disabled),
.tool.on {
  background: rgba(255, 255, 255, 0.12);
}
.tool:disabled {
  opacity: 0.35;
}
.tool.is-save {
  background: var(--accent);
  color: #1d1028;
  font-weight: 700;
}
.tool-icon {
  width: 1rem;
  height: 1rem;
}
.room-bar {
  position: absolute;
  top: 3.3rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.25rem;
  max-width: calc(100% - 1rem);
  overflow-x: auto;
  font-size: calc(0.7rem * var(--abode-text, 1));
}
.room-tab,
.coin-chip,
.quest-chip {
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: rgba(16, 10, 26, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: inherit;
  white-space: nowrap;
}
.room-tab.active {
  border-color: var(--accent);
  background: rgba(255, 255, 255, 0.14);
  font-weight: 700;
}
.room-tab.add {
  border-style: dashed;
}
.coin-chip {
  color: #ffd166;
  font-weight: 700;
}
.quest-chip .ready {
  display: inline-grid;
  place-items: center;
  min-width: 1rem;
  height: 1rem;
  margin-left: 0.3rem;
  border-radius: 999px;
  background: #ff8fc8;
  color: #1d1028;
  font-size: calc(0.6rem * var(--abode-text, 1));
  font-weight: 700;
}
.photo-bar {
  position: absolute;
  bottom: 0.8rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.35rem 0.5rem;
  border-radius: 999px;
  background: rgba(16, 10, 26, 0.82);
}
.shutter {
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: #fff;
  border: 4px solid #ff8fc8;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.4);
}
.is-photo .area-catalog,
.is-photo .area-panel,
.is-photo .starter-strip,
.is-photo .mobile-switch {
  visibility: hidden;
}
.placing-hint {
  position: absolute;
  bottom: 0.6rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.4rem 0.35rem 0.9rem;
  border-radius: 999px;
  background: rgba(16, 10, 26, 0.86);
  border: 1px solid var(--accent);
  font-size: calc(0.78rem * var(--abode-text, 1));
  white-space: nowrap;
}
.hint-cancel {
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: inherit;
}
.stage-toast {
  position: absolute;
  top: 5.7rem;
  left: 50%;
  transform: translateX(-50%);
  padding: 0.45rem 1rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #ff8fc8, #a77bd6);
  color: #1d1028;
  font-weight: 700;
  font-size: calc(0.8rem * var(--abode-text, 1));
  box-shadow: 0 10px 30px rgba(255, 143, 200, 0.35);
  white-space: nowrap;
}
.abode-toast-enter-active,
.abode-toast-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}
.abode-toast-enter-from,
.abode-toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -0.5rem);
}
.mobile-switch {
  display: none;
}
.starter-strip {
  grid-area: starter;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.starter-strip li {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.65rem 0.25rem 0.3rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.starter-strip li.done {
  background: rgba(127, 255, 176, 0.14);
  border-color: rgba(127, 255, 176, 0.45);
}
.step-mark {
  display: inline-grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  font-size: calc(0.7rem * var(--abode-text, 1));
}
.starter-strip li.done .step-mark {
  background: #7dffb0;
  color: #12301f;
}
.starter-complete {
  background: linear-gradient(
    135deg,
    rgba(255, 143, 200, 0.3),
    rgba(167, 123, 214, 0.3)
  ) !important;
}
@container abode (max-width: 860px) {
  .abode-designer {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1.4fr) auto minmax(0, 1fr) auto;
    grid-template-areas:
      'stage'
      'switch'
      'pane'
      'starter';
    gap: 0.4rem;
    padding: 0.4rem;
  }
  .abode-designer .area-catalog,
  .abode-designer .area-panel {
    grid-area: pane;
    display: none;
  }
  .abode-designer .area-catalog.is-open {
    display: flex;
  }
  .abode-designer .area-panel.is-open {
    display: block;
  }
  .mobile-switch {
    grid-area: switch;
    display: flex;
    gap: 0.3rem;
  }
  .mobile-switch button {
    flex: 1;
    padding: 0.3rem;
    border-radius: 0.7rem;
    background: rgba(255, 255, 255, 0.07);
    color: inherit;
    font-size: calc(0.8rem * var(--abode-text, 1));
  }
  .mobile-switch button.active {
    background: var(--accent);
    color: #1d1028;
    font-weight: 700;
  }
  .tool-label {
    display: none;
  }
  .starter-strip {
    flex-wrap: nowrap;
    overflow-x: auto;
  }
  .starter-strip li {
    white-space: nowrap;
  }
}
</style>
