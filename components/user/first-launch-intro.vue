<template>
  <step-dialog
    :open="introStore.isOpen"
    :steps="steps"
    eyebrow="Kind Robots"
    finish-label="Done"
    @close="dismiss"
  >
    <template #step="{ step, close }">
      <ul
        v-if="step.key === 'games'"
        class="mx-auto mt-4 grid max-w-xl grid-cols-3 gap-2 sm:gap-3"
      >
        <li v-for="game in games" :key="game.to" class="min-w-0">
          <NuxtLink
            :to="game.to"
            class="group flex h-full flex-col overflow-hidden rounded-xl border border-base-300 bg-base-200 text-base-content hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            @click="close('completed')"
          >
            <img
              :src="game.image"
              alt=""
              class="aspect-square w-full object-cover sm:aspect-[4/3]"
              decoding="async"
            />
            <span
              class="flex grow items-center justify-center px-1 py-2 text-center text-sm leading-tight font-bold sm:text-base"
            >
              {{ game.title }}
            </span>
          </NuxtLink>
        </li>
      </ul>

      <div v-else-if="step.key === 'holodeck'" class="mt-4 flex justify-center">
        <a
          href="https://holodeck.kindrobots.org"
          class="btn btn-primary"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Holodeck
        </a>
      </div>

      <div
        v-else-if="step.key === 'support'"
        class="mt-4 flex flex-wrap justify-center gap-2"
      >
        <a
          :href="FUNDRAISER_URL"
          class="btn btn-primary"
          target="_blank"
          rel="noopener noreferrer"
        >
          See the fundraiser
        </a>
        <a
          href="https://www.linkedin.com/in/silas-knight/"
          class="btn btn-outline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Silas on LinkedIn
        </a>
      </div>
    </template>
  </step-dialog>
</template>

<script setup lang="ts">
import { useAccountStore } from '@/stores/accountStore'
import { useIntroStore } from '@/stores/introStore'
import { FUNDRAISER_URL } from '@/utils/supportShare'

const introStore = useIntroStore()
const accountStore = useAccountStore()

const games = [
  {
    title: 'Slime City',
    to: '/play/slime-city',
    image: '/welcome-tour/slime-city.webp',
  },
  {
    title: 'Memory Dungeon',
    to: '/play/memory',
    image: '/memory-dungeon/front/hero.webp',
  },
  {
    title: 'Checkmate Chaos',
    to: '/play/checkmate-chaos',
    image: '/welcome-tour/checkmate-chaos.webp',
  },
]

const steps = [
  {
    key: 'welcome',
    title: 'Play, make, do good',
    image: '/welcome-tour/kind-robots.webp',
    imageAlt: 'Two colorful robots share a table beneath a rainbow',
    body: 'Kind Robots makes free games and creative tools with AI. Our mission is to turn imagination into real-world good by helping protect families from malaria.',
  },
  {
    key: 'games',
    title: 'Pick a game',
    body: 'Build a slime deck, brave a memory dungeon, or play chess with a twist.',
  },
  {
    key: 'holodeck',
    title: 'Step into Holodeck',
    image: '/welcome-tour/holodeck.webp',
    imageAlt: 'The 3D Holodeck launch hub',
    body: 'Explore the Kind Robots 3D world in your browser or step inside with a VR headset.',
  },
  {
    key: 'support',
    title: 'Help fight malaria',
    image: '/welcome-tour/fundraiser.webp',
    imageAlt: 'A rainbow butterfly above a field of wildflowers',
    body: 'Playing is free. If you want to help, donations go directly to the Against Malaria Foundation to fund mosquito nets.',
  },
]

function dismiss(): void {
  introStore.close()
  void accountStore.setIntroDismissed(true)
}
</script>
