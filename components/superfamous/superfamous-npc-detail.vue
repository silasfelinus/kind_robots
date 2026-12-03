<template>
  <aside
    class="kr-scroll flex max-h-[55%] min-h-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-base-300 bg-base-200 p-3 @min-[56rem]:max-h-none @min-[56rem]:w-[26rem]"
    data-testid="superfamous-deck-detail"
  >
    <div class="flex gap-3">
      <span
        class="block aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-base-300"
      >
        <img
          v-if="active.art"
          :src="active.art"
          :alt="npc.alias + ' as ' + active.role.name"
          class="size-full object-cover object-top"
        />
      </span>
      <div class="min-w-0">
        <h2 class="text-xl font-black leading-tight">{{ npc.alias }}</h2>
        <p class="text-xs opacity-75">
          {{ npc.realName }} · {{ npc.pronouns }}
        </p>
        <p class="mt-1 text-xs">
          <span class="badge badge-primary badge-sm">
            {{ sfAttributeName(npc.attribute) }}
          </span>
          <span class="badge badge-ghost badge-sm ml-1">
            {{ npc.origin }} · {{ npc.affinity }}
          </span>
        </p>
        <p class="mt-1 text-xs font-bold">{{ npc.power }}</p>
      </div>
    </div>

    <div class="flex flex-wrap gap-1" role="tablist" aria-label="Role">
      <button
        v-for="entry in npc.roles"
        :key="entry.role.id"
        type="button"
        role="tab"
        class="btn btn-xs"
        :class="entry.role.id === store.role ? 'btn-primary' : 'btn-ghost'"
        :aria-selected="entry.role.id === store.role"
        @click="store.role = entry.role.id"
      >
        {{ entry.role.name }}
      </button>
    </div>

    <div class="rounded-xl bg-base-100 p-3">
      <p class="flex flex-wrap items-center gap-1.5 text-sm font-black">
        {{ active.role.name }}
        <span v-if="active.role.villainName" class="text-xs font-normal">
          ({{ active.role.villainName }} for villains)
        </span>
        <span v-if="!active.role.standard" class="badge badge-ghost badge-xs">
          Legacy
        </span>
        <span class="badge badge-warning badge-xs">Draft</span>
      </p>
      <p class="text-xs opacity-70">{{ active.role.purpose }}</p>
      <p class="mt-2 text-sm">{{ active.effect }}</p>
      <p v-if="flavor" class="mt-2 text-xs italic opacity-75">
        {{ flavor }}
      </p>
    </div>

    <template v-if="admin">
      <superfamous-review-note
        :key="'power-' + npc.signature + '-' + active.role.id"
        kind="power"
        :signature="npc.signature"
        :role="active.role.id"
        :initial="active.effect"
        label="Edit this role's power and submit"
      />
      <superfamous-review-note
        :key="'art-' + npc.signature + '-' + active.role.id"
        kind="art"
        :signature="npc.signature"
        :role="active.role.id"
        label="Ask for an art revamp for this role"
      />
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeName } from '~/utils/superfamous/deck'

defineProps<{ admin?: boolean }>()

const store = useSuperfamousStore()
const npc = computed(() => store.selectedNpc)
const active = computed(
  () =>
    npc.value.roles.find((entry) => entry.role.id === store.role) ??
    npc.value.roles[0]!,
)
const flavor = computed(() =>
  active.value.role.id === 'sidekick'
    ? npc.value.sidekickLine
    : active.value.role.id === 'love'
      ? npc.value.romanceLine
      : '',
)
</script>
