<template>
  <section
    class="mt-2 flex flex-col gap-2 rounded-xl border border-base-300 p-2"
    data-testid="cc-god-button-controls"
  >
    <h3 class="text-xs font-bold uppercase opacity-70">Apply an override</h3>
    <label class="flex flex-col gap-1 text-xs">
      Start from
      <select
        v-model="source"
        class="select select-bordered select-xs w-full"
        :disabled="overrides.busy"
      >
        <option value="custom">Custom override</option>
        <option v-for="row in presets" :key="row.id" :value="String(row.id)">
          {{ row.name }}
        </option>
      </select>
    </label>

    <template v-if="selectedPreset && editingId === null">
      <p class="text-xs">
        {{ audienceLabel(selectedPreset.audience) }} ·
        {{ selectedPreset.durationMinutes }} min
        <span v-if="settingNames(selectedPreset.settings)">
          · {{ settingNames(selectedPreset.settings) }}
        </span>
      </p>
      <p
        v-if="selectedPreset.message"
        class="rounded-lg bg-base-200 px-2 py-1 text-xs break-words"
      >
        {{ selectedPreset.message }}
      </p>
      <div class="flex flex-wrap gap-1">
        <button
          class="btn btn-ghost btn-xs"
          type="button"
          :disabled="overrides.busy"
          @click="editPreset(selectedPreset)"
        >
          Edit preset
        </button>
        <button
          v-if="retireArmed !== selectedPreset.id"
          class="btn btn-ghost btn-xs"
          type="button"
          :disabled="overrides.busy"
          @click="retireArmed = selectedPreset.id"
        >
          Retire preset
        </button>
        <button
          v-else
          class="btn btn-error btn-xs"
          type="button"
          :disabled="overrides.busy"
          @click="retirePreset(selectedPreset)"
        >
          Confirm retire
        </button>
      </div>
    </template>

    <fieldset v-else class="flex flex-col gap-2" :disabled="overrides.busy">
      <label class="flex flex-col gap-1 text-xs">
        Name
        <input
          v-model="draft.name"
          class="input input-bordered input-xs w-full"
          :maxlength="OVERRIDE_NAME_MAX"
          type="text"
        />
      </label>
      <label class="flex flex-col gap-1 text-xs">
        Who it reaches
        <select
          v-model="draft.audience"
          class="select select-bordered select-xs w-full"
        >
          <option value="active-sessions">Open sessions only</option>
          <option value="site-wide">Everyone, including new visitors</option>
        </select>
      </label>
      <label class="flex flex-col gap-1 text-xs">
        Minutes ({{ OVERRIDE_MIN_MINUTES }} to {{ OVERRIDE_MAX_MINUTES }})
        <input
          v-model.number="draft.durationMinutes"
          class="input input-bordered input-xs w-full"
          :min="OVERRIDE_MIN_MINUTES"
          :max="OVERRIDE_MAX_MINUTES"
          step="1"
          type="number"
        />
      </label>
      <label class="flex flex-col gap-1 text-xs">
        Message ({{ draft.message.length }}/{{ OVERRIDE_MESSAGE_MAX }})
        <textarea
          v-model="draft.message"
          class="textarea textarea-bordered textarea-xs w-full"
          :maxlength="OVERRIDE_MESSAGE_MAX"
          rows="2"
        />
      </label>
      <label
        v-for="key in OVERRIDE_SETTING_KEYS"
        :key="key"
        class="flex items-start gap-2 text-xs"
      >
        <input
          v-model="draft.settings[key]"
          class="checkbox checkbox-xs mt-0.5"
          type="checkbox"
        />
        <span>
          <span class="font-bold">{{ OVERRIDE_SETTINGS[key].label }}</span>
          <span class="block opacity-70">
            {{ OVERRIDE_SETTINGS[key].description }}
          </span>
        </span>
      </label>
      <div class="flex flex-wrap gap-1">
        <button
          v-if="editingId === null"
          class="btn btn-ghost btn-xs"
          type="button"
          @click="saveDraft()"
        >
          Save as preset
        </button>
        <template v-else>
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            @click="saveDraft()"
          >
            Save preset changes
          </button>
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            @click="editingId = null"
          >
            Cancel edit
          </button>
        </template>
      </div>
    </fieldset>

    <button
      class="btn btn-secondary btn-xs self-start"
      type="button"
      :disabled="overrides.busy || editingId !== null"
      @click="runPreview()"
    >
      Preview
    </button>

    <div
      v-if="preview"
      class="flex flex-col gap-1 rounded-lg bg-base-200 p-2 text-xs"
      data-testid="cc-god-button-preview"
    >
      <p class="font-bold">{{ preview.preset.name }}</p>
      <p>
        {{ audienceLabel(preview.preset.audience) }} · ends about
        {{ clock(preview.expiresAt) }}
      </p>
      <p>
        Turns on:
        {{
          preview.turnsOn.length
            ? preview.turnsOn
                .map((key) => OVERRIDE_SETTINGS[key].label)
                .join(', ')
            : 'no setting changes'
        }}
      </p>
      <p v-if="preview.preset.message" class="break-words">
        Message: {{ preview.preset.message }}
      </p>
      <p class="opacity-70">
        Visitors keep their own settings; this only adds to them until it ends.
      </p>
      <p v-if="preview.blockedByActive" class="text-warning" role="alert">
        Restore the active override before applying this one.
      </p>
      <template v-else>
        <label class="flex items-start gap-2">
          <input
            v-model="applyConfirmed"
            class="checkbox checkbox-xs mt-0.5"
            type="checkbox"
          />
          <span>
            I confirm this changes the site for
            {{ audienceLabel(preview.preset.audience).toLowerCase() }}.
          </span>
        </label>
        <button
          class="btn btn-primary btn-xs self-start"
          type="button"
          :disabled="!applyConfirmed || overrides.busy"
          @click="runApply()"
        >
          Apply override
        </button>
      </template>
    </div>

    <div
      v-if="overrides.admin?.active || overrides.admin?.lapsed"
      class="flex flex-col gap-1 rounded-lg border border-base-300 p-2 text-xs"
    >
      <label class="flex items-start gap-2">
        <input
          v-model="restoreConfirmed"
          class="checkbox checkbox-xs mt-0.5"
          type="checkbox"
        />
        <span>I confirm restoring normal settings for everyone.</span>
      </label>
      <button
        class="btn btn-outline btn-xs self-start"
        type="button"
        :disabled="!restoreConfirmed || overrides.busy"
        @click="runRestore()"
      >
        Restore normal settings
      </button>
    </div>

    <p v-if="status" class="text-xs" role="status">{{ status }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  useGlobalOverrideStore,
  type OverridePresetRow,
  type OverridePreview,
  type OverrideTarget,
} from '@/stores/globalOverrideStore'
import {
  OVERRIDE_MAX_MINUTES,
  OVERRIDE_MESSAGE_MAX,
  OVERRIDE_MIN_MINUTES,
  OVERRIDE_NAME_MAX,
  OVERRIDE_SETTINGS,
  OVERRIDE_SETTING_KEYS,
  type OverrideAudience,
  type OverridePreset,
  type OverrideSettings,
} from '@/utils/globalOverride'

