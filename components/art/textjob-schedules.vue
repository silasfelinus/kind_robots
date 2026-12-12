<!-- /components/art/textjob-schedules.vue -->
<!--
  Scheduled text duties (text-generation/t-019): Pacific-time daily/weekly
  recurrence, missed-run policy, explicit target deadline, enable/disable,
  edit, and the latest durable receipts per schedule. `open` starts it
  expanded (the Text Manager's Duties tab, t-022).
-->
<template>
  <details
    :open="open"
    class="rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
    data-testid="text-schedules"
    @toggle="onToggle"
  >
    <summary class="cursor-pointer text-sm font-semibold">
      Scheduled duties
      <span class="font-normal text-base-content/55">
        ({{ textJobStore.schedules.length }})
      </span>
    </summary>

    <div class="mt-3 grid gap-2">
      <p
        v-if="!textJobStore.schedules.length"
        class="text-xs text-base-content/55"
      >
        No scheduled duties yet.
      </p>
      <article
        v-for="schedule in textJobStore.schedules"
        :key="schedule.id"
        class="grid gap-1 rounded-xl border border-base-300 p-2 text-xs"
        :data-testid="`text-schedule-${schedule.id}`"
      >
        <header class="flex flex-wrap items-center gap-2">
          <strong class="text-sm">{{ schedule.name }}</strong>
          <span
            class="badge badge-sm"
            :class="schedule.enabled ? 'badge-success' : 'badge-ghost'"
          >
            {{ schedule.enabled ? 'enabled' : 'disabled' }}
          </span>
          <span>{{ schedule.recurrenceLabel }}</span>
          <span class="font-mono text-base-content/60">{{
            schedule.model
          }}</span>
          <span
            v-if="schedule.todoAutoCreate"
            class="badge badge-sm badge-info"
          >
            auto-Todos → Project #{{ schedule.todoProjectId }}
          </span>
          <span class="text-base-content/55">
            due {{ dueLabel(schedule.dueMinutes) }} · missed:
            {{ schedule.missedPolicy }}
          </span>
          <span v-if="schedule.enabled" class="text-base-content/55">
            next {{ pacific(schedule.nextRunAt) }}
          </span>
          <span class="ml-auto flex gap-1">
            <button
              type="button"
              class="kr-btn-outline-xs"
              @click="edit(schedule)"
            >
              Edit
            </button>
            <button
              type="button"
              class="kr-btn-outline-xs"
              :disabled="textJobStore.savingSchedule || !schedule.valid"
              @click="
                textJobStore.saveSchedule(
                  { enabled: !schedule.enabled },
                  schedule.id,
                )
              "
            >
              {{ schedule.enabled ? 'Disable' : 'Enable' }}
            </button>
          </span>
        </header>
        <ul v-if="schedule.runs.length" class="grid gap-0.5 text-[11px]">
          <li
            v-for="run in schedule.runs"
            :key="run.id"
            class="flex flex-wrap gap-2"
          >
            <span class="text-base-content/55">{{
              pacific(run.occurrenceAt)
            }}</span>
            <span :class="outcomeClass(run.outcome)">{{ run.outcome }}</span>
            <span v-if="run.jobId">job #{{ run.jobId }}</span>
            <span v-if="run.detail" class="text-base-content/55">{{
              run.detail
            }}</span>
          </li>
        </ul>
      </article>

      <form
        class="@container grid gap-2 rounded-xl border border-dashed border-base-300 p-2"
        data-testid="text-schedule-form"
        @submit.prevent="save"
      >
        <strong class="text-xs">
          {{ editingId ? `Edit schedule #${editingId}` : 'New scheduled duty' }}
        </strong>
        <div class="grid gap-2 @md:grid-cols-3">
          <input
            v-model="form.name"
            type="text"
            maxlength="120"
            required
            placeholder="Name"
            aria-label="Schedule name"
            class="input input-bordered input-sm rounded-xl"
          />
          <select
            v-model="form.model"
            required
            aria-label="Model"
            class="select select-bordered select-sm rounded-xl"
          >
            <option value="" disabled>Model</option>
            <option
              v-for="model in textJobStore.servedModels"
              :key="model.model"
              :value="model.model"
            >
              {{ model.label }}
            </option>
          </select>
          <input
            v-model="form.time"
            type="time"
            required
            aria-label="Time (Pacific)"
            class="input input-bordered input-sm rounded-xl"
          />
        </div>
        <div
          class="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Days"
        >
          <button
            v-for="(day, index) in DAY_LABELS"
            :key="day"
            type="button"
            class="btn btn-xs rounded-full"
            :class="
              form.days.includes(index)
                ? 'btn-primary'
                : 'btn-ghost border border-base-300'
            "
            :aria-pressed="form.days.includes(index)"
            @click="toggleDay(index)"
          >
            {{ day }}
          </button>
          <span class="text-[11px] text-base-content/55">
            {{ form.days.length === 7 ? 'every day' : '' }} · Pacific time
          </span>
        </div>
        <div class="grid gap-2 @md:grid-cols-3">
          <select
            v-model.number="form.dueMinutes"
            aria-label="Target deadline"
            class="select select-bordered select-sm rounded-xl"
          >
            <option
              v-for="preset in TEXT_JOB_DUE_PRESETS"
              :key="preset.minutes"
              :value="preset.minutes"
            >
              Due {{ preset.label }} after each run
            </option>
          </select>
          <select
            v-model="form.missedPolicy"
            aria-label="Missed-run policy"
            class="select select-bordered select-sm rounded-xl"
          >
            <option value="skip">Missed runs: skip</option>
            <option value="latest">Missed runs: catch up latest once</option>
          </select>
          <select
            v-model="form.format"
            aria-label="Output"
            class="select select-bordered select-sm rounded-xl"
          >
            <option value="text">Text output</option>
            <option value="json">JSON output</option>
          </select>
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="form-control">
            <span class="label-text text-[11px]"
              >Todo Project id (optional)</span
            >
            <input
              v-model.number="form.todoProjectId"
              type="number"
              min="1"
              aria-label="Todo Project id"
              class="input input-bordered input-sm w-36 rounded-xl"
            />
          </label>
          <label class="label cursor-pointer gap-2">
            <input
              v-model="form.todoAutoCreate"
              type="checkbox"
              class="checkbox checkbox-sm"
              :disabled="!form.todoProjectId || form.format !== 'json'"
              aria-label="Create Todos automatically"
            />
            <span class="label-text text-xs">
              Create Todos automatically (JSON output only)
            </span>
          </label>
        </div>
        <textarea
          v-model="form.prompt"
          rows="3"
          maxlength="20000"
          required
          placeholder="Prompt — {{date}}, {{weekday}} and {{time}} are filled in (Pacific)"
          aria-label="Template prompt"
          class="textarea textarea-bordered rounded-xl text-sm"
        />
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button
            v-if="editingId"
            type="button"
            class="btn btn-ghost btn-sm rounded-xl"
            @click="reset"
          >
            Cancel edit
          </button>
          <button
            type="submit"
            class="btn btn-primary btn-sm rounded-xl"
            :disabled="textJobStore.savingSchedule || !form.days.length"
          >
            {{ editingId ? 'Save schedule' : 'Create schedule' }}
          </button>
        </div>
      </form>
    </div>
  </details>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useTextJobStore, type TextScheduleView } from '@/stores/textJobStore'
