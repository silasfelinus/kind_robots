<template>
  <transition name="abode-sheet">
    <div
      v-if="abode.sheet"
      class="sheet-backdrop"
      data-testid="abode-sheet"
      @click.self="abode.openSheet(null)"
    >
      <div class="sheet" role="dialog" aria-modal="true" :aria-label="heading">
        <header class="sheet-head">
          <h3>{{ heading }}</h3>
          <button
            type="button"
            class="sheet-close"
            aria-label="Close"
            @click="abode.openSheet(null)"
          >
            ✕
          </button>
        </header>

        <div class="sheet-body kr-scroll">
          <div
            v-if="abode.sheet === 'new'"
            class="theme-grid"
            data-testid="abode-theme-grid"
          >
            <button
              v-for="entry in ABODE_THEMES"
              :key="entry.key"
              type="button"
              class="theme-card"
              :style="themeStyle(entry.key)"
              :data-testid="'abode-theme-' + entry.key"
              @click="abode.startNew(entry.key)"
            >
              <span class="theme-floor" />
              <img
                :src="ABODE_ITEM_MAP[entry.signature]?.src"
                :alt="entry.title"
                class="theme-art"
              />
              <span class="theme-text">
                <strong>{{ entry.title }}</strong>
                <span>{{ entry.tagline }}</span>
              </span>
            </button>
          </div>

          <div
            v-else-if="abode.sheet === 'load'"
            class="slot-list"
            data-testid="abode-slots"
          >
            <p v-if="abode.screen === 'designer'" class="slot-intro">
              Save this room to a slot, or open another one. Unsaved changes in
              this room are kept when you save.
            </p>
            <article
              v-for="(slot, index) in abode.save.slots"
              :key="index"
              class="slot-card"
              :class="{
                current:
                  abode.slotIndex === index && abode.screen === 'designer',
              }"
              :data-testid="'abode-slot-' + index"
            >
              <div
                class="slot-art"
                :style="slot ? slotStyle(slot.rooms[0]!.theme) : undefined"
              >
                <img
                  v-if="slot"
                  :src="
                    ABODE_ITEM_MAP[
                      ABODE_THEME_MAP[slot.rooms[0]!.theme].signature
                    ]?.src
                  "
                  alt=""
                />
                <span v-else class="slot-empty">Empty</span>
              </div>
              <div class="slot-meta">
                <strong>{{ slot ? slot.name : 'Slot ' + (index + 1) }}</strong>
                <span v-if="slot">
                  {{ ABODE_THEME_MAP[slot.rooms[0]!.theme].title }} ·
                  {{ slot.rooms.length }}
                  {{ slot.rooms.length === 1 ? 'room' : 'rooms' }} ·
                  {{ pieceCount(slot) }} pieces · {{ when(slot.savedAt) }}
                </span>
                <span v-else>Free</span>
              </div>
              <div class="slot-actions">
                <button
                  v-if="abode.screen === 'designer' && abode.room"
                  type="button"
                  class="slot-btn is-primary"
                  :data-testid="'abode-save-' + index"
                  @click="saveHere(index)"
                >
                  {{
                    slot && abode.slotIndex !== index
                      ? 'Overwrite'
                      : 'Save here'
                  }}
                </button>
                <button
                  v-if="slot && abode.slotIndex !== index"
                  type="button"
                  class="slot-btn"
                  :data-testid="'abode-open-' + index"
                  @click="abode.loadSlot(index)"
                >
                  Open
                </button>
                <button
                  v-if="slot"
                  type="button"
                  class="slot-btn is-danger"
                  @click="confirmDelete(index)"
                >
                  {{ pendingDelete === index ? 'Really delete?' : 'Delete' }}
                </button>
              </div>
            </article>
          </div>

          <div
            v-else-if="abode.sheet === 'settings'"
            class="settings"
            data-testid="abode-settings-sheet"
          >
            <label v-for="mix in MIXES" :key="mix.key" class="setting-row">
              <span>{{ mix.label }}</span>
              <input
                type="range"
                min="0"
                max="100"
                :value="Math.round(abode.settings[mix.key] * 100)"
                @input="onMix(mix.key, $event)"
              />
            </label>
            <label class="setting-toggle">
              <input
                type="checkbox"
                :checked="abode.settings.muted"
                @change="abode.updateSettings({ muted: !abode.settings.muted })"
              />
              <span>Mute everything</span>
            </label>
            <label class="setting-toggle">
              <input
                type="checkbox"
                :checked="abode.settings.reducedMotion"
                @change="
                  abode.updateSettings({
                    reducedMotion: !abode.settings.reducedMotion,
                  })
                "
              />
              <span
                >Reduce motion (no particles, flicker or showcase cycling)</span
              >
            </label>
            <label class="setting-toggle">
              <input
                type="checkbox"
                :checked="abode.settings.showGrid"
                @change="
                  abode.updateSettings({ showGrid: !abode.settings.showGrid })
                "
              />
              <span>Always show the floor grid</span>
            </label>
            <div class="setting-row" role="radiogroup" aria-label="Text size">
              <span>Text size</span>
              <span class="text-sizes">
                <button
                  v-for="size in TEXT_SIZES"
                  :key="size.key"
                  type="button"
                  role="radio"
                  class="slot-btn"
                  :class="{ active: abode.settings.textSize === size.key }"
                  :aria-checked="abode.settings.textSize === size.key"
                  :data-testid="'abode-text-' + size.key"
                  @click="abode.updateSettings({ textSize: size.key })"
                >
                  {{ size.label }}
                </button>
              </span>
            </div>
            <label class="setting-toggle">
              <input
                type="checkbox"
                data-testid="abode-high-contrast"
                :checked="abode.settings.highContrast"
                @change="
                  abode.updateSettings({
                    highContrast: !abode.settings.highContrast,
                  })
                "
              />
              <span
                >High contrast (solid panels, brighter text and outlines)</span
              >
            </label>
            <label class="setting-toggle">
              <input
                type="checkbox"
                :checked="abode.settings.colorSafe"
                @change="
                  abode.updateSettings({ colorSafe: !abode.settings.colorSafe })
                "
              />
              <span
                >Colour-blind-safe placement markers (blue fits, orange
                blocked)</span
              >
            </label>
            <button
              type="button"
              class="slot-btn is-danger erase-all"
              data-testid="abode-erase-all"
              @click="confirmErase"
            >
              {{
                pendingErase
                  ? 'Tap again: erase every home, coin and unlock'
                  : 'Reset progress (homes, coins, quests, unlocks)'
              }}
            </button>
            <p class="setting-note">
              Homes save on this device{{
                abode.accountStatus === 'guest'
                  ? ''
                  : ' and sync to your account'
              }}. Controls: drag pieces to move, R to turn, arrows to nudge,
              Delete to remove, Ctrl+Z / Ctrl+Y to undo and redo, Ctrl+S to
              save.
            </p>
          </div>

          <abode-progress-panel
            v-else-if="
              abode.sheet === 'quests' ||
              abode.sheet === 'achievements' ||
              abode.sheet === 'collection' ||
              abode.sheet === 'boutique'
            "
            :kind="abode.sheet"
          />
          <abode-album-panel v-else-if="abode.sheet === 'album'" />
          <abode-home-panel v-else-if="abode.sheet === 'home'" />
          <abode-request-desk v-else-if="abode.sheet === 'desk'" />
          <abode-gallery-panel v-else-if="abode.sheet === 'gallery'" />
          <abode-contest-panel v-else-if="abode.sheet === 'contest'" />
          <abode-share-panel v-else-if="abode.sheet === 'share'" />
          <div v-else-if="abode.sheet === 'chat'" class="chat-wrap">
            <kr-group-chat room="bespoke-abode" />
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import {
  ABODE_ITEM_MAP,
  ABODE_SURFACE_MAP,
  ABODE_THEMES,
  ABODE_THEME_MAP,
  type AbodeThemeKey,
} from '~/utils/bespokeAbode/catalog'
import type { AbodeHome } from '~/utils/bespokeAbode/save'