const overrides = useGlobalOverrideStore()
const presets = computed(() => overrides.admin?.presets ?? [])
const source = ref('custom')
const editingId = ref<number | null>(null)
const retireArmed = ref<number | null>(null)
const preview = ref<OverridePreview | null>(null)
const previewTarget = ref<OverrideTarget | null>(null)
const applyConfirmed = ref(false)
const restoreConfirmed = ref(false)
const status = ref('')

function blankDraft() {
  return {
    name: '',
    audience: 'active-sessions' as OverrideAudience,
    durationMinutes: 15,
    message: '',
    settings: Object.fromEntries(
      OVERRIDE_SETTING_KEYS.map((key) => [key, false]),
    ) as Record<keyof typeof OVERRIDE_SETTINGS, boolean>,
  }
}

const draft = reactive(blankDraft())

const selectedPreset = computed(() =>
  source.value === 'custom'
    ? null
    : (presets.value.find((row) => String(row.id) === source.value) ?? null),
)

function draftPreset(): OverridePreset {
  const settings: OverrideSettings = {}
  for (const key of OVERRIDE_SETTING_KEYS)
    if (draft.settings[key]) settings[key] = true
  return {
    name: draft.name,
    audience: draft.audience,
    durationMinutes: Number(draft.durationMinutes),
    message: draft.message,
    settings,
  }
}

