<template>
  <div
    class="absolute inset-0 z-20 grid place-items-center bg-base-300/85 p-3"
    @click.self="close"
    @keydown="onKeydown"
  >
    <section
      ref="panel"
      class="flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-base-content/20 bg-base-200 text-base-content shadow-xl"
      :class="wide ? 'max-w-4xl' : 'max-w-md'"
      data-bog-sheet
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      tabindex="-1"
    >
      <header
        class="flex shrink-0 items-center justify-between gap-2 border-b border-base-content/15 px-3 py-2"
      >
        <h2 class="text-lg font-extrabold leading-tight">{{ title }}</h2>
        <button
          v-if="!keepOpen"
          type="button"
          class="btn btn-ghost btn-sm"
          @click="close"
        >
          Close
        </button>
      </header>
      <div class="kr-scroll min-h-0 flex-1 overflow-y-auto p-3">
        <slot />
      </div>
      <footer
        v-if="$slots.actions"
        class="flex shrink-0 flex-wrap gap-2 border-t border-base-content/15 p-3"
      >
        <slot name="actions" />
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { modalTabTarget } from '~/utils/bogWitch/accessibility'

const props = defineProps<{
  title: string
  wide?: boolean
  keepOpen?: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
let before: Element | null = null

function close() {
  if (!props.keepOpen) emit('close')
}

function topmost() {
  return (
    Array.from(document.querySelectorAll('[data-bog-sheet]')).at(-1) ===
    panel.value
  )
}

function controls(): HTMLElement[] {
  return Array.from(
    panel.value?.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]',
    ) ?? [],
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, [aria-disabled="true"]') &&
      !element.closest('[inert], [hidden]') &&
      element.getClientRects().length > 0,
  )
}

function onKeydown(event: KeyboardEvent) {
  if (!topmost()) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
  }
  if (event.key !== 'Tab') return
  const items = controls()
  const index = items.indexOf(document.activeElement as HTMLElement)
  const target = modalTabTarget(items.length, index, event.shiftKey)
  if (target === undefined) return
  event.preventDefault()
  const next = items[target] ?? panel.value
  next?.focus()
}

function keepFocus(event: FocusEvent) {
  if (
    topmost() &&
    event.target instanceof Node &&
    !panel.value?.contains(event.target)
  )
    panel.value?.focus()
}

onMounted(() => {
  before = document.activeElement
  panel.value?.focus()
  document.addEventListener('focusin', keepFocus)
})
onBeforeUnmount(() => {
  document.removeEventListener('focusin', keepFocus)
  if (before instanceof HTMLElement && before.isConnected) before.focus()
})
</script>
