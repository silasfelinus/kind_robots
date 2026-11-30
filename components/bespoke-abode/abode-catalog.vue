<template>
  <aside class="designer-catalog" aria-label="Catalog">
    <div class="catalog-head">
      <input
        v-model="abode.search"
        class="catalog-search"
        type="search"
        placeholder="Search pieces"
        aria-label="Search pieces"
        data-testid="abode-search"
      />
      <span class="catalog-count">{{ catalogItems.length }}</span>
    </div>
    <div class="catalog-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        :aria-selected="abode.catalogTheme === 'all'"
        class="catalog-tab"
        :class="{ active: abode.catalogTheme === 'all' }"
        @click="abode.catalogTheme = 'all'"
      >
        All
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="abode.catalogTheme === 'favourites'"
        class="catalog-tab"
        :class="{ active: abode.catalogTheme === 'favourites' }"
        style="--tab: #ff8fc8"
        data-testid="abode-favourites-tab"
        @click="abode.catalogTheme = 'favourites'"
      >
        <abode-icon name="heart" /> Faves
      </button>
      <button
        v-for="entry in ABODE_THEMES"
        :key="entry.key"
        type="button"
        role="tab"
        :aria-selected="abode.catalogTheme === entry.key"
        class="catalog-tab"
        :class="{ active: abode.catalogTheme === entry.key }"
        :style="{ '--tab': entry.accent }"
        :title="entry.title"
        @click="abode.catalogTheme = entry.key"
      >
        <span class="tab-dot" />{{ entry.title.split(' ')[0] }}
      </button>
    </div>
    <div class="catalog-grid kr-scroll" data-testid="abode-catalog">
      <p v-if="!catalogItems.length" class="catalog-empty">
        {{
          abode.catalogTheme === 'favourites'
            ? 'Tap the heart on any piece to keep it here.'
            : 'Nothing matches that search.'
        }}
      </p>
      <div
        v-for="item in catalogItems"
        :key="item.key"
        class="catalog-card"
        :class="{ active: abode.placing === item.key }"
        :style="{ '--tab': ABODE_THEME_MAP[item.theme].accent }"
      >
        <button
          type="button"
          class="catalog-pick"
          :data-testid="'abode-item-' + item.key"
          :aria-label="'Place ' + item.title"
          @click="choose(item.key)"
        >
          <img
            :src="item.src"
            :alt="item.title"
            class="catalog-art"
            loading="lazy"
          />
          <span class="catalog-name">{{ item.title }}</span>
        </button>
        <span v-if="MOUNT_LABEL[item.mount]" class="catalog-mount">{{
          MOUNT_LABEL[item.mount]
        }}</span>
        <button
          type="button"
          class="catalog-heart"
          :class="{ on: abode.progress.favourites.includes(item.key) }"
          :aria-label="
            (abode.progress.favourites.includes(item.key)
              ? 'Remove from'
              : 'Add to') +
            ' favourites: ' +
            item.title
          "
          :data-testid="'abode-fave-' + item.key"
          @click="abode.toggleFavourite(item.key)"
        >
          <abode-icon name="heart" />
        </button>
        <span v-if="!abode.progress.used.includes(item.key)" class="catalog-new"
          >new</span
        >
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import {
  ABODE_ITEMS,
  ABODE_THEMES,
  ABODE_THEME_MAP,
  type AbodeMount,
} from '~/utils/bespokeAbode/catalog'

const abode = useBespokeAbodeStore()

const MOUNT_LABEL: Record<AbodeMount, string> = {
  floor: '',
  surface: 'Tabletop',
  wall: 'Wall',
  rug: 'Rug',
}

