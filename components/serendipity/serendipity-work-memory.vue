<template>
  <section
    class="space-y-2 rounded-lg border border-base-300 p-2"
    aria-label="Optional work memory"
  >
    <div class="flex flex-wrap gap-2">
      <button
        class="btn btn-ghost btn-sm"
        type="button"
        :aria-expanded="open"
        @click="toggle"
      >
        {{ open ? 'Hide memory choices' : 'Choose a saved memory' }}
      </button>
      <button
        v-if="open || modelValue"
        class="btn btn-ghost btn-sm"
        type="button"
        @click="$emit('manage')"
      >
        Manage {{ source.partnerName }}’s memories
      </button>
    </div>
    <p v-if="modelValue" class="text-xs">
      Attached from {{ modelValue.partnerName }} · memory #{{ modelValue.id }},
      updated {{ modelValue.updatedAt.slice(0, 10) }}
    </p>
    <div v-if="modelValue" class="flex items-start justify-between gap-2">
      <p class="kr-scroll max-h-28 overflow-y-auto break-words text-sm">
        {{ modelValue.content }}
      </p>
      <button
        class="btn btn-ghost btn-sm"
        type="button"
        @click="$emit('update:modelValue', undefined)"
      >
        Remove note
      </button>
    </div>
    <p v-if="open || modelValue" class="text-xs">
      A selected note is included in this private work order when you confirm.
      Authorized Conductor workers can read it. It is not posted publicly.
    </p>
    <template v-if="open">
      <p v-if="loading" role="status" class="text-sm">
        Loading {{ source.partnerName }}’s saved notes…
      </p>
      <p v-else-if="error" role="alert" class="text-error">{{ error }}</p>
      <p v-else-if="!choices.length" class="text-sm">
        No saved notes for this partner yet.
      </p>
      <ul v-else class="kr-scroll max-h-52 space-y-2 overflow-y-auto">
        <li v-for="note in choices" :key="note.id">
          <button
            class="btn btn-outline btn-sm h-auto min-h-9 w-full justify-start whitespace-normal break-words py-2 text-left"
            type="button"
            :aria-pressed="modelValue?.id === note.id"
            @click="attach(note)"
          >
            {{ note.content }}
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useChatFriendMemoryStore } from '@/stores/chatFriendMemoryStore'
import {
  reviewWorkMemory,
  workMemoryScope,
  type ReviewedWorkMemory,
  type WorkMemorySource,
} from '@/utils/serendipityWorkMemory'

const props = defineProps<{
  source: WorkMemorySource
  modelValue?: ReviewedWorkMemory
}>()
const emit = defineEmits<{
  'update:modelValue': [value: ReviewedWorkMemory | undefined]
  manage: []
}>()
const memory = useChatFriendMemoryStore()
const open = ref(false)
const loading = ref(false)
const error = ref('')
const choices = ref<ReviewedWorkMemory[]>([])
const scope = computed(() => workMemoryScope(props.source))
let generation = 0

function reset() {
  generation++
  choices.value = []
  loading.value = false
  error.value = ''
  open.value = false
}

watch(scope, reset, { flush: 'sync' })

async function toggle() {
  if (open.value) return reset()
  const current = ++generation
  const source = props.source
  open.value = true
  loading.value = true
  try {
    const notes = await memory.readWorkMemories(
      source.threadId,
      source.accountId,
    )
    if (current !== generation) return
    if (!notes) {
      error.value = 'Could not load saved notes for this chat.'
      return
    }
    choices.value = notes.flatMap((row) => {
      const note = reviewWorkMemory(source, row)
      return note ? [note] : []
    })
  } catch {
    if (current === generation)
      error.value = 'Could not load saved notes for this chat.'
  } finally {
    if (current === generation) loading.value = false
  }
}

function attach(note: ReviewedWorkMemory) {
  if (note.scope !== scope.value) return
  emit('update:modelValue', note)
  reset()
}
</script>
