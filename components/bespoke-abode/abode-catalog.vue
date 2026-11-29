<template>
  <aside class="designer-catalog" aria-label="Catalog">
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
      <button
        v-for="item in catalogItems"
        :key="item.key"
        type="button"
        class="catalog-card"
        :class="{ active: abode.placing === item.key }"
        :data-testid="'abode-item-' + item.key"
        :style="{ '--tab': ABODE_THEME_MAP[item.theme].accent }"
        @click="choose(item.key)"
      >
        <img
          :src="item.src"
          :alt="item.title"
          class="catalog-art"
          loading="lazy"
        />
        <span class="catalog-name">{{ item.title }}</span>
        <span class="catalog-size"
          >{{ item.footprint[0] }}×{{ item.footprint[1] }}</span
        >
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import {
  ABODE_ITEMS,
  ABODE_THEMES,
  ABODE_THEME_MAP,
} from '~/utils/bespokeAbode/catalog'

const abode = useBespokeAbodeStore()

const catalogItems = computed(() =>
  abode.catalogTheme === 'all'
    ? ABODE_ITEMS
    : ABODE_ITEMS.filter((item) => item.theme === abode.catalogTheme),
)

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
  font-size: 0.72rem;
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
.catalog-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.4rem 0.3rem 0.35rem;
  border-radius: 0.85rem;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.08),
    rgba(255, 255, 255, 0.02)
  );
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: inherit;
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
.catalog-art {
  width: 100%;
  aspect-ratio: 1;
  object-fit: contain;
  filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.45));
}
.catalog-name {
  font-size: 0.7rem;
  line-height: 1.1;
  text-align: center;
}
.catalog-size {
  position: absolute;
  top: 0.3rem;
  right: 0.35rem;
  font-size: 0.6rem;
  opacity: 0.6;
}
</style>
