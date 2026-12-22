<template>
  <div class="grid content-start gap-4" data-testid="serendipity-ami-cast">
    <div v-if="member" class="grid content-start gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="ami.closeMemory()"
        >
          <Icon name="kind-icon:arrow-left" class="size-4" />
          Cast
        </button>
        <h3 class="min-w-0 flex-1 break-words text-lg font-bold">
          What {{ member.name }} remembers
        </h3>
      </div>
      <form class="flex gap-2" @submit.prevent="remember">
        <input
          v-model="note"
          class="input min-w-0 flex-1"
          maxlength="300"
          :aria-label="`Something ${member.name} should always remember`"
          placeholder="Something to always remember"
        />
        <button
          type="submit"
          class="btn btn-primary"
          :disabled="ami.busy || note.trim().length < 3"
        >
          Add
        </button>
      </form>
      <p
        v-if="!ami.memories.length"
        class="rounded-2xl border border-dashed border-base-300 p-6 text-center text-base-content/70"
      >
        Nothing yet. Posts and replies land here once they’re published.
      </p>
      <article
        v-for="memory in ami.memories"
        :key="memory.id"
        class="grid gap-2 rounded-2xl border p-3"
        :class="
          memory.pinned
            ? 'border-primary bg-primary/10'
            : 'border-base-300 bg-base-200/50'
        "
        data-testid="serendipity-ami-memory"
      >
        <p class="break-words text-sm font-semibold">
          <a
            v-if="memory.url"
            :href="memory.url"
            target="_blank"
            rel="noopener"
            class="link"
            >{{ heading(memory) }}</a
          >
          <template v-else>{{ heading(memory) }}</template>
          <span class="font-normal text-base-content/70">
            · {{ when(memory.createdAt) }}</span
          >
        </p>
        <textarea
          v-if="editing === memory.id"
          v-model="text"
          class="textarea w-full"
          rows="3"
          maxlength="300"
          aria-label="Memory"
        />
        <p v-else class="break-words">{{ memory.content }}</p>
        <div class="flex flex-wrap gap-2">
          <template v-if="editing === memory.id">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="ami.busy || text.trim().length < 3"
              @click="correct(memory)"
            >
              Save
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              @click="editing = null"
            >
              Cancel
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="btn btn-outline btn-sm"
              :aria-pressed="memory.pinned"
              :disabled="ami.busy"
              @click="ami.editMemory(memory.id, { pinned: !memory.pinned })"
            >
              <Icon name="kind-icon:star" class="size-4" />
              {{ memory.pinned ? 'Always in mind' : 'Keep in mind' }}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              @click="edit(memory)"
            >
              <Icon name="kind-icon:pen" class="size-4" />
              Correct
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="ami.busy"
              @click="ami.forgetMemory(memory.id)"
            >
              <Icon name="kind-icon:trash" class="size-4" />
              Forget
            </button>
          </template>
        </div>
      </article>
    </div>

    <template v-else>
      <p
        v-if="!ami.cast.length"
        class="rounded-2xl border border-dashed border-base-300 p-6 text-center text-base-content/70"
      >
        The starting cast joins with your first save.
      </p>
      <div class="ami-hand">
        <article
          v-for="card in ami.cast"
          :key="card.id"
          class="ami-card"
          :class="{ 'ami-card-out': !ami.draft.cast.includes(card.id) }"
          data-testid="serendipity-ami-member"
        >
          <button
            type="button"
            class="ami-face"
            :aria-pressed="ami.draft.cast.includes(card.id)"
            :aria-label="`${card.name} speaks`"
            :disabled="!card.available && !ami.draft.cast.includes(card.id)"
            @click="ami.toggleCast(card.id)"
          >
            <img
              v-if="faceOf(card)"
              :src="faceOf(card)!"
              alt=""
              loading="lazy"
              class="size-full object-cover"
            />
            <Icon
              v-else
              :name="card.id ? 'kind-icon:mask' : 'kind-icon:butterfly'"
              class="m-auto size-1/2 text-primary"
            />
            <span
              class="badge absolute right-2 top-2"
              :class="
                ami.draft.cast.includes(card.id)
                  ? 'badge-primary'
                  : 'badge-neutral'
              "
              >{{ stateOf(card) }}</span
            >
          </button>
          <div class="grid flex-1 content-start gap-1 p-3">
            <h3 class="break-words font-bold leading-tight">{{ card.name }}</h3>
            <p class="line-clamp-2 text-sm text-base-content/75">
              {{ card.label }}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-ghost btn-sm m-2 mt-0"
            :disabled="!isSaved(card.id)"
            @click="ami.openMemory(card.id)"
          >
            {{ card.memories }}
            {{ card.memories === 1 ? 'memory' : 'memories' }}
          </button>
        </article>
        <button
          type="button"
          class="ami-card ami-card-add"
          :aria-expanded="picking"
          @click="togglePicker"
        >
          <Icon
            :name="picking ? 'kind-icon:close' : 'kind-icon:plus'"
            class="size-10"
          />
          <span class="font-bold">{{
            picking ? 'Close' : 'Add a character'
          }}</span>
        </button>
      </div>

      <div v-if="picking" class="grid gap-3">
        <form class="flex gap-2" @submit.prevent="ami.findCharacters(query)">
          <input
            v-model="query"
            type="search"
            class="input min-w-0 flex-1"
            aria-label="Character name"
            placeholder="Character name"
          />
          <button
            type="submit"
            class="btn btn-primary"
            :disabled="ami.searching"
          >
            <Icon name="kind-icon:search" class="size-5" />
            Find
          </button>
        </form>
        <p v-if="!ami.searching && !choices.length">
          No public, all-ages character by that name.
        </p>
        <div class="ami-hand">
          <button
            v-for="card in choices"
            :key="card.id"
            type="button"
            class="ami-card text-left"
            :disabled="ami.draft.cast.length >= AGENT_AUTOPOST_MAX_CAST"
            @click="ami.addToCast(card)"
          >
            <span class="ami-face">
              <img
                v-if="card.imagePath"
                :src="card.imagePath"
                alt=""
                loading="lazy"
                class="size-full object-cover"
              />
              <Icon
                v-else
                name="kind-icon:mask"
                class="m-auto size-1/2 text-primary"
              />
            </span>
            <span class="grid gap-1 p-3">
              <strong class="break-words leading-tight">{{ card.name }}</strong>
              <span class="line-clamp-2 text-sm text-base-content/75">{{
                card.label
              }}</span>
            </span>
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  useSerendipityAmiPostStore,
  type AmiCastMember,
  type AmiMemory,
} from '@/stores/serendipityAmiPostStore'
import { AGENT_AUTOPOST_MAX_CAST } from '~/utils/agentAutoPostCast'