const abode = useBespokeAbodeStore()
const pendingDelete = ref<number | null>(null)
const pendingErase = ref(false)

const TEXT_SIZES = [
  { key: 'standard', label: 'Standard' },
  { key: 'large', label: 'Large' },
  { key: 'larger', label: 'Larger' },
] as const

const MIXES = [
  { key: 'master', label: 'Master volume' },
  { key: 'music', label: 'Music' },
  { key: 'effects', label: 'Effects' },
] as const

const heading = computed(
  () =>
    ({
      new: 'Choose a style for your new home',
      load: abode.screen === 'designer' ? 'Save & load' : 'Load a home',
      settings: 'Settings',
      quests: 'Daily & weekly quests',
      achievements: 'Achievements',
      collection: 'Collection book',
      boutique: 'The Boutique',
      album: 'Photo album',
      desk: 'Request Desk',
      chat: 'Abode Lounge',
      home: 'Rooms in this home',
      gallery: 'Gallery',
      contest: 'Weekly contest',
      share: 'Share this room',
    })[abode.sheet ?? 'settings'],
)

function surfaceUrl(themeKey: AbodeThemeKey, part: 'wall' | 'floor') {
  const finish = ABODE_THEME_MAP[themeKey][part]
  const src = ABODE_SURFACE_MAP[finish.surface]?.src
  return src ? `url(${src})` : 'none'
}