const catalogItems = computed(() => {
  const term = abode.search.trim().toLowerCase()
  const filter = abode.catalogTheme
  return ABODE_ITEMS.filter((item) => {
    if (!abode.isUnlocked(item.key)) return false
    if (
      filter === 'favourites' &&
      !abode.progress.favourites.includes(item.key)
    )
      return false
    if (filter !== 'all' && filter !== 'favourites' && item.theme !== filter)
      return false
    if (!term) return true
    return (
      item.title.toLowerCase().includes(term) ||
      item.category.includes(term) ||
      item.mount.includes(term) ||
      ABODE_THEME_MAP[item.theme].title.toLowerCase().includes(term)
    )
  })
})

function choose(key: string) {
  if (abode.placing === key) abode.cancelPlacing()
  else abode.beginPlacing(key)
}
</script>

<style scoped>
.designer-catalog {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
  border-radius: 1rem;
  background: rgba(24, 16, 36, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.3);
  color: #fff7ee;
}
.catalog-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.5rem 0;
}
.catalog-search {
  flex: 1;
  min-width: 0;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  font-size: calc(0.78rem * var(--abode-text, 1));
}
.catalog-count {
  font-size: calc(0.65rem * var(--abode-text, 1));
  opacity: 0.6;
}
.catalog-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.catalog-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: calc(0.72rem * var(--abode-text, 1));
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
}
.catalog-tab.active {
  background: var(--tab, #ff8fc8);
  color: #1d1028;
  font-weight: 700;
}
.tab-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--tab);
}
.catalog-tab.active .tab-dot {
  background: #1d1028;
}
.catalog-grid {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
  align-content: start;
  gap: 0.45rem;
  padding: 0.5rem;
}
.catalog-empty {
  grid-column: 1 / -1;
  margin: 1rem 0;
  font-size: calc(0.75rem * var(--abode-text, 1));
  opacity: 0.7;
  text-align: center;
}
.catalog-card {
  position: relative;
  border-radius: 0.85rem;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.08),
    rgba(255, 255, 255, 0.02)
  );
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition:
    transform 0.15s ease,
    border-color 0.15s ease;
}
.catalog-card:hover {
  transform: translateY(-2px);
  border-color: var(--tab);
}
.catalog-card.active {
  border-color: var(--tab);
  box-shadow:
    0 0 0 2px var(--tab),
    0 8px 20px rgba(0, 0, 0, 0.35);
}
.catalog-pick {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  width: 100%;
  padding: 0.4rem 0.3rem 0.35rem;
  background: transparent;
  color: inherit;
}
.catalog-art {
  width: 100%;
  aspect-ratio: 1;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.45));
}
.catalog-name {
  font-size: calc(0.7rem * var(--abode-text, 1));
  line-height: 1.1;
  text-align: center;
}
.catalog-mount {
  position: absolute;
  top: 0.3rem;
  left: 0.35rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  background: rgba(10, 6, 18, 0.7);
  font-size: calc(0.55rem * var(--abode-text, 1));
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.catalog-heart {
  position: absolute;
  top: 0.15rem;
  right: 0.2rem;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  background: transparent;
  color: rgba(255, 255, 255, 0.35);
  font-size: calc(0.9rem * var(--abode-text, 1));
}
.catalog-heart.on {
  color: #ff8fc8;
  text-shadow: 0 0 6px rgba(255, 143, 200, 0.7);
}
/* The heart is generated art, so its off state is greyed out, not recoloured. */
.catalog-heart :deep(.abode-icon) {
  filter: grayscale(1) brightness(1.4);
  opacity: 0.45;
  transition:
    filter 0.15s,
    opacity 0.15s;
}
.catalog-heart.on :deep(.abode-icon) {
  filter: drop-shadow(0 0 5px rgba(255, 143, 200, 0.8));
  opacity: 1;
}
.catalog-new {
  position: absolute;
  bottom: 1.6rem;
  right: 0.35rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  background: #ffd166;
  color: #1d1028;
  font-size: calc(0.5rem * var(--abode-text, 1));
  font-weight: 700;
  text-transform: uppercase;
}
</style>
