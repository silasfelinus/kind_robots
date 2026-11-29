<template>
  <div v-if="abode.home" class="home-panel" data-testid="abode-home-panel">
    <label class="home-name">
      <span>Home name</span>
      <input
        :value="abode.home.name"
        maxlength="40"
        @input="abode.renameHome(($event.target as HTMLInputElement).value)"
      />
    </label>
    <div class="room-grid">
      <article
        v-for="(entry, index) in abode.home.rooms"
        :key="index"
        class="room-card"
        :class="{ active: abode.roomIndex === index }"
      >
        <button
          type="button"
          class="room-preview"
          :aria-label="'Open ' + entry.name"
          @click="openRoom(index)"
        >
          <abode-stage :room="entry" />
        </button>
        <div class="room-meta">
          <strong>{{ entry.name }}</strong>
          <small
            >{{ ABODE_THEME_MAP[entry.theme].title }} ·
            {{ entry.items.length }} pieces</small
          >
        </div>
        <button
          v-if="abode.home.rooms.length > 1"
          type="button"
          class="room-remove"
          @click="confirmRemove(index)"
        >
          {{ pending === index ? 'Really remove?' : 'Remove' }}
        </button>
      </article>
    </div>
    <section class="add-room">
      <h4>
        Add a room
        <small
          >{{ abode.home.rooms.length }} / {{ abode.roomLimit }} rooms</small
        >
      </h4>
      <p v-if="abode.home.rooms.length >= abode.roomLimit" class="locked-note">
        Unlock a third and fourth room in the Boutique.
      </p>
      <div v-else class="add-grid">
        <button
          v-for="entry in ABODE_THEMES"
          :key="entry.key"
          type="button"
          class="add-card"
          :style="{ '--accent': entry.accent }"
          :data-testid="'abode-add-room-' + entry.key"
          @click="add(entry.key)"
        >
          <img :src="ABODE_ITEM_MAP[entry.signature]?.src" alt="" />
          <span>{{ entry.title }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import {
  ABODE_ITEM_MAP,
  ABODE_THEMES,
  ABODE_THEME_MAP,
  type AbodeThemeKey,
} from '~/utils/bespokeAbode/catalog'

const abode = useBespokeAbodeStore()
const pending = ref<number | null>(null)

function openRoom(index: number) {
  abode.switchRoom(index)
  abode.openSheet(null)
}

function add(theme: AbodeThemeKey) {
  abode.addRoom(theme)
  abode.openSheet(null)
}

function confirmRemove(index: number) {
  if (pending.value === index) {
    abode.removeRoom(index)
    pending.value = null
  } else pending.value = index
}
</script>

<style scoped>
.home-panel {
  display: grid;
  gap: 0.9rem;
}
.home-name {
  display: grid;
  gap: 0.25rem;
  max-width: 22rem;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.home-name input {
  padding: 0.35rem 0.6rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  font-family: Georgia, serif;
  font-size: calc(1rem * var(--abode-text, 1));
}
.room-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.7rem;
}
.room-card {
  display: grid;
  gap: 0.35rem;
  padding: 0.4rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.room-card.active {
  border-color: #ff8fc8;
}
.room-preview {
  height: 9rem;
  border-radius: 0.75rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
  padding: 0;
}
.room-meta {
  display: grid;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.room-meta strong {
  font-family: Georgia, serif;
  font-size: calc(0.95rem * var(--abode-text, 1));
}
.room-remove {
  justify-self: start;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: rgba(255, 74, 92, 0.25);
  color: inherit;
  font-size: calc(0.7rem * var(--abode-text, 1));
}
.add-room h4 {
  margin: 0 0 0.4rem;
  font-family: Georgia, serif;
}
.add-room small {
  font-family: system-ui, sans-serif;
  font-size: calc(0.7rem * var(--abode-text, 1));
  opacity: 0.6;
  margin-left: 0.4rem;
}
.locked-note {
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.75;
}
.add-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
  gap: 0.45rem;
}
.add-card {
  display: grid;
  justify-items: center;
  gap: 0.25rem;
  padding: 0.5rem;
  border-radius: 0.9rem;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid transparent;
  color: inherit;
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.add-card:hover {
  border-color: var(--accent);
}
.add-card img {
  width: 3rem;
  height: 3rem;
  object-fit: contain;
}
</style>
