<!-- /components/content/user/first-launch-intro.vue -->
<template>
  <step-dialog :open="introStore.isOpen" :steps="steps" @close="dismiss">
    <template #step="{ step: current, close }">
      <ul
        v-if="itemsFor(current.key)"
        class="mx-auto mt-4 grid max-w-md grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <li
          v-for="item in itemsFor(current.key)"
          :key="item.label"
          class="flex flex-col items-center gap-1 kr-panel-muted-compact-xs text-center"
        >
          <Icon :name="item.icon" class="kr-icon-5 text-secondary" />
          <span class="kr-text-bold-xs">{{ item.label }}</span>
        </li>
      </ul>

      <div
        v-if="linksFor(current.key)"
        class="mx-auto mt-5 flex max-w-md flex-col gap-2"
      >
        <NuxtLink
          v-for="link in linksFor(current.key)"
          :key="link.to"
          :to="link.to"
          class="btn btn-outline btn-sm justify-start rounded-xl"
          @click="close('completed')"
        >
          <Icon :name="link.icon" class="kr-icon-4" />
          {{ link.label }}
        </NuxtLink>
      </div>
    </template>
  </step-dialog>
</template>

<script setup lang="ts">
// /components/content/user/first-launch-intro.vue
//
// Dismissible, re-openable first-launch walkthrough (interface-vision/t-014):
// what Kind Robots is, karma vs mana, the seven object types, and where to
// start. Dismissal persists on the User record via accountStore so it
// follows the account across devices; useIntroStore.open() re-opens it from
// the user dashboard at any time.
import { useAccountStore } from '@/stores/accountStore'
import { useIntroStore } from '@/stores/introStore'

type IntroLink = { to: string; label: string; icon: string }
type IntroItem = { label: string; icon: string }

type IntroStep = {
  key: string
  title: string
  icon: string
  body: string
  items?: IntroItem[]
  links?: IntroLink[]
}

const introStore = useIntroStore()
const accountStore = useAccountStore()

const steps: IntroStep[] = [
  {
    key: 'welcome',
    title: 'Welcome to Kind Robots',
    icon: 'kind-icon:sparkles',
    body: 'A socially conscious suite of AI-supported creativity tools. Build dreams, characters, and stories with AI, and a share of everything Kind Robots earns goes to our anti-malaria fundraiser — creativity that turns into good in the world.',
  },
  {
    key: 'karma',
    title: 'Karma and mana',
    icon: 'kind-icon:jellybean',
    body: 'Karma is your standing on the site — it only ever grows, earned by creating, sharing, and discovering. Mana is your usage budget for AI generation — it refills on its own schedule and has a cap, so it can run low and recover. Karma is a record; mana is a resource.',
  },
  {
    key: 'kinds',
    title: 'Seven kinds of things to build',
    icon: 'kind-icon:bot',
    body: 'Everything you make on Kind Robots is one of seven object types:',
    items: [
      { label: 'Bots', icon: 'kind-icon:bot' },
      { label: 'Dreams', icon: 'kind-icon:sparkles' },
      { label: 'Characters', icon: 'kind-icon:users' },
      { label: 'Scenarios', icon: 'kind-icon:map' },
      { label: 'Rewards', icon: 'kind-icon:gift' },
      { label: 'Facets', icon: 'kind-icon:tag' },
      { label: 'Projects', icon: 'kind-icon:folder' },
    ],
  },
  {
    key: 'start',
    title: 'Where to start',
    icon: 'kind-icon:compass',
    body: "Your dashboard is home base for karma, mana, achievements, and everything you've made. From there, jump into whichever of these calls to you first:",
    links: [
      { to: '/dreams', label: 'Start a Dream', icon: 'kind-icon:sparkles' },
      { to: '/art', label: 'Generate art', icon: 'kind-icon:palette' },
      { to: '/dashboard', label: 'Your dashboard', icon: 'kind-icon:settings' },
    ],
  },
]

function itemsFor(key: string): IntroItem[] | undefined {
  return steps.find((entry) => entry.key === key)?.items
}

function linksFor(key: string): IntroLink[] | undefined {
  return steps.find((entry) => entry.key === key)?.links
}

function dismiss(): void {
  introStore.close()
  void accountStore.setIntroDismissed(true)
}
</script>
