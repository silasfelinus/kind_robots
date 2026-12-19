<template>
  <section
    class="sm-split min-h-0 flex-1"
    data-testid="startup-manager-messages"
  >
    <nav
      class="kr-scroll flex min-h-0 flex-col gap-1 rounded-2xl border border-base-300 bg-base-100 p-2"
      aria-label="Loading message decks"
    >
      <button
        v-for="deck in decks"
        :key="deck.key || 'default'"
        type="button"
        class="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm"
        :class="
          deck.key === store.selectedDeckKey
            ? 'bg-primary text-primary-content'
            : 'hover:bg-base-200'
        "
        @click="store.selectDeck(deck.key)"
      >
        <span class="truncate font-semibold">{{ deck.title }}</span>
        <span
          v-if="store.hasCustomDeck(deck.key)"
          class="badge badge-accent badge-xs shrink-0"
          >edited</span
        >
      </button>
    </nav>

    <div class="flex min-h-0 flex-col gap-2">
      <div
        class="flex flex-wrap items-center gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="min-w-0 flex-1">
          <h2 class="truncate text-base font-bold">{{ deckTitle }}</h2>
          <p class="kr-text-dim-sm">
            {{ enabledCount }} of {{ draft.length }} messages on.
            {{
              store.hasCustomDeck(store.selectedDeckKey)
                ? 'This deck has your edits.'
                : 'This is the written deck; saving makes it yours.'
            }}
          </p>
        </div>
        <button
          v-if="store.hasCustomDeck(store.selectedDeckKey)"
          type="button"
          class="btn btn-ghost btn-sm rounded-xl"
          :disabled="store.saving"
          @click="resetDeck"
        >
          <Icon name="kind-icon:undo" class="kr-icon-4" />
          Reset to written deck
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm rounded-xl"
          :disabled="!dirty || !enabledCount || store.saving"
          @click="saveDeck"
        >
          Save deck
        </button>
      </div>

      <ol class="kr-scroll flex min-h-0 flex-1 flex-col gap-1">
        <li
          v-for="(message, index) in draft"
          :key="index"
          class="flex items-center gap-1 rounded-xl border border-base-300 bg-base-100 p-1"
        >
          <input
            v-model="message.enabled"
            type="checkbox"
            class="toggle toggle-success toggle-sm shrink-0"
            :aria-label="`Use message ${index + 1}`"
          />
          <input
            v-model="message.text"
            type="text"
            class="input input-ghost input-sm min-w-0 flex-1"
            :class="{ 'opacity-50': !message.enabled }"
            maxlength="512"
            :aria-label="`Message ${index + 1}`"
          />
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-square"
            aria-label="Move up"
            :disabled="index === 0"
            @click="move(index, -1)"
          >
            <Icon name="kind-icon:chevron-up" class="kr-icon-3" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-square"
            aria-label="Move down"
            :disabled="index === draft.length - 1"
            @click="move(index, 1)"
          >
            <Icon name="kind-icon:chevron-down" class="kr-icon-3" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-square text-error"
            aria-label="Delete message"
            @click="draft.splice(index, 1)"
          >
            <Icon name="kind-icon:trash" class="kr-icon-3" />
          </button>
        </li>
      </ol>

      <form
        class="flex gap-2 rounded-2xl border border-base-300 bg-base-100 p-2"
        @submit.prevent="addMessage"
      >
        <input
          v-model="newMessage"
          type="text"
          class="input input-bordered input-sm min-w-0 flex-1 rounded-xl"
          maxlength="512"
          placeholder="Add a loading message..."
          aria-label="New loading message"
        />
        <button
          type="submit"
          class="btn btn-secondary btn-sm rounded-xl"
          :disabled="!newMessage.trim()"
        >
          <Icon name="kind-icon:plus" class="kr-icon-4" />
          Add
        </button>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useStartupManagerStore,
  type DeckDraftMessage,
} from '@/stores/startupManagerStore'
import { GAME_EXPERIENCES } from '@/utils/gameExperience/registry'
import { DEFAULT_DECK_KEY } from '@/utils/startupManager'

const store = useStartupManagerStore()
const draft = ref<DeckDraftMessage[]>([])
const baseline = ref('')
const newMessage = ref('')

const decks = [
  { key: DEFAULT_DECK_KEY, title: 'Site default' },
  ...GAME_EXPERIENCES.map((game) => ({ key: game.key, title: game.title })),
]

const deckTitle = computed(
  () =>
    decks.find((deck) => deck.key === store.selectedDeckKey)?.title ??
    'Loading messages',
)
const enabledCount = computed(
  () =>
    draft.value.filter((message) => message.enabled && message.text.trim())
      .length,
)
const dirty = computed(() => JSON.stringify(draft.value) !== baseline.value)

function loadDraft(): void {
  draft.value = store.deckDraft(store.selectedDeckKey)
  baseline.value = JSON.stringify(draft.value)
  newMessage.value = ''
}

watch(() => [store.selectedDeckKey, store.messages] as const, loadDraft, {
  immediate: true,
})

function move(index: number, direction: -1 | 1): void {
  const target = index + direction
  if (target < 0 || target >= draft.value.length) return
  const next = [...draft.value]
  const [item] = next.splice(index, 1)
  if (item) next.splice(target, 0, item)
  draft.value = next
}

function addMessage(): void {
  const text = newMessage.value.trim()
  if (!text) return
  draft.value = [...draft.value, { text, enabled: true }]
  newMessage.value = ''
}

async function saveDeck(): Promise<void> {
  await store.saveDeck(store.selectedDeckKey, draft.value)
}

async function resetDeck(): Promise<void> {
  await store.saveDeck(store.selectedDeckKey, null)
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
