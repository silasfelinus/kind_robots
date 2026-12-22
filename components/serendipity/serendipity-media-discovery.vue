<template>
  <section
    class="kr-panel-tint-compact flex min-h-0 flex-1 flex-col gap-3"
    data-testid="serendipity-media"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      <button
        v-if="media.galleryLibrary"
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="media.galleryLoading && !media.galleryTiles.length"
        @click="media.galleryUp()"
      >
        Back
      </button>
      <h2 class="min-w-0 flex-1 truncate font-bold">
        {{ media.galleryLibrary?.label || 'Private media library' }}
      </h2>
      <button
        v-if="media.galleryLibrary"
        type="button"
        class="btn btn-ghost btn-xs"
        @click="media.closeGallery()"
      >
        All libraries
      </button>
      <button
        v-else
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="media.loading || !media.available"
        @click="media.loadLibraries()"
      >
        Refresh libraries
      </button>
    </div>
    <p v-if="!media.available" class="text-sm">
      The shared Holodeck media service has not been configured.
    </p>
    <template v-else>
      <p v-if="media.loading" role="status" class="shrink-0 text-sm">
        Checking the private catalog…
      </p>
      <p
        v-else-if="media.error"
        role="alert"
        class="shrink-0 text-sm text-error"
      >
        {{ media.error }}
      </p>
      <p v-else-if="media.notice" role="status" class="shrink-0 text-sm">
        {{ media.notice }}
      </p>
      <div
        v-if="media.items.length && !media.galleryLibrary"
        class="flex shrink-0 flex-wrap gap-2"
        aria-label="Matches"
      >
        <button
          v-for="item in media.items"
          :key="item.id"
          type="button"
          class="btn btn-sm"
          :class="
            media.selection?.itemId === item.id ? 'btn-primary' : 'btn-ghost'
          "
          @click="media.play(item.id)"
        >
          {{ item.metadata?.title || item.name }}
        </button>
      </div>
      <div
        v-if="!media.galleryLibrary"
        class="kr-scroll min-h-0 flex-1 overflow-y-auto"
      >
        <p v-if="media.loaded && !media.libraries.length" class="text-sm">
          No authorized libraries are available.
        </p>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
          <button
            v-for="library in media.libraries"
            :key="library.id"
            type="button"
            class="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl border border-base-300 bg-base-300 text-left"
            :aria-label="'Open ' + library.label"
            @click="media.openLibrary(library.id)"
          >
            <img
              v-if="media.libraryPicture(library)"
              :src="media.libraryPicture(library)"
              alt=""
              class="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-105"
            />
            <span class="relative bg-base-100/80 px-3 py-2 backdrop-blur-sm">
              <span class="block truncate font-semibold">{{
                library.label
              }}</span>
              <span class="kr-text-dim-xs block">
                {{ categoryLabels[library.category] }}
                <template v-if="(media.libraryCounts[library.id] ?? -1) >= 0">
                  · {{ media.libraryCounts[library.id] }}
                </template>
              </span>
            </span>
          </button>
        </div>
      </div>
      <template v-else>
        <form
          class="flex shrink-0 flex-wrap items-center gap-2"
          @submit.prevent="media.searchGallery()"
        >
          <nav
            v-if="media.galleryTrail.length > 1 && !media.gallerySearched"
            class="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-xs"
            aria-label="Folders"
          >
            <template
              v-for="(crumb, index) in media.galleryTrail"
              :key="crumb.id"
            >
              <span v-if="index" aria-hidden="true">›</span>
              <button
                type="button"
                class="link-hover max-w-40 truncate"
                :disabled="index === media.galleryTrail.length - 1"
                @click="media.openGalleryFolder(crumb.id)"
              >
                {{ index ? crumb.name : media.galleryLibrary.label }}
              </button>
            </template>
          </nav>
          <span v-else class="flex-1" />
          <input
            v-model="media.galleryQuery"
            class="kr-input-sm w-48"
            maxlength="120"
            placeholder="Search this library"
            aria-label="Search this library"
          />
          <button
            type="submit"
            class="btn btn-primary btn-sm"
            :disabled="!media.galleryQuery.trim()"
          >
            Search
          </button>
        </form>
        <p
          v-if="media.galleryError"
          role="alert"
          class="shrink-0 text-sm text-error"
        >
          {{ media.galleryError }}
        </p>
        <div
          ref="scroller"
          class="kr-scroll min-h-0 flex-1 overflow-y-auto"
          data-testid="serendipity-media-gallery"
        >
          <p
            v-if="
              !media.galleryLoading &&
              !media.galleryError &&
              !media.galleryTiles.length
            "
            class="text-sm"
          >
            {{
              media.gallerySearched ? 'No matches here.' : 'Nothing here yet.'
            }}
          </p>
          <div class="grid gap-3" :class="gridClass">
            <button
              v-for="(tile, index) in media.galleryTiles"
              :key="tile.type + tile.id"
              :ref="(element) => watchTile(element, index)"
              type="button"
              class="group flex flex-col gap-1 rounded-2xl text-left"
              :aria-label="actionWord(tile) + tileTitle(tile)"
              :aria-pressed="
                tile.type === 'item' && media.selection?.itemId === tile.id
              "
              @click="
                tile.type === 'folder'
                  ? media.openGalleryFolder(tile.id)
                  : media.playTile(tile.id)
              "
            >
              <span
                class="relative block w-full overflow-hidden rounded-xl border bg-base-300"
                :class="[
                  aspectClass,
                  tile.type === 'item' && media.selection?.itemId === tile.id
                    ? 'border-primary'
                    : 'border-base-300',
                ]"
              >
                <img
                  v-if="picture(tile)"
                  :src="picture(tile)"
                  alt=""
                  class="absolute inset-0 h-full w-full transition-transform group-hover:scale-105"
                  :class="fits(tile) ? 'object-contain p-2' : 'object-cover'"
                />
                <span
                  v-else
                  class="kr-text-dim-xs absolute inset-0 flex items-center justify-center p-3 text-center font-semibold uppercase"
                >
                  {{ placeholder(tile) }}
                </span>
                <span
                  v-if="tile.type === 'folder'"
                  class="badge badge-sm absolute bottom-2 right-2"
                  >{{ tile.count }}</span
                >
              </span>
              <span class="line-clamp-2 break-words text-sm font-medium">{{
                tileTitle(tile)
              }}</span>
              <span
                v-if="subtitle(tile)"
                class="kr-text-dim-xs line-clamp-1 break-words"
                >{{ subtitle(tile) }}</span
              >
            </button>
          </div>
          <div ref="sentinel" class="h-10" aria-hidden="true" />
          <p v-if="media.galleryLoading" role="status" class="text-sm">
            Loading pictures…
          </p>
        </div>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import { useSerendipityMediaStore } from '@/stores/serendipityMediaStore'
