<!-- /components/gallery/kr-add-to-game.vue -->
<template>
  <dialog
    ref="dialogRef"
    class="modal modal-bottom sm:modal-middle"
    aria-label="Add to a game"
    @cancel.prevent="close"
    @close="emit('close')"
  >
    <div
      class="kr-add-to-game modal-box flex max-h-[92dvh] w-full max-w-3xl flex-col gap-4 overflow-hidden rounded-2xl border border-primary/30 bg-base-200 p-0"
    >
      <header
        class="kr-add-to-game__marquee relative flex items-center gap-3 overflow-hidden px-4 py-3"
      >
        <span
          class="kr-add-to-game__portrait relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-primary bg-base-300 shadow-lg"
        >
          <img
            v-if="subjectArt"
            :src="subjectArt"
            :alt="subjectLabel"
            class="h-full w-full object-cover"
          />
          <span
            v-else
            class="flex h-full w-full items-center justify-center text-xl font-black text-primary"
          >
            {{ subjectInitial }}
          </span>
        </span>

        <div class="min-w-0 flex-1">
          <p
            class="text-[0.65rem] font-bold uppercase tracking-[0.25em] text-primary"
          >
            {{ stepKicker }}
          </p>
          <h2 class="truncate text-lg font-black leading-tight">
            {{ stepTitle }}
          </h2>
        </div>

        <button
          type="button"
          class="btn btn-circle btn-ghost btn-sm"
          aria-label="Close"
          @click="close"
        >
          <Icon name="kind-icon:x" class="kr-icon-4" />
        </button>
      </header>

      <section
        v-if="step === 'game'"
        class="flex min-h-0 flex-1 flex-col gap-3 px-4"
      >
        <label
          class="input input-sm input-bordered flex items-center gap-2 rounded-xl"
        >
          <Icon name="kind-icon:search" class="kr-icon-4 opacity-60" />
          <input
            v-model="search"
            type="search"
            class="grow"
            placeholder="Find a game"
            aria-label="Find a game"
          />
        </label>

        <div class="kr-scroll min-h-0 flex-1 overflow-y-auto pb-4">
          <div
            class="grid grid-cols-[repeat(auto-fill,minmax(7.25rem,1fr))] gap-3"
          >
            <button
              v-for="game in filteredGames"
              :key="game.key"
              type="button"
              class="kr-add-to-game__cart group relative aspect-[3/4] overflow-hidden rounded-xl border-2 border-base-content/15 bg-base-300 text-left shadow-md"
              :aria-label="`${game.title}, ${game.tagline}`"
              @click="pickGame(game.key)"
            >
              <img
                :src="game.image"
                :alt="''"
                loading="lazy"
                decoding="async"
                class="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
              <span
                class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"
              />
              <span
                v-if="linkedGames.has(game.key)"
                class="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-success px-1.5 py-0.5 text-[0.6rem] font-bold uppercase text-success-content shadow"
              >
                <Icon name="kind-icon:check" class="kr-icon-3" />
                In it
              </span>
              <span
                class="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-2"
              >
                <img
                  v-if="game.titleArt"
                  :src="game.titleArt"
                  :alt="game.title"
                  loading="lazy"
                  decoding="async"
                  class="kr-add-to-game__logo max-h-9 w-full object-contain object-left"
                />
                <span
                  v-else
                  class="kr-add-to-game__logo text-sm font-black leading-tight text-white"
                >
                  {{ game.shortTitle }}
                </span>
                <span class="text-[0.62rem] font-semibold text-white/80">
                  {{ game.tagline }}
                </span>
              </span>
            </button>
          </div>
          <p
            v-if="!filteredGames.length"
            class="py-8 text-center text-sm text-base-content/60"
          >
            No game matches "{{ search }}".
          </p>
        </div>
      </section>

      <section
        v-else-if="step === 'role' && chosenGame"
        class="kr-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4"
      >
        <div
          class="kr-add-to-game__versus flex items-center justify-center gap-3 rounded-2xl bg-base-300/70 p-3"
        >
          <span
            class="h-16 w-16 shrink-0 overflow-hidden rounded-full border-4 border-primary bg-base-100 shadow-lg"
          >
            <img
              v-if="subjectArt"
              :src="subjectArt"
              :alt="subjectLabel"
              class="h-full w-full object-cover"
            />
            <span
              v-else
              class="flex h-full w-full items-center justify-center text-2xl font-black text-primary"
            >
              {{ subjectInitial }}
            </span>
          </span>
          <span
            class="kr-add-to-game__spark flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-content shadow-lg"
          >
            <Icon name="kind-icon:sparkles" class="kr-icon-5" />
          </span>
          <span
            class="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-4 border-secondary bg-base-100 shadow-lg"
          >
            <img
              :src="chosenGame.image"
              :alt="chosenGame.title"
              class="h-full w-full object-cover"
            />
          </span>
        </div>

        <div>
          <h3
            class="mb-2 text-xs font-bold uppercase tracking-widest text-base-content/70"
          >
            Their role in {{ chosenGame.shortTitle }}
          </h3>
          <div
            class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-2"
            role="radiogroup"
            :aria-label="`Role in ${chosenGame.title}`"
          >
            <button
              v-for="role in chosenGame.roles"
              :key="role.key"
              type="button"
              role="radio"
              :aria-checked="role.key === chosenRole"
              class="kr-add-to-game__role relative flex min-h-14 items-center gap-2 rounded-xl border-2 px-3 py-2 text-left font-bold"
              :class="
                role.key === chosenRole
                  ? 'border-primary bg-primary text-primary-content shadow-lg'
                  : 'border-base-content/15 bg-base-100 hover:border-primary/60'
              "
              @click="chosenRole = role.key"
            >
              <Icon
                :name="
                  role.key === chosenRole
                    ? 'kind-icon:star'
                    : 'kind-icon:sparkles'
                "
                class="kr-icon-4 shrink-0"
              />
              <span class="leading-tight">{{ role.label }}</span>
              <span
                v-if="role.key === suggestedRole"
                class="absolute -top-2 right-2 rounded-full bg-accent px-1.5 py-0.5 text-[0.55rem] font-black uppercase tracking-wide text-accent-content shadow"
              >
                Suggested
              </span>
            </button>
          </div>
          <p
            v-if="alreadyInRole"
            class="mt-2 text-xs font-semibold text-success"
          >
            {{ subjectLabel }} already holds this role here.
          </p>
        </div>

        <label class="form-control">
          <span
            class="mb-1 text-xs font-bold uppercase tracking-widest text-base-content/70"
          >
            Note for the builder
          </span>
          <textarea
            v-model="note"
            maxlength="512"
            rows="2"
            class="textarea textarea-bordered rounded-xl text-sm"
            placeholder="Optional: a scene, a rival, a costume, anything they should know"
          />
        </label>

        <p v-if="errorMessage" class="text-sm font-semibold text-error">
          {{ errorMessage }}
        </p>
      </section>

      <section
        v-else-if="step === 'done' && result"
        class="flex min-h-0 flex-1 flex-col items-center gap-3 px-6 pb-4 text-center"
      >
        <span
          class="kr-add-to-game__seal flex h-20 w-20 items-center justify-center rounded-full shadow-xl"
          :class="
            result.outcome === 'queued'
              ? 'bg-primary text-primary-content'
              : 'bg-success text-success-content'
          "
        >
          <Icon :name="doneIcon" class="kr-icon-10" />
        </span>
        <h3 class="text-2xl font-black">{{ doneHeadline }}</h3>
        <p class="max-w-md text-sm text-base-content/75">{{ doneDetail }}</p>
      </section>

      <footer
        class="flex items-center justify-between gap-2 border-t border-base-content/10 bg-base-300/60 px-4 py-3"
      >
        <button
          v-if="step === 'role'"
          type="button"
          class="btn btn-ghost btn-sm rounded-xl"
          @click="step = 'game'"
        >
          <Icon name="kind-icon:arrow-left" class="kr-icon-4" />
          Games
        </button>
        <button
          v-else-if="step === 'done'"
          type="button"
          class="btn btn-ghost btn-sm rounded-xl"
          @click="reset"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          Another game
        </button>
        <span v-else class="text-xs text-base-content/60">
          {{ GAME_REGISTRY.length }} games in Play
        </span>

        <button
          v-if="step === 'role'"
          type="button"
          class="btn btn-primary btn-sm rounded-xl"
          :disabled="saving || !chosenRole"
          @click="submit"
        >
          <span v-if="saving" class="loading loading-spinner loading-xs" />
          <Icon v-else name="kind-icon:send" class="kr-icon-4" />
          {{ alreadyInRole ? 'Check it' : 'Queue it' }}
        </button>
        <button
          v-else-if="step === 'done'"
          type="button"
          class="btn btn-primary btn-sm rounded-xl"
          @click="close"
        >
          Done
        </button>
      </footer>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button type="submit" aria-label="Close">close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  useGameAppearanceStore,
  type AddToGameResult,
} from '@/stores/gameAppearanceStore'
import {
  GAME_REGISTRY,
  defaultGameRole,
  findGame,
  gameRoleLabel,
  type GameAppearanceEntityType,
} from '@/utils/gameRegistry'

