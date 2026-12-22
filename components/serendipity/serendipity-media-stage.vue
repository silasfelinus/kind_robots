<template>
  <section
    class="flex min-h-0 flex-col gap-2 rounded-2xl border border-primary/30 bg-base-200 p-2"
    :class="player.collapsed ? 'shrink-0' : 'max-h-[60%] shrink'"
    aria-label="Private media stage"
    data-testid="serendipity-media-stage"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      <span class="badge badge-primary badge-sm uppercase">{{ label }}</span>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold">{{
        title
      }}</span>
      <span v-if="player.ducked" class="kr-text-dim-xs"
        >Quieter while talking</span
      >
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        :aria-expanded="!player.collapsed"
        @click="player.collapsed = !player.collapsed"
      >
        {{ player.collapsed ? 'Show' : 'Hide' }}
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        aria-label="Close media"
        @click="player.close()"
      >
        Close
      </button>
    </div>
    <div v-show="!player.collapsed" class="flex min-h-0 flex-1 flex-col gap-2">
      <p v-if="player.status === 'opening'" role="status" class="text-sm">
        Opening privately…
      </p>
      <p
        v-else-if="player.message"
        :role="player.status === 'error' ? 'alert' : 'status'"
        class="text-sm"
        :class="{ 'text-error': player.status === 'error' }"
      >
        {{ player.message }}
      </p>
      <button
        v-if="player.compatibleOffer"
        type="button"
        class="btn btn-primary btn-xs self-start"
        @click="player.useCompatible()"
      >
        Try a compatible version
      </button>
      <div
        v-if="showsStage"
        class="relative flex min-h-40 flex-1 items-center justify-center overflow-hidden rounded-xl bg-base-300"
      >
        <audio
          v-if="player.view === 'audio'"
          :key="player.sourceUrl"
          :ref="bind"
          :crossorigin="crossOrigin"
          :src="player.sourceUrl"
          class="w-full"
          controls
          autoplay
          @play="player.onPlaying(false)"
          @pause="player.onPlaying(true)"
          @ended="player.onEnded()"
          @error="player.onMediaError()"
        />
        <video
          v-else-if="player.view === 'video'"
          :key="player.sourceUrl"
          :ref="bind"
          :crossorigin="crossOrigin"
          :src="player.sourceUrl"
          class="h-full max-h-full w-full object-contain"
          controls
          autoplay
          playsinline
          @play="player.onPlaying(false)"
          @pause="player.onPlaying(true)"
          @ended="player.onEnded()"
          @error="player.onMediaError()"
          @timeupdate="played = ($event.target as HTMLVideoElement).currentTime"
        />
        <img
          v-else-if="
            player.view === 'image' ||
            player.view === 'comic' ||
            (player.view === 'model' && player.sourceMode === 'picture')
          "
          :src="player.sourceUrl"
          :alt="title"
          class="h-full max-h-full w-full object-contain"
          @load="player.view === 'image' && player.scheduleSlide()"
        />
        <HolodeckMeshStage
          v-else-if="player.view === 'model'"
          :key="player.sourceUrl"
          :src="player.sourceUrl"
          :label="title"
        />
        <iframe
          v-else-if="player.view === 'pdf'"
          :src="player.sourceUrl"
          :title="title"
          class="h-full min-h-64 w-full bg-base-100"
        />
        <iframe
          v-else-if="player.view === 'epub'"
          :srcdoc="player.chapterDocument"
          sandbox=""
          referrerpolicy="no-referrer"
          :title="title"
          class="h-full min-h-64 w-full bg-base-100"
        />
        <pre
          v-else-if="player.view === 'text'"
          class="kr-scroll h-full w-full self-stretch overflow-auto whitespace-pre-wrap break-words bg-base-100 p-3 text-sm"
          >{{ player.text }}</pre>
      </div>
      <div
        class="flex shrink-0 flex-wrap items-center gap-2"
        role="group"
        aria-label="Media controls"
      >
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="!player.hasPrevious || player.status === 'opening'"
          @click="player.previous()"
        >
          {{ pageWord ? 'Previous ' + pageWord : 'Previous' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="!player.hasNext || player.status === 'opening'"
          @click="player.next()"
        >
          {{ pageWord ? 'Next ' + pageWord : 'Next' }}
        </button>
        <span v-if="position" class="kr-text-dim-xs">{{ position }}</span>
        <button
          v-if="player.view === 'audio' || player.view === 'video'"
          type="button"
          class="btn btn-xs"
          :class="player.shuffled ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="player.shuffled"
          @click="player.toggleShuffle()"
        >
          Shuffle
        </button>
        <button
          v-if="player.view === 'image' && player.queue.length > 1"
          type="button"
          class="btn btn-xs"
          :class="player.slideshow ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="player.slideshow"
          @click="player.toggleSlideshow()"
        >
          Slideshow
        </button>
        <template v-if="player.view === 'audio' || player.view === 'video'">
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :aria-pressed="player.muted"
            @click="player.muted = !player.muted"
          >
            {{ player.muted ? 'Unmute' : 'Mute' }}
          </button>
          <label class="flex items-center gap-1 text-xs">
            Volume
            <input
              type="range"
              class="range range-xs w-24"
              min="0"
              max="1"
              step="0.05"
              :value="player.volume"
              @input="
                player.setVolume(
                  Number(($event.target as HTMLInputElement).value),
                )
              "
            />
          </label>
        </template>
        <label
          v-if="player.sourceMode === 'converted'"
          class="flex min-w-40 flex-1 items-center gap-1 text-xs"
        >
          Position
          <input
            type="range"
            class="range range-xs flex-1"
            min="0"
            :max="player.convertedDuration"
            step="1"
            :value="player.convertedStart + played"
            @change="seek(($event.target as HTMLInputElement).value)"
          />
        </label>
        <a
          v-if="player.view === 'pdf' && player.sourceUrl"
          :href="player.sourceUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-ghost btn-xs"
        >
          Open in a new tab
        </a>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, type ComponentPublicInstance } from 'vue'
import { useSerendipityMediaPlayerStore } from '@/stores/serendipityMediaPlayerStore'

const player = useSerendipityMediaPlayerStore()
const played = ref(0)

const labels: Record<string, string> = {
  audio: 'Music',
  video: 'Video',
  image: 'Image',
  pdf: 'PDF',
  comic: 'Comic',
  epub: 'Book',
  text: 'Text',
  model: '3D model',
  unsupported: 'File',
}
const label = computed(() => labels[player.view ?? ''] ?? 'Media')
const title = computed(() => {
  const item = player.current?.item
  return item ? item.metadata?.title || item.name : ''
})
const crossOrigin = computed(() =>
  player.sourceMode === 'local' ? undefined : 'use-credentials',
)
const showsStage = computed(
  () =>
    player.status !== 'error' &&
    player.view !== 'unsupported' &&
    (!!player.sourceUrl ||
      (player.view === 'epub' && !!player.chapterDocument) ||
      (player.view === 'text' && player.status === 'ready')),
)
const pageWord = computed(() =>
  player.view === 'comic' ? 'page' : player.view === 'epub' ? 'chapter' : '',
)
const position = computed(() => {
  if (player.view === 'comic' && player.pages.length)
    return 'Page ' + (player.page + 1) + ' of ' + player.pages.length
  if (player.view === 'epub' && player.chapters.length)
    return 'Chapter ' + (player.chapter + 1) + ' of ' + player.chapters.length
  if (player.queue.length > 1)
    return player.position + 1 + ' of ' + player.queue.length
  return ''
})

function bind(target: Element | ComponentPublicInstance | null) {
  player.bindElement(target instanceof HTMLMediaElement ? target : null)
}

function seek(value: string) {
  played.value = 0
  player.seekConverted(Number(value))
}

watch(
  () => player.sourceUrl,
  () => {
    played.value = 0
  },
)
</script>
