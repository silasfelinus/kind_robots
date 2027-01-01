<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-theme="alchemy-lab"
    data-layout="console-fixed"
    data-testid="alchemy-lab"
  >
    <header-page-bar console-theme="alchemy-lab" inline-landscape>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <h1 class="truncate">Alchemy Lab</h1>
        <template v-if="ready">
          <span class="shrink-0" data-testid="lab-total">
            {{ store.found.size }} / {{ ELEMENTS.length }}
          </span>
          <span class="badge badge-warning badge-sm ml-auto shrink-0"
            >Playtest</span
          >
          <button
            type="button"
            class="btn btn-xs shrink-0"
            data-testid="lab-quiet"
            :aria-pressed="store.settings.muted"
            :aria-label="store.settings.muted ? 'Sound is off' : 'Sound is on'"
            @click="store.setSettings({ muted: !store.settings.muted })"
          >
            <Icon
              :name="
                store.settings.muted
                  ? 'kind-icon:volume-off'
                  : 'kind-icon:volume'
              "
            />
          </button>
          <button
            type="button"
            class="btn btn-xs shrink-0"
            data-testid="lab-settings"
            @click="room?.open('settings')"
          >
            Settings
          </button>
          <NuxtLink
            v-if="user.isAdmin"
            to="/admin/alchemy-lab-art"
            class="btn btn-xs shrink-0"
            data-testid="lab-art-room"
          >
            Review
          </NuxtLink>
        </template>
      </div>
    </header-page-bar>
    <div class="relative min-h-0 flex-1">
      <p
        v-if="!ready"
        class="grid h-full place-items-center p-5 text-sm"
        role="status"
      >
        Lighting the candles…
      </p>
      <AlchemyLabRoom v-else ref="room" />
    </div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type AlchemyLabRoom from '~/components/alchemy-lab/alchemy-lab-room.vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import { useUserStore } from '~/stores/userStore'
import { ELEMENTS } from '~/utils/alchemyLab'

const user = useUserStore()
const store = useAlchemyLabStore()
const room = ref<InstanceType<typeof AlchemyLabRoom> | null>(null)
const ready = ref(false)
let turn = 0

watch(
  () => user.authenticatedUserId,
  async (id) => {
    const mine = ++turn
    ready.value = false
    // This device's globes are there at once; the account may take a moment.
    await Promise.race([
      store.open(id),
      new Promise((done) => setTimeout(done, 2500)),
    ])
    if (mine === turn) ready.value = true
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  turn++
  void store.save()
  store.close()
})
useHead({ title: 'Alchemy Lab' })
</script>
