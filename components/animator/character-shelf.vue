<template>
  <div class="kr-scroll flex flex-col gap-3">
    <div class="flex flex-wrap gap-2">
      <button
        type="button"
        class="btn btn-outline btn-sm"
        @click="ask({ kind: 'new' })"
      >
        New character
      </button>
      <button
        v-if="store.current"
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="!store.canSave"
        @click="store.save(true)"
      >
        Save as a copy
      </button>
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="downloading"
        @click="emit('download')"
      >
        {{ downloading ? 'Preparing…' : 'Download 3D file' }}
      </button>
    </div>
    <div
      v-if="pending"
      role="alertdialog"
      aria-label="Confirm"
      class="flex flex-col gap-2 rounded-xl border border-warning p-3"
    >
      <p class="text-sm">{{ question }}</p>
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-warning btn-sm"
          @click="run(pending)"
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
    <p v-if="!store.characters.length && !store.busy" class="text-sm">
      No saved characters yet. They stay private to your account.
    </p>
    <p v-if="store.characters.length" class="text-sm">
      Characters stay private to you until you send one to Holodeck. There,
      people in your household see it in any room where you place it.
    </p>
    <ul class="flex flex-col gap-2">
      <li
        v-for="card in store.characters"
        :key="card.id"
        class="flex flex-wrap items-center gap-2 rounded-xl border border-base-content/15 p-2"
        :class="{ 'border-primary': card.id === store.current?.id }"
      >
        <p class="min-w-0 flex-1 truncate font-semibold">{{ card.name }}</p>
        <button
          v-if="card.readable"
          type="button"
          class="btn btn-outline btn-sm"
          :aria-label="`Open ${card.name}`"
          :disabled="store.busy"
          @click="ask({ kind: 'open', card })"
        >
          Open
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :aria-label="`Delete ${card.name}`"
          :disabled="store.busy"
          @click="ask({ kind: 'delete', card })"
        >
          <icon name="kind-icon:trash" class="size-4" />
        </button>
        <div
          v-if="card.readable"
          class="flex w-full flex-wrap items-center gap-2 text-sm"
        >
          <p class="min-w-0 flex-1">{{ PLACE[card.holodeck].state }}</p>
          <button
            v-if="card.holodeck !== 'out'"
            type="button"
            class="btn btn-ghost btn-sm"
            :aria-label="`Take ${card.name} out of Holodeck`"
            :disabled="store.busy"
            @click="store.takeOutOfHolodeck(card.id)"
          >
            Take out
          </button>
          <button
            v-if="card.holodeck !== 'in'"
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="store.busy"
            @click="store.sendToHolodeck(card.id)"
          >
            {{ PLACE[card.holodeck].action }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  useCharacterBuilderStore,
  type CharacterCard,
} from '@/stores/characterBuilderStore'

type Action = { kind: 'new' } | { kind: 'open' | 'delete'; card: CharacterCard }

const PLACE = {
  out: { state: 'Not in Holodeck', action: 'Send to Holodeck' },
  behind: {
    state: 'Holodeck has an older version',
    action: 'Update Holodeck',
  },
  in: { state: 'In Holodeck', action: '' },
} satisfies Record<CharacterCard['holodeck'], { state: string; action: string }>

defineProps<{ downloading: boolean }>()
const emit = defineEmits<{ download: [] }>()

const store = useCharacterBuilderStore()
const pending = ref<Action | null>(null)
const question = computed(() => {
  const action = pending.value
  if (action?.kind === 'delete')
    return `Delete “${action.card.name}” for good? Scenes and Holodeck rooms that use this character will lose them.`
  return 'Your unsaved changes will be lost. Continue?'
})

function run(action: Action) {
  pending.value = null
  if (action.kind === 'new') return store.startNew()
  return action.kind === 'open'
    ? store.open(action.card.id)
    : store.remove(action.card.id)
}

function ask(action: Action) {
  if (action.kind === 'delete' || store.dirty) pending.value = action
  else void run(action)
}
</script>
