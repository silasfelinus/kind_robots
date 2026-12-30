<template>
  <main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">
    <header-page-bar compact>
      <h1 class="truncate text-lg font-bold">Animator Studio</h1>
      <div v-if="ready && userStore.isAdmin" class="ml-auto flex gap-1">
        <button
          type="button"
          class="btn btn-sm"
          :class="pane === 'perform' ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="pane === 'perform'"
          @click="pane = 'perform'"
        >
          Perform
        </button>
        <button
          type="button"
          class="btn btn-sm"
          :class="pane === 'create' ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="pane === 'create'"
          @click="openCreate"
        >
          Create
        </button>
      </div>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div v-else-if="!userStore.isAdmin" class="kr-note kr-note-error m-4 p-6">
      Administrator access required.
    </div>

    <div v-else class="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
      <section
        class="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
        aria-label="Animation stage"
      >
        <animator-stage
          ref="stage"
          :src="store.character.src"
          :hair="store.character.hair"
          :makeup="store.character.makeup"
          :label="`${store.character.label}, animated 3D model`"
          :clip="store.clip"
          :speed="store.speed"
          :face="store.face"
          @loaded="store.loaded"
          @failed="store.error = $event"
        />
        <p class="absolute top-0 left-0 p-3 font-bold">
          {{ store.character.label }}
        </p>
      </section>

      <aside
        class="kr-scroll flex max-h-[48%] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:max-h-none lg:w-96"
      >
        <template v-if="pane === 'perform'">
          <div class="grid grid-cols-3 gap-2" aria-label="Animation clips">
            <button
              v-for="item in availableClips"
              :key="item.name"
              type="button"
              class="btn"
              :class="store.clip === item.name ? 'btn-primary' : 'btn-outline'"
              :aria-pressed="store.clip === item.name"
              @click="store.clip = item.name"
            >
              {{ item.label }}
            </button>
          </div>
          <div v-if="store.shapes.length" class="flex flex-col gap-1">
            <p class="text-sm font-semibold">Face</p>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="(_, name) in FACE_PRESETS"
                :key="name"
                type="button"
                class="btn"
                :class="
                  store.faceName === name ? 'btn-secondary' : 'btn-outline'
                "
                :aria-pressed="store.faceName === name"
                @click="store.faceName = name"
              >
                {{ name }}
              </button>
            </div>
          </div>
          <p v-else-if="store.clips.length" class="text-sm">
            This model has no face shapes, so only its body moves.
          </p>
          <label class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Speed {{ store.speed }}×</span>
            <input
              v-model.number="store.speed"
              type="range"
              min="0"
              max="2"
              step="0.25"
              class="range range-primary w-full"
            />
          </label>
          <button
            type="button"
            class="btn btn-outline"
            :disabled="exporting || !store.clips.length"
            @click="download"
          >
            {{ exporting ? 'Preparing…' : 'Download GLB with clips' }}
          </button>
        </template>

        <template v-else>
          <button
            type="button"
            class="btn btn-outline"
            @click="showSerendipity"
          >
            Use Serendipity
          </button>

          <form class="flex gap-2" @submit.prevent="store.loadImages()">
            <input
              v-model="store.search"
              type="search"
              class="input input-bordered min-w-0 flex-1"
              aria-label="Search the art library"
              placeholder="Search character art"
            />
            <button type="submit" class="btn">Search</button>
          </form>
          <p class="text-sm">
            Pick full-body art of an invented character, clothed, with arms away
            from the body. Do not use photos of people.
          </p>
          <div class="grid grid-cols-4 gap-2">
            <button
              v-for="image in store.images"
              :key="image.id"
              type="button"
              class="aspect-[2/3] overflow-hidden rounded-xl border-2"
              :class="
                store.imageId === image.id
                  ? 'border-primary'
                  : 'border-base-content/15'
              "
              :aria-pressed="store.imageId === image.id"
              :aria-label="`Art image ${image.id}`"
              @click="store.imageId = image.id"
            >
              <img
                :src="image.thumbnailUrl"
                alt=""
                loading="lazy"
                class="size-full object-cover"
              />
            </button>
          </div>
          <button
            v-if="store.nextCursor"
            type="button"
            class="btn btn-ghost"
            @click="store.loadImages(true)"
          >
            Show more
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="
              !store.imageId ||
              store.working ||
              store.rigActive ||
              Boolean(store.buildJobId)
            "
            @click="store.buildModel()"
          >
            Make 3D
          </button>

          <label v-if="store.meshes.length" class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Rig a finished model</span>
            <select
              class="select select-bordered w-full"
              :value="store.meshId ?? ''"
              :disabled="Boolean(store.buildJobId)"
              @change="pickMesh"
            >
              <option value="" disabled>Choose a model</option>
              <option
                v-for="mesh in store.meshes"
                :key="mesh.jobId"
                :value="mesh.jobId"
              >
                {{ store.meshTitle(mesh) }}
              </option>
            </select>
          </label>
          <template v-if="store.meshId && store.rig?.status !== 'SUCCEEDED'">
            <p v-if="store.rigActive" class="text-sm" role="status">
              Rigging: {{ store.rig?.progress ?? 0 }}%
            </p>
            <template v-else>
              <p class="text-sm">
                Rigging sends this model to Meshy and costs
                {{ MESH_RIG_CREDITS }} credits.
              </p>
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="store.working || Boolean(store.buildJobId)"
                @click="store.startRig()"
              >
                Rig for {{ MESH_RIG_CREDITS }} credits
              </button>
            </template>
            <p v-if="store.rig?.message" class="text-sm text-warning">
              {{ store.rig.message }}
            </p>
          </template>
          <p
            v-else-if="store.rig?.status === 'SUCCEEDED'"
            class="text-sm"
            role="status"
          >
            Rigged. Download it soon, because Meshy deletes old results.
          </p>
          <p v-if="store.notice" class="text-sm" role="status">
            {{ store.notice }}
          </p>
        </template>
        <p v-if="store.error" class="text-sm text-error" role="alert">
          {{ store.error }}
        </p>
      </aside>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AnimatorStage from '@/components/animator/animator-stage.vue'
