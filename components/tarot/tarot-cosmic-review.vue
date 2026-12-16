<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTarotReaderStore } from '~/stores/tarotReaderStore'
import { TAROT_COSMIC_JOBS } from '~/utils/tarot/cosmicArt'

const store = useTarotReaderStore()
const assets = Object.entries(TAROT_COSMIC_JOBS).map(([key, job]) => ({
  key,
  job,
  group: key.startsWith('big-three-')
    ? 'big-three'
    : key.startsWith('cosmic-rebel-')
      ? 'cosmic-rebel'
      : key.split('-')[0],
  title: key.replaceAll('-', ' '),
}))
const groups = [...new Set(assets.map((asset) => asset.group))]
const group = ref('all')
const selected = ref<string | null>(null)
const gallery = ref<HTMLElement | null>(null)
const checks = ref<Record<string, 'loaded' | 'failed'>>({})
const refreshing = ref(false)
const revision = ref(0)
const verifying = ref(false)
let cancelled = false

const visible = computed(() =>
  assets.filter(
    (asset) => group.value === 'all' || asset.group === group.value,
  ),
)
const available = computed(
  () => assets.filter((asset) => store.cosmicSrc(asset.key)).length,
)
const loaded = computed(
  () =>
    Object.values(checks.value).filter((state) => state === 'loaded').length,
)
const failed = computed(
  () =>
    Object.values(checks.value).filter((state) => state === 'failed').length,
)
const focus = computed(() =>
  assets.find((asset) => asset.key === selected.value),
)

function inspect(key: string) {
  selected.value = key
  gallery.value?.scrollTo({ top: 0 })
}

function mark(key: string, state: 'loaded' | 'failed') {
  checks.value = { ...checks.value, [key]: state }
}

function checkImage(src: string): Promise<'loaded' | 'failed'> {
  return new Promise((resolve) => {
    const image = new Image()
    const finish = (state: 'loaded' | 'failed') => {
      clearTimeout(timeout)
      image.onload = null
      image.onerror = null
      resolve(state)
    }
    const timeout = setTimeout(() => finish('failed'), 15000)
    image.onload = () =>
      finish(
        image.naturalWidth > 0 && image.naturalHeight > 0 ? 'loaded' : 'failed',
      )
    image.onerror = () => finish('failed')
    image.src = src
  })
}

async function verifyAll(run: number) {
  verifying.value = true
  const pending = assets
    .map((asset) => ({ key: asset.key, src: store.cosmicSrc(asset.key) }))
    .filter((asset) => asset.src)
  let next = 0
  async function checkNext() {
    while (!cancelled && revision.value === run && next < pending.length) {
      const asset = pending[next++]
      if (!asset) return
      const state = await checkImage(asset.src)
      if (!cancelled && revision.value === run) mark(asset.key, state)
    }
  }
  try {
    await Promise.all(Array.from({ length: 3 }, () => checkNext()))
  } finally {
    if (!cancelled && revision.value === run) verifying.value = false
  }
}

async function refresh() {
  refreshing.value = true
  verifying.value = false
  checks.value = {}
  const run = ++revision.value
  try {
    await store.loadCosmicArt()
    if (!cancelled && revision.value === run) await verifyAll(run)
  } finally {
    if (!cancelled && revision.value === run) refreshing.value = false
  }
}

onMounted(() => void refresh())
onBeforeUnmount(() => {
  cancelled = true
  revision.value++
})
</script>

<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2"
    aria-label="Cosmic art review"
  >
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="font-serif text-lg text-primary">Cosmic interface artwork</h2>
      <span class="text-xs" aria-live="polite">
        {{ available }}/{{ assets.length }} URLs · {{ loaded }} loaded ·
        {{ failed }} errors · {{ assets.length - available }} missing URLs
      </span>
      <select
        v-model="group"
        class="select select-sm w-auto"
        aria-label="Art category"
        @change="selected = null"
      >
        <option value="all">All categories</option>
        <option v-for="item in groups" :key="item" :value="item">
          {{ item }}
        </option>
      </select>
      <button
        class="btn btn-sm btn-outline ml-auto"
        type="button"
        :disabled="refreshing"
        @click="refresh"
      >
        {{
          verifying
            ? 'Verifying all images…'
            : refreshing
              ? 'Checking URLs…'
              : 'Refresh and verify'
        }}
      </button>
    </div>
    <p class="text-xs opacity-80">
      All delivered URLs are checked automatically, even outside the visible
      gallery. Loading confirms delivery, not visual acceptance. Artwork
      visibility and deck approvals are unchanged.
    </p>
    <div
      ref="gallery"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto rounded-xl border border-base-content/15 p-2"
      tabindex="0"
      data-testid="tarot-cosmic-review-gallery"
    >
      <div
        v-if="focus"
        class="mb-3 rounded-xl border border-primary/40 bg-base-200 p-3"
      >
        <div class="mb-2 flex items-center justify-between gap-2">
          <p class="font-semibold capitalize">
            {{ focus.title }} · ArtJob {{ focus.job }}
          </p>
          <button
            class="btn btn-xs btn-ghost"
            type="button"
            @click="selected = null"
          >
            Close preview
          </button>
        </div>
        <img
          v-if="store.cosmicSrc(focus.key)"
          :src="store.cosmicSrc(focus.key)"
          :alt="focus.title"
          class="mx-auto max-w-full max-h-96 object-contain"
          @load="mark(focus.key, 'loaded')"
          @error="mark(focus.key, 'failed')"
        />
        <p v-else class="text-sm opacity-70">No delivered URL available.</p>
      </div>
      <div class="cosmic-contact-sheet grid gap-2">
        <button
          v-for="asset in visible"
          :key="`${revision}:${asset.key}`"
          class="min-w-0 overflow-hidden rounded-xl border border-base-content/20 bg-base-200 text-left focus-visible:outline-2 focus-visible:outline-primary"
          :class="{ 'border-primary': selected === asset.key }"
          type="button"
          :aria-pressed="selected === asset.key"
          @click="inspect(asset.key)"
        >
          <div
            class="grid aspect-[4/3] place-items-center overflow-hidden bg-base-300"
          >
            <img
              v-if="
                store.cosmicSrc(asset.key) && checks[asset.key] !== 'failed'
              "
              :src="store.cosmicSrc(asset.key)"
              :alt="asset.title"
              class="h-full w-full object-contain"
              loading="lazy"
              @load="mark(asset.key, 'loaded')"
              @error="mark(asset.key, 'failed')"
            />
            <span v-else class="p-2 text-center text-xs opacity-70">
              {{
                checks[asset.key] === 'failed'
                  ? 'Image failed to load'
                  : 'No delivered URL'
              }}
            </span>
          </div>
          <div class="p-2">
            <p class="text-sm font-semibold capitalize">{{ asset.title }}</p>
            <p class="text-xs opacity-70">
              ArtJob {{ asset.job }} ·
              {{
                checks[asset.key] === 'loaded'
                  ? 'Loaded'
                  : checks[asset.key] === 'failed'
                    ? 'Error'
                    : store.cosmicSrc(asset.key)
                      ? 'URL available'
                      : 'Unavailable'
              }}
            </p>
          </div>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cosmic-contact-sheet {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr));
}
</style>
