<template>
  <main class="kr-surface" data-testid="rainbow-guided-admin">
    <header-page-bar compact>
      <span class="text-sm font-bold"
        >Rainbow Space Princess VR · Admin review</span
      >
    </header-page-bar>
    <div
      class="kr-scroll focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      role="region"
      aria-label="Space Princess admin review"
      tabindex="0"
    >
      <div class="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-8">
        <nav
          class="flex flex-wrap gap-2"
          aria-label="Space Princess review links"
        >
          <NuxtLink
            to="/play/space-princess-vr#style-studies"
            class="btn btn-neutral btn-sm"
          >
            Public Pinkwake sample
          </NuxtLink>
          <NuxtLink
            to="/play/rainbow-bullet-hell-space-princess"
            class="btn btn-outline btn-sm"
          >
            Play the original 2D game
          </NuxtLink>
        </nav>
        <section
          v-if="allowed"
          class="space-y-4"
          aria-labelledby="studies-heading"
        >
          <h1 id="studies-heading" class="text-3xl font-black">
            Checkpoint comparison
          </h1>
          <p class="text-sm">
            Compare completed private studies by round and subject.
          </p>
          <div class="flex flex-wrap gap-3">
            <label class="grid gap-1 text-sm">
              Round
              <select
                v-model.number="round"
                class="select bg-base-100 text-base-content"
              >
                <option :value="2">Round 2 · Krea 2 finalists</option>
                <option :value="1">Round 1 · checkpoint tournament</option>
              </select>
            </label>
            <label class="grid gap-1 text-sm">
              Subject
              <select
                :value="studies.comparison?.selected.key || subject"
                :disabled="!studies.comparison"
                class="select bg-base-100 text-base-content"
                @change="selectSubject"
              >
                <option
                  v-for="entry in studies.comparison?.available || []"
                  :key="entry.key"
                  :value="entry.key"
                >
                  {{ entry.label }}
                </option>
              </select>
            </label>
          </div>
          <p class="text-sm" role="status">
            <template v-if="studies.failed"
              >Comparison unavailable. Try again.</template
            >
            <template v-else-if="studies.comparison">
              {{ visibleCount }} of {{ cards.length }} previews ready
              <template v-if="studies.loading"> · Loading</template>
            </template>
            <template v-else>Loading private studies…</template>
          </p>
          <button
            v-if="studies.failed || unavailableCount > 0"
            class="btn btn-neutral btn-sm"
            type="button"
            @click="reload"
          >
            Retry previews
          </button>
          <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
            <li
              v-for="card in cards"
              :key="card.imageId"
              class="overflow-hidden rounded-2xl border border-base-300 bg-base-200"
            >
              <img
                v-if="card.url"
                :src="card.url"
                :alt="`${studies.comparison?.selected.label} in ${card.title} style`"
                width="480"
                height="480"
                class="aspect-square w-full object-contain"
              />
              <div
                v-else
                class="grid aspect-square place-items-center p-4 text-sm"
              >
                {{
                  card.unavailable ? 'Preview unavailable' : 'Loading preview…'
                }}
              </div>
              <div class="grid gap-2 p-4">
                <h2 class="text-lg font-bold">{{ card.title }}</h2>
                <p class="text-sm">{{ card.checkpoint }}</p>
                <button
                  v-if="card.url"
                  class="btn btn-neutral btn-sm justify-self-start"
                  type="button"
                  :aria-label="`Open ${card.title} preview`"
                  @click="openPreview(card.title, card.url)"
                >
                  Open preview
                </button>
              </div>
            </li>
          </ul>
          <dialog
            ref="previewDialog"
            aria-labelledby="preview-title"
            class="modal"
            @close="preview = null"
          >
            <div
              class="modal-box w-full max-w-3xl bg-base-100 text-base-content"
            >
              <h2 id="preview-title" class="mb-3 text-xl font-bold">
                {{ preview?.title }}
              </h2>
              <img
                v-if="preview"
                :src="preview.url"
                :alt="preview.title"
                class="max-h-[60vh] w-full object-contain"
              />
              <form method="dialog" class="modal-action">
                <button class="btn btn-neutral" type="submit">
                  Close preview
                </button>
              </form>
            </div>
          </dialog>
        </section>
        <p v-if="!allowed" class="rounded-xl bg-base-200 p-5" role="status">
          Sign in as an administrator to open the review page. The Pinkwake
          sample is public.
        </p>
        <figure
          v-else
          class="overflow-hidden rounded-2xl border border-base-300 bg-base-200"
          data-testid="space-princess-admin-poster"
        >
          <img
            src="/space-princess-vr/concepts/stickerbomb-supernova.webp"
            alt="Pinkwake Estuary concept art, with coral arches and rainbow rails above dark water"
            width="760"
            height="760"
            class="max-h-[68vh] w-full bg-[#17152a] object-contain"
          />
          <figcaption class="space-y-2 p-5">
            <p class="badge badge-info">Concept art · not playable</p>
            <h2 class="text-2xl font-black">Pinkwake Estuary</h2>
            <p>
              This is a look at the world, not the cockpit. The VR design puts
              you in the captain's chair, facing a curved viewport with the crew
              and open bridge behind you.
            </p>
          </figcaption>
        </figure>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
const user = useUserStore()
const studies = useSpacePrincessStudyStore()
const route = useRoute()
const round = ref<1 | 2>(route.query.round === '1' ? 1 : 2)
const subject = ref(
  typeof route.query.subject === 'string'
    ? route.query.subject
    : 'pearl-seahorse-boss',
)
const authToken = computed(() => user.token || user.user?.token)
const allowed = computed(
  () => user.isLoggedIn && user.isAdmin && !!user.user?.id && !!authToken.value,
)
const previewDialog = ref<HTMLDialogElement | null>(null)
const preview = ref<{ title: string; url: string } | null>(null)

const cards = computed(() =>
  (studies.comparison?.cells ?? []).map((cell) => {
    const loaded = studies.media[cell.imageId]
    return {
      imageId: cell.imageId,
      checkpoint: cell.checkpoint,
      title: cell.style
        .split('-')
        .map((word) => word[0]?.toUpperCase() + word.slice(1))
        .join(' '),
      url: loaded?.status === 'ready' ? loaded.url : '',
      unavailable: loaded?.status === 'unavailable',
    }
  }),
)
const visibleCount = computed(() => cards.value.filter(({ url }) => url).length)
const unavailableCount = computed(
  () => cards.value.filter(({ unavailable }) => unavailable).length,
)

function reload() {
  previewDialog.value?.close()
  preview.value = null
  if (!allowed.value) {
    studies.clear()
    return
  }
  void studies.load(round.value, subject.value)
}

function selectSubject(event: Event) {
  subject.value = (event.target as HTMLSelectElement).value
}

async function openPreview(title: string, url: string) {
  if (!allowed.value) return
  preview.value = { title, url }
  await nextTick()
  if (allowed.value && preview.value?.url === url && !previewDialog.value?.open)
    previewDialog.value?.showModal()
}

let stop: (() => void) | undefined
onMounted(() => {
  stop = watch(
    [round, subject, allowed, authToken, () => user.user?.id],
    reload,
    {
      immediate: true,
      flush: 'sync',
    },
  )
})
onBeforeUnmount(() => {
  stop?.()
  studies.clear()
})
</script>