import {
  FACE_PRESETS,
  useAnimatorStudioStore,
} from '@/stores/animatorStudioStore'
import { useUserStore } from '@/stores/userStore'
import { STUDIO_CLIPS } from '@/utils/animatorClips'
import { MESH_RIG_CREDITS } from '@/utils/meshRig'

const store = useAnimatorStudioStore()
const userStore = useUserStore()
const ready = ref(false)
const pane = ref<'perform' | 'create'>('perform')
const exporting = ref(false)
const stage = ref<InstanceType<typeof AnimatorStage> | null>(null)

const availableClips = computed(() =>
  STUDIO_CLIPS.filter((item) => store.clips.includes(item.name)),
)

function openCreate() {
  pane.value = 'create'
  if (!store.images.length) void store.openLibrary()
}

function showSerendipity() {
  store.showSerendipity()
  pane.value = 'perform'
}

function pickMesh(event: Event) {
  void store.chooseMesh(Number((event.target as HTMLSelectElement).value))
}

async function download() {
  if (!stage.value || exporting.value) return
  exporting.value = true
  store.error = ''
  try {
    const url = URL.createObjectURL(await stage.value.exportGlb())
    const link = document.createElement('a')
    link.href = url
    link.download = `${store.character.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-animated.glb`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch {
    store.error = 'The animated model could not be exported.'
  } finally {
    exporting.value = false
  }
}

onMounted(async () => {
  await userStore.initialize()
  ready.value = true
  if (userStore.isAdmin) store.resume()
})
onBeforeUnmount(() => store.close())
</script>
