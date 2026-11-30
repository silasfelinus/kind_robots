<template>
  <aside class="designer-panel kr-scroll" aria-label="Inspector">
    <template v-if="abode.selected && abode.selectedItem">
      <div class="panel-head">
        <img
          :src="abode.selectedItem.src"
          :alt="abode.selectedItem.title"
          class="panel-art"
          :style="dyePreview"
        />
        <div>
          <p class="panel-kicker">
            {{ ABODE_THEME_MAP[abode.selectedItem.theme].title }}
          </p>
          <h3 class="panel-title">{{ abode.selectedItem.title }}</h3>
        </div>
      </div>
      <div class="panel-actions">
        <button type="button" class="chip-btn" @click="abode.rotateSelected()">
          Turn
        </button>
        <button
          type="button"
          class="chip-btn"
          @click="abode.duplicateSelected()"
        >
          Copy
        </button>
        <button
          type="button"
          class="chip-btn is-danger"
          data-testid="abode-remove"
          @click="abode.removeSelected()"
        >
          Remove
        </button>
        <button type="button" class="chip-btn" @click="abode.select(null)">
          Done
        </button>
      </div>
      <p class="panel-label">Size</p>
      <div class="segmented">
        <button
          v-for="size in SIZES"
          :key="size.label"
          type="button"
          :class="{
            active: Math.abs(abode.selected.scale - size.value) < 0.01,
          }"
          @click="abode.scaleSelected(size.value)"
        >
          {{ size.label }}
        </button>
      </div>
      <template v-if="stretchable">
        <p class="panel-label">
          Length ·
          {{ abode.selectedItem.footprint[0] + (abode.selected.length ?? 0) }}
          tiles
        </p>
        <div class="segmented">
          <button
            type="button"
            :disabled="!(abode.selected.length ?? 0)"
            data-testid="abode-shorter"
            @click="abode.stretchSelected(-1)"
          >
            Shorter
          </button>
          <button
            type="button"
            :disabled="(abode.selected.length ?? 0) >= MAX_STRETCH"
            data-testid="abode-longer"
            @click="abode.stretchSelected(1)"
          >
            Longer
          </button>
        </div>
      </template>
      <p class="panel-label">Dye</p>
      <div
        v-if="abode.selectedItem.mask"
        class="segmented channels"
        role="tablist"
        aria-label="Dye part"
      >
        <button
          v-for="part in CHANNELS"
          :key="part.key"
          type="button"
          role="tab"
          :aria-selected="abode.dyeChannel === part.key"
          :class="{ active: abode.dyeChannel === part.key }"
          :data-testid="'abode-channel-' + part.key"
          @click="abode.dyeChannel = part.key"
        >
          {{ part.label }}
        </button>
      </div>
      <div class="swatches" data-testid="abode-dyes">
        <button
          v-for="dye in ABODE_DYES"
          :key="dye.key"
          type="button"
          class="swatch"
          :class="{
            active: dyeKey === dye.key,
            original: dye.key === 'original',
            locked: !abode.dyeAllowed(dye),
          }"
          :disabled="!abode.dyeAllowed(dye)"
          :title="abode.dyeAllowed(dye) ? dye.title : dye.title + ' (Boutique)'"
          :aria-label="'Dye ' + dye.title"
          :data-testid="'abode-dye-' + dye.key"
          :style="{
            background: dye.key === 'original' ? undefined : swatchFill(dye),
          }"
          @click="applyDye(dye)"
        />
      </div>
      <label class="slider-row">
        <span>Custom hue</span>
        <input
          type="range"
          min="0"
          max="359"
          :value="channelDye?.hue ?? 0"
          class="hue-slider"
          @change="onHue"
        />
      </label>
      <label class="slider-row">
        <span>Brightness</span>
        <input
          type="range"
          min="-30"
          max="30"
          :value="Math.round((channelDye?.light ?? 0) * 100)"
          :disabled="!channelDye"
          @change="onLight"
        />
      </label>
    </template>

    <template v-else-if="abode.room">
      <div class="panel-head">
        <div>
          <p class="panel-kicker">Your room</p>
          <input
            class="room-name"
            :value="abode.room.name"
            maxlength="40"
            aria-label="Room name"
            data-testid="abode-room-name"
            @input="onRename"
          />
        </div>
      </div>
      <p class="panel-label">Style</p>
      <div class="theme-strip">
        <button
          v-for="entry in ABODE_THEMES"
          :key="entry.key"
          type="button"
          class="theme-pill"
          :class="{ active: abode.room.theme === entry.key }"
          :style="{ '--tab': entry.accent }"
          :title="entry.tagline"
          @click="abode.setRoomTheme(entry.key)"
        >
          <img :src="ABODE_ITEM_MAP[entry.signature]?.src" alt="" />
          <span>{{ entry.title }}</span>
        </button>
      </div>
      <p class="panel-label">Walls</p>
      <div class="surfaces" data-testid="abode-walls">
        <button
          v-for="surface in wallTextures"
          :key="'w' + surface.key"
          type="button"
          class="surface"
          :class="{ active: abode.room.wall.surface === surface.key }"
          :title="surface.title"
          :style="{ backgroundImage: `url(${surface.src})` }"
          @click="abode.setSurface('wall', surface.key)"
        />
        <button
          v-for="paint in PAINTS"
          :key="'wp' + paint"
          type="button"
          class="surface"
          :class="{
            active:
              abode.room.wall.surface === 'paint' &&
              abode.room.wall.paint === paint,
          }"
          :title="'Paint ' + paint"
          :style="{ background: paint }"
          @click="abode.setPaint('wall', paint)"
        />
      </div>
      <p class="panel-label">Floor</p>
      <div class="surfaces">
        <button
          v-for="surface in floorTextures"
          :key="'f' + surface.key"
          type="button"
          class="surface"
          :class="{ active: abode.room.floor.surface === surface.key }"
          :title="surface.title"
          :style="{ backgroundImage: `url(${surface.src})` }"
          @click="abode.setSurface('floor', surface.key)"
        />
        <button
          v-for="paint in PAINTS"
          :key="'fp' + paint"
          type="button"
          class="surface"
          :class="{
            active:
              abode.room.floor.surface === 'paint' &&
              abode.room.floor.paint === paint,
          }"
          :title="'Paint ' + paint"
          :style="{ background: paint }"
          @click="abode.setPaint('floor', paint)"
        />
      </div>
      <p class="panel-label">Room size</p>
      <div class="segmented">
        <button
          v-for="size in ABODE_ROOM_SIZES"
          :key="size"
          type="button"
          :class="{
            active: abode.room.width === size,
            locked: size > abode.sizeLimit,
          }"
          :title="size > abode.sizeLimit ? 'Unlock in the Boutique' : ''"
          @click="abode.setRoomSize(size)"
        >
          <abode-icon
            v-if="size > abode.sizeLimit"
            name="lock"
            :label="'Size ' + size + ' locked'"
          />
          <template v-else>{{ size }}</template>
        </button>
      </div>
      <p class="panel-label">View</p>
      <div class="segmented">
        <button
          type="button"
          data-testid="abode-flip"
          @click="abode.flipView()"
        >
          Flip view (F)
        </button>
      </div>
    </template>
  </aside>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import {
  ABODE_DYES,
  ABODE_ITEM_MAP,
  ABODE_ROOM_SIZES,
  ABODE_SURFACES,
  ABODE_THEMES,
  ABODE_THEME_MAP,
} from '~/utils/bespokeAbode/catalog'
import { dyePixel } from '~/utils/bespokeAbode/render'
import { MAX_STRETCH, isStretchable } from '~/utils/bespokeAbode/placement'
import type { AbodeDye } from '~/utils/bespokeAbode/save'
import type { AbodeDyeDef } from '~/utils/bespokeAbode/catalog'

