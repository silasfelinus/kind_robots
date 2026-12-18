<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-testid="holodeck-gallery"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 px-1">
        <span class="truncate text-sm font-black tracking-widest uppercase">
          Holodeck
        </span>
        <span class="badge badge-outline shrink-0">First look</span>
      </div>
    </header-page-bar>

    <div class="holodeck-gallery min-h-0 flex-1 gap-3 p-3">
      <section
        class="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
        aria-label="3D piece"
      >
        <div class="relative min-h-0 flex-1 overflow-hidden">
          <div
            class="absolute inset-0 bg-gradient-to-br from-primary/20 via-base-200 to-secondary/25"
          />
          <HolodeckMeshStage
            v-if="store.modelUrl"
            :src="store.modelUrl"
            :label="`${store.selected?.title || 'Generated piece'}, a 3D model you can rotate`"
            @rendered="rendered = $event"
          />
          <div
            v-else
            class="absolute inset-0 grid place-items-center"
            role="status"
          >
            <span
              v-if="
                store.listState === 'loading' || store.modelState === 'loading'
              "
              class="kr-spinner-lg-primary"
            />
            <p v-else-if="store.listState === 'ready'" class="kr-note p-4">
              No 3D pieces are public yet.
            </p>
            <p v-else-if="store.listState === 'error'" class="kr-note p-4">
              The 3D gallery is unavailable right now.
            </p>
          </div>
        </div>
        <div class="border-t border-base-content/10 bg-base-100/90 p-3">
          <p class="text-xs font-bold tracking-widest text-primary uppercase">
            Kind Robots · generated 3D
          </p>
          <h1 class="truncate text-xl font-black">
            {{ store.selected?.title || 'Holodeck' }}
          </h1>
          <p class="line-clamp-2 text-sm">
            Made on our own machines from original Kind Robots art for the
            shared Holodeck world. Drag to turn it.
          </p>
          <p
            class="text-xs opacity-70"
            data-testid="holodeck-gallery-receipt"
            role="status"
          >
            {{
              rendered
                ? 'Rendered'
                : store.modelState === 'error'
                  ? 'Model unavailable'
                  : 'Loading'
            }}
          </p>
        </div>
      </section>

      <aside
        class="kr-scroll flex min-h-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-base-content/10 bg-base-100 p-3"
        aria-label="Public 3D pieces"
      >
        <p class="text-xs font-bold tracking-wide uppercase">
          Pieces · {{ store.meshes.length }}
        </p>
        <button
          v-for="mesh in store.meshes"
          :key="mesh.id"
          type="button"
          class="flex items-center gap-2 rounded-xl border p-2 text-left focus-visible:outline focus-visible:outline-primary"
          :class="
            store.selectedId === mesh.id
              ? 'border-primary bg-primary/10'
              : 'border-base-content/15'
          "
          :aria-pressed="store.selectedId === mesh.id"
          @click="store.select(mesh.id)"
        >
          <span
            class="grid size-12 shrink-0 place-items-center rounded-lg bg-base-300"
          >
            <icon name="kind-icon:layers" class="size-6 text-primary" />
          </span>
          <span class="truncate text-sm font-semibold">{{ mesh.title }}</span>
        </button>
      </aside>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMeshGalleryStore } from '@/stores/meshGalleryStore'

const store = useMeshGalleryStore()
const rendered = ref(false)

watch(
  () => store.modelUrl,
  () => {
    rendered.value = false
  },
)

onMounted(() => {
  void store.load()
})

onBeforeUnmount(() => store.clear())
</script>

<style scoped>
.holodeck-gallery {
  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(0, 9rem);
}

@media (min-width: 768px) {
  .holodeck-gallery {
    grid-template-columns: minmax(0, 3fr) minmax(14rem, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
}
</style>
