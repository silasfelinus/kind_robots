<template>
  <section class="flex flex-col gap-3" aria-label="Saved scenes">
    <form class="flex flex-col gap-2" @submit.prevent="save(false)">
      <label class="flex flex-col gap-1 text-sm">
        <span class="font-semibold">Scene name</span>
        <input
          v-model="name"
          type="text"
          maxlength="80"
          required
          class="input input-bordered w-full"
        />
      </label>
      <div class="flex flex-wrap gap-2">
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          :disabled="!saved.canSave || !name.trim()"
        >
          {{ saved.current ? 'Save' : 'Save privately' }}
        </button>
        <button
          v-if="saved.current"
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="saved.busy || !name.trim()"
          @click="save(true)"
        >
          Save as a copy
        </button>
        <button
          v-if="saved.current?.hasPrevious"
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="saved.busy"
          @click="ask('restore', '')"
        >
          Bring back earlier version
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="saved.busy"
          @click="ask('new', '')"
        >
          New scene
        </button>
      </div>
    </form>

    <p v-if="saved.withheld" role="alert" class="kr-note kr-note-warning p-3">
      Some objects were left out because you cannot open their models right now.
      The saved scene still has them, so save this one as a copy.
    </p>
    <p v-if="saved.error" role="alert" class="text-error">{{ saved.error }}</p>
    <p v-else-if="saved.notice" role="status" class="text-sm">
      {{ saved.notice }}
    </p>

    <div
      v-if="pending"
      role="alertdialog"
      aria-label="Confirm"
      class="flex flex-col gap-2 rounded-xl border border-warning p-3"
    >
      <p class="text-sm">{{ QUESTIONS[pending.kind] }}</p>
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-warning btn-sm"
          @click="confirmPending"
        >
          {{ pending.kind === 'delete' ? 'Delete' : 'Continue' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="pending = null"
        >
          Cancel
        </button>
      </div>
    </div>

    <animator-scene-sharing />

    <p v-if="!saved.scenes.length && !saved.busy" class="text-sm">
      No saved scenes yet.
    </p>
    <ul class="flex flex-col gap-2">
      <li
        v-for="scene in saved.scenes"
        :key="scene.id"
        class="flex items-center gap-2 rounded-xl border border-base-content/15 p-2"
        :class="{ 'border-primary': scene.id === saved.current?.id }"
      >
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">{{ scene.name }}</p>
          <p class="text-xs">
            {{ scene.objects }}
            {{ scene.objects === 1 ? 'object' : 'objects' }}
          </p>
        </div>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :aria-label="`Open ${scene.name}`"
          :disabled="saved.busy"
          @click="ask('open', scene.id)"
        >
          Open
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :aria-label="`Delete ${scene.name}`"
          :disabled="saved.busy"
          @click="ask('delete', scene.id)"
        >
          <icon name="kind-icon:trash" class="h-4 w-4" />
        </button>
      </li>
    </ul>

    <template v-if="saved.sharedWithMe.length">
      <h3 class="text-sm font-semibold">Shared with you</h3>
      <ul class="flex flex-col gap-2">
        <li
          v-for="scene in saved.sharedWithMe"
          :key="scene.id"
          class="flex items-center gap-2 rounded-xl border border-base-content/15 p-2"
        >
          <p class="min-w-0 flex-1 truncate font-semibold">{{ scene.name }}</p>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :aria-label="`Open shared scene ${scene.name}`"
            :disabled="saved.busy"
            @click="ask('shared', String(scene.id))"
          >
            Open
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useAnimatorSavedSceneStore } from '@/stores/animatorSavedSceneStore'

type Action = 'open' | 'delete' | 'new' | 'restore' | 'shared'

const QUESTIONS: Record<Action, string> = {
  open: 'Your unsaved changes will be lost. Open the other scene?',
  shared: 'Your unsaved changes will be lost. Open the shared scene?',
  delete: 'Delete this saved scene for good?',
  new: 'Your unsaved changes will be lost. Start a new scene?',
  restore: 'Your unsaved changes will be lost. Bring back the earlier version?',
}

const saved = useAnimatorSavedSceneStore()
const name = ref('')
const pending = ref<{ kind: Action; id: string } | null>(null)

watch(
  () => saved.current,
  (scene) => {
    name.value = scene?.name ?? ''
    pending.value = null
  },
  { immediate: true },
)

function run(kind: Action, id: string) {
  pending.value = null
  if (kind === 'open') return saved.open(id)
  if (kind === 'delete') return saved.remove(id)
  if (kind === 'shared') return saved.openShared(Number(id))
  if (kind === 'restore') return saved.restorePrevious()
  return saved.startNew()
}

function ask(kind: Action, id: string) {
  if (kind === 'delete' || saved.dirty) pending.value = { kind, id }
  else void run(kind, id)
}

function confirmPending() {
  if (pending.value) void run(pending.value.kind, pending.value.id)
}

function save(asCopy: boolean) {
  void saved.save(name.value, asCopy)
}

watch(
  () => saved.owner,
  () => void saved.load(),
)
onMounted(() => saved.load())
</script>
