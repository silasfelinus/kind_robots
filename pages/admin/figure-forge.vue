<template>
  <main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">
    <header-page-bar compact>
      <h1 class="truncate text-lg font-bold">Figure Forge</h1>
      <NuxtLink class="btn btn-ghost btn-sm ml-auto" to="/admin/holodeck">
        3D review
      </NuxtLink>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div v-else-if="!userStore.isAdmin" class="kr-note kr-note-error m-4 p-6">
      Administrator access required.
    </div>

    <div
      v-else
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 lg:flex-row lg:overflow-hidden"
    >
      <section
        class="relative h-[45%] min-h-64 shrink-0 overflow-hidden rounded-2xl border border-primary/30 bg-base-300 lg:h-auto lg:flex-1"
        aria-label="Figure preview"
      >
        <holodeck-mesh-stage
          v-if="store.meshUrl"
          :src="store.meshUrl"
          label="Finished 3D base body. Drag to turn it."
        />
        <img
          v-else-if="store.imageUrl"
          :src="store.imageUrl"
          alt="Front reference for the base body"
          class="absolute inset-x-0 top-0 bottom-9 h-[calc(100%-2.25rem)] w-full object-contain"
        />
        <div v-else class="absolute inset-0 grid place-items-center">
          <icon name="kind-icon:layers" class="size-16 text-primary/50" />
        </div>
        <p
          class="absolute inset-x-0 bottom-0 bg-base-100/90 p-2 text-sm"
          role="status"
        >
          {{ statusText }}
        </p>
      </section>

      <form
        class="flex shrink-0 flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:w-96 lg:overflow-y-auto"
        @submit.prevent="store.createReference()"
      >
        <div class="grid grid-cols-2 gap-2">
          <label
            v-for="control in controls"
            :key="control.key"
            class="flex min-w-0 flex-col gap-1 text-sm"
          >
            <span class="font-semibold">{{ control.label }}</span>
            <select
              v-model="store.spec[control.key]"
              class="select select-bordered w-full"
              :disabled="store.busy"
            >
              <option
                v-for="(option, value) in control.options"
                :key="value"
                :value="value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
        </div>

        <label class="flex flex-col gap-1 text-sm">
          <span class="font-semibold">Describe the body</span>
          <textarea
            v-model="store.spec.details"
            class="textarea textarea-bordered min-h-24 w-full"
            :maxlength="FIGURE_DETAILS_MAX"
            :disabled="store.busy"
            placeholder="broad shoulders, soft belly, strong thighs, wide nose"
          />
        </label>
        <p v-if="store.refusal" class="text-sm text-warning" role="alert">
          {{ store.refusal }}
        </p>
        <p v-if="!store.canUseMature" class="text-sm text-warning" role="alert">
          Turn on mature content in your account to use this page.
        </p>

        <button
          type="submit"
          class="btn btn-primary"
          :disabled="
            store.busy || Boolean(store.refusal) || !store.canUseMature
          "
        >
          {{ store.imageId ? 'Try another reference' : 'Create reference' }}
        </button>

        <div v-if="store.imageId" class="flex items-end gap-2">
          <label class="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            <span class="font-semibold">3D engine</span>
            <select
              v-model="store.profile"
              class="select select-bordered w-full"
              :disabled="store.busy"
            >
              <option value="v2.1">Hunyuan 2.1, shape only</option>
              <option value="mv-turbo">Hunyuan turbo, fast</option>
              <option value="trellis2">Trellis 2, with color</option>
            </select>
          </label>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="store.busy"
            @click="store.createMesh()"
          >
            Make 3D
          </button>
        </div>

        <a
          v-if="store.meshUrl"
          class="btn btn-outline"
          :href="store.meshUrl"
          :download="`figure-${store.meshJobId}.glb`"
        >
          Download GLB
        </a>
        <p v-if="store.error" class="text-sm text-error" role="alert">
          {{ store.error }}
        </p>
      </form>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useFigureForgeStore } from '@/stores/figureForgeStore'
import { useUserStore } from '@/stores/userStore'
import {
  FIGURE_AGES,
  FIGURE_BODIES,
  FIGURE_BUILDS,
  FIGURE_DETAILS_MAX,
  FIGURE_ENGINES,
  FIGURE_POSES,
  FIGURE_STYLES,
  type FigureSpec,
} from '@/utils/figureForge'

const store = useFigureForgeStore()
const userStore = useUserStore()
const ready = ref(false)

type FigureControl = {
  key: Exclude<keyof FigureSpec, 'details'>
  label: string
  options: Record<string, { label: string }>
}

const controls: FigureControl[] = [
  { key: 'body', label: 'Body', options: FIGURE_BODIES },
  { key: 'age', label: 'Age', options: FIGURE_AGES },
  { key: 'build', label: 'Build', options: FIGURE_BUILDS },
  { key: 'style', label: 'Proportions', options: FIGURE_STYLES },
  { key: 'pose', label: 'Pose', options: FIGURE_POSES },
  { key: 'engine', label: 'Image engine', options: FIGURE_ENGINES },
]

const statusText = computed(() => {
  const waiting = store.jobStatus === 'RUNNING' ? 'rendering' : 'in the queue'
  if (store.stage === 'image') return `Reference is ${waiting}.`
  if (store.stage === 'mesh') return `3D model is ${waiting}.`
  if (store.stage === 'review') return 'Check the anatomy, then make it 3D.'
  if (store.stage === 'done') return 'Drag to turn it.'
  return 'Private, adult figure references.'
})

onMounted(async () => {
  await userStore.initialize()
  ready.value = true
  if (userStore.isAdmin) await store.resume()
})
onBeforeUnmount(() => store.close())
</script>
