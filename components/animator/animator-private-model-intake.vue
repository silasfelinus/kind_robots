<template>
  <details class="rounded-xl border border-base-content/15 p-3">
    <summary class="cursor-pointer font-semibold">Add a private GLB</summary>
    <p class="mt-2 text-sm">
      Review one general-audience model, then choose whether to add it to your
      private Studio. This does not publish it, rig it, or enable it as a
      Familiar.
    </p>
    <form class="mt-2 grid gap-2" @submit.prevent="next">
      <fieldset :disabled="intake.working" class="grid gap-2">
        <label class="grid gap-1 text-sm">
          Model file
          <input
            :key="inputVersion"
            type="file"
            accept=".glb,model/gltf-binary"
            class="file-input file-input-sm w-full"
            @change="readFile"
          />
        </label>
        <label class="grid gap-1 text-sm">
          Title
          <input
            v-model.trim="intake.title"
            type="text"
            maxlength="80"
            class="input input-sm w-full"
          />
        </label>
        <label class="grid gap-1 text-sm">
          Permission for private use
          <select
            v-model="intake.rights"
            :disabled="Boolean(intake.review)"
            class="select select-sm w-full"
          >
            <option value="">Choose…</option>
            <option value="owner-original">I own the model</option>
            <option value="owner-authorized-private">
              I have permission to import it privately
            </option>
          </select>
        </label>
        <label class="flex items-start gap-2 text-sm">
          <input
            v-model="intake.generalAudience"
            :disabled="Boolean(intake.review)"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          This model is suitable for general audiences.
        </label>
      </fieldset>
      <p v-if="intake.review" role="status" class="text-sm">
        Reviewed: {{ intake.review.triangles }} triangles,
        {{ intake.review.joints }} joints, {{ intake.review.clips }} clips.
        Adding it keeps it private.
      </p>
      <p v-if="intake.error" role="alert" class="text-error">
        {{ intake.error }}
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          :disabled="
            intake.working ||
            !intake.file ||
            !intake.title.trim() ||
            !intake.rights ||
            !intake.generalAudience
          "
        >
          {{
            intake.working
              ? 'Working…'
              : intake.review
                ? 'Add privately'
                : 'Review GLB'
          }}
        </button>
        <button
          v-if="intake.file"
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="intake.working"
          @click="clear"
        >
          Clear selection
        </button>
      </div>
    </form>
  </details>
</template>

<script setup lang="ts">
import { useStudioPrivateIntakeStore } from '@/stores/studioPrivateIntakeStore'

const emit = defineEmits<{ added: [] }>()
const intake = useStudioPrivateIntakeStore()
const inputVersion = ref(0)
onUnmounted(intake.reset)

function readFile(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  intake.choose(input.files?.[0] ?? null)
}

function clear() {
  intake.reset()
  inputVersion.value++
}

async function next() {
  if (!intake.review) {
    await intake.stage()
    return
  }
  if (await intake.add()) {
    inputVersion.value++
    emit('added')
  }
}
</script>
