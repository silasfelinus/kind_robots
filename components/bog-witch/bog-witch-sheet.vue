<template>
  <div
    class="absolute inset-0 z-20 grid place-items-center bg-base-300/85 p-3"
    @click.self="$emit('close')"
    @keydown.esc="$emit('close')"
  >
    <section
      ref="panel"
      class="flex max-h-full w-full flex-col overflow-hidden rounded-2xl border border-base-content/20 bg-base-200 text-base-content shadow-xl"
      :class="wide ? 'max-w-4xl' : 'max-w-md'"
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
          @click="$emit('close')"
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

defineProps<{ title: string; wide?: boolean; keepOpen?: boolean }>()
defineEmits<{ close: [] }>()

const panel = ref<HTMLElement | null>(null)
let before: Element | null = null
onMounted(() => {
  before = document.activeElement
  panel.value?.focus()
})
onBeforeUnmount(() => {
  if (before instanceof HTMLElement && before.isConnected) before.focus()
})
</script>