import type {
  GalleryTile,
  MediaCategory,
} from '@/utils/serendipityMediaDiscovery'

const media = useSerendipityMediaStore()
const scroller = ref<HTMLElement | null>(null)
const sentinel = ref<HTMLElement | null>(null)
const tileElements = new Map<number, Element>()
let tileObserver: IntersectionObserver | null = null
let moreObserver: IntersectionObserver | null = null

const categoryLabels: Record<MediaCategory, string> = {
  movies: 'Movies',
  tv: 'TV',
  comics: 'Comics',
  models: '3D assets',
  music: 'Music',
  photos: 'Photos',
  videos: 'Videos',
  folders: 'My folders',
  mature: 'Mature',
}
const kindLabels: Record<string, string> = {
  audio: 'Music',
  video: 'Video',
  image: 'Picture',
  model: '3D model',
  document: 'Document',
}

const aspectClass = computed(() =>
  media.galleryShape === 'poster'
    ? 'aspect-[2/3]'
    : media.galleryShape === 'wide'
      ? 'aspect-video'
      : 'aspect-square',
)
const gridClass = computed(() =>
  media.galleryShape === 'wide'
    ? 'grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]'
    : 'grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]',
)

function tileTitle(tile: GalleryTile) {
  return tile.type === 'folder' ? tile.name : tile.title
}

