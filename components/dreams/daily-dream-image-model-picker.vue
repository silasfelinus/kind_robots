<template>
  <div class="relative rounded-xl bg-base-100 text-base-content">
    <button
      type="button"
      class="btn btn-ghost btn-sm max-w-full"
      :disabled="disabled"
      :aria-expanded="open"
      @click="toggle"
    >
      <span class="truncate">{{ label }}: {{ selectedLabel }}</span>
    </button>
    <div
      v-if="open"
      class="absolute left-0 top-full z-30 flex max-h-60 w-64 max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100 p-2 shadow-xl"
      @keydown.esc.stop="open = false"
    >
      <div class="kr-pane-scroll min-h-0 flex-1 space-y-1">
        <button
          type="button"
          class="btn btn-ghost btn-sm w-full justify-start"
          :aria-pressed="!modelValue"
          @click="choose(undefined)"
        >
          {{ defaultLabel }}
        </button>
        <button
          v-for="option in options"
          :key="identity(option.choice)"
          type="button"
          class="btn btn-ghost btn-sm h-auto min-h-8 w-full justify-start whitespace-normal text-left"
          :aria-pressed="identity(option.choice) === identity(modelValue)"
          @click="choose(option.choice)"
        >
          {{ option.label }}
          <span v-if="option.family" class="text-xs opacity-60">{{
            option.family
          }}</span>
        </button>
        <button
          v-if="nextAfter !== null"
          type="button"
          class="btn btn-ghost btn-sm w-full"
          :disabled="loading"
          @click="load(false)"
        >
          More checkpoints
        </button>
        <p v-if="loading" role="status" class="text-xs">Loading models…</p>
        <div v-if="error" role="alert" class="text-xs text-error">
          {{ error }}
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="loading"
            @click="load(true)"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import type { DailyDreamImageModelChoice } from '@/utils/dailyDreamImageModel'

type Option = {
  choice: DailyDreamImageModelChoice
  label: string
  family?: string
}
type Page = {
  builtIn: Option[]
  items: Option[]
  nextAfter: number | null
}
const props = defineProps<{
  modelValue?: DailyDreamImageModelChoice
  label: string
  defaultLabel: string
  isPublic: boolean
  isMature: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [choice: DailyDreamImageModelChoice | undefined]
}>()
const open = ref(false)
const options = ref<Option[]>([])
const nextAfter = ref<number | null>(null)
const loading = ref(false)
const error = ref('')
let epoch = 0

function identity(choice?: DailyDreamImageModelChoice) {
  if (!choice) return 'inherit'
  return choice.engine === 'krea2' ? 'krea2' : 'comfy:' + choice.checkpointId
}
const selectedLabel = computed(() => {
  const choice = props.modelValue
  if (!choice) return props.defaultLabel
  return (
    options.value.find((option) => identity(option.choice) === identity(choice))
      ?.label ??
    (choice.engine === 'krea2'
      ? 'Krea 2 Turbo'
      : 'Checkpoint #' + choice.checkpointId)
  )
})
function choose(choice?: DailyDreamImageModelChoice) {
  if (props.disabled) return
  emit('update:modelValue', choice)
  open.value = false
}
function toggle() {
  open.value = !open.value
  if (open.value && !options.value.length && !loading.value) void load(true)
}
async function load(reset: boolean) {
  if (loading.value) return
  const request = ++epoch
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams({
      public: String(props.isPublic),
      mature: String(props.isMature),
      after: String(reset ? 0 : (nextAfter.value ?? 0)),
    })
    const result = await performFetch<Page>(
      '/api/daily-dream-studio/image-models?' + params,
      { cache: 'no-store' },
    )
    if (request !== epoch) return
    if (!result.success || !result.data)
      throw new Error(result.message || 'Could not load image models.')
    const page = [...result.data.builtIn, ...result.data.items]
    options.value = [
      ...new Map(
        [...(reset ? [] : options.value), ...page].map((option) => [
          identity(option.choice),
          option,
        ]),
      ).values(),
    ]
    nextAfter.value = result.data.nextAfter
  } catch (cause) {
    if (request === epoch)
      error.value =
        cause instanceof Error ? cause.message : 'Image models unavailable.'
  } finally {
    if (request === epoch) loading.value = false
  }
}
watch(
  () => [props.isPublic, props.isMature],
  () => {
    epoch++
    loading.value = false
    options.value = []
    nextAfter.value = null
    error.value = ''
    if (open.value) void load(true)
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => {
  epoch++
})
</script>
