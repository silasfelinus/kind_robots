<template>
  <section
    v-if="plan"
    class="@container kr-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3"
    data-testid="superfamous-plan"
  >
    <div
      class="relative min-h-28 overflow-hidden border border-base-300 bg-base-200 p-4"
    >
      <img
        v-if="menuArt"
        :src="menuArt"
        alt=""
        class="absolute inset-0 size-full object-cover opacity-30"
      />
      <div class="relative">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-2xl font-black">{{ plan.heading }}</h2>
          <span class="badge badge-warning">In development</span>
        </div>
        <p class="mt-1 max-w-2xl text-sm opacity-85">{{ plan.summary }}</p>
      </div>
    </div>
    <ul class="grid gap-2 @min-[40rem]:grid-cols-2 @min-[64rem]:grid-cols-3">
      <li
        v-for="item in plan.items"
        :key="item.title"
        class="border border-base-300 bg-base-100 p-3"
      >
        <p class="text-sm font-black">{{ item.title }}</p>
        <p class="text-xs opacity-80">{{ item.detail }}</p>
      </li>
    </ul>
    <button
      type="button"
      class="btn btn-ghost btn-sm self-start"
      @click="store.open('title')"
    >
      Back to title
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { SF_PLANS } from '~/utils/superfamous/frontEnd'

const store = useSuperfamousStore()
const artStore = useSuperfamousArtStore()
const menuArt = computed(() =>
  store.screen === 'title' ? null : artStore.src(`menu-${store.screen}`),
)
const plan = computed(
  () => SF_PLANS[store.screen as keyof typeof SF_PLANS] ?? null,
)
</script>