const props = defineProps<{ when: (value: string) => string }>()
const ami = useSerendipityAmiPostStore()
const picking = ref(false)
const query = ref('')
const note = ref('')
const editing = ref<number | null>(null)
const text = ref('')

const member = computed(() => ami.cast.find((card) => card.id === ami.memoryOf))
const choices = computed(() =>
  ami.found.filter((card) => !ami.cast.some((entry) => entry.id === card.id)),
)

function isSaved(id: number) {
  return Boolean(ami.view?.cast.some((card) => card.id === id))
}

function faceOf(card: AmiCastMember) {
  return card.id ? card.imagePath : (ami.profile?.avatarImage ?? null)
}

function stateOf(card: AmiCastMember) {
  if (!card.available) return 'Can’t speak'
  return ami.draft.cast.includes(card.id) ? 'In the cast' : 'Resting'
}

function togglePicker() {
  picking.value = !picking.value
  if (picking.value && !ami.found.length) void ami.findCharacters('')
}

function heading(memory: AmiMemory) {
  const thread = memory.threadTitle ? `“${memory.threadTitle}”` : 'a thread'
  if (memory.kind === 'POSTED') return `Started ${thread}`
  if (memory.kind === 'REPLIED') {
    return `Answered ${memory.withName ?? 'someone'} in ${thread}`
  }
  if (memory.kind === 'HEARD') {
    return `${memory.withName ?? 'Another character'} answered in ${thread}`
  }
  return 'From you'
}

function edit(memory: AmiMemory) {
  editing.value = memory.id
  text.value = memory.content
}

async function correct(memory: AmiMemory) {
  if (await ami.editMemory(memory.id, { content: text.value })) {
    editing.value = null
  }
}

async function remember() {
  if (await ami.addMemory(note.value)) note.value = ''
}

const when = (value: string) => props.when(value)
</script>

<style scoped>
.ami-hand {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
  gap: 0.75rem;
}
.ami-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 2px solid var(--color-primary);
  border-radius: 1rem;
  background: var(--color-base-200);
}
.ami-card-out {
  border-color: var(--color-base-300);
}
.ami-card-out .ami-face > :first-child {
  opacity: 0.45;
  filter: grayscale(0.7);
}
.ami-card-add {
  min-height: 12rem;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-style: dashed;
  border-color: var(--color-base-300);
}
.ami-card-add:hover {
  border-color: var(--color-primary);
}
.ami-face {
  position: relative;
  display: grid;
  width: 100%;
  overflow: hidden;
  aspect-ratio: 1;
  background: var(--color-base-300);
}
.ami-card:focus-visible,
.ami-face:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
</style>
