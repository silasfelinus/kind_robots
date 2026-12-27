<template>
  <section
    class="flex min-h-0 min-w-0 flex-1 flex-col gap-3"
    data-testid="startup-manager-loops"
  >
    <startup-game-gallery
      :games="store.games"
      :selected-key="store.selectedGameKey"
      label="Games"
      test-id-prefix="startup-game"
      @select="selectGame"
    >
      <template #badges="{ gameKey }">
        <span
          v-for="badge in gameBadges.get(gameKey)"
          :key="badge.label"
          class="badge badge-xs"
          :class="badge.color"
          :aria-label="`${badge.count} ${badge.label}`"
          :title="`${badge.count} ${badge.label}`"
        >
          {{ badge.count }}
        </span>
      </template>
    </startup-game-gallery>

    <div ref="details" class="kr-scroll flex min-h-0 flex-1 flex-col gap-3">
      <div
        class="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="min-w-0 flex-1">
          <h2 class="truncate text-base font-bold">
            {{ store.selectedGame?.title ?? 'Pick a game' }}
          </h2>
          <p class="kr-text-dim-sm">
            {{ poolSummary }}
          </p>
        </div>
        <button
          type="button"
          class="btn btn-secondary btn-sm rounded-xl"
          :disabled="!store.selectedGameKey || store.pitching"
          data-testid="startup-loop-pitch"
          @click="store.pitchLoops(store.selectedGameKey)"
        >
          <span v-if="store.pitching" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:sparkles" class="kr-icon-4" />
          {{ store.pitches.length ? 'Pitch 3 more' : 'Pitch me loops' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm rounded-xl"
          @click="requestOpen = !requestOpen"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          Request a loop
        </button>
      </div>

      <p v-if="store.pitching" class="kr-text-dim-sm px-1" role="status">
        Reading the game's notes and pitching three loops...
      </p>
      <div
        v-if="store.pitches.length"
        class="grid shrink-0 grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-3"
        data-testid="startup-loop-pitches"
      >
        <article
          v-for="pitch in store.pitches"
          :key="pitch.title"
          class="flex flex-col gap-2 rounded-2xl border border-secondary/40 bg-base-100 p-3 text-sm"
        >
          <h3 class="font-bold">{{ pitch.title }}</h3>
          <p><span class="font-semibold">A:</span> {{ pitch.frameA }}</p>
          <p><span class="font-semibold">B:</span> {{ pitch.frameB }}</p>
          <p v-if="pitch.motion" class="kr-text-dim-sm">{{ pitch.motion }}</p>
          <button
            type="button"
            class="btn btn-primary btn-sm mt-auto self-end rounded-xl"
            :disabled="store.saving"
            @click="requestPitch(pitch)"
          >
            <Icon name="kind-icon:check" class="kr-icon-4" />
            Make this one
          </button>
        </article>
      </div>

      <form
        v-if="requestOpen"
        class="flex flex-col gap-2 rounded-2xl border border-secondary/40 bg-base-100 p-3"
        @submit.prevent="submitRequest"
      >
        <label class="text-sm font-semibold" for="startup-loop-request">
          What should the new loop show? Leave it blank to let the agents pick.
        </label>
        <textarea
          id="startup-loop-request"
          v-model="requestNote"
          class="textarea textarea-bordered min-h-20 rounded-xl text-base"
          maxlength="2000"
          placeholder="A scene, a mood, what changes from frame A to frame B"
        />
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm rounded-xl"
            @click="requestOpen = false"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="btn btn-primary btn-sm rounded-xl"
            :disabled="store.saving"
          >
            <Icon name="kind-icon:send" class="kr-icon-4" />
            Send request
          </button>
        </div>
      </form>

      <ul
        v-if="store.selectedRequests.length"
        class="flex flex-col gap-1 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <li
          v-for="request in store.selectedRequests"
          :key="request.id"
          class="flex items-start gap-2 text-sm"
        >
          <span
            class="badge badge-sm shrink-0"
            :class="
              request.status === 'OPEN' ? 'badge-secondary' : 'badge-ghost'
            "
            >{{ request.status.toLowerCase() }}</span
          >
          <span class="min-w-0 flex-1 whitespace-pre-line">{{
            request.note
          }}</span>
          <button
            v-if="request.status === 'OPEN'"
            type="button"
            class="btn btn-ghost btn-xs rounded-xl"
            @click="store.updateRequest(request.id, 'DONE')"
          >
            Mark done
          </button>
        </li>
      </ul>

      <div
        v-if="store.selectedLoops.length"
        class="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3"
      >
        <startup-loop-card
          v-for="loop in store.selectedLoops"
          :key="loop.id"
          :loop="loop"
        />
      </div>
      <div
        v-else
        class="grid place-items-center rounded-2xl border border-dashed border-base-300 bg-base-100 p-6 text-center"
      >
        <p class="kr-text-dim-sm max-w-md">
          No loops yet. Tap Pitch me loops for three ideas from this game.
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'
import { loopPitchNote, type StartupLoopPitch } from '@/utils/startupManager'

const store = useStartupManagerStore()
const requestOpen = ref(false)
const requestNote = ref('')
const details = ref<HTMLElement | null>(null)

const gameBadges = computed(
  () =>
    new Map(
      store.games.map((game) => [
        game.key,
        [
          {
            count: game.approved,
            label: 'in the pool',
            color: 'badge-success',
          },
          { count: game.pending, label: 'to review', color: 'badge-info' },
          { count: game.rendering, label: 'rendering', color: 'badge-warning' },
        ].filter((badge) => badge.count > 0),
      ]),
    ),
)

function selectGame(key: string): void {
  store.selectGame(key)
  if (details.value) details.value.scrollTop = 0
}

watch(
  () => store.selectedGameKey,
  () => {
    requestOpen.value = false
    requestNote.value = ''
  },
)

const poolSummary = computed(() => {
  const game = store.selectedGame
  if (!game) return ''
  if (!game.approved) {
    return 'Using the default launch animation.'
  }
  return `${game.approved} approved ${game.approved === 1 ? 'loop' : 'loops'} · one plays at random`
})

async function requestPitch(pitch: StartupLoopPitch): Promise<void> {
  if (!store.selectedGameKey) return
  const saved = await store.requestLoop(
    store.selectedGameKey,
    loopPitchNote(pitch),
  )
  if (saved) {
    store.pitches = store.pitches.filter((entry) => entry !== pitch)
  }
}

async function submitRequest(): Promise<void> {
  if (!store.selectedGameKey) return
  const saved = await store.requestLoop(
    store.selectedGameKey,
    requestNote.value,
  )
  if (saved) {
    requestOpen.value = false
    requestNote.value = ''
  }
}
</script>
