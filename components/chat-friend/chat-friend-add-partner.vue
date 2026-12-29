<template>
  <section
    class="flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden rounded-2xl border border-primary/30 bg-base-200/60 p-3"
    aria-label="Add a chat partner"
    data-testid="chat-friend-add-partner"
  >
    <div v-if="!embedded" class="flex shrink-0 items-center gap-2">
      <p class="min-w-0 flex-1 truncate font-bold">
        Add someone to text with {{ companionName }}
      </p>
      <button
        type="button"
        class="btn btn-ghost btn-sm btn-square"
        aria-label="Close"
        @click="emit('close')"
      >
        <icon name="kind-icon:close" class="size-4" />
      </button>
    </div>

    <div v-if="namedScope" class="grid shrink-0 gap-1">
      <label class="grid gap-1 text-sm font-semibold">
        Conversation name (optional)
        <input
          v-model="namedTitle"
          class="input input-bordered min-h-11 w-full"
          :maxlength="CHAT_THREAD_TITLE_LIMIT"
          placeholder="e.g. Song ideas"
        />
      </label>
      <p class="text-sm">
        {{ namedScope.projectName || 'Independent conversation' }} · Choose a
        partner
      </p>
    </div>
    <div
      class="flex w-full shrink-0 flex-wrap gap-1"
      role="tablist"
      aria-label="Partner kind"
    >
      <button
        v-for="tab in visibleTabs"
        :key="tab.key"
        type="button"
        role="tab"
        class="btn min-h-11 flex-1"
        :class="pane === tab.key ? 'btn-primary' : 'btn-ghost'"
        :aria-selected="pane === tab.key"
        :data-testid="`chat-friend-add-${tab.key}`"
        @click="choose(tab.key)"
      >
        {{ tab.label }}
      </button>
    </div>

    <template v-if="pane !== 'fresh'">
      <label
        class="input input-bordered flex min-h-11 shrink-0 items-center gap-2"
      >
        <icon name="kind-icon:search" class="size-4 opacity-60" />
        <input
          v-model="search"
          type="search"
          class="min-w-0 grow"
          :placeholder="'Find ' + activeTab.single"
          :aria-label="'Find ' + activeTab.single"
          @input="onSearch"
        />
      </label>
      <div class="kr-scroll min-h-0 flex-1 overflow-y-auto">
        <p v-if="loading" class="p-3 text-sm" role="status">
          Loading partners…
        </p>
        <p
          v-else-if="!cards.length && !shownCompanions.length"
          class="p-3 text-sm text-base-content/60"
        >
          Nobody matches yet.
        </p>
        <div
          class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,7rem),1fr))] gap-2"
        >
          <button
            v-for="companion in shownCompanions"
            :key="companion.mode"
            type="button"
            class="flex flex-col items-center gap-1 self-start rounded-2xl p-1 hover:bg-base-300 disabled:opacity-50"
            :data-testid="`chat-friend-add-companion-${companion.mode}`"
            :disabled="companion.disabled"
            @click="emit('companion', companion.mode)"
          >
            <span class="block aspect-square w-full">
              <chat-friend-avatar
                :src="companion.imagePath"
                :name="companion.name"
                size="lg"
              />
            </span>
            <span class="w-full truncate text-center text-xs font-bold">
              {{ companion.name }}
            </span>
          </button>
          <button
            v-for="card in cards"
            :key="card.key"
            type="button"
            class="flex flex-col items-center gap-1 self-start rounded-2xl p-1 hover:bg-base-300"
            :data-testid="`chat-friend-add-card-${card.key}`"
            :disabled="!!namedScope && creatingNamed"
            @click="pick(card)"
          >
            <span class="block aspect-square w-full">
              <chat-friend-avatar
                :src="card.imagePath"
                :name="card.name"
                :companion="card.companion"
                size="lg"
              />
            </span>
            <span class="w-full truncate text-center text-xs font-bold">
              {{ card.name }}
            </span>
            <span
              v-if="card.label"
              class="w-full truncate text-center text-[0.65rem] text-base-content/60"
            >
              {{ card.label }}
            </span>
          </button>
        </div>
      </div>
      <nav
        v-if="pane !== 'presets' && (chat.browsePage > 1 || chat.browseHasNext)"
        class="flex shrink-0 items-center justify-between gap-2"
        aria-label="Partner pages"
      >
        <button
          type="button"
          class="btn min-h-11"
          :disabled="chat.browsing || chat.browsePage <= 1"
          @click="load(chat.browsePage - 1)"
        >
          Previous
        </button>
        <span class="text-sm" role="status">Page {{ chat.browsePage }}</span>
        <button
          type="button"
          class="btn min-h-11"
          :disabled="chat.browsing || !chat.browseHasNext"
          @click="load(chat.browsePage + 1)"
        >
          Next
        </button>
      </nav>
    </template>

    <form
      v-else
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
      data-testid="chat-friend-fresh-form"
      @submit.prevent="saveFresh"
    >
      <label class="flex flex-col gap-1 text-xs font-bold">
        Name
        <input
          v-model="fresh.name"
          class="input input-sm input-bordered"
          :maxlength="FRESH_NAME_MAX"
          required
        />
      </label>
      <label class="flex flex-col gap-1 text-xs font-bold">
        Who they are
        <textarea
          v-model="fresh.about"
          class="textarea textarea-bordered textarea-sm"
          rows="2"
          :maxlength="FRESH_ABOUT_MAX"
          placeholder="A retired lighthouse keeper who collects sea glass"
          required
        />
      </label>
      <label class="flex flex-col gap-1 text-xs font-bold">
        Personality
        <input
          v-model="fresh.personality"
          class="input input-sm input-bordered"
          :maxlength="FRESH_PERSONALITY_MAX"
          placeholder="Dry humor, patient, nosy about your day"
        />
      </label>
      <label class="flex flex-col gap-1 text-xs font-bold">
        How they text
        <input
          v-model="fresh.talk"
          class="input input-sm input-bordered"
          :maxlength="FRESH_TALK_MAX"
          placeholder="Short texts, lowercase, lots of questions"
        />
      </label>
      <label class="flex flex-col gap-1 text-xs font-bold">
        How they look
        <textarea
          v-model="fresh.look"
          class="textarea textarea-bordered textarea-sm"
          rows="2"
          :maxlength="FRESH_LOOK_MAX"
          placeholder="Weathered older woman, silver braid, yellow raincoat"
        />
      </label>
      <label class="flex items-center gap-2 text-xs">
        <input
          v-model="drawAvatar"
          type="checkbox"
          class="checkbox checkbox-sm"
          :disabled="!fresh.look.trim()"
        />
        Send an art request to draw their avatar
      </label>
      <label v-if="mode === 'mature'" class="flex items-center gap-2 text-xs">
        <input
          v-model="fresh.mature"
          type="checkbox"
          class="checkbox checkbox-sm"
        />
        Mature partner, shown only with Sabrina
      </label>
      <button
        type="submit"
        class="btn btn-primary btn-sm self-start"
        :disabled="
          chat.savingFresh || !fresh.name.trim() || !fresh.about.trim()
        "
      >
        <span v-if="chat.savingFresh" class="kr-spinner-xs" />
        Save and start texting
      </button>
    </form>

    <p v-if="chat.error" class="kr-text-error-xs shrink-0" role="alert">
      {{ chat.error }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import {
  FRESH_ABOUT_MAX,
  FRESH_LOOK_MAX,
  FRESH_NAME_MAX,
  FRESH_PERSONALITY_MAX,
  FRESH_TALK_MAX,
  filterChatPresets,
  type ChatCompanionCard,
  type ChatCompanionMode,
  type ChatPartnerSource,
} from '@/utils/chatFriendPartners'

import {
  CHAT_THREAD_TITLE_LIMIT,
  parseChatThreadTitle,
} from '@/utils/chatThreadProject'

const props = defineProps<{
  mode: ChatCompanionMode
  companionName: string
  embedded?: boolean
  includePresets?: boolean
  inspectPartner?: boolean
  showSisters?: boolean
  companions?: ChatCompanionCard[]
  namedScope?: { projectSlug: string | null; projectName: string | null } | null
}>()

const emit = defineEmits<{
  close: []
  opened: []
  companion: [mode: ChatCompanionMode]
  partner: [card: ChatPartnerCard]
}>()

type Pane = ChatPartnerSource | 'fresh' | 'presets'

const tabs: { key: Pane; label: string; single: string }[] = [
  { key: 'companion', label: 'The sisters', single: 'a sister' },
  { key: 'presets', label: 'Presets', single: 'a preset' },
  { key: 'character', label: 'Characters', single: 'a Character' },
  { key: 'bot', label: 'Bots', single: 'a bot' },
  { key: 'rainbow', label: 'Rainbow', single: 'a writer, artist or director' },
  { key: 'narrator', label: 'Narrators', single: 'a narrator' },
  { key: 'fresh', label: 'Design one', single: '' },
]

const chat = useChatFriendStore()
const namedTitle = ref('')
const creatingNamed = ref(false)
const visibleTabs = computed(() =>
  tabs.filter(
    (tab) =>
      (tab.key !== 'companion' || props.showSisters) &&
      (tab.key !== 'presets' || props.includePresets) &&
      (tab.key !== 'fresh' || !props.namedScope),
  ),
)
let namedAttempt: { selection: string; requestId: string } | null = null
let mounted = true
const pane = ref<Pane>(
  props.showSisters
    ? 'companion'
    : props.includePresets
      ? 'presets'
      : 'character',
)
const search = ref('')
const drawAvatar = ref(true)
const fresh = reactive({
  name: '',
  about: '',
  personality: '',
  talk: '',
  look: '',
  mature: props.mode === 'mature',
})
let searchTimer: ReturnType<typeof setTimeout> | null = null

onBeforeUnmount(() => {
  mounted = false
  if (searchTimer) clearTimeout(searchTimer)
  chat.resetBrowse()
})

const activeTab = computed(
  () => tabs.find((tab) => tab.key === pane.value) ?? tabs[0]!,
)

const cards = computed(() =>
  pane.value === 'presets'
    ? filterChatPresets(chat.presets, search.value, props.mode)
    : chat.browseResults,
)
const shownCompanions = computed(() => {
  if (
    props.showSisters ||
    props.namedScope ||
    pane.value === 'bot' ||
    pane.value === 'rainbow' ||
    chat.browsePage > 1
  )
    return []
  const query = search.value.trim().toLowerCase()
  return (props.companions ?? []).filter((companion) =>
    companion.name.toLowerCase().includes(query),
  )
})
const loading = computed(() =>
  pane.value === 'presets' ? chat.loadingPartners : chat.browsing,
)

function load(page = 1) {
  if (pane.value === 'fresh') return
  if (pane.value === 'presets') {
    if (!chat.presets.length && !chat.loadingPartners)
      void chat.fetchPartners('')
    return
  }
  void chat.browsePartners(pane.value, search.value, props.mode, page)
}

function choose(next: Pane) {
  if (searchTimer) clearTimeout(searchTimer)
  chat.resetBrowse()
  pane.value = next
  search.value = ''
  chat.error = ''
  load()
}

function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  chat.resetBrowse()
  searchTimer = setTimeout(() => load(), 300)
}

