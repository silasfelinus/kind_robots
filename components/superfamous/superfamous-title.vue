<template>
  <section
    class="@container kr-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3"
    data-testid="superfamous-title"
  >
    <div
      class="relative grid min-h-52 flex-1 grid-cols-4 overflow-hidden rounded-3xl bg-base-300"
    >
      <img
        v-if="splashArt"
        :src="splashArt"
        alt="A painted city skyline under the SUPERFAMOUS hillside sign"
        class="col-span-4 size-full object-cover"
      />
      <template v-else>
        <img
          v-for="face in faces"
          :key="face.signature"
          :src="face.art ?? undefined"
          :alt="face.alias"
          class="size-full object-cover object-top"
        />
      </template>
      <div
        class="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-base-300 via-base-300/40 to-transparent p-4"
      >
        <h1
          class="text-4xl font-black uppercase leading-none tracking-[0.12em] sm:text-6xl"
        >
          Superfamous
        </h1>
        <p class="mt-1 text-sm font-bold italic text-accent">
          With great power comes great publicity.
        </p>
        <p class="mt-1 max-w-xl text-sm opacity-85">
          Start as a nobody. Discover powers, draft a sidekick, a sweetheart and
          a nemesis, and outbid your rivals for the headline. Good or evil, the
          most famous wins.
        </p>
      </div>
      <span
        v-if="!splashArt"
        class="badge badge-neutral absolute right-3 top-3"
        data-testid="superfamous-splash-placeholder"
      >
        Placeholder art · splash in production
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2 @min-[44rem]:grid-cols-4">
      <button
        v-for="entry in menu"
        :key="entry.id"
        type="button"
        class="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-200 text-left transition hover:border-primary focus-visible:border-primary"
        :data-testid="'superfamous-open-' + entry.id"
        @click="store.open(entry.id)"
      >
        <span
          class="flex aspect-[16/9] w-full items-center justify-center bg-base-300"
        >
          <img
            v-if="entry.art"
            :src="entry.art"
            alt=""
            class="size-full object-cover"
          />
          <Icon v-else :name="entry.icon" class="size-10 opacity-60" />
        </span>
        <span class="flex min-w-0 flex-col gap-0.5 p-2">
          <span class="flex items-center gap-1.5">
            <span class="truncate text-sm font-black">{{ entry.title }}</span>
            <span
              v-if="entry.state !== 'ready'"
              class="badge badge-xs shrink-0"
              :class="
                entry.state === 'preview' ? 'badge-accent' : 'badge-ghost'
              "
            >
              {{ entry.state === 'preview' ? 'Preview' : 'Soon' }}
            </span>
          </span>
          <span class="text-xs opacity-75">{{ entry.blurb }}</span>
        </span>
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="badge">2 to 4 players</span>
      <span class="badge">About 20 minutes</span>
      <span class="badge">CPU and async</span>
      <NuxtLink
        v-if="userStore.isAdmin"
        to="/admin/superfamous"
        class="btn btn-outline btn-xs ml-auto"
        data-testid="superfamous-admin-link"
      >
        <Icon name="kind-icon:lock" class="size-3" />
        Admin · NPC deck console
      </NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useUserStore } from '~/stores/userStore'
import { sfFrontArt } from '~/utils/superfamous/art'
import { SF_NPC_DECK, sfPortrait } from '~/utils/superfamous/deck'
import { SF_MENU } from '~/utils/superfamous/frontEnd'

const store = useSuperfamousStore()
const userStore = useUserStore()
const splashArt = sfFrontArt('splash')
const menu = SF_MENU.map((entry) => ({
  ...entry,
  art: sfFrontArt(`menu-${entry.id}`),
}))
const faces = computed(() =>
  [0, 13, 26, 39].map((index, slot) => {
    const npc = SF_NPC_DECK[index % SF_NPC_DECK.length]!
    return {
      signature: npc.signature,
      alias: slot % 2 ? npc.villainAlias : npc.alias,
      art: sfPortrait(npc.signature, slot % 2 ? 'villain' : 'hero'),
    }
  }),
)
</script>
