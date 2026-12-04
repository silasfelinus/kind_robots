<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[70] flex items-center justify-center bg-[#080d14]/90 p-2 backdrop-blur-sm sm:p-4"
      @click.self="emit('close')"
    >
      <section
        ref="dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Remembered endings"
        tabindex="-1"
        data-testid="memory-ending-gallery"
        class="@container flex h-[min(90dvh,46rem)] w-[min(96vw,64rem)] min-h-0 flex-col overflow-hidden rounded-xl border-2 border-[#ae8d64] bg-[#1e252b] text-[#f9edce] outline-none"
        @keydown.esc.prevent="emit('close')"
        @keydown="trapMemoryDialogTab($event, dialog)"
      >
        <header
          class="flex shrink-0 items-center justify-between gap-3 border-b border-[#94795a] px-4 py-3"
        >
          <h2 class="font-serif text-xl font-black">Remembered endings</h2>
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="emit('close')"
          >
            Return
          </button>
        </header>
        <p v-if="!active" class="m-auto max-w-sm p-4 text-center">
          The paintings you earn at the end of a journey will be remembered
          here.
        </p>
        <div
          v-else
          class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden @3xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] @3xl:grid-rows-1"
        >
          <figure class="flex min-h-0 flex-col overflow-hidden p-2 sm:p-4">
            <img
              v-if="!failed.has(active.id)"
              :key="active.id"
              :src="active.artPath"
              :alt="active.title"
              class="min-h-0 w-full flex-1 rounded-lg object-contain"
              @error="failed.add(active.id)"
            />
            <p v-else class="m-auto p-4 text-center">
              Painting unavailable. Your ending is still remembered.
            </p>
            <figcaption class="shrink-0 pt-2 text-center font-serif font-bold">
              {{ active.title }}
            </figcaption>
          </figure>
          <div
            class="kr-scroll min-h-0 max-h-[38dvh] overflow-y-auto overscroll-contain border-t border-[#94795a] p-3 @3xl:max-h-none @3xl:border-t-0 @3xl:border-l"
          >
            <p class="mb-3 text-sm leading-relaxed">{{ active.closing }}</p>
            <div class="grid gap-2" aria-label="Earned paintings">
              <button
                v-for="ending in world.endingGallery"
                :key="ending.id"
                type="button"
                :aria-pressed="active.id === ending.id"
                class="rounded-lg border px-3 py-2 text-left text-sm font-bold focus-visible:outline-2 focus-visible:outline-[#ffe0a8]"
                :class="
                  active.id === ending.id
                    ? 'border-[#ffe0a8] bg-[#544736]'
                    : 'border-[#94795a] bg-[#2b3438]'
                "
                @click="selected = ending.id"
              >
                {{ ending.title }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import { trapMemoryDialogTab } from '~/utils/memoryDungeon/dialogFocus'

const emit = defineEmits<{ close: [] }>()
const world = useMemoryWorldStore()
const selected = ref<number | null>(null)
const failed = reactive(new Set<number>())
const dialog = ref<HTMLElement | null>(null)
let trigger: HTMLElement | null = null
const active = computed(
  () =>
    world.endingGallery.find((ending) => ending.id === selected.value) ??
    world.endingGallery[world.endingGallery.length - 1] ??
    null,
)
onMounted(async () => {
  trigger =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  await nextTick()
  dialog.value?.focus()
})
onUnmounted(() => trigger?.focus())
</script>
