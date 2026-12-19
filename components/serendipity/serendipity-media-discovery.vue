<template>
  <section
    class="kr-panel-tint-compact flex min-h-0 flex-1 flex-col gap-3"
    data-testid="serendipity-media"
  >
    <div class="flex shrink-0 items-center justify-between gap-2">
      <h2 class="font-bold">Private media library</h2>
      <button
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
      <form
        class="flex shrink-0 flex-wrap items-end gap-2"
        @submit.prevent="media.search()"
      >
        <label class="min-w-32 flex-1 text-xs">
          Library
          <select
            v-model="media.libraryId"
            class="select select-sm mt-1 w-full"
            :disabled="media.loading"
          >
            <option value="" disabled>Choose library</option>
            <option
              v-for="library in media.libraries"
              :key="library.id"
              :value="library.id"
            >
              {{ library.label }}
            </option>
          </select>
        </label>
        <label class="text-xs">
          Media type
          <select
            v-model="media.kind"
            class="select select-sm mt-1 w-full"
            :disabled="media.loading"
          >
            <option value="">All types</option>
            <option value="audio">Music / audio</option>
            <option value="video">Movies / video</option>
            <option value="image">Artwork / images</option>
            <option value="model">3D models</option>
            <option value="document">Books / comics / documents</option>
          </select>
        </label>
        <label class="text-xs">
          Browse
          <select
            v-model="media.groupBy"
            class="select select-sm mt-1 w-full"
            :disabled="media.loading"
          >
            <option value="">Search media</option>
            <option value="folder">Folders</option>
            <option v-if="media.canGroup" value="artist">Artists</option>
            <option v-if="media.canGroup" value="album">Albums</option>
          </select>
        </label>
        <label
          v-if="!media.groupBy || media.activeGroup || media.folderFiles"
          class="min-w-32 flex-1 text-xs"
        >
          Track, artist, album or filename
          <input
            v-model="media.query"
            class="kr-input-sm mt-1 w-full"
            maxlength="120"
            :disabled="media.loading"
            placeholder="Search media or music tags"
          />
        </label>
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          :disabled="
            media.loading ||
            !media.libraryId ||
            (!media.groupBy && !media.query.trim())
          "
        >
          {{
            media.groupBy && !media.activeGroup && !media.folderFiles
              ? 'Browse'
              : 'Search'
          }}
        </button>
      </form>
      <div
        v-if="media.groupBy === 'folder' && media.activeFolder"
        class="flex shrink-0 flex-wrap items-center gap-2"
      >
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="media.loading"
          @click="media.upFolder()"
        >
          Back
        </button>
        <span class="min-w-0 truncate font-semibold">{{
          media.activeFolder.name
        }}</span>
        <button
          v-if="media.folderListing"
          type="button"
          class="btn btn-primary btn-xs"
          :disabled="media.loading"
          @click="media.showFolderFiles()"
        >
          Show files
        </button>
      </div>
      <div v-if="media.activeGroup" class="flex shrink-0 items-center gap-2">
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="media.loading"
          @click="media.backToGroups()"
        >
          Back to {{ media.groupBy === 'artist' ? 'artists' : 'albums' }}
        </button>
        <span class="min-w-0 truncate font-semibold">{{
          media.activeGroup.name
        }}</span>
      </div>
      <p v-if="media.loading" role="status" class="text-sm">
        Checking the private catalog…
      </p>
      <p v-else-if="media.error" role="alert" class="text-sm text-error">
        {{ media.error }}
      </p>
      <p v-else-if="media.notice" role="status" class="text-sm">
        {{ media.notice }}
      </p>
      <p v-else-if="media.loaded && !media.libraries.length" class="text-sm">
        No authorized libraries are available.
      </p>
      <p
        v-else-if="
          media.searched &&
          !media.items.length &&
          !media.groups.length &&
          !media.folders.length
        "
        class="text-sm"
      >
        {{
          media.folderListing
            ? 'No subfolders.'
            : media.groupBy && !media.activeGroup && !media.folderFiles
              ? 'No tagged music groups.'
              : 'No matching files.'
        }}
      </p>
      <div class="kr-scroll min-h-0 flex-1 overflow-y-auto">
        <button
          v-for="folder in media.folders"
          :key="folder.id"
          type="button"
          class="flex w-full items-center justify-between rounded-xl border border-base-300 bg-base-100 p-3 text-left"
          :disabled="media.loading"
          @click="media.openFolder(folder.id)"
        >
          <span class="min-w-0 break-words font-medium">{{ folder.name }}</span
          ><span class="text-xs">Open folder</span>
        </button>
        <button
          v-for="group in media.groups"
          :key="group.id"
          type="button"
          class="flex w-full items-center justify-between gap-3 rounded-xl border border-base-300 bg-base-100 p-3 text-left"
          :disabled="media.loading"
          @click="media.openGroup(group.id)"
        >
          <span class="min-w-0 break-words font-medium">{{ group.name }}</span>
          <span class="shrink-0 text-xs">{{ group.count }} tracks</span>
        </button>
        <button
          v-for="item in media.items"
          :key="item.id"
          type="button"
          class="flex w-full items-center gap-3 rounded-xl border border-base-300 p-3 text-left"
          :class="
            media.selection?.itemId === item.id
              ? 'border-primary bg-primary/10'
              : 'bg-base-100'
          "
          :aria-pressed="media.selection?.itemId === item.id"
          :aria-label="
            (item.kind === 'document' ? 'Open ' : 'Play ') +
            (item.metadata?.title || item.name)
          "
          @click="media.play(item.id)"
        >
          <span
            class="rounded-lg bg-base-200 px-2 py-3 text-xs font-semibold uppercase"
            >{{ item.document ? item.document.format : item.kind }}</span
          >
          <span class="min-w-0 flex-1 text-sm">
            <span class="block break-words font-medium">{{
              item.metadata?.title || item.name
            }}</span>
            <span
              v-if="item.metadata?.artist || item.metadata?.album"
              class="kr-text-dim-xs block break-words"
            >
              {{
                [item.metadata.artist, item.metadata.album]
                  .filter(Boolean)
                  .join(' · ')
              }}
            </span>
            <span v-if="item.document?.pages" class="kr-text-dim-xs block">
              {{ item.document.pages }} pages
            </span>
            <span
              v-if="item.metadata?.title && item.metadata.title !== item.name"
              class="kr-text-dim-xs block break-words"
              >{{ item.name }}</span
            >
          </span>
        </button>
      </div>
      <div
        v-if="
          media.total ||
          (media.folderListing &&
            media.searched &&
            (media.offset || media.nextOffset !== null))
        "
        class="flex shrink-0 flex-wrap items-center gap-2 text-xs"
      >
        <button
          class="btn btn-ghost btn-xs"
          type="button"
          :disabled="media.loading || !media.offset"
          @click="media.search(Math.max(0, media.offset - 40))"
        >
          Previous
        </button>
        <span
          >{{ media.offset + 1 }}–{{
            media.offset +
            media.items.length +
            media.groups.length +
            media.folders.length
          }}
          <template v-if="!media.folderListing"
            >of {{ media.total }}</template
          ></span
        >
        <button
          class="btn btn-ghost btn-xs"
          type="button"
          :disabled="media.loading || media.nextOffset === null"
          @click="media.search(media.nextOffset ?? 0)"
        >
          Next
        </button>
      </div>
      <p class="kr-text-dim-xs shrink-0">
        {{
          media.selection
            ? 'Opened in the private media stage above. Only you can see it.'
            : 'Tap a file to play or open it. Nothing plays automatically.'
        }}
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useSerendipityMediaStore } from '@/stores/serendipityMediaStore'

const media = useSerendipityMediaStore()
onMounted(() => {
  if (!media.loaded && !media.loading) void media.loadLibraries()
})
onBeforeUnmount(() => media.clear())
</script>