function themeStyle(themeKey: AbodeThemeKey) {
  const look = ABODE_THEME_MAP[themeKey]
  return {
    '--accent': look.accent,
    '--wall': surfaceUrl(themeKey, 'wall'),
    '--wall-paint': look.wall.paint,
    '--floor': surfaceUrl(themeKey, 'floor'),
  }
}

function slotStyle(themeKey: AbodeThemeKey) {
  return themeStyle(themeKey)
}

function pieceCount(home: AbodeHome) {
  return home.rooms.reduce((total, room) => total + room.items.length, 0)
}

function when(iso: string) {
  const date = new Date(iso)
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function saveHere(index: number) {
  abode.saveToSlot(index)
  abode.openSheet(null)
}

function confirmDelete(index: number) {
  if (pendingDelete.value === index) {
    abode.deleteSlot(index)
    pendingDelete.value = null
  } else {
    pendingDelete.value = index
  }
}

function confirmErase() {
  if (pendingErase.value) {
    abode.eraseAllSaves()
    pendingErase.value = false
  } else {
    pendingErase.value = true
  }
}

function onMix(key: 'master' | 'music' | 'effects', event: Event) {
  abode.updateSettings({
    [key]: Number((event.target as HTMLInputElement).value) / 100,
  })
}

watch(
  () => abode.sheet,
  () => {
    pendingDelete.value = null
    pendingErase.value = false
  },
)
</script>

<style scoped>
.sheet-backdrop {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 0.75rem;
  background: rgba(8, 4, 14, 0.62);
  backdrop-filter: blur(4px);
}
.sheet {
  width: min(52rem, 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 1.3rem;
  background: linear-gradient(160deg, #2a1c3c, #160e22);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55);
  color: #fff7ee;
  overflow: hidden;
}
.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem 1rem 0.5rem;
}
.sheet-head h3 {
  margin: 0;
  font-family: Georgia, serif;
  font-size: calc(1.25rem * var(--abode-text, 1));
}
.sheet-close {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
}
.sheet-body {
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem 1rem 1rem;
}
.theme-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.7rem;
}
.theme-card {
  position: relative;
  min-height: 11rem;
  border-radius: 1rem;
  overflow: hidden;
  text-align: left;
  color: #fff7ee;
  border: 2px solid transparent;
  background: var(--wall-paint) var(--wall) center / 160% repeat;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease;
}
.theme-card:hover,
.theme-card:focus-visible {
  transform: translateY(-3px);
  border-color: var(--accent);
  outline: none;
}
.theme-floor {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 42%;
  background: var(--floor) center / 140% repeat;
  clip-path: polygon(0 35%, 50% 0, 100% 35%, 100% 100%, 0 100%);
  box-shadow: inset 0 10px 20px rgba(0, 0, 0, 0.4);
}
.theme-art {
  position: absolute;
  left: 50%;
  bottom: 22%;
  width: 52%;
  max-height: 62%;
  object-fit: contain;
  transform: translateX(-50%);
  filter: drop-shadow(0 10px 10px rgba(0, 0, 0, 0.55));
}
.theme-text {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  gap: 0.1rem;
  padding: 1.6rem 0.75rem 0.6rem;
  background: linear-gradient(0deg, rgba(10, 6, 18, 0.9), rgba(10, 6, 18, 0));
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.theme-text strong {
  font-family: Georgia, serif;
  font-size: calc(1.05rem * var(--abode-text, 1));
  color: var(--accent);
}
.slot-intro {
  margin: 0 0 0.6rem;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.8;
}
.slot-list {
  display: grid;
  gap: 0.55rem;
}
.slot-card {
  display: grid;
  grid-template-columns: 5rem minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  padding: 0.5rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.slot-card.current {
  border-color: #ff8fc8;
}
.slot-art {
  height: 4.2rem;
  border-radius: 0.75rem;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.06) var(--wall) center / 220% repeat;
  overflow: hidden;
}
.slot-art img {
  width: 80%;
  height: 80%;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.5));
}
.slot-empty {
  font-size: calc(0.7rem * var(--abode-text, 1));
  opacity: 0.5;
}
.slot-meta {
  display: grid;
  gap: 0.15rem;
  font-size: calc(0.75rem * var(--abode-text, 1));
  min-width: 0;
}
.slot-meta strong {
  font-family: Georgia, serif;
  font-size: calc(1rem * var(--abode-text, 1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.slot-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.3rem;
}
.slot-btn {
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.slot-btn.is-primary {
  background: #ff8fc8;
  color: #1d1028;
  font-weight: 700;
}
.slot-btn.is-danger {
  background: rgba(255, 74, 92, 0.25);
}
.settings {
  display: grid;
  gap: 0.75rem;
  max-width: 30rem;
}
.text-sizes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.text-sizes .active {
  background: rgb(255 143 200 / 0.35);
  border-color: rgb(255 143 200 / 0.8);
}
.setting-row {
  display: grid;
  gap: 0.25rem;
  font-size: calc(0.85rem * var(--abode-text, 1));
}
.setting-row input {
  accent-color: #ff8fc8;
}
.setting-toggle {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-size: calc(0.85rem * var(--abode-text, 1));
}
.setting-toggle input {
  accent-color: #ff8fc8;
  width: 1.1rem;
  height: 1.1rem;
}
.erase-all {
  justify-self: start;
}
.setting-note {
  margin: 0;
  font-size: calc(0.75rem * var(--abode-text, 1));
  opacity: 0.7;
  line-height: 1.5;
}
.chat-wrap {
  height: 30rem;
  max-height: 100%;
  display: flex;
  flex-direction: column;
}
.abode-sheet-enter-active,
.abode-sheet-leave-active {
  transition: opacity 0.22s ease;
}
.abode-sheet-enter-active .sheet,
.abode-sheet-leave-active .sheet {
  transition: transform 0.22s ease;
}
.abode-sheet-enter-from,
.abode-sheet-leave-to {
  opacity: 0;
}
.abode-sheet-enter-from .sheet,
.abode-sheet-leave-to .sheet {
  transform: translateY(1rem) scale(0.98);
}
@container abode (max-width: 560px) {
  .slot-card {
    grid-template-columns: 3.6rem minmax(0, 1fr);
  }
  .slot-actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
  }
}
</style>
