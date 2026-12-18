<!-- /components/navigation/step-dialog.vue -->
<template>
  <dialog
    ref="dialogElement"
    class="modal modal-bottom sm:modal-middle"
    :aria-labelledby="titleId"
    :aria-describedby="bodyId"
    @close="onNativeClose"
    @keydown="onKeydown"
  >
    <div
      class="modal-box flex h-[92dvh] max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-base-300 bg-base-100 p-0 sm:h-auto sm:max-h-[90vh] sm:w-11/12 sm:max-w-2xl sm:rounded-2xl"
    >
      <header
        class="flex shrink-0 items-start justify-between gap-3 border-b border-base-300 bg-base-100 p-4"
      >
        <div class="min-w-0">
          <p
            class="kr-text-eyebrow text-xs tracking-widest text-primary"
            aria-live="polite"
          >
            <span v-if="eyebrow">{{ eyebrow }} · </span>
            Step {{ index + 1 }} of {{ steps.length }}
          </p>
          <h2 :id="titleId" class="kr-text-black-lg mt-0.5 truncate sm:text-xl">
            {{ current?.title }}
          </h2>
        </div>

        <button class="kr-btn-ghost" type="button" @click="close('dismissed')">
          Skip
        </button>
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        <div
          v-if="welcome && index === 0"
          class="mb-4 flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3"
        >
          <img
            v-if="welcome.portrait"
            :src="welcome.portrait"
            :alt="welcome.speaker"
            class="h-14 w-14 shrink-0 rounded-2xl object-cover"
          />
          <p class="min-w-0 text-sm leading-relaxed sm:text-base">
            <span class="block font-black text-primary">
              {{ welcome.speaker }}
            </span>
            <span class="italic text-base-content/80">{{ welcome.line }}</span>
          </p>
        </div>

        <img
          v-if="current?.image"
          :key="current.image"
          :src="current.image"
          :alt="current.imageAlt || ''"
          class="mx-auto aspect-video w-full max-w-xl rounded-2xl border border-base-300 object-cover"
        />
        <div
          v-else-if="current?.icon"
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"
        >
          <Icon :name="current.icon" class="kr-icon-8" />
        </div>

        <p
          :id="bodyId"
          class="mt-4 text-center text-sm leading-relaxed text-base-content/75 sm:text-base"
        >
          {{ current?.body }}
        </p>

        <slot
          v-if="current"
          name="step"
          :step="current"
          :index="index"
          :close="close"
        />
      </div>

      <footer
        class="flex shrink-0 items-center justify-between gap-2 border-t border-base-300 bg-base-100 p-4"
      >
        <div class="flex items-center gap-1.5" aria-hidden="true">
          <span
            v-for="(item, dot) in steps"
            :key="item.key"
            class="h-1.5 w-1.5 rounded-full"
            :class="dot === index ? 'bg-primary' : 'bg-base-300'"
          />
        </div>

        <div class="flex gap-2">
          <button
            v-if="index > 0"
            class="kr-btn-ghost"
            type="button"
            @click="back"
          >
            Back
          </button>

          <button
            v-if="!isLast"
            class="kr-btn-primary"
            type="button"
            @click="next"
          >
            Next
          </button>

          <template v-else>
            <button
              v-if="steps.length > 1"
              class="kr-btn-ghost"
              type="button"
              @click="index = 0"
            >
              Replay
            </button>
            <button
              class="kr-btn-primary"
              type="button"
              @click="close('completed')"
            >
              <Icon name="kind-icon:check" class="kr-icon-4" />
              {{ finishLabel || "Let's go" }}
            </button>
          </template>
        </div>
      </footer>
    </div>

    <form method="dialog" class="modal-backdrop">
      <button type="button" @click="close('dismissed')">close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'

export type StepDialogStep = {
  key: string
  title: string
  body: string
  image?: string
  imageAlt?: string
  icon?: string
}

export type StepDialogWelcome = {
  speaker: string
  line: string
  portrait?: string
}

export type StepDialogCloseReason = 'dismissed' | 'completed'

const props = defineProps<{
  open: boolean
  steps: StepDialogStep[]
  eyebrow?: string
  finishLabel?: string
  welcome?: StepDialogWelcome
}>()

const emit = defineEmits<{ close: [reason: StepDialogCloseReason] }>()

const dialogElement = ref<HTMLDialogElement | null>(null)
const index = ref(0)
const titleId = useId()
const bodyId = useId()
let closing = false

const current = computed(() => props.steps[index.value] ?? props.steps[0])
const isLast = computed(() => index.value >= props.steps.length - 1)

function next(): void {
  if (!isLast.value) index.value += 1
}

function back(): void {
  if (index.value > 0) index.value -= 1
}

function close(reason: StepDialogCloseReason): void {
  if (closing) return
  closing = true
  emit('close', reason)
  if (dialogElement.value?.open) dialogElement.value.close()
  closing = false
}

function onNativeClose(): void {
  if (props.open) close('dismissed')
}

function onKeydown(event: KeyboardEvent): void {
  if (event.target instanceof HTMLInputElement) return
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    next()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    back()
  }
}

watch(
  () => props.open,
  async (open) => {
    await nextTick()
    const element = dialogElement.value
    if (!element) return
    if (open) {
      index.value = 0
      if (!element.open) element.showModal()
    } else if (element.open) {
      element.close()
    }
  },
  { immediate: true },
)
</script>
