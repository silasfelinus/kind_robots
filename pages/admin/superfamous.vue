<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="superfamous-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:cards" class="size-4 text-primary" />
        <span class="truncate">SUPERFAMOUS · NPC DECK</span>
        <NuxtLink to="/play/superfamous" class="btn btn-ghost btn-xs">
          Front end
        </NuxtLink>
        <div
          class="ml-auto flex shrink-0 gap-1"
          role="tablist"
          aria-label="Superfamous admin"
        >
          <button
            v-for="entry in tabs"
            :key="entry.id"
            type="button"
            role="tab"
            class="btn btn-xs"
            :class="tab === entry.id ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="tab === entry.id"
            @click="tab = entry.id"
          >
            {{ entry.label }}
          </button>
        </div>
      </div>
    </header-page-bar>

    <p
      v-if="userStore.initialized && !userStore.isAdmin"
      class="p-4 text-sm"
      role="alert"
    >
      The Superfamous deck console is admin only.
    </p>
    <div v-else class="min-h-0 flex-1">
      <superfamous-deck v-if="tab === 'deck'" admin />
      <section
        v-else-if="tab === 'profile'"
        class="kr-scroll h-full min-h-0 space-y-3 overflow-y-auto p-3"
        data-testid="superfamous-admin-profile"
      >
        <p class="text-sm">
          Saved profile and role prototypes, not an active match.
        </p>
        <superfamous-starter />
        <superfamous-top-friends />
      </section>
      <section
        v-else
        class="@container kr-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3"
        data-testid="superfamous-admin-overview"
      >
        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <h2 class="text-lg font-black">Deck balance</h2>
          <p class="text-xs opacity-75">
            Forty-eight NPCs by the attribute their draft role powers key on.
          </p>
          <div class="mt-2 flex flex-wrap gap-2">
            <span
              v-for="attribute in attributes"
              :key="attribute.id"
              class="badge badge-lg"
            >
              {{ attribute.name }} · {{ counts[attribute.id] }}
            </span>
          </div>
        </div>

        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <h2 class="text-lg font-black">Signature powers</h2>
          <p class="text-xs opacity-75">
            {{ powerTotals.written }} of {{ powerTotals.planned }} powers
            designed ({{ powerTotals.written * 2 }} alignment faces). Gameplay
            effects are not implemented yet; borrowing rules remain
            experimental.
          </p>
          <ul class="mt-2 grid gap-2 @min-[40rem]:grid-cols-2">
            <li
              v-for="source in powerPlan"
              :key="source.id"
              class="rounded-xl bg-base-100 p-2 text-xs"
            >
              <span class="font-black">{{ source.name }}</span>
              · {{ source.written }} of {{ source.planned }}
              <p class="opacity-75">{{ source.detail }}</p>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <h2 class="text-lg font-black">Roles</h2>
          <ul class="mt-2 grid gap-2 @min-[40rem]:grid-cols-2">
            <li
              v-for="role in roles"
              :key="role.id"
              class="rounded-xl bg-base-100 p-2 text-xs"
            >
              <span class="font-black">{{ role.name }}</span>
              <span v-if="role.villainName"> / {{ role.villainName }}</span>
              <span
                v-if="!role.standard"
                class="badge badge-ghost badge-xs ml-1"
              >
                Legacy
              </span>
              <p class="opacity-75">{{ role.purpose }}</p>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <h2 class="text-lg font-black">City board preview</h2>
          <p class="mb-2 text-xs opacity-75">
            Select a location to inspect the tabletop art and layout.
          </p>
          <div class="h-96 shrink-0">
            <superfamous-city-board
              :threats="previewThreats"
              :seats="4"
              :allocations="[]"
              :selected="previewSelection"
              @select="previewSelection = $event"
            />
          </div>
        </div>

        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <h2 class="text-lg font-black">Front-end and tabletop art</h2>
          <p class="text-xs opacity-75">
            {{ loadedArt }} of {{ artKeys.length }} recorded render receipts
            have decoded in this browser. Unavailable images retain fallbacks.
          </p>
          <div class="mt-2 grid grid-cols-2 gap-2 @min-[40rem]:grid-cols-4">
            <figure
              v-for="key in artKeys"
              :key="key"
              class="overflow-hidden rounded-xl border border-base-300"
            >
              <img
                v-if="artStore.src(key)"
                :src="artStore.src(key) ?? undefined"
                :alt="key"
                class="aspect-video w-full object-contain"
              />
              <div v-else class="flex aspect-video items-center justify-center">
                <span class="text-xs opacity-70">Not loaded</span>
              </div>
              <figcaption class="p-1 text-xs">{{ key }}</figcaption>
            </figure>
          </div>
        </div>

        <div class="rounded-2xl border border-base-300 bg-base-200 p-4">
          <superfamous-review-note
            kind="general"
            :signature="null"
            :role="null"
            label="General note for the Superfamous agents"
          />
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useUserStore } from '~/stores/userStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { SF_ART_IDS, type SfArtKey } from '~/utils/superfamous/art'
import { SF_ATTRIBUTES, SF_ROLES, sfDeckCounts } from '~/utils/superfamous/deck'
import { SF_POWER_PLAN, sfPowerTotals } from '~/utils/superfamous/powers'
import {
  sfEmptyThreatBoard,
  type SfActivityId,
} from '~/utils/superfamous/locations'

const store = useSuperfamousStore()
const userStore = useUserStore()
const artStore = useSuperfamousArtStore()
const tabs = [
  { id: 'deck', label: 'NPC deck' },
  { id: 'overview', label: 'Overview' },
  { id: 'profile', label: 'Profile preview' },
] as const
const tab = ref<(typeof tabs)[number]['id']>('deck')
const attributes = SF_ATTRIBUTES
const roles = SF_ROLES
const counts = sfDeckCounts()
const powerPlan = SF_POWER_PLAN
const powerTotals = sfPowerTotals()
const artKeys = Object.keys(SF_ART_IDS) as SfArtKey[]
const previewThreats = sfEmptyThreatBoard()
const previewSelection = ref<SfActivityId | null>(null)
const loadedArt = computed(
  () => artKeys.filter((key) => artStore.src(key)).length,
)
watch(
  () => [userStore.isAdmin, userStore.token || userStore.user?.token || ''],
  () => {
    if (userStore.isAdmin && tab.value === 'overview') artStore.load('all')
    else if (!userStore.isAdmin) artStore.clear()
  },
)
watch(tab, (next) => {
  if (next === 'overview' && userStore.isAdmin) artStore.load('all')
})
onMounted(() => store.load())
onUnmounted(() => artStore.clear())
</script>
