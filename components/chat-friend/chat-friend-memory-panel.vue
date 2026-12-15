<template>
  <section
    class="kr-scroll flex min-h-0 flex-col gap-3 px-1 py-2"
    aria-label="Memories"
    data-testid="chat-friend-memory-panel"
  >
    <div class="rounded-2xl bg-base-300/60 p-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-black">{{ memory.closeness }}</p>
        <span
          v-if="memory.bond?.digesting"
          class="flex items-center gap-1 text-xs text-base-content/60"
        >
          <span class="loading loading-dots loading-xs" />
          Thinking over your last chat
        </span>
      </div>
      <progress
        class="progress progress-secondary mt-2 w-full"
        :value="memory.bond?.affinity ?? 0"
        max="100"
        :aria-label="'Closeness with ' + partnerName"
      />
      <p class="mt-1 text-xs text-base-content/60">
        {{ statsLine }}
      </p>
    </div>

    <label class="flex items-center justify-between gap-3 px-1 text-sm">
      <span>{{ partnerName }} can text you first</span>
      <input
        type="checkbox"
        class="toggle toggle-sm toggle-success"
        :checked="!(memory.bond?.muteFirstTexts ?? false)"
        data-testid="chat-friend-first-texts"
        @change="toggleFirstTexts"
      />
    </label>

    <form class="flex flex-col gap-1 px-1" @submit.prevent="saveNickname">
      <label class="text-xs font-semibold" for="chat-friend-nickname">
        What {{ partnerName }} calls you
      </label>
      <div class="flex gap-2">
        <input
          id="chat-friend-nickname"
          v-model="nicknameDraft"
          class="input input-bordered input-sm flex-1"
          maxlength="40"
          :placeholder="'Your name'"
        />
        <button
          type="submit"
          class="btn btn-sm btn-outline"
          :disabled="
            memory.saving || nicknameDraft === (memory.bond?.nickname ?? '')
          "
        >
          Save
        </button>
      </div>
    </form>

    <form class="flex flex-col gap-1 px-1" @submit.prevent="saveSummary">
      <label class="text-xs font-semibold" for="chat-friend-summary">
        {{ partnerName }}'s summary of your chats
      </label>
      <textarea
        id="chat-friend-summary"
        v-model="summaryDraft"
        class="textarea textarea-bordered textarea-sm"
        rows="3"
        maxlength="700"
        placeholder="Nothing yet. It fills in after a chat goes quiet."
      />
      <div class="flex justify-end">
        <button
          type="submit"
          class="btn btn-xs btn-outline"
          :disabled="
            memory.saving || summaryDraft === (memory.bond?.summary ?? '')
          "
        >
          Save summary
        </button>
      </div>
    </form>

    <form
      class="flex flex-col gap-2 rounded-2xl border border-base-content/10 p-2"
      data-testid="chat-friend-memory-add"
      @submit.prevent="addMemory"
    >
      <div class="flex gap-2">
        <select
          v-model="newKind"
          class="select select-bordered select-sm w-36"
          aria-label="Kind of memory"
        >
          <option v-for="kind in CHAT_MEMORY_KINDS" :key="kind" :value="kind">
            {{ kindLabel(kind) }}
          </option>
        </select>
        <input
          v-model="newContent"
          class="input input-bordered input-sm min-w-0 flex-1"
          maxlength="240"
          :placeholder="'Something ' + partnerName + ' should remember'"
          aria-label="New memory"
        />
      </div>
      <div class="flex justify-end">
        <button
          type="submit"
          class="btn btn-primary btn-xs"
          :disabled="memory.saving || newContent.trim().length < 3"
        >
          <icon name="kind-icon:plus" class="size-3" />
          Remember
        </button>
      </div>
    </form>

    <p v-if="memory.error" class="px-1 text-xs text-error">
      {{ memory.error }}
    </p>
    <div v-if="memory.loading && !memory.memories.length" class="grid p-6">
      <span class="loading loading-spinner mx-auto" />
    </div>
    <p
      v-else-if="!memory.memories.length"
      class="p-4 text-center text-sm text-base-content/60"
    >
      {{ partnerName }} hasn't remembered anything yet. Memories show up here
      after a chat goes quiet.
    </p>

    <ul class="flex flex-col gap-2" data-testid="chat-friend-memory-list">
      <li
        v-for="row in memory.memories"
        :key="row.id"
        class="rounded-2xl border border-base-content/10 bg-base-100/40 p-2"
      >
        <div class="flex items-start gap-2">
          <span class="badge badge-sm shrink-0" :class="kindClass(row.kind)">
            {{ kindLabel(row.kind) }}
          </span>
          <form
            v-if="editingId === row.id"
            class="flex min-w-0 flex-1 flex-col gap-1"
            @submit.prevent="saveEdit(row.id)"
          >
            <textarea
              v-model="editDraft"
              class="textarea textarea-bordered textarea-xs"
              rows="2"
              maxlength="240"
              aria-label="Edit memory"
            />
            <div class="flex justify-end gap-1">
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                @click="editingId = null"
              >
                Cancel
              </button>
              <button type="submit" class="btn btn-primary btn-xs">Save</button>
            </div>
          </form>
          <button
            v-else
            type="button"
            class="min-w-0 flex-1 text-left text-sm"
            :aria-label="'Edit: ' + row.content"
            @click="startEdit(row.id, row.content)"
          >
            {{ row.content }}
          </button>
        </div>
        <div class="mt-1 flex items-center justify-between gap-2">
          <div
            class="rating rating-xs"
            role="radiogroup"
            aria-label="Importance"
          >
            <input
              v-for="level in 5"
              :key="level"
              type="radio"
              :name="'importance-' + row.id"
              class="mask mask-star-2 bg-warning"
              :checked="row.importance === level"
              :aria-label="'Importance ' + level"
              @change="memory.update(row.id, { importance: level })"
            />
          </div>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-square"
              :aria-label="row.pinned ? 'Unpin memory' : 'Pin memory'"
              :aria-pressed="row.pinned"
              @click="memory.update(row.id, { pinned: !row.pinned })"
            >
              <icon
                name="kind-icon:pin"
                class="size-3.5"
                :class="row.pinned ? 'text-secondary' : 'opacity-50'"
              />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-square"
              aria-label="Forget memory"
              @click="memory.forget(row.id)"
            >
              <icon name="kind-icon:trash" class="size-3.5 opacity-70" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <div class="flex justify-center pb-2">
      <button
        type="button"
        class="btn btn-xs"
        :class="confirmingClear ? 'btn-error' : 'btn-ghost text-error'"
        data-testid="chat-friend-memory-clear"
        @click="clearAll"
      >
        {{
          confirmingClear
            ? 'Tap again to forget everything'
            : 'Forget everything'
        }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useChatFriendMemoryStore } from '@/stores/chatFriendMemoryStore'
