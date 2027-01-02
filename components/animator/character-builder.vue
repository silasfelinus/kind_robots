<template>
  <div class="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
    <section
      class="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
      aria-label="Your character"
    >
      <character-stage
        ref="stage"
        :recipe="store.recipe"
        :clip="clip"
        :face="FACE_PRESETS[face] ?? {}"
        :close-up="closeUp"
        :label="`${store.name || 'Your character'}, 3D preview`"
        @failed="failed = $event"
      />
      <p
        v-if="failed"
        class="absolute inset-x-0 top-14 p-3 text-center"
        role="alert"
      >
        Some parts could not be loaded. Check your connection and change a part
        to try again.
      </p>
      <div class="absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <button
          type="button"
          class="btn btn-square btn-sm"
          aria-label="Undo"
          :disabled="!store.canUndo"
          @click="store.undo()"
        >
          <icon name="kind-icon:undo" class="size-4" />
        </button>
        <button
          type="button"
          class="btn btn-square btn-sm"
          aria-label="Redo"
          :disabled="!store.canRedo"
          @click="store.redo()"
        >
          <icon name="kind-icon:undo" class="size-4 -scale-x-100" />
        </button>
        <button
          type="button"
          class="btn btn-sm ml-auto"
          :aria-pressed="closeUp"
          @click="closeUp = !closeUp"
        >
          {{ closeUp ? 'Whole body' : 'Close-up' }}
        </button>
      </div>
      <div class="absolute inset-x-0 bottom-0 flex gap-2 p-3">
        <label class="min-w-0 flex-1 sm:max-w-40">
          <span class="sr-only">Movement</span>
          <select v-model="clip" class="select select-sm w-full">
            <option value="">Stand still</option>
            <option
              v-for="item in STUDIO_CLIPS"
              :key="item.name"
              :value="item.name"
            >
              {{ item.label }}
            </option>
          </select>
        </label>
        <label class="min-w-0 flex-1 sm:max-w-40">
          <span class="sr-only">Expression</span>
          <select v-model="face" class="select select-sm w-full">
            <option v-for="(_, item) in FACE_PRESETS" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
        </label>
      </div>
    </section>

    <aside
      class="flex max-h-[54%] shrink-0 flex-col gap-3 overflow-hidden rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:max-h-none lg:w-96 xl:w-[30rem]"
      aria-label="Character tools"
    >
      <form class="flex items-center gap-2" @submit.prevent="store.save()">
        <input
          v-model="store.name"
          type="text"
          class="input input-sm min-w-0 flex-1"
          maxlength="60"
          aria-label="Character name"
          placeholder="Name your character"
        />
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          :disabled="!store.canSave || (!store.dirty && Boolean(store.current))"
        >
          Save
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!store.canSave || !sceneStore.canAdd"
          @click="toScene"
        >
          Add to scene
        </button>
      </form>
      <p v-if="store.error" role="alert" class="text-sm text-error">
        {{ store.error }}
      </p>
      <p v-else-if="store.notice" role="status" class="text-sm">
        {{ store.notice }}
      </p>
      <div
        class="grid grid-cols-4 gap-1"
        role="group"
        aria-label="Character tools"
      >
        <button
          v-for="item in TABS"
          :key="item.id"
          type="button"
          class="btn btn-sm"
          :class="tab === item.id ? 'btn-secondary' : 'btn-ghost'"
          :aria-pressed="tab === item.id"
          @click="tab = item.id"
        >
          {{ item.label }}
        </button>
      </div>
      <character-parts v-if="tab === 'parts'" />
      <character-shape v-else-if="tab === 'shape'" />
      <character-colors v-else-if="tab === 'colors'" />
      <character-shelf v-else :downloading="downloading" @download="download" />
    </aside>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import CharacterColors from '@/components/animator/character-colors.vue'
import CharacterParts from '@/components/animator/character-parts.vue'
import CharacterShape from '@/components/animator/character-shape.vue'
import CharacterShelf from '@/components/animator/character-shelf.vue'
import CharacterStage from '@/components/animator/character-stage.vue'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import { FACE_PRESETS } from '@/stores/animatorStudioStore'
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'
import { STUDIO_CLIPS } from '@/utils/animatorClips'
import type { BuiltAssetId } from '@/utils/animatorScene'

const emit = defineEmits<{
  scene: [id: BuiltAssetId, name: string]
  file: [file: Blob, name: string]
}>()

const TABS = [
  { id: 'parts', label: 'Parts' },
  { id: 'shape', label: 'Shape' },
  { id: 'colors', label: 'Colors' },
  { id: 'saved', label: 'Saved' },
] as const

const store = useCharacterBuilderStore()
const sceneStore = useAnimatorSceneStore()
const stage = ref<InstanceType<typeof CharacterStage> | null>(null)
const tab = ref<(typeof TABS)[number]['id']>('parts')
const clip = ref('idle')
const face = ref('Smile')
const closeUp = ref(false)
const failed = ref(false)
const downloading = ref(false)

async function toScene() {
  const saved = store.dirty ? await store.save() : store.current
  if (saved) emit('scene', `built:${saved.id}`, saved.name)
}

async function download() {
  if (!stage.value || downloading.value) return
  downloading.value = true
  store.error = ''
  try {
    const title = store.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    emit('file', await stage.value.exportGlb(), `${title || 'character'}.glb`)
  } catch {
    store.error = 'The character could not be downloaded. Try again.'
  } finally {
    downloading.value = false
  }
}

onMounted(() => store.load())
watch(
  () => store.owner,
  () => void store.load(),
)
</script>
