<template>
  <section
    class="@container kr-scroll flex h-full min-h-0 flex-col gap-2 overflow-y-auto p-3"
    data-testid="superfamous-title"
  >
    <div
      class="relative grid min-h-40 shrink-0 grid-cols-4 overflow-hidden border border-primary bg-base-300"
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
        class="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-base-300 via-base-300/40 to-transparent p-3"
      >
        <h1
          class="text-4xl leading-none font-black tracking-[0.12em] uppercase sm:text-5xl"
        >
          Superfamous
        </h1>
        <p class="mt-1 text-sm font-bold text-accent italic">
          With great power comes great publicity.
        </p>
      </div>
      <span
        v-if="!splashArt"
        class="absolute top-2 right-2 badge badge-neutral"
        data-testid="superfamous-splash-placeholder"
      >
        Preview art unavailable
      </span>
    </div>

    <nav
      class="flex flex-wrap items-center gap-x-2 gap-y-1 bg-primary px-2 py-1 text-xs font-bold text-primary-content"
      aria-label="Superfamous"
    >
      <template v-for="(entry, index) in menu" :key="entry.id">
        <span v-if="index" aria-hidden="true">|</span>
        <button
          type="button"
          class="underline-offset-2 hover:underline focus-visible:underline"
          :data-testid="'superfamous-open-' + entry.id"
          @click="store.open(entry.id)"
        >
          {{ entry.title }}
        </button>
      </template>
    </nav>

    <div class="grid gap-2 @min-[44rem]:grid-cols-[17rem_minmax(0,1fr)]">
      <div class="flex min-w-0 flex-col gap-2">
        <div>
          <h2 class="text-lg font-black" data-testid="superfamous-me">
            {{ me ? me.npc.realName : 'A Nobody' }}
          </h2>
          <div class="mt-1 flex gap-2 text-xs">
            <span
              class="flex aspect-square w-28 shrink-0 items-center justify-center overflow-hidden border border-base-300 bg-base-200"
            >
              <img
                v-if="meArt ?? avatarArt"
                :src="meArt ?? avatarArt ?? undefined"
                alt="Your profile picture before anyone knows your name"
                class="size-full object-cover object-top"
              />
              <Icon v-else name="kind-icon:person" class="size-12 opacity-40" />
            </span>
            <p class="min-w-0">
              <span class="font-bold italic">
                "Nobody yet. Give it eight rounds."
              </span>
              <br />
              {{ me ? me.power.name : 'No powers' }}
              <br />
              {{
                me ? me.npc.origin + ' · ' + me.npc.affinity : 'No alignment'
              }}
              <br />
              Your city
              <br />
              <span class="font-bold">Last headline:</span>
              never
            </p>
          </div>
        </div>

        <superfamous-box title="Start a career">
          <ul class="grid grid-cols-2 gap-x-2 gap-y-1.5">
            <li v-for="entry in menu" :key="entry.id" class="min-w-0">
              <button
                type="button"
                class="flex w-full min-w-0 items-center gap-1.5 text-left"
                :title="entry.blurb"
                @click="store.open(entry.id)"
              >
                <img
                  v-if="entry.art"
                  :src="entry.art"
                  alt=""
                  class="aspect-video w-12 shrink-0 border border-base-300 object-cover"
                />
                <Icon v-else :name="entry.icon" class="size-4 shrink-0" />
                <span class="link min-w-0 truncate font-bold link-primary">
                  {{ entry.title }}
                </span>
                <span
                  v-if="entry.state !== 'ready'"
                  class="shrink-0 text-[0.65rem] opacity-70"
                >
                  {{ entry.state === 'preview' ? 'preview' : 'soon' }}
                </span>
              </button>
            </li>
          </ul>
        </superfamous-box>

        <superfamous-box title="Your Details">
          <table class="w-full border-separate border-spacing-y-0.5">
            <tbody>
              <tr v-for="row in details" :key="row.label">
                <th
                  scope="row"
                  class="w-24 bg-primary/15 px-1.5 py-1 text-left align-top font-bold"
                >
                  {{ row.label }}
                </th>
                <td class="bg-primary/5 px-1.5 py-1">{{ row.value }}</td>
              </tr>
            </tbody>
          </table>
        </superfamous-box>

        <NuxtLink
          v-if="userStore.isAdmin"
          to="/admin/superfamous"
          class="btn self-start btn-outline btn-xs"
          data-testid="superfamous-admin-link"
        >
          <Icon name="kind-icon:lock" class="size-3" />
          Admin · NPC deck console
        </NuxtLink>
      </div>

      <div class="flex min-w-0 flex-col gap-2">
        <p
          class="border border-base-content/40 p-2 text-center text-sm font-bold"
        >
          You are in nobody's extended network. Yet.
        </p>

        <superfamous-starter />

        <superfamous-box title="Superfamous's Blurbs" tone="accent">
          <p class="font-bold text-accent">About me:</p>
          <p>
            Start as a nobody with one power. Grow into your second and third
            forms, pick your Top Friends and outbid your rivals for the
            headline. Good or evil, the most famous wins.
          </p>
          <p class="mt-2 font-bold text-accent">Who I'd like to meet:</p>
          <p>
            A sidekick, a sweetheart and a nemesis. Any of forty-eight people
            can be any of them, and each plays the part differently.
          </p>
        </superfamous-box>

        <superfamous-top-friends />

        <superfamous-box
          title="Friend Comments"
          tone="accent"
          data-testid="superfamous-comments"
        >
          <p class="font-bold">
            Displaying {{ store.friendComments.length }} of
            {{ store.friendComments.length }} comments
          </p>
          <ul class="mt-1 flex flex-col gap-1">
            <li
              v-for="entry in store.friendComments"
              :key="entry.slot.id"
              class="flex gap-2 bg-accent/10 p-1.5"
            >
              <span
                class="block size-10 shrink-0 overflow-hidden border border-base-300 bg-base-200"
              >
                <img
                  v-if="entry.art"
                  :src="entry.art"
                  alt=""
                  class="size-full object-cover object-top"
                />
              </span>
              <p class="min-w-0">
                <span class="font-bold">{{ entry.name }}</span>
                <span class="opacity-70"> · {{ entry.slot.label }}</span>
                <br />
                {{ entry.slot.comment }}
              </p>
            </li>
          </ul>
          <p class="mt-1 opacity-70">
            Headlines and table chat will post here during a game.
          </p>
        </superfamous-box>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useUserStore } from '~/stores/userStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { SF_NPC_DECK, sfPortrait } from '~/utils/superfamous/deck'
import { SF_MENU } from '~/utils/superfamous/frontEnd'
import { sfFormArt } from '~/utils/superfamous/starter'

const store = useSuperfamousStore()
const userStore = useUserStore()
const artStore = useSuperfamousArtStore()
const splashArt = computed(
  () => artStore.src('splash') ?? artStore.src('splash-plain'),
)
const avatarArt = computed(() => artStore.src('avatar'))
const menu = computed(() =>
  SF_MENU.map((entry) => ({
    ...entry,
    art: artStore.src(`menu-${entry.id}`),
  })),
)
const me = computed(() => store.myStarter)
const meArt = computed(() =>
  me.value ? sfFormArt(me.value.npc.signature, 1, 'hero').url : null,
)
const details = computed(() => [
  { label: 'Status', value: 'Nobody' },
  { label: 'Here for', value: 'Fame' },
  { label: 'Renown', value: '0 fans' },
  ...(me.value
    ? [
        {
          label: 'Starts with',
          value: me.value.attributes
            .map((entry) => entry.name + ' ' + entry.level)
            .join(', '),
        },
      ]
    : []),
  { label: 'Players', value: '2 to 4, against the CPU or friends' },
  { label: 'A game', value: 'Eight rounds, about 20 minutes' },
])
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
