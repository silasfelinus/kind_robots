<template>
  <main
    class="kr-surface relative flex h-full min-h-0 flex-col overflow-hidden bg-base-200"
    data-theme="bog-witch"
    data-layout="console-fixed"
    data-testid="bog-witch-admin"
  >
    <header-page-bar console-theme="bog-witch" inline-landscape>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <span class="truncate">Bog Witch art</span>
        <NuxtLink
          to="/play/bog-witch"
          class="btn btn-xs ml-auto shrink-0"
          data-testid="bog-admin-play"
        >
          Play
        </NuxtLink>
      </div>
    </header-page-bar>

    <p
      v-if="!user.isAdmin"
      class="m-auto max-w-sm p-5 text-center text-sm"
      role="status"
    >
      The art room is for administrators. Log in with an administrator account
      to look around.
    </p>
    <template v-else>
      <nav
        class="flex shrink-0 gap-2 overflow-x-auto p-2 sm:p-3"
        aria-label="Art styles"
      >
        <button
          v-for="option in BOG_STYLES"
          :key="option.id"
          type="button"
          class="flex min-w-28 flex-1 flex-col items-center gap-2 rounded-2xl border-2 bg-base-100 p-1.5 text-center sm:flex-row sm:text-left"
          :class="
            option.id === style.id ? 'border-primary' : 'border-transparent'
          "
          :aria-pressed="option.id === style.id"
          @click="styleId = option.id"
        >
          <img
            :src="bogStyleFace(option)"
            alt=""
            class="hidden h-14 w-12 shrink-0 rounded-lg object-cover sm:block"
          />
          <span class="min-w-0">
            <b class="block text-sm leading-tight">{{ option.name }}</b>
            <span
              v-if="option.verdict === 'chosen'"
              class="block text-xs font-bold text-primary"
              >Chosen</span
            >
          </span>
        </button>
      </nav>

      <div
        ref="wall"
        class="kr-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4 sm:px-3"
      >
        <div class="mx-auto flex max-w-6xl flex-col gap-3">
          <p class="text-sm">{{ style.line }}</p>
          <section
            v-for="row in rows"
            :key="row.kind"
            class="grid gap-2 sm:gap-3"
            :class="row.grid"
            :aria-label="row.label"
          >
            <button
              v-for="sample in samplesOf(row.kind)"
              :key="`${style.id}-${sample.file}`"
              type="button"
              class="flex min-w-0 flex-col items-center gap-1 rounded-2xl bg-base-100 p-2 text-sm font-semibold"
              :aria-label="`Enlarge ${sample.name}`"
              @click="open = sample"
            >
              <img
                :src="bogSampleSource(style, sample)"
                :alt="sample.name"
                class="min-h-0 w-full object-contain"
                :class="row.image"
              />
              <span class="leading-tight">{{ sample.name }}</span>
            </button>
          </section>
        </div>
      </div>

      <BogWitchSheet
        v-if="open"
        paper
        :title="`${open.name}, ${style.name}`"
        wide
        @close="open = null"
      >
        <img
          :src="bogSampleSource(style, open)"
          :alt="open.name"
          class="mx-auto max-w-full"
        />
      </BogWitchSheet>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import type { BogSample } from '~/utils/bogWitch/styles'
import {
  BOG_STYLES,
  bogSampleSource,
  bogSamplesOf,
  bogStyleFace,
} from '~/utils/bogWitch/styles'

const ROWS: {
  kind: BogSample['kind']
  label: string
  grid: string
  image: string
}[] = [
  { kind: 'splash', label: 'Scenes', grid: 'grid-cols-1', image: '' },
  {
    kind: 'painting',
    label: 'Card paintings',
    grid: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
    image: '',
  },
  {
    kind: 'card',
    label: 'Cards',
    grid: 'grid-cols-2 sm:grid-cols-3',
    image: '',
  },
  {
    kind: 'icon',
    label: 'Ingredients and icons',
    grid: 'grid-cols-3 md:grid-cols-6',
    image: 'h-20 md:h-28',
  },
  {
    kind: 'witch',
    label: 'Witches',
    grid: 'grid-cols-2 sm:grid-cols-3',
    image: '',
  },
  {
    kind: 'lesson',
    label: 'Tutorial and signs',
    grid: 'grid-cols-1 sm:grid-cols-3',
    image: '',
  },
  { kind: 'frame', label: 'Frames and backs', grid: 'grid-cols-3', image: '' },
]

const user = useUserStore()
const styleId = ref(BOG_STYLES[0]!.id)
const style = computed(
  () => BOG_STYLES.find(({ id }) => id === styleId.value) ?? BOG_STYLES[0]!,
)
const open = ref<BogSample | null>(null)
const wall = ref<HTMLElement | null>(null)
const samplesOf = (kind: BogSample['kind']) =>
  bogSamplesOf(style.value).filter((sample) => sample.kind === kind)
const rows = computed(() => ROWS.filter(({ kind }) => samplesOf(kind).length))

watch(styleId, () => wall.value?.scrollTo({ top: 0 }))
useHead({ title: 'Bog Witch art' })
</script>
