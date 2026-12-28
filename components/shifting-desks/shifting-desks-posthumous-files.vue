<template>
  <section
    aria-label="Posthumous Files"
    class="space-y-3"
    data-testid="posthumous-files"
  >
    <template v-if="!opened">
      <div class="rounded-xl border-2 border-base-content/20 bg-base-200 p-4">
        <h3 class="font-mono text-lg font-black uppercase">Posthumous Files</h3>
        <p v-if="store.posthumousSource" class="mt-2 text-sm">
          Position Eliminated · {{ store.posthumousSource.jobTitle }} ·
          {{ filedDate }}
        </p>
        <p v-else class="mt-2 text-sm">
          File an ordinary Position Eliminated ending to open this dossier.
        </p>
        <button
          v-if="store.posthumousSource"
          type="button"
          class="btn btn-warning btn-sm mt-3"
          @click="open"
        >
          {{
            !file
              ? 'Open the Posthumous File'
              : file.progress.receipt
                ? 'Review the Posthumous File'
                : 'Resume the Posthumous File'
          }}
        </button>
      </div>
      <div
        v-if="file"
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2"
        aria-label="Posthumous outcomes"
      >
        <article
          v-for="entry in POSTHUMOUS_AFFAIRS.outcomes"
          :key="entry.id"
          class="overflow-hidden rounded-xl border-2 border-base-content/20 bg-base-200"
        >
          <shifting-desks-art
            v-if="earned(entry.id)"
            frame="aspect-[2/3]"
            :src="portrait(entry.id) ?? ''"
            :alt="entry.title"
            :show-brief="false"
            fallback-icon="kind-icon:folder"
          />
          <div
            v-else
            class="grid aspect-[2/3] place-items-center bg-base-300"
            aria-hidden="true"
          >
            <icon name="kind-icon:lock" class="size-8" />
          </div>
          <p class="p-2 font-mono text-xs font-black uppercase">
            {{ earned(entry.id) ? entry.title : 'Classified outcome' }}
          </p>
        </article>
      </div>
    </template>

    <template v-else-if="file && current">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="opened = false"
        >
          Back to Posthumous Files
        </button>
        <span v-if="scene" class="font-mono text-xs font-bold"
          >File {{ file.progress.trail.length + 1 }} /
          {{ POSTHUMOUS_AFFAIRS.scenes.length }}</span
        >
      </div>
      <div
        class="grid items-start gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
      >
        <shifting-desks-art
          class="mx-auto w-full max-w-48 rounded-xl md:max-w-none"
          frame="aspect-[2/3]"
          :src="portrait(current.id) ?? ''"
          :alt="current.title"
          :show-brief="false"
          fallback-icon="kind-icon:folder"
        />
        <div class="min-w-0 space-y-3">
          <h3
            ref="heading"
            tabindex="-1"
            class="font-mono text-lg font-black uppercase"
          >
            {{ current.title }}
          </h3>
          <dl
            class="flex flex-wrap gap-2 text-xs"
            aria-label="Posthumous ledger"
          >
            <div
              v-for="(value, meter) in file.progress.meters"
              :key="meter"
              class="rounded bg-base-200 px-2 py-1"
            >
              <dt class="capitalize">{{ meter }}</dt>
              <dd class="font-mono font-bold">{{ value }}</dd>
            </div>
          </dl>
          <p
            v-if="lastResult"
            aria-live="polite"
            class="rounded-lg border-l-4 border-warning bg-base-200 p-2 text-sm"
          >
            {{ lastResult }}
          </p>
          <p class="whitespace-pre-line text-sm">
            {{ scene?.body ?? outcome?.text }}
          </p>
          <p
            v-for="callback in callbacks"
            :key="callback"
            class="text-sm italic"
          >
            {{ callback }}
          </p>
          <ul
            v-if="file.progress.burdens.length"
            class="flex flex-wrap gap-1"
            aria-label="Burden record"
          >
            <li
              v-for="burden in file.progress.burdens"
              :key="burden"
              class="rounded bg-base-200 px-2 py-1 text-xs capitalize"
            >
              {{ burden.replaceAll('-', ' ') }}
            </li>
          </ul>
          <button
            v-if="outcome"
            type="button"
            class="btn btn-warning btn-sm"
            @click="restart"
          >
            Replay this dossier
          </button>
        </div>
      </div>
      <kr-choice-hand
        v-if="scene"
        :key="scene.id"
        :choices="hand"
        :deal-key="scene.id"
        :animate="false"
        testid-prefix="posthumous-choice"
        @play="choose"
      >
        <template #art>
          <shifting-desks-art
            frame="h-full w-full"
            :src="portrait(scene.id) ?? ''"
            alt=""
            :show-brief="false"
            fallback-icon="kind-icon:folder"
          />
        </template>
      </kr-choice-hand>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watchEffect } from 'vue'
import { useShiftingDesksStore } from '~/stores/shiftingDesksStore'
import { posthumousPortrait } from '~/utils/shiftingDesks/posthumousArt'
import {
  POSTHUMOUS_AFFAIRS,
  posthumousCallbacks,
  posthumousChoices,
} from '~/utils/shiftingDesks/posthumousAffairs'

const props = defineProps<{ active: boolean }>()
const store = useShiftingDesksStore()
const file = computed(() => store.posthumous)
const opened = ref(false)
const heading = ref<HTMLElement | null>(null)
const lastResult = ref('')
const scene = computed(() =>
  POSTHUMOUS_AFFAIRS.scenes.find(
    (item) => item.id === file.value?.progress.sceneId,
  ),
)
const outcome = computed(() =>
  POSTHUMOUS_AFFAIRS.outcomes.find(
    (item) => item.id === file.value?.progress.receipt?.outcomeId,
  ),
)
const current = computed(() => scene.value ?? outcome.value)
const choices = computed(() =>
  file.value ? posthumousChoices(file.value.progress) : [],
)
const callbacks = computed(() =>
  file.value ? posthumousCallbacks(file.value.progress) : [],
)
const hand = computed(() =>
  choices.value.map((choice) => ({
    id: choice.id,
    label: choice.label,
    hint: choice.lockedReason ?? choice.intent,
    details: choice.lockedReason ? [choice.lockedReason] : [choice.intent],
    disabled: !!choice.lockedReason,
  })),
)
const filedDate = computed(() => {
  const value = store.posthumousSource?.completedAt
  return value
    ? new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeZone: 'America/Los_Angeles',
      }).format(new Date(value))
    : ''
})
const portrait = posthumousPortrait
const earned = (id: string) =>
  file.value?.receipts.some((receipt) => receipt.outcomeId === id) ?? false

watchEffect(() => {
  if (!props.active) {
    opened.value = false
    lastResult.value = ''
    return
  }
})

function focusHeading() {
  void nextTick(() => heading.value?.focus())
}

function open() {
  if (!store.openPosthumous()) return
  lastResult.value = ''
  opened.value = true
  focusHeading()
}

function choose(choice: { id: string }) {
  const sceneId = scene.value?.id
  const response = choices.value.find((row) => row.id === choice.id)
  if (
    !sceneId ||
    !response ||
    !store.choosePosthumousOption(sceneId, choice.id)
  )
    return
  lastResult.value = response.result
  focusHeading()
}

function restart() {
  if (!store.restartPosthumous()) return
  lastResult.value = ''
  focusHeading()
}
</script>