const abode = useBespokeAbodeStore()

const SIZES = [
  { label: 'S', value: 0.75 },
  { label: 'M', value: 1 },
  { label: 'L', value: 1.35 },
]
const PAINTS = [
  '#e9e1d2',
  '#2b2233',
  '#f6c9dc',
  '#bfe3d6',
  '#2f4b6e',
  '#7a1f2b',
]

const CHANNELS = [
  { key: 'dye', label: 'Main' },
  { key: 'trim', label: 'Trim' },
  { key: 'accent', label: 'Accent' },
] as const

const channelDye = computed(() => {
  const placed = abode.selected
  if (!placed) return null
  return abode.dyeChannel === 'dye'
    ? placed.dye
    : (placed[abode.dyeChannel] ?? null)
})

const stretchable = computed(() =>
  isStretchable(abode.selectedItem ?? undefined),
)
const textured = computed(() => ABODE_SURFACES.filter((surface) => surface.src))
// Untagged pilot textures suit either; tagged catalog textures stay on their part.
const wallTextures = computed(() =>
  textured.value.filter((surface) => surface.part !== 'floor'),
)
const floorTextures = computed(() =>
  textured.value.filter((surface) => surface.part !== 'wall'),
)
const dyeKey = computed(() => {
  const dye = channelDye.value
  if (!dye) return 'original'
  return (
    ABODE_DYES.find(
      (entry) =>
        entry.hue === dye.hue &&
        entry.sat === dye.sat &&
        entry.light === dye.light &&
        entry.mode === (dye.mode ?? 'solid'),
    )?.key ?? 'custom'
  )
})
const dyePreview = computed(() => {
  const dye = abode.selected?.dye
  return dye ? { filter: `drop-shadow(0 0 0.6rem ${swatchColor(dye)})` } : {}
})

function swatchColor(dye: AbodeDye, v = 0.5) {
  const [r, g, b] = dyePixel(200, 170, 150, dye, v)
  return `rgb(${r}, ${g}, ${b})`
}

