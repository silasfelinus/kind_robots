<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-base-200"
    data-theme="alchemy-lab"
    data-layout="console-fixed"
    data-testid="alchemy-lab-art"
  >
    <header-page-bar console-theme="alchemy-lab" inline-landscape>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <h1 class="truncate">Alchemy Lab art</h1>
        <NuxtLink
          to="/admin/alchemy-lab"
          class="btn btn-xs ml-auto shrink-0"
          data-testid="lab-art-play"
        >
          Play
        </NuxtLink>
      </div>
    </header-page-bar>

    <p
      v-if="!user.isAdmin"
      class="m-auto max-w-sm p-5 text-center text-sm"
      role="status"
    >
      The art room is for administrators. Log in with an administrator account
      to look around.
    </p>
    <template v-else>
      <nav class="flex shrink-0 gap-1 overflow-x-auto p-2" aria-label="Alcoves">
        <button
          v-for="entry in COLLECTIONS"
          :key="entry.id"
          type="button"
          class="btn btn-sm shrink-0"
          :class="{ 'btn-primary': entry.id === shown.id }"
          :aria-pressed="entry.id === shown.id"
          @click="alcove = entry.alcove"
        >
          {{ entry.name }}
        </button>
      </nav>
      <div class="kr-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4 sm:px-3">
        <p class="mb-3 text-sm">
          {{ PAINTED.size }} of {{ ELEMENTS.length }} globes painted. A globe
          without a painting glows with its own light in the game.
        </p>
        <ul
          class="mx-auto grid max-w-6xl grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
        >
          <li v-for="entry in globes" :key="entry.id">
            <button
              type="button"
              class="flex h-full w-full flex-col items-center gap-2 rounded-2xl bg-base-100 p-3 text-center"
              :aria-label="`Enlarge ${entry.name}`"
              @click="open = entry"
            >
              <AlchemyLabOrb :id="entry.id" class="w-full max-w-32" />
              <b class="text-sm leading-tight">{{ entry.name }}</b>
              <span class="text-xs opacity-80">{{ entry.globe }}</span>
            </button>
          </li>
        </ul>
      </div>
      <BogWitchSheet v-if="open" :title="open.name" @close="open = null">
        <div class="flex flex-col items-center gap-3">
          <AlchemyLabOrb :id="open.id" class="w-full max-w-sm" />
          <p class="text-sm">{{ open.globe }}</p>
          <p class="text-sm font-semibold">
            {{ paintingOf(open.id) ? 'Painted' : 'Not painted yet' }}
          </p>
        </div>
      </BogWitchSheet>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUserStore } from '~/stores/userStore'
import {
  COLLECTIONS,
  type Element,
  elementOf,
  ELEMENTS,
  PAINTED,
  paintingOf,
} from '~/utils/alchemyLab'

const user = useUserStore()
const alcove = ref(0)
const open = ref<Element | null>(null)
const shown = computed(() => COLLECTIONS[alcove.value]!)
const globes = computed(() =>
  shown.value.elementIds.map((id) => elementOf(id)!),
)
useHead({ title: 'Alchemy Lab art' })
</script>