function actionWord(tile: GalleryTile) {
  if (tile.type === 'folder') return 'Open '
  return tile.item.kind === 'document' || tile.item.kind === 'model'
    ? 'Open '
    : 'Play '
}

function picture(tile: GalleryTile) {
  return media.galleryLibrary
    ? media.artUrl(media.galleryLibrary.id, tile.art)
    : ''
}

function fits(tile: GalleryTile) {
  return (
    (tile.type === 'item' && tile.item.kind === 'model') ||
    tile.art?.source === 'model'
  )
}

function placeholder(tile: GalleryTile) {
  if (tile.type === 'folder') return tile.name
  if (tile.item.document) return tile.item.document.format
  return kindLabels[tile.item.kind] ?? 'File'
}

function subtitle(tile: GalleryTile) {
  if (tile.type === 'folder')
    return tile.count === 1 ? '1 item' : tile.count + ' items'
  const metadata = tile.item.metadata
  if (metadata?.artist || metadata?.album)
    return [metadata.artist, metadata.album].filter(Boolean).join(' · ')
  if (tile.item.document?.pages) return tile.item.document.pages + ' pages'
  return ''
}

function watchTile(
  target: Element | ComponentPublicInstance | null,
  index: number,
) {
  const previous = tileElements.get(index)
  if (previous && previous !== target) tileObserver?.unobserve(previous)
  if (!(target instanceof HTMLElement)) {
    tileElements.delete(index)
    return
  }
  if (previous === target) return
  target.dataset.tileIndex = String(index)
  tileElements.set(index, target)
  tileObserver?.observe(target)
}

function startObservers() {
  tileObserver?.disconnect()
  moreObserver?.disconnect()
  if (!scroller.value) return
  tileObserver = new IntersectionObserver(
    (entries) => {
      const library = media.galleryLibrary
      if (!library) return
      for (const entry of entries) {
        const tile =
          media.galleryTiles[
            Number((entry.target as HTMLElement).dataset.tileIndex)
          ]
        if (!tile?.art) continue
        if (entry.isIntersecting) media.wantArt(library.id, tile.art)
        else media.forgetArt(library.id, tile.art)
      }
    },
    { root: scroller.value, rootMargin: '400px 0px' },
  )
  for (const element of tileElements.values()) tileObserver.observe(element)
  moreObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) media.moreGallery()
    },
    { root: scroller.value, rootMargin: '800px 0px' },
  )
  if (sentinel.value) moreObserver.observe(sentinel.value)
}

watch(scroller, startObservers, { flush: 'post' })
watch(
  () => [media.galleryTrail.at(-1)?.id, media.gallerySearched],
  () => {
    if (scroller.value) scroller.value.scrollTop = 0
  },
  { flush: 'post' },
)
watch(
  () => media.galleryTiles.length,
  () => {
    if (sentinel.value && moreObserver) {
      moreObserver.unobserve(sentinel.value)
      moreObserver.observe(sentinel.value)
    }
  },
  { flush: 'post' },
)
watch(
  () => media.libraries,
  (libraries) => {
    for (const library of libraries) media.wantLibraryArt(library)
  },
)

onMounted(() => {
  if (!media.loaded && !media.loading) void media.loadLibraries()
  else for (const library of media.libraries) media.wantLibraryArt(library)
})
onBeforeUnmount(() => {
  tileObserver?.disconnect()
  moreObserver?.disconnect()
  media.clear()
})
</script>