async function pick(card: ChatPartnerCard) {
  if (props.namedScope) {
    if (creatingNamed.value) return
    const title = namedTitle.value.trim()
      ? parseChatThreadTitle(namedTitle.value)
      : null
    if (namedTitle.value.trim() && !title) {
      chat.error = 'Enter a valid conversation name or leave it blank.'
      return
    }
    const projectSlug = props.namedScope.projectSlug
    const selection = JSON.stringify([card.key, title, projectSlug])
    if (namedAttempt?.selection !== selection) {
      namedAttempt = {
        selection,
        requestId: Array.from(
          crypto.getRandomValues(new Uint8Array(12)),
          (byte) => byte.toString(16).padStart(2, '0'),
        ).join(''),
      }
    }
    creatingNamed.value = true
    try {
      const id = await chat.createNamedThread(card, {
        title,
        projectSlug,
        requestId: namedAttempt.requestId,
      })
      if (!id || !mounted) return
      await chat.openThread(id)
      if (mounted && chat.active?.thread.id === id && !chat.error)
        emit('opened')
    } finally {
      creatingNamed.value = false
    }
    return
  }
  if (props.inspectPartner) {
    emit('partner', card)
    return
  }
  await chat.openPartner(card)
  if (chat.active && !chat.error) emit('opened')
}

async function saveFresh() {
  const saved = await chat.createFreshPartner(
    {
      name: fresh.name,
      about: fresh.about,
      personality: fresh.personality,
      talk: fresh.talk,
      look: fresh.look,
      mature: props.mode === 'mature' && fresh.mature,
    },
    drawAvatar.value && !!fresh.look.trim(),
  )
  if (saved && chat.active) emit('opened')
}

watch(
  () => props.mode,
  (mode) => {
    fresh.mature = mode === 'mature'
    chat.resetBrowse()
    load()
  },
)

onMounted(load)
</script>