import {
  CHAT_MEMORY_KINDS,
  type ChatMemoryKind,
} from '@/utils/chatFriendMemory'

const props = defineProps<{ partnerName: string }>()

const memory = useChatFriendMemoryStore()
const nicknameDraft = ref('')
const summaryDraft = ref('')
const newContent = ref('')
const newKind = ref<ChatMemoryKind>('FACT')
const editingId = ref<number | null>(null)
const editDraft = ref('')
const confirmingClear = ref(false)

const KIND_LABELS: Record<ChatMemoryKind, string> = {
  FACT: 'Fact',
  PREFERENCE: 'Likes',
  EVENT: 'Happened',
  RELATIONSHIP: 'People',
  JOKE: 'Inside joke',
  OPEN_THREAD: 'Ask later',
}

const KIND_CLASSES: Record<ChatMemoryKind, string> = {
  FACT: 'badge-ghost',
  PREFERENCE: 'badge-accent',
  EVENT: 'badge-info',
  RELATIONSHIP: 'badge-secondary',
  JOKE: 'badge-warning',
  OPEN_THREAD: 'badge-primary',
}

function kindLabel(kind: string) {
  return KIND_LABELS[kind as ChatMemoryKind] ?? kind
}

function kindClass(kind: string) {
  return KIND_CLASSES[kind as ChatMemoryKind] ?? 'badge-ghost'
}

const statsLine = computed(() => {
  const bond = memory.bond
  if (!bond) return ''
  const since = new Date(bond.since).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const texts =
    bond.messageCount === 1 ? '1 text' : bond.messageCount + ' texts'
  const count =
    memory.memories.length === 1
      ? '1 memory'
      : memory.memories.length + ' memories'
  return `${texts} remembered · ${count} · since ${since}`
})

watch(
  () => memory.bond,
  (bond) => {
    nicknameDraft.value = bond?.nickname ?? ''
    summaryDraft.value = bond?.summary ?? ''
  },
  { immediate: true },
)

async function saveNickname() {
  await memory.saveBond({ nickname: nicknameDraft.value })
}

async function saveSummary() {
  await memory.saveBond({ summary: summaryDraft.value })
}

async function toggleFirstTexts(event: Event) {
  const allowed = (event.target as HTMLInputElement).checked
  const ok = await memory.setMuteFirstTexts(!allowed)
  if (!ok) (event.target as HTMLInputElement).checked = !allowed
}

async function addMemory() {
  const ok = await memory.add(newContent.value, newKind.value)
  if (ok) newContent.value = ''
}

function startEdit(id: number, content: string) {
  editingId.value = id
  editDraft.value = content
}

async function saveEdit(id: number) {
  const ok = await memory.update(id, { content: editDraft.value })
  if (ok) editingId.value = null
}

async function clearAll() {
  if (!confirmingClear.value) {
    confirmingClear.value = true
    setTimeout(() => {
      confirmingClear.value = false
    }, 4000)
    return
  }
  confirmingClear.value = false
  await memory.forgetAll()
}

watch(
  () => props.partnerName,
  () => {
    editingId.value = null
    confirmingClear.value = false
  },
)
</script>
