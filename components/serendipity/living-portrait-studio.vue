<template>
  <section
    class="living-portrait-studio min-h-0 flex-1 gap-3"
    data-testid="living-portrait-studio"
  >
    <div class="flex min-h-0 flex-col gap-2">
      <div class="flex flex-wrap gap-1" role="group" aria-label="Who">
        <button
          v-for="entry in portrait.cast"
          :key="entry.who"
          type="button"
          class="btn min-h-11 flex-1"
          :class="portrait.who === entry.who ? 'btn-primary' : 'btn-outline'"
          :aria-pressed="portrait.who === entry.who"
          @click="portrait.choose(entry.who)"
        >
          {{ entry.name }}
        </button>
      </div>
      <div
        class="relative min-h-64 flex-1 overflow-hidden rounded-2xl border border-primary/30 bg-base-200"
      >
        <div v-if="portrait.alive" class="absolute inset-0 isolate">
          <living-portrait-player :key="portrait.who" />
        </div>
        <img
          v-else-if="poster"
          :src="poster"
          :alt="portrait.character.name"
          class="absolute inset-0 size-full object-contain"
        />
        <div
          v-else
          class="absolute inset-0 grid place-items-center p-4 text-center text-sm"
        >
          <span>
            {{
              portrait.loading
                ? 'Opening her portrait…'
                : 'Choose a picture of ' +
                  portrait.character.name +
                  ' to start her portrait.'
            }}
          </span>
        </div>
      </div>
      <div class="flex shrink-0 flex-wrap gap-2">
        <label class="btn btn-outline min-h-11 flex-1">
          {{ portrait.report?.look ? 'Change her look' : 'Choose her look' }}
          <input
            type="file"
            class="sr-only"
            accept="image/png,image/jpeg,image/webp"
            :disabled="!!portrait.busy"
            @change="pickLook"
          />
        </label>
        <button
          type="button"
          class="btn btn-primary min-h-11 flex-1"
          :disabled="!!portrait.busy || !portrait.report?.look"
          @click="portrait.begin()"
        >
          {{ startLabel }}
        </button>
      </div>
    </div>

    <div class="flex min-h-0 flex-col gap-2">
      <div class="flex gap-1" role="group" aria-label="View">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="btn btn-sm min-h-11 flex-1"
          :class="view === tab.key ? 'btn-secondary' : 'btn-ghost'"
          :aria-pressed="view === tab.key"
          @click="view = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <living-portrait-next v-if="view === 'next'" class="flex-1" />

      <div
        v-else-if="view === 'actions'"
        class="kr-scroll min-h-0 flex-1 overflow-y-auto"
      >
        <p class="pb-2 text-sm">{{ portrait.character.temperament }}</p>
        <ul class="grid grid-cols-2 gap-2 lg:grid-cols-3">
          <li
            v-for="action in portrait.actions"
            :key="action.key"
            class="flex flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
          >
            <div
              class="grid aspect-[4/5] place-items-center overflow-hidden bg-base-200"
            >
              <img
                v-if="pictureOf(action.pose)"
                :src="pictureOf(action.pose)"
                alt=""
                class="size-full object-cover object-top"
              />
              <Icon
                v-else
                :name="
                  action.group === 'mood'
                    ? 'kind-icon:smile'
                    : 'kind-icon:sparkles'
                "
                class="size-10 opacity-40"
              />
            </div>
            <div class="flex flex-1 flex-col gap-1 p-2">
              <p class="text-sm font-bold">{{ action.label }}</p>
              <p class="text-xs">{{ ACTION_STATE_LABELS[action.state] }}</p>
              <button
                v-if="action.state !== 'ready' && action.state !== 'review'"
                type="button"
                class="btn btn-outline btn-sm mt-auto min-h-11"
                :disabled="!!portrait.busy"
                @click="portrait.make(action.key)"
              >
                Make it
              </button>
            </div>
          </li>
        </ul>
      </div>

      <div v-else class="kr-scroll min-h-0 flex-1 overflow-y-auto">
        <p v-if="!portrait.reviews.length" class="p-3 text-sm">
          Nothing is waiting for your look.
        </p>
        <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <li
            v-for="slot in portrait.reviews"
            :key="slot.key"
            class="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-100 p-2"
          >
            <img
              v-if="slot.kind === 'still' && portrait.pictures[slot.key + '?']"
              :src="portrait.pictures[slot.key + '?']"
              alt="New drawing"
              class="aspect-[2/3] w-full rounded-xl object-cover"
            />
            <video
              v-else-if="portrait.pictures[slot.key + '?']"
              :src="portrait.pictures[slot.key + '?']"
              class="aspect-[2/3] w-full rounded-xl object-cover"
              muted
              loop
              autoplay
              playsinline
              controls
            />
            <div
              v-else
              class="grid aspect-[2/3] w-full place-items-center rounded-xl bg-base-200 text-sm"
            >
              Loading…
            </div>
            <p class="text-sm">{{ slot.motion }}</p>
            <div class="flex gap-2">
              <button
                type="button"
                class="btn btn-primary min-h-11 flex-1"
                :disabled="!!portrait.busy"
                @click="portrait.keep(slot.key)"
              >
                Keep it
              </button>
              <button
                type="button"
                class="btn btn-outline min-h-11 flex-1"
                :disabled="!!portrait.busy"
                @click="portrait.redo(slot.key)"
              >
                Try again
              </button>
            </div>
          </li>
        </ul>
      </div>
      <template v-if="view !== 'next'">
        <p v-if="portrait.message" class="text-sm" role="status">
          {{ portrait.message }}
        </p>
        <p v-if="portrait.error" class="text-sm text-error" role="alert">
          {{ portrait.error }}
        </p>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLivingPortraitStore } from '@/stores/livingPortraitStore'
import { ACTION_STATE_LABELS } from '@/utils/livingPortrait/status'

const portrait = useLivingPortraitStore()
const view = ref<'next' | 'actions' | 'review'>('next')
const tabs = computed(
  () =>
    [
      { key: 'next', label: 'Up next' },
      { key: 'actions', label: 'Actions' },
      {
        key: 'review',
        label: 'New art (' + portrait.reviews.length + ')',
      },
    ] as const,
)
const poster = computed(
  () =>
    portrait.pictures['still:front'] ||
    portrait.pictures['still:front?'] ||
    portrait.pictures.look ||
    '',
)
const startLabel = computed(() =>
  portrait.slots['still:front']?.state === 'ready'
    ? 'Make her breathe'
    : 'Draw her front pose',
)

function pictureOf(pose: string) {
  return (
    portrait.pictures['still:' + pose] ||
    portrait.pictures['still:' + pose + '?'] ||
    ''
  )
}

function pickLook(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') void portrait.setLook(reader.result)
  }
  reader.readAsDataURL(file)
}

watch(
  () => portrait.report,
  (report) => {
    if (!report) return
    if (report.look) void portrait.showPicture('look')
    for (const action of portrait.character.actions) {
      const key = 'still:' + action.pose
      if (report.slots[key]?.version) void portrait.showPicture(key)
    }
    for (const slot of portrait.reviews)
      void portrait.showPicture(slot.key, true)
  },
  { immediate: true },
)

onMounted(() => void portrait.choose(portrait.who))
onBeforeUnmount(() => portrait.clear())
</script>

<style scoped>
.living-portrait-studio {
  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
}
@media (min-width: 768px) {
  .living-portrait-studio {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    grid-template-rows: minmax(0, 1fr);
  }
}
</style>