const props = defineProps<{
  entityType: GameAppearanceEntityType
  entityId: number
  subjectName?: string | null
  subjectArt?: string | null
}>()

const emit = defineEmits<{ close: [] }>()

const store = useGameAppearanceStore()
const dialogRef = ref<HTMLDialogElement | null>(null)
const step = ref<'game' | 'role' | 'done'>('game')
const search = ref('')
const chosenGameKey = ref<string | null>(null)
const chosenRole = ref('')
const note = ref('')
const saving = ref(false)
const errorMessage = ref('')
const result = ref<AddToGameResult | null>(null)

const subjectLabel = computed(
  () => props.subjectName?.trim() || 'This resource',
)
const subjectInitial = computed(() =>
  subjectLabel.value.charAt(0).toUpperCase(),
)

const appearances = computed(() =>
  store.appearancesFor(props.entityType, props.entityId),
)
const linkedGames = computed(
  () => new Set(appearances.value.map((record) => record.gameKey)),
)

const filteredGames = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return GAME_REGISTRY
  return GAME_REGISTRY.filter((game) =>
    [game.title, game.shortTitle, game.tagline]
      .join(' ')
      .toLowerCase()
      .includes(query),
  )
})

const chosenGame = computed(() => findGame(chosenGameKey.value))
const suggestedRole = computed(() =>
  chosenGame.value
    ? defaultGameRole(chosenGame.value.key, props.entityType)
    : '',
)
const alreadyInRole = computed(() =>
  appearances.value.some(
    (record) =>
      record.gameKey === chosenGameKey.value &&
      record.role === chosenRole.value &&
      record.status !== 'PLANNED',
  ),
)

