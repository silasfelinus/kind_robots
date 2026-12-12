<!-- /components/art/textjob-todo-handoff.vue -->
<!--
  Validated project Todo handoff for one DONE TextJob (text-generation/t-020).
  Preview first: the server validates the JSON output against the strict
  {"todos": [...]} schema and marks duplicates; only then can the admin
  create the non-duplicate items, once, on the explicitly chosen Project.
-->
<template>
  <div
    class="@container mt-2 grid gap-2 rounded-xl border border-dashed border-base-300 p-2 text-xs"
    :data-testid="`text-todo-handoff-${jobId}`"
  >
    <form
      class="flex flex-wrap items-end gap-2"
      @submit.prevent="run('preview')"
    >
      <label class="form-control">
        <span class="label-text text-[11px]">Destination Project id</span>
        <input
          v-model.number="projectId"
          type="number"
          min="1"
          required
          aria-label="Destination Project id"
          class="input input-bordered input-xs w-32 rounded-lg"
        />
      </label>
      <button
        type="submit"
        class="kr-btn-outline-xs"
        :disabled="busy || !projectId"
      >
        Preview Todos
      </button>
      <button
        v-if="preview && !preview.receipt"
        type="button"
        class="btn btn-primary btn-xs rounded-lg"
        :disabled="busy || !freshCount"
        @click="run('create')"
      >
        Create {{ freshCount }} Todo{{ freshCount === 1 ? '' : 's' }}
      </button>
    </form>
    <p v-if="error" class="text-error">{{ error }}</p>
    <p v-if="preview?.receipt" class="text-success">
      {{ preview.replayed ? 'Already applied' : 'Created' }}:
      {{ preview.receipt.todoIds.length }} Todo(s) on “{{
        preview.project.title
      }}”
      <span v-if="preview.receipt.duplicateCount" class="text-base-content/60">
        ({{ preview.receipt.duplicateCount }} duplicate(s) skipped)
      </span>
      · receipt #{{ preview.receipt.id }}
    </p>
    <ul v-if="preview?.items.length" class="grid gap-1">
      <li
        v-for="(item, index) in preview.items"
        :key="index"
        class="flex flex-wrap items-baseline gap-2"
        :class="item.duplicate ? 'opacity-55 line-through' : ''"
      >
        <span class="badge badge-ghost badge-xs">{{ item.priority }}</span>
        <strong>{{ item.title }}</strong>
        <span v-if="item.dueDate" class="text-base-content/60"
          >due {{ item.dueDate }}</span
        >
        <span v-if="item.duplicate" class="text-warning no-underline">
          duplicate ({{ item.duplicate }})
        </span>
      </li>
    </ul>
    <p v-if="preview && !preview.receipt" class="text-base-content/55">
      Preview for “{{ preview.project.title }}”. Nothing is written until you
      create.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTextJobStore, type TextTodoResponse } from '@/stores/textJobStore'

const props = defineProps<{ jobId: number }>()
const textJobStore = useTextJobStore()
const projectId = ref<number | null>(null)
const preview = ref<TextTodoResponse | null>(null)
const error = ref<string | null>(null)
const busy = ref(false)

const freshCount = computed(
  () => preview.value?.items.filter((item) => !item.duplicate).length ?? 0,
)

async function run(mode: 'preview' | 'create') {
  if (!projectId.value || busy.value) return
  busy.value = true
  error.value = null
  try {
    const { data, error: message } = await textJobStore.applyTodos(
      props.jobId,
      projectId.value,
      mode,
    )
    if (data) preview.value = data
    else error.value = message
  } finally {
    busy.value = false
  }
}
</script>
