<template>
  <div class="gallery" data-testid="abode-gallery">
    <template v-if="community.visiting">
      <div class="visit" data-testid="abode-visit">
        <div class="visit-stage">
          <abode-stage
            v-if="community.visiting.room"
            :key="'visit-' + community.visiting.id"
            :room="community.visiting.room"
          />
        </div>
        <div class="visit-meta">
          <button
            type="button"
            class="chip-btn"
            @click="community.closeVisit()"
          >
            ← Gallery
          </button>
          <div class="visit-title">
            <strong>{{ community.visiting.title }}</strong>
            <small
              >by {{ community.visiting.author }} ·
              {{ themeTitle(community.visiting.theme) }} ·
              {{ community.visiting.pieces }} pieces ·
              {{ community.visiting.visits }} visits</small
            >
          </div>
          <button
            v-if="!community.visiting.mine"
            type="button"
            class="like"
            :class="{ on: community.visiting.liked }"
            data-testid="abode-like"
            @click="community.like(community.visiting.id)"
          >
            <abode-icon name="heart" label="Likes" />
            {{ community.visiting.likes }}
          </button>
          <span v-else class="like mine"
            ><abode-icon name="heart" label="Likes" />
            {{ community.visiting.likes }}</span
          >
        </div>
      </div>
    </template>
    <template v-else>
      <div class="gallery-tabs" role="tablist">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="community.sort === tab.key"
          class="chip-btn"
          :class="{ active: community.sort === tab.key }"
          @click="community.setSort(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>
      <p v-if="community.message" class="gallery-note" role="status">
        {{ community.message }}
      </p>
      <p
        v-else-if="!community.loading && !community.shares.length"
        class="gallery-note"
      >
        {{
          community.sort === 'mine'
            ? 'Share a room from the designer (Save → Share) and it appears here.'
            : 'No rooms shared yet. Be the first!'
        }}
      </p>
      <div class="share-grid">
        <article
          v-for="card in community.shares"
          :key="card.id"
          class="share-card"
          :data-testid="'abode-share-' + card.id"
        >
          <button
            type="button"
            class="share-thumb"
            :aria-label="'Visit ' + card.title"
            @click="community.visit(card.id)"
          >
            <abode-stage
              v-if="card.room"
              :key="'thumb-' + card.id"
              :room="card.room"
              still
            />
          </button>
          <div class="share-meta">
            <strong>{{ card.title }}</strong>
            <small>{{ card.author }} · {{ themeTitle(card.theme) }}</small>
          </div>
          <div class="share-actions">
            <span class="likes"
              ><abode-icon name="heart" label="Likes" /> {{ card.likes }}</span
            >
            <span class="likes"
              ><abode-icon name="visit" label="Visits" />
              {{ card.visits }}</span
            >
            <span v-if="card.contestKey" class="entered">entered</span>
            <button
              v-if="card.mine"
              type="button"
              class="chip-btn is-danger"
              @click="confirmRemove(card.id)"
            >
              {{ pending === card.id ? 'Sure?' : 'Remove' }}
            </button>
          </div>
        </article>
      </div>
      <button
        v-if="community.hasMore"
        type="button"
        class="chip-btn more"
        :disabled="community.loading"
        @click="community.loadMore()"
      >
        {{ community.loading ? 'Loading…' : 'More rooms' }}
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  useBespokeAbodeCommunityStore,
  type GallerySort,
} from '@/stores/bespokeAbodeCommunityStore'
import { ABODE_THEME_MAP } from '~/utils/bespokeAbode/catalog'

const community = useBespokeAbodeCommunityStore()
const pending = ref<number | null>(null)

const TABS: { key: GallerySort; label: string }[] = [
  { key: 'new', label: 'Newest' },
  { key: 'top', label: 'Most loved' },
  { key: 'mine', label: 'My rooms' },
]

const themeTitle = (key: string) =>
  ABODE_THEME_MAP[key as keyof typeof ABODE_THEME_MAP]?.title ?? key

function confirmRemove(id: number) {
  if (pending.value === id) {
    void community.remove(id)
    pending.value = null
  } else pending.value = id
}

onMounted(() => {
  community.closeVisit()
  void community.fetchGallery(true)
})
</script>

<style scoped>
.gallery {
  display: grid;
  gap: 0.7rem;
}
.gallery-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
.chip-btn {
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.chip-btn.active {
  background: #ff8fc8;
  color: #1d1028;
  font-weight: 700;
}
.chip-btn.is-danger {
  background: rgba(255, 74, 92, 0.25);
}
.gallery-note {
  margin: 0;
  font-size: calc(0.8rem * var(--abode-text, 1));
  opacity: 0.8;
}
.share-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.7rem;
}
.share-card {
  display: grid;
  gap: 0.35rem;
  padding: 0.4rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.share-thumb {
  height: 9.5rem;
  padding: 0;
  border-radius: 0.75rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
}
.share-meta {
  display: grid;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
.share-meta strong {
  font-family: Georgia, serif;
  font-size: calc(0.95rem * var(--abode-text, 1));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.share-meta small {
  opacity: 0.7;
}
.share-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.entered {
  padding: 0 0.4rem;
  border-radius: 999px;
  background: rgba(255, 209, 102, 0.25);
}
.more {
  justify-self: center;
}
.visit {
  display: grid;
  gap: 0.6rem;
}
.visit-stage {
  height: 24rem;
  max-height: 100%;
  border-radius: 1rem;
  overflow: hidden;
  background: radial-gradient(circle, #3b2552, #140d1f);
}
.visit-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}
.visit-title {
  flex: 1;
  min-width: 10rem;
  display: grid;
}
.visit-title strong {
  font-family: Georgia, serif;
  font-size: calc(1.1rem * var(--abode-text, 1));
}
.visit-title small {
  opacity: 0.7;
  font-size: calc(0.72rem * var(--abode-text, 1));
}
.like {
  padding: 0.4rem 0.9rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: inherit;
  font-weight: 700;
}
.like.on {
  background: #ff8fc8;
  color: #1d1028;
}
.like.mine {
  opacity: 0.7;
}
</style>