function clearPreview() {
  preview.value = null
  previewTarget.value = null
  applyConfirmed.value = false
}

watch(
  [source, editingId, () => ({ ...draft, settings: { ...draft.settings } })],
  () => {
    clearPreview()
    retireArmed.value = null
  },
)

watch(
  () => overrides.admin?.revision,
  () => {
    restoreConfirmed.value = false
  },
)

function audienceLabel(audience: OverrideAudience) {
  return audience === 'site-wide' ? 'Everyone' : 'Open sessions only'
}

function settingNames(settings: OverrideSettings) {
  return OVERRIDE_SETTING_KEYS.filter((key) => settings[key])
    .map((key) => OVERRIDE_SETTINGS[key].label)
    .join(', ')
}

function clock(at: number) {
  return new Date(at - overrides.clockOffset).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function editPreset(row: OverridePresetRow) {
  Object.assign(draft, blankDraft(), {
    name: row.name,
    audience: row.audience,
    durationMinutes: row.durationMinutes,
    message: row.message,
  })
  for (const key of OVERRIDE_SETTING_KEYS)
    draft.settings[key] = row.settings[key] === true
  editingId.value = row.id
}

async function saveDraft() {
  status.value = ''
  const editing = presets.value.find((row) => row.id === editingId.value)
  const result = await overrides.savePreset(
    editing
      ? {
          id: editing.id,
          expectedRevision: editing.revision,
          preset: draftPreset(),
        }
      : { preset: draftPreset() },
  )
  if (!result?.preset) return
  status.value = `Saved preset "${result.preset.name}".`
  editingId.value = null
  source.value = String(result.preset.id)
}

async function retirePreset(row: OverridePresetRow) {
  status.value = ''
  const result = await overrides.savePreset({
    id: row.id,
    expectedRevision: row.revision,
    retire: true,
  })
  if (!result) return
  status.value = `Retired preset "${row.name}".`
  source.value = 'custom'
}

async function runPreview() {
  status.value = ''
  const row = selectedPreset.value
  const target: OverrideTarget = row
    ? { presetId: row.id, presetRevision: row.revision }
    : { preset: draftPreset() }
  const result = await overrides.preview(target)
  if (!result) return
  preview.value = result
  previewTarget.value = target
  applyConfirmed.value = false
}

async function runApply() {
  if (!preview.value || !previewTarget.value || !applyConfirmed.value) return
  const receipt = await overrides.apply(
    previewTarget.value,
    preview.value.revision,
    true,
  )
  if (!receipt) return
  status.value = `Applied as revision ${receipt.revision} (receipt ${receipt.auditId}). Open pages pick it up within about 20 seconds.`
  clearPreview()
}

async function runRestore() {
  const expected = overrides.admin?.revision
  if (expected === undefined || !restoreConfirmed.value) return
  const receipt = await overrides.restore(expected, true)
  if (!receipt) return
  status.value = `Restored as revision ${receipt.revision} (receipt ${receipt.auditId})${receipt.expired ? ', after it had already ended' : ''}.`
  restoreConfirmed.value = false
}
</script>
