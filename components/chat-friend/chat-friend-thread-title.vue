<template>
  <form
    v-if="editing"
    class="flex min-w-0 flex-1 flex-wrap items-center gap-1"
    data-testid="chat-friend-title-form"
    @submit.prevent="save"
    @keydown.esc.stop="editing = false"
  >
    <input
      ref="field"
      v-model="draft"
      class="input input-bordered min-h-11 min-w-32 flex-1 text-base"
      :maxlength="CHAT_THREAD_TITLE_LIMIT"
      :placeholder="'Blank lets ' + partnerName + ' name it'"
      aria-label="Thread title"
      :disabled="saving"
    />
    <button type="submit" class="btn btn-primary min-h-11" :disabled="saving">
      Save
    </button>
    <button
      type="button"
      class="btn btn-ghost min-h-11"
      :disabled="saving"
      @click="editing = false"
    >
      Cancel
    </button>
    <button
      v-if="projectLink"
      type="button"
      class="btn btn-ghost min-h-11"
      @click="emit('project')"
    >
      Project
    </button>
    <p v-if="problem" class="w-full px-1 text-xs text-error" role="alert">
      {{ problem }}
    </p>
  </form>
  <button
    v-else
    type="button"
    class="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 text-left hover:bg-base-content/10"
    :aria-label="title ? 'Edit the title ' + title : 'Add a title'"
    data-testid="chat-friend-title"
    @click="start"
  >
    <span class="min-w-0 truncate" :class="title ? '' : 'opacity-70'">{{
      title || fallback
    }}</span>
    <icon name="kind-icon:pen" class="size-3.5 shrink-0 opacity-60" />
  </button>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import {
  CHAT_THREAD_TITLE_LIMIT,
  parseChatThreadTitle,
} from '@/utils/chatThreadProject'

withDefaults(defineProps<{ fallback?: string; projectLink?: boolean }>(), {
  fallback: 'Add a title',
})
const emit = defineEmits<{ project: [] }>()
const editing = defineModel<boolean>('editing', { default: false })

const chat = useChatFriendStore()
const title = computed(() => chat.active?.thread.title ?? '')
const partnerName = computed(() => chat.active?.partner.name ?? 'your partner')
const field = ref<HTMLInputElement | null>(null)
const draft = ref('')
const saving = ref(false)
const problem = ref('')

watch(
  () => chat.active?.thread.id,
  () => {
    editing.value = false
  },
)

async function start() {
  draft.value = title.value
  problem.value = ''
  editing.value = true
  await nextTick()
  field.value?.focus()
  field.value?.select()
}

async function save() {
  const id = chat.active?.thread.id
  if (!id || saving.value) return
  const blank = !draft.value.trim()
  const next = blank ? null : parseChatThreadTitle(draft.value)
  if (!blank && next === null) {
    problem.value = 'That title cannot be used.'
    return
  }
  if ((next ?? '') === title.value) {
    editing.value = false
    return
  }
  saving.value = true
  try {
    const saved = await chat.updateThreadMetadata(id, { title: next })
    if (chat.active?.thread.id !== id) return
    if (saved) editing.value = false
    else problem.value = chat.error || 'Could not save the title.'
  } finally {
    saving.value = false
  }
}
</script>