const stepKicker = computed(() => {
  if (step.value === 'game') return 'Add to a game'
  if (step.value === 'role') return chosenGame.value?.title ?? 'Pick a role'
  return 'Request sent'
})

const stepTitle = computed(() => {
  if (step.value === 'game') return `Where should ${subjectLabel.value} go?`
  if (step.value === 'role') return `Cast ${subjectLabel.value}`
  return subjectLabel.value
})

const doneIcon = computed(() =>
  result.value?.outcome === 'queued' ? 'kind-icon:scroll' : 'kind-icon:check',
)

const doneHeadline = computed(() => {
  switch (result.value?.outcome) {
    case 'queued':
      return 'Quest posted!'
    case 'already-queued':
      return 'Already on the board'
    default:
      return 'Already in the game'
  }
})

const doneDetail = computed(() => {
  const outcome = result.value
  const game = findGame(outcome?.appearance.gameKey)
  if (!outcome || !game) return ''
  const role = gameRoleLabel(game.key, outcome.appearance.role)
  if (outcome.outcome === 'queued') {
    return `${subjectLabel.value} is planned for ${game.title} as ${role}. Todo #${outcome.todo?.id} is waiting for a builder to wire them in.`
  }
  if (outcome.outcome === 'already-queued') {
    return `Todo #${outcome.todo?.id} already asks for ${subjectLabel.value} in ${game.title} as ${role}.`
  }
  return `${subjectLabel.value} already plays ${role} in ${game.title}.`
})

function pickGame(gameKey: string): void {
  chosenGameKey.value = gameKey
  chosenRole.value = defaultGameRole(gameKey, props.entityType)
  errorMessage.value = ''
  step.value = 'role'
}

async function submit(): Promise<void> {
  if (!chosenGame.value || !chosenRole.value || saving.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    const response = await store.addToGame({
      entityType: props.entityType,
      entityId: props.entityId,
      gameKey: chosenGame.value.key,
      role: chosenRole.value,
      note: note.value.trim() || undefined,
    })
    if (!response.success || !response.data) {
      errorMessage.value = response.message
      return
    }
    result.value = response.data
    step.value = 'done'
  } finally {
    saving.value = false
  }
}

function reset(): void {
  step.value = 'game'
  search.value = ''
  chosenGameKey.value = null
  chosenRole.value = ''
  note.value = ''
  errorMessage.value = ''
  result.value = null
}

function close(): void {
  dialogRef.value?.close()
}

watch(
  () => [props.entityType, props.entityId],
  () => reset(),
)

onMounted(() => {
  dialogRef.value?.showModal()
})
</script>

<style scoped>
.kr-add-to-game__marquee {
  background:
    radial-gradient(
      circle at 12% 50%,
      color-mix(in oklab, var(--color-primary) 35%, transparent),
      transparent 60%
    ),
    linear-gradient(
      90deg,
      color-mix(in oklab, var(--color-secondary) 25%, transparent),
      transparent
    );
}

.kr-add-to-game__cart {
  transition:
    transform 180ms ease,
    box-shadow 180ms ease,
    border-color 180ms ease;
}

.kr-add-to-game__cart:hover,
.kr-add-to-game__cart:focus-visible {
  transform: translateY(-4px) rotate(-1deg);
  border-color: var(--color-primary);
  box-shadow: 0 12px 24px -8px rgb(0 0 0 / 0.45);
}

.kr-add-to-game__logo {
  filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.85));
}

.kr-add-to-game__role {
  transition:
    transform 150ms ease,
    background-color 150ms ease;
}

.kr-add-to-game__role:active {
  transform: scale(0.96);
}

.kr-add-to-game__spark {
  animation: kr-add-to-game-pulse 1.6s ease-in-out infinite;
}

.kr-add-to-game__seal {
  animation: kr-add-to-game-pop 420ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
}

@keyframes kr-add-to-game-pulse {
  50% {
    transform: scale(1.15) rotate(12deg);
  }
}

@keyframes kr-add-to-game-pop {
  from {
    transform: scale(0.2) rotate(-30deg);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .kr-add-to-game__cart,
  .kr-add-to-game__cart img,
  .kr-add-to-game__role,
  .kr-add-to-game__spark,
  .kr-add-to-game__seal {
    transition: none;
    animation: none;
  }

  .kr-add-to-game__cart:hover,
  .kr-add-to-game__cart:focus-visible {
    transform: none;
  }
}
</style>