function swatchFill(dye: AbodeDyeDef) {
  if (dye.mode === 'ombre' || dye.mode === 'rainbow')
    return `linear-gradient(180deg, ${[0, 0.25, 0.5, 0.75, 1]
      .map((v) => swatchColor(dye, v))
      .join(', ')})`
  if (dye.mode === 'metal')
    return `linear-gradient(135deg, ${swatchColor(dye, 0)}, #fff8 45%, ${swatchColor(dye, 1)})`
  return swatchColor(dye)
}

function applyDye(dye: AbodeDyeDef) {
  if (!abode.dyeAllowed(dye)) return
  abode.dyeSelected(
    dye.key === 'original'
      ? null
      : {
          hue: dye.hue,
          sat: dye.sat,
          light: dye.light,
          mode: dye.mode,
          ...(dye.hue2 === undefined ? {} : { hue2: dye.hue2 }),
        },
  )
}

function onHue(event: Event) {
  const hue = Number((event.target as HTMLInputElement).value)
  const current = channelDye.value
  abode.dyeSelected({
    hue,
    sat: current?.sat ?? 1.2,
    light: current?.light ?? 0,
    mode:
      current?.mode === 'ombre' || current?.mode === 'rainbow'
        ? current.mode
        : 'solid',
    ...(current?.hue2 === undefined ? {} : { hue2: current.hue2 }),
  })
}

function onLight(event: Event) {
  const current = channelDye.value
  if (!current) return
  abode.dyeSelected({
    ...current,
    light: Number((event.target as HTMLInputElement).value) / 100,
  })
}

function onRename(event: Event) {
  abode.renameRoom((event.target as HTMLInputElement).value)
}
</script>

<style scoped>
.designer-panel {
  overflow-y: auto;
  padding: 0.75rem;
  min-height: 0;
  border-radius: 1rem;
  background: rgba(24, 16, 36, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3);
  color: #fff7ee;
}
.panel-head {
  display: flex;
  gap: 0.6rem;
  align-items: center;
}
.panel-art {
  width: 4.2rem;
  height: 4.2rem;
  object-fit: contain;
}
.panel-kicker {
  margin: 0;
  font-size: calc(0.65rem * var(--abode-text, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.65;
}
.panel-title {
  margin: 0;
  font-family: Georgia, serif;
  font-size: calc(1.1rem * var(--abode-text, 1));
}
.room-name {
  width: 100%;
  margin-top: 0.15rem;
  padding: 0.3rem 0.5rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  font-family: Georgia, serif;
  font-size: calc(1rem * var(--abode-text, 1));
}
.panel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.6rem;
}
.chip-btn {
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.chip-btn.is-danger {
  background: rgba(255, 74, 92, 0.25);
}
.panel-label {
  margin: 0.8rem 0 0.35rem;
  font-size: calc(0.68rem * var(--abode-text, 1));
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.65;
}
.segmented {
  display: flex;
  gap: 0.25rem;
}
.segmented button {
  flex: 1;
  padding: 0.3rem 0;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.07);
  color: inherit;
  font-size: calc(0.8rem * var(--abode-text, 1));
}
.segmented button.active {
  background: var(--accent);
  color: #1d1028;
  font-weight: 700;
}
.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(2rem, 2.6rem));
  gap: 0.35rem;
}
.swatch {
  aspect-ratio: 1;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.2);
}
.swatch.original {
  background: conic-gradient(#e9c46a, #ff8fc8, #a77bd6, #7fb7a4, #e9c46a);
}
.swatch.locked {
  opacity: 0.3;
  cursor: not-allowed;
}
.segmented button.locked {
  opacity: 0.45;
}
.swatch.active {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--accent);
}
.slider-row {
  display: grid;
  gap: 0.2rem;
  margin-top: 0.55rem;
  font-size: calc(0.72rem * var(--abode-text, 1));
  opacity: 0.9;
}
.slider-row input {
  width: 100%;
  accent-color: var(--accent);
}
.hue-slider {
  appearance: none;
  height: 0.55rem;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    #f55,
    #fb5,
    #ff5,
    #5f8,
    #5ff,
    #58f,
    #b5f,
    #f5b,
    #f55
  );
}
.theme-strip {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.35rem;
}
.theme-pill {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.4rem;
  border-radius: 0.7rem;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid transparent;
  color: inherit;
  font-size: calc(0.68rem * var(--abode-text, 1));
  text-align: left;
}
.theme-pill img {
  width: 1.8rem;
  height: 1.8rem;
  object-fit: contain;
}
.theme-pill.active {
  border-color: var(--tab);
  background: rgba(255, 255, 255, 0.12);
}
.surfaces {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(1.9rem, 2.4rem));
  gap: 0.3rem;
}
.surface {
  aspect-ratio: 1;
  border-radius: 0.5rem;
  background-size: 300%;
  border: 2px solid rgba(255, 255, 255, 0.15);
}
.surface.active {
  border-color: #fff;
  box-shadow: 0 0 0 2px var(--accent);
}
</style>
