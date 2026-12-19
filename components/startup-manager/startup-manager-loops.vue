<template>
  <section class="sm-split min-h-0 flex-1" data-testid="startup-manager-loops">
    <nav
      class="kr-scroll flex min-h-0 flex-col gap-1 rounded-2xl border border-base-300 bg-base-100 p-2"
      aria-label="Games"
    >
      <button
        v-for="game in store.games"
        :key="game.key"
        type="button"
        class="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm"
        :class="
          game.key === store.selectedGameKey
            ? 'bg-primary text-primary-content'
            : 'hover:bg-base-200'
        "
        :data-testid="`startup-game-${game.key}`"
        @click="store.selectGame(game.key)"
      >
        <span class="truncate font-semibold">{{ game.title }}</span>
        <span class="flex shrink-0 gap-1">
          <span
            v-if="game.approved"
            class="badge badge-success badge-xs"
            :title="`${game.approved} in the pool`"
            >{{ game.approved }}</span
          >
          <span
            v-if="game.pending"
            class="badge badge-info badge-xs"
            :title="`${game.pending} to review`"
            >{{ game.pending }}</span
          >
          <span
            v-if="game.rendering"
            class="badge badge-warning badge-xs"
            :title="`${game.rendering} rendering`"
            >{{ game.rendering }}</span
          >
        </span>
      </button>
    </nav>

    <div class="kr-scroll flex min-h-0 flex-col gap-3">
      <div
        class="flex flex-wrap items-center gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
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
          class="btn btn-sm rounded-xl"
          :class="requestOpen ? 'btn-ghost' : 'btn-secondary'"
          @click="requestOpen = !requestOpen"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          Request a loop
        </button>
      </div>

      <form
        v-if="requestOpen"
        class="flex flex-col gap-2 rounded-2xl border border-secondary/40 bg-base-100 p-3"
        @submit.prevent="submitRequest"
      >
        <label class="text-sm font-semibold" for="startup-loop-request">
          What should the new loop show?
        </label>
        <textarea
          id="startup-loop-request"
          v-model="requestNote"
          class="textarea textarea-bordered min-h-20 rounded-xl"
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
            :disabled="!requestNote.trim() || store.saving"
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
        class="grid place-items-center rounded-2xl border border-dashed border-base-300 p-8 text-center"
      >
        <p class="kr-text-dim-sm max-w-md">
          No loops for this game yet. Sync from Conductor reads its loading loop
          ledgers, or request one above.
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'

const store = useStartupManagerStore()
const requestOpen = ref(false)
const requestNote = ref('')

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
    return 'No approved loops, so this game shows the default launch animation. Each load picks one approved loop at random.'
  }
  return `${game.approved} approved ${game.approved === 1 ? 'loop' : 'loops'}. Each load picks one at random.`
})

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

<style scoped>
.sm-split {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 12rem) minmax(0, 1fr);
}

@container (min-width: 760px) {
  .sm-split {
    grid-template-columns: 15rem minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
}
</style>
