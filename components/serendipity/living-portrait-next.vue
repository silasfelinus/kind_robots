<template>
  <section
    class="flex min-h-0 flex-col gap-3"
    aria-label="What she does next"
    data-testid="living-portrait-next"
  >
    <div class="rounded-2xl border border-primary/30 bg-base-200 p-3">
      <p class="text-sm">Now: {{ portrait.now }}</p>
      <p class="text-lg font-bold" role="status">
        Next:
        <template v-if="portrait.next">{{ portrait.next.label }}</template>
        <template v-else-if="portrait.waitingFirst">
          {{ portrait.waitingFirst.label }} (not made yet)
        </template>
        <template v-else>Nothing on the list</template>
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <label class="label cursor-pointer gap-2">
          <input
            type="checkbox"
            class="toggle toggle-primary"
            :checked="portrait.on"
            @change="
              portrait.setOn(($event.target as HTMLInputElement).checked)
            "
          />
          Living portrait
        </label>
        <label class="label cursor-pointer gap-2">
          <input
            type="checkbox"
            class="toggle"
            :checked="portrait.plan.order === 'surprise'"
            @change="
              portrait.setPlan(
                portrait.plan.actions,
                ($event.target as HTMLInputElement).checked
                  ? 'surprise'
                  : 'list',
              )
            "
          />
          Surprise me
        </label>
      </div>
    </div>

    <ol class="kr-scroll min-h-0 flex-1 space-y-2 overflow-y-auto">
      <li
        v-for="(key, index) in portrait.plan.actions"
        :key="index + key"
        class="flex flex-wrap items-center gap-1 rounded-xl border border-base-300 bg-base-100 p-2"
      >
        <span class="w-6 text-center text-sm font-bold">{{ index + 1 }}</span>
        <select
          class="select select-bordered min-h-11 min-w-44 flex-1"
          :value="key"
          :aria-label="'Action ' + (index + 1)"
          @change="
            portrait.changeAction(
              index,
              ($event.target as HTMLSelectElement).value,
            )
          "
        >
          <optgroup
            v-for="group in groups"
            :key="group.label"
            :label="group.label"
          >
            <option
              v-for="action in group.actions"
              :key="action.key"
              :value="action.key"
            >
              {{ action.label }}
            </option>
          </optgroup>
        </select>
        <button
          v-if="stateOf(key) === 'ready'"
          type="button"
          class="btn btn-ghost min-h-11"
          @click="portrait.playNow(index)"
        >
          Do it now
        </button>
        <span v-else class="badge badge-outline">{{
          ACTION_STATE_LABELS[stateOf(key)]
        }}</span>
        <button
          v-if="user.isAdmin && makeable.includes(stateOf(key))"
          type="button"
          class="btn btn-outline min-h-11"
          :disabled="!!portrait.busy"
          @click="portrait.make(key)"
        >
          Make it
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square min-h-11"
          :aria-label="'Move action ' + (index + 1) + ' up'"
          :disabled="index === 0"
          @click="portrait.moveAction(index, -1)"
        >
          ↑
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square min-h-11"
          :aria-label="'Move action ' + (index + 1) + ' down'"
          :disabled="index === portrait.plan.actions.length - 1"
          @click="portrait.moveAction(index, 1)"
        >
          ↓
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square min-h-11"
          :aria-label="'Remove action ' + (index + 1)"
          @click="portrait.removeAction(index)"
        >
          ✕
        </button>
      </li>
    </ol>

    <select
      class="select select-bordered min-h-11 w-full shrink-0"
      aria-label="Add an action"
      :disabled="portrait.plan.actions.length >= PLAN_LIMIT"
      @change="add"
    >
      <option value="">Add an action…</option>
      <optgroup v-for="group in groups" :key="group.label" :label="group.label">
        <option
          v-for="action in group.actions"
          :key="action.key"
          :value="action.key"
        >
          {{ action.label }}
        </option>
      </optgroup>
    </select>
    <p v-if="portrait.message" class="text-sm" role="status">
      {{ portrait.message }}
    </p>
    <p v-if="portrait.error" class="text-sm text-error" role="alert">
      {{ portrait.error }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useLivingPortraitStore } from '@/stores/livingPortraitStore'
import {
  ACTION_STATE_LABELS,
  type ActionState,
} from '@/utils/livingPortrait/status'
import { PLAN_LIMIT } from '@/utils/livingPortrait/director'

const portrait = useLivingPortraitStore()
const user = useUserStore()
const makeable: readonly ActionState[] = ['wanted', 'failed', 'making']
const groups = computed(() =>
  (Object.keys(ACTION_STATE_LABELS) as ActionState[])
    .map((state) => ({
      label: ACTION_STATE_LABELS[state],
      actions: portrait.actions.filter((action) => action.state === state),
    }))
    .filter((group) => group.actions.length),
)

function stateOf(key: string): ActionState {
  return (
    portrait.actions.find((action) => action.key === key)?.state ?? 'wanted'
  )
}

function add(event: Event) {
  const field = event.target as HTMLSelectElement
  if (field.value) portrait.addAction(field.value)
  field.value = ''
}
</script>