import { TEXT_JOB_DUE_PRESETS } from '~/utils/textJobDue'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

defineProps<{ open?: boolean }>()

const textJobStore = useTextJobStore()
const editingId = ref<number | null>(null)
const loaded = ref(false)
const form = reactive({
  name: '',
  model: '',
  time: '08:00',
  days: [...ALL_DAYS],
  dueMinutes: 60,
  missedPolicy: 'skip' as 'skip' | 'latest',
  format: 'text' as 'text' | 'json',
  prompt: '',
  system: null as string | null,
  maxTokens: 512,
  priority: 0,
  todoProjectId: null as number | null,
  todoAutoCreate: false,
})

const pacificFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})

function pacific(value: string) {
  return pacificFormat.format(new Date(value))
}

function dueLabel(minutes: number) {
  return (
    TEXT_JOB_DUE_PRESETS.find((p) => p.minutes === minutes)?.label ??
    `${minutes} min`
  )
}

function outcomeClass(outcome: string) {
  if (outcome === 'ENQUEUED') return 'text-success'
  if (outcome === 'FAILED') return 'text-error'
  return 'text-warning'
}

function toggleDay(day: number) {
  form.days = form.days.includes(day)
    ? form.days.filter((d) => d !== day)
    : [...form.days, day].sort((a, b) => a - b)
}

function reset() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    time: '08:00',
    days: [...ALL_DAYS],
    dueMinutes: 60,
    missedPolicy: 'skip',
    format: 'text',
    prompt: '',
    system: null,
    maxTokens: 512,
    priority: 0,
    todoProjectId: null,
    todoAutoCreate: false,
  })
}

function edit(schedule: TextScheduleView) {
  if (!schedule.recurrence || !schedule.template) return
  editingId.value = schedule.id
  Object.assign(form, {
    name: schedule.name,
    model: schedule.model,
    time: schedule.recurrence.time,
    days:
      schedule.recurrence.kind === 'daily'
        ? [...ALL_DAYS]
        : [...schedule.recurrence.days],
    dueMinutes: schedule.dueMinutes,
    missedPolicy: schedule.missedPolicy,
    format: schedule.template.format,
    prompt: schedule.template.prompt,
    system: schedule.template.system,
    maxTokens: schedule.template.maxTokens,
    priority: schedule.template.priority,
    todoProjectId: schedule.todoProjectId,
    todoAutoCreate: schedule.todoAutoCreate,
  })
}

async function save() {
  const recurrence =
    form.days.length === 7
      ? { kind: 'daily' as const, time: form.time }
      : { kind: 'weekly' as const, time: form.time, days: form.days }
  const ok = await textJobStore.saveSchedule(
    {
      name: form.name,
      recurrence,
      missedPolicy: form.missedPolicy,
      dueMinutes: form.dueMinutes,
      provider: 'ollama',
      model: form.model,
      template: {
        system: form.system,
        prompt: form.prompt,
        format: form.format,
        maxTokens: form.maxTokens,
        temperature: null,
        priority: form.priority,
      },
      todoProjectId: form.todoProjectId || null,
      todoAutoCreate:
        form.todoAutoCreate && !!form.todoProjectId && form.format === 'json',
    },
    editingId.value ?? undefined,
  )
  if (ok) reset()
}

async function load() {
  if (loaded.value) return
  loaded.value = true
  await textJobStore.fetchSchedules()
}

// Load on mount so the summary count is right before the panel is opened.
onMounted(load)

async function onToggle(event: Event) {
  if (!(event.target as HTMLDetailsElement).open) return
  await load()
  if (!form.model && textJobStore.servedModels[0]) {
    form.model = textJobStore.servedModels[0].model
  }
}
</script>
