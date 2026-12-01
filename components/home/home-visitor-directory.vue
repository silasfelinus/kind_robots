<template>
  <div class="visitor-home flex h-full min-h-0 flex-col gap-2 overflow-hidden">
    <div class="kr-panes visitor-layout min-h-0 gap-2">
      <section
        id="visitor-featured"
        aria-label="Featured experiences"
        class="visitor-featured relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100/95 p-3"
      >
        <div class="kr-pane-scroll min-h-0 pr-1 pb-16">
          <button
            type="button"
            class="visitor-mission-trigger group mx-auto mb-3 flex w-full cursor-pointer items-center justify-center rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            aria-haspopup="dialog"
            aria-label="A note from the developer, supporting Against Malaria Foundation"
            title="Open the developer's note"
            data-testid="visitor-mission-trigger"
            @click="missionDialog?.showModal()"
          >
            <img
              v-if="!missionArtUnavailable"
              src="/images/home/developer-envelope.png"
              alt=""
              width="1536"
              height="1024"
              class="visitor-mission-invitation object-contain"
              @error="missionArtUnavailable = true"
            />
            <span
              v-else
              class="rounded-xl border border-primary/40 bg-base-200 px-4 py-3 text-center font-serif font-bold text-primary"
            >
              A note from the developer
            </span>
          </button>
          <Teleport to="body">
            <component
              :is="amiButterflyEffect"
              v-if="butterfliesReleased && amiButterflyEffect"
            />
          </Teleport>
          <header
            class="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2"
          >
            <div>
              <h2 class="font-serif text-lg font-black">
                Featured experiences
              </h2>
              <p class="text-xs opacity-65">A handpicked tour of Kind Robots</p>
            </div>
            <div class="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
              <button
                v-if="admin"
                type="button"
                class="text-xs font-bold text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                @click="$emit('openDashboard')"
              >
                Admin dashboard →
              </button>
              <NuxtLink
                to="/navigation"
                class="text-xs font-bold text-primary hover:underline"
              >
                All destinations →
              </NuxtLink>
            </div>
          </header>
          <div
            v-if="!showPosters"
            class="visitor-featured-grid grid grid-cols-1 gap-2"
          >
            <article
              v-for="feature in features"
              :key="feature.route"
              class="visitor-feature-card group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-base-300 bg-base-200 transition duration-300 hover:-translate-y-0.5 hover:border-primary/70 hover:shadow-xl"
              :class="{
                'visitor-feature-card--lead':
                  feature.route === '/play/slime-city',
              }"
              :style="featureStyle(feature)"
            >
              <NuxtLink
                :to="feature.route"
                class="flex min-w-0 flex-1 flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div
                  class="visitor-feature-art relative aspect-[16/11] overflow-hidden bg-neutral"
                >
                  <div
                    v-if="
                      feature.montage?.length && !hasCuratedFeatureHero(feature)
                    "
                    role="img"
                    :aria-label="feature.title + ' illustrated game art'"
                    class="visitor-montage grid h-full w-full grid-cols-3 overflow-hidden"
                    :class="{
                      'visitor-montage--arcade':
                        feature.route === '/play/arcade',
                    }"
                  >
                    <img
                      v-for="src in feature.montage"
                      :key="src"
                      :src="src"
                      alt=""
                      loading="lazy"
                      class="h-full w-full min-w-0 object-cover"
                    />
                  </div>
                  <img
                    v-else-if="featureArt(feature)"
                    :src="featureArt(feature)"
                    :alt="feature.title + ' cover artwork'"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div
                    v-else
                    class="flex h-full items-center justify-center bg-linear-to-br from-indigo-950 via-fuchsia-950 to-slate-950 p-4 text-center text-white"
                  >
                    <span class="font-serif text-2xl font-black">
                      {{ feature.title }}
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute inset-0 bg-linear-to-t from-black/95 via-black/25 to-transparent"
                  />
                  <span
                    class="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-md border border-white/30 bg-black/55 px-2 py-1 text-[0.65rem] font-bold text-white backdrop-blur-sm"
                  >
                    {{ feature.tag }}
                  </span>
                  <div class="absolute inset-x-0 bottom-0 p-3 text-white">
                    <h3
                      class="visitor-feature-title font-serif text-2xl font-black leading-none drop-shadow-lg"
                    >
                      {{ feature.title }}
                    </h3>
                  </div>
                </div>
                <div
                  class="flex min-w-0 items-center justify-between gap-2 px-3 py-2.5"
                >
                  <p
                    class="line-clamp-2 min-w-0 text-xs leading-relaxed opacity-75"
                  >
                    {{ feature.description }}
                  </p>
                  <span
                    aria-hidden="true"
                    class="shrink-0 text-lg font-black text-primary transition group-hover:translate-x-0.5"
                    >↗</span
                  >
                </div>
              </NuxtLink>
            </article>
          </div>
          <div
            v-else
            class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-3"
            data-testid="visitor-poster-gallery"
          >
            <button
              v-for="view in advertStore.posters"
              :key="view.poster.slug"
              type="button"
              aria-haspopup="dialog"
              class="group min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-200 p-1.5 transition hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              :aria-label="`About ${view.poster.name}`"
              @click="openPoster(view.poster)"
            >
              <advert-poster :poster="view.poster" :images="view.images" />
              <p
                class="truncate px-1 py-1 text-sm font-bold group-hover:text-primary"
              >
                {{ view.poster.name }}
              </p>
            </button>
          </div>
        </div>
        <button
          type="button"
          class="absolute right-4 bottom-4 z-20 grid size-12 place-items-center rounded-full border border-primary/40 bg-primary text-primary-content shadow-lg transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          :aria-label="showPosters ? 'Show experiences' : 'Show posters'"
          :title="showPosters ? 'Show experiences' : 'Show posters'"
          :aria-pressed="showPosters"
          data-testid="visitor-poster-toggle"
          @click="showPosters = !showPosters"
        >
          <icon
            :name="showPosters ? 'kind-icon:grid' : 'kind-icon:gallery'"
            class="size-6"
            aria-hidden="true"
          />
        </button>
      </section>
    </div>
    <dialog
      ref="missionDialog"
      class="visitor-mission-dialog"
      aria-labelledby="visitor-mission-title"
      data-testid="visitor-mission-dialog"
      @click.self="missionDialog?.close()"
    >
      <div class="relative">
        <button
          type="button"
          class="btn btn-circle btn-ghost absolute top-2 right-2 z-10"
          aria-label="Close developer note"
          @click="missionDialog?.close()"
        >
          <span aria-hidden="true" class="text-2xl leading-none">×</span>
        </button>
        <section
          aria-label="Against Malaria Foundation"
          class="visitor-mission mx-auto w-full overflow-hidden"
        >
          <div class="visitor-mission-ribbon" aria-hidden="true" />
          <div class="visitor-mission-letter">
            <div class="visitor-mission-sender">
              <div class="visitor-mission-stamp">
                <user-avatar
                  :user-id="1"
                  username="Silas Knight"
                  class="size-full"
                />
              </div>
              <div
                class="visitor-mission-actions"
                role="group"
                aria-label="Postcard actions"
              >
                <button
                  type="button"
                  class="visitor-mission-action"
                  :aria-pressed="butterfliesReleased"
                  :aria-label="
                    butterfliesReleased
                      ? 'Let the butterflies rest'
                      : 'Release the butterflies'
                  "
                  :title="
                    butterfliesReleased
                      ? 'Let the butterflies rest'
                      : 'Release the butterflies'
                  "
                  @click="toggleAmiButterflies"
                >
                  <icon
                    name="kind-icon:butterfly"
                    class="size-8"
                    aria-hidden="true"
                  />
                </button>
                <a
                  href="https://www.againstmalaria.com/amibot"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="visitor-mission-action"
                  aria-label="Fight malaria: Donate directly (opens in a new tab)"
                  title="Donate directly to Against Malaria"
                >
                  <icon
                    name="kind-icon:hand-heart"
                    class="size-8"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
            <div class="visitor-mission-copy min-w-0">
              <h2
                id="visitor-mission-title"
                class="font-serif text-2xl font-black leading-tight"
              >
                A note from the developer:
              </h2>
              <button
                v-if="canEditPostcard"
                type="button"
                class="kr-btn-ghost-xs mt-2"
                data-testid="developer-postcard-edit"
                :disabled="
                  tutorialNotesStore.loading || tutorialNotesStore.saving
                "
                @click="togglePostcardEditor"
              >
                {{ editingPostcard ? 'Close editor' : 'Write / edit' }}
              </button>
              <div
                v-if="canEditPostcard && editingPostcard"
                class="mt-3 space-y-2"
              >
                <label
                  for="developer-postcard-draft"
                  class="block text-sm font-bold"
                >
                  Your homepage note
                </label>
                <textarea
                  id="developer-postcard-draft"
                  v-model="postcardDraft"
                  maxlength="5000"
                  rows="9"
                  class="textarea textarea-bordered w-full"
                />
                <p class="text-xs text-base-content/65">
                  {{ postcardDraft.length }}/5000 characters. Drafts are
                  private. Publishing updates the note and its signature date.
                </p>
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline"
                    :disabled="tutorialNotesStore.saving"
                    data-testid="developer-postcard-save-draft"
                    @click="savePostcard('draft')"
                  >
                    Save draft
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    :disabled="
                      tutorialNotesStore.saving || !postcardDraft.trim()
                    "
                    data-testid="developer-postcard-publish"
                    @click="savePostcard('publish')"
                  >
                    Publish note
                  </button>
                </div>
              </div>
              <template v-if="canEditPostcard">
                <p
                  v-if="tutorialNotesStore.error"
                  class="mt-2 text-sm text-error"
                  role="alert"
                >
                  {{ tutorialNotesStore.error }}
                </p>
                <p
                  v-if="tutorialNotesStore.notice"
                  class="mt-2 text-sm text-success"
                  role="status"
                >
                  {{ tutorialNotesStore.notice }}
                </p>
              </template>
              <div class="mt-3 space-y-3">
                <p
                  v-for="(paragraph, index) in founderNoteParagraphs"
                  :key="index"
                  class="whitespace-pre-wrap"
                >
                  {{ paragraph }}
                </p>
                <p
                  class="font-serif font-bold italic"
                  data-testid="developer-postcard-signature"
                >
                  Silas Knight {{ founderNoteDate }}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </dialog>
    <dialog
      ref="launchDialog"
      class="visitor-poster-dialog"
      aria-labelledby="visitor-launch-title"
      aria-describedby="visitor-launch-description"
      data-testid="visitor-poster-launch"
      @close="selectedPoster = null"
      @click.self="launchDialog?.close()"
    >
      <div
        v-if="selectedPoster && selectedPosterView"
        class="visitor-poster-lightbox relative flex flex-col gap-2"
      >
        <h2 id="visitor-launch-title" class="sr-only">
          {{ selectedPoster.name }}
        </h2>
        <p id="visitor-launch-description" class="sr-only">
          {{ selectedPoster.copy.blurb }}
        </p>
        <advert-poster
          :poster="selectedPoster"
          :images="selectedPosterView.images"
          :register-for-export="false"
        />
        <button
          type="button"
          class="btn btn-circle btn-neutral absolute top-2 right-2 z-10 shadow-lg"
          aria-label="Close poster"
          @click="launchDialog?.close()"
        >
          <span aria-hidden="true" class="text-2xl leading-none">×</span>
        </button>
        <NuxtLink
          :to="advertPlayPath(selectedPoster)"
          class="btn btn-primary w-full"
          :aria-label="`Visit ${selectedPoster.name}`"
          @click="launchDialog?.close()"
        >
          Visit
        </NuxtLink>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useAdvertStore } from '@/stores/advertStore'
import { useTutorialNotesStore } from '@/stores/tutorialNotesStore'
import { useUserStore } from '@/stores/userStore'
import { getAnimationEffectComponent } from '@/components/screenfx/effect-component-registry'
import {
  DEFAULT_PREFERENCES,
  useAnimationPreferenceStore,
} from '@/stores/animationPreferenceStore'
import { advertPlayPath, type AdvertPoster } from '@/utils/adverts/posters'

const advertStore = useAdvertStore()
onMounted(() => void advertStore.loadPublicSelections())

defineProps<{ admin: boolean }>()
defineEmits<{ openDashboard: [] }>()

const POSTCARD_NOTE_KEY = '/developer-postcard'
const DEFAULT_POSTCARD_DATE = '11/30/2026'
const defaultFounderNote = `Kind Robots was founded on the belief that AI can be used to benefit humanity.  Everything on this site is free and under active development.

Our main purpose is to generate funds for Against Malaria (chosen because they were reported to be the mathematically optimal way to turn donations into human lives). Every $2 buys one mosquito net, which helps a family in need for three months. That cost can be a tiny thing for some of us and a large impact for others. Even without a donation, you can help by playing our games, sharing links, and discussing us on social media.

With the current climate being so aggressively anti-ai (with some very valid reasons), I've been hesitant to share this project extensively. But I do believe that LLMs are the inevitable future, and we are the ones with the power to steer it to benefit humanity.

Poke around. Explore. Enjoy this experience, and this life.`

const tutorialNotesStore = useTutorialNotesStore()
const userStore = useUserStore()
const canEditPostcard = computed(
  () => userStore.isAdmin && userStore.userId === 1,
)
const editingPostcard = ref(false)
const postcardDraft = ref('')
const founderNote = computed(
  () => tutorialNotesStore.publicNotes[POSTCARD_NOTE_KEY] || defaultFounderNote,
)
const founderNoteParagraphs = computed(() => founderNote.value.split('\n\n'))
const founderNoteDate = computed(() => {
  const publishedAt = tutorialNotesStore.publishedDates[POSTCARD_NOTE_KEY]
  if (!publishedAt) return DEFAULT_POSTCARD_DATE
  const date = new Date(publishedAt)
  if (!Number.isFinite(date.getTime())) return DEFAULT_POSTCARD_DATE
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
})

onMounted(() => void tutorialNotesStore.loadPublic(POSTCARD_NOTE_KEY))

watch(canEditPostcard, (allowed) => {
  if (allowed) return
  editingPostcard.value = false
  postcardDraft.value = ''
})

async function togglePostcardEditor(): Promise<void> {
  if (!canEditPostcard.value) return
  if (editingPostcard.value) {
    editingPostcard.value = false
    return
  }
  const note = await tutorialNotesStore.loadEditor(POSTCARD_NOTE_KEY)
  if (!note || !canEditPostcard.value) return
  postcardDraft.value = note.draftText ?? founderNote.value
  editingPostcard.value = true
}

async function savePostcard(action: 'draft' | 'publish'): Promise<void> {
  if (!canEditPostcard.value) return
  const success = await tutorialNotesStore.save(
    POSTCARD_NOTE_KEY,
    postcardDraft.value,
    action,
  )
  if (success && action === 'publish') editingPostcard.value = false
}

const preferenceStore = useAnimationPreferenceStore()
const butterfliesReleased = ref(false)
const missionDialog = ref<HTMLDialogElement | null>(null)
const missionArtUnavailable = ref(false)
const amiButterflyEffect = getAnimationEffectComponent('butterfly-animation')

function toggleAmiButterflies(): void {
  if (!butterfliesReleased.value && preferenceStore.butterflies.count === 0) {
    preferenceStore.updateButterflies({
      count: DEFAULT_PREFERENCES.butterflies.count,
    })
  }
  butterfliesReleased.value = !butterfliesReleased.value
  missionDialog.value?.close()
}

const showPosters = ref(false)
const selectedPoster = ref<AdvertPoster | null>(null)
const launchDialog = ref<HTMLDialogElement | null>(null)
const selectedPosterView = computed(() =>
  advertStore.posters.find(
    (view) => view.poster.slug === selectedPoster.value?.slug,
  ),
)

async function openPoster(poster: AdvertPoster): Promise<void> {
  selectedPoster.value = poster
  await nextTick()
  launchDialog.value?.showModal()
}

type FeaturedExperience = {
  title: string
  tag: string
  category: 'play' | 'create' | 'learn'
  route: string
  image?: string
  posterSlug?: string
  montage?: readonly string[]
  description: string
}

const features: FeaturedExperience[] = [
  {
    title: 'Slime City',
    posterSlug: 'slime-city',
    tag: 'Tactical card battles · Sign in',
    category: 'play',
    route: '/play/slime-city',
    image: '/images/slime-city/slime-city-01-radioactive-gutter-desktop.webp',
    description:
      'Lead six mutant crews in tactical card battles, evolve your deck and climb the Tower.',
  },
  {
    title: 'The Arcade',
    tag: 'Arcade collection',
    category: 'play',
    route: '/play/arcade',
    posterSlug: 'arcade',
    montage: [
      '/images/arcade/games/zuzu-ghost-trail-title.webp',
      '/images/arcade/games/prize-show-panic-title.webp',
      '/images/arcade/games/zuzu-last-bell-title.webp',
    ],
    description:
      'Discover original arcade games, chase high scores and master quick-fire challenges.',
  },
  {
    title: 'Chessweeper',
    posterSlug: 'chessweeper',
    tag: 'Chess & puzzle action',
    category: 'play',
    route: '/play/chessweeper',
    image: '/chessweeper/link-preview.webp',
    description:
      'Outsmart rival kings, uncover hidden mines and dodge spinning sawblades.',
  },
  {
    title: 'Hopeful Hues',
    tag: 'Match-three puzzle',
    category: 'play',
    route: '/play/hopeful-hues',
    image: '/hopeful-hues/front/highlight.webp',
    description:
      'Restore color to a grey world by matching tiles, with the freedom to undo moves.',
  },
  {
    title: 'Bespoke Abode',
    tag: 'Isometric decorating',
    category: 'play',
    route: '/play/bespoke-abode',
    image: '/bespoke-abode/front/highlight.webp',
    description:
      'Design, dye and arrange dream rooms in six styles, then enter weekly themed contests.',
  },
  {
    title: 'Prom of Doom',
    posterSlug: 'prom-of-doom',
    tag: 'Superhero adventure',
    category: 'play',
    route: '/play/comet-city-academy',
    image: '/comet-city-academy/front/home-brawl-03.webp',
    description:
      'Choose your superpower, balance school life with heroics and survive prom night.',
  },
  {
    title: 'Space Couch',
    posterSlug: 'space-couch',
    tag: 'Science-fiction comedy',
    category: 'play',
    route: '/play/game-of-captains',
    image: '/game-of-captains/front/dashboard-highlight.webp',
    description:
      'Command a crew of four eccentric spacers through a galaxy of ridiculous encounters.',
  },
  {
    title: 'Hybridizer',
    posterSlug: 'hybridizer',
    tag: 'Creature fusion · Browse free',
    category: 'play',
    route: '/play/hybridizer',
    montage: [
      '/api/art/images/258076/file',
      '/api/art/images/258083/file',
      '/api/art/images/258078/file',
    ],
    description:
      'Fuse animals, plants and monsters into bizarre new species, then combine your creations again.',
  },
  {
    title: 'Terrors on Crystal Street',
    posterSlug: 'crystal-street',
    tag: 'Horror comedy',
    category: 'play',
    route: '/play/crystal-street',
    image: '/api/art/images/272634/file',
    description:
      'Survive Halloween week in 1986 as familiar nightmares invade your neighborhood.',
  },
  {
    title: 'Emperor of Dust',
    posterSlug: 'emperor-of-dust',
    tag: 'Strategy adventure',
    category: 'play',
    route: '/play/emperor-of-dust',
    image: '/emperor-of-dust/intro/fortress.webp',
    description:
      'Lead a wasteland settlement, dispatch your followers and make choices that shape its future.',
  },
  {
    title: 'Save the Plumber',
    posterSlug: 'save-the-plumber',
    tag: 'Platform adventure',
    category: 'play',
    route: '/play/save-the-plumber',
    image: '/save-the-plumber/maps/world-1.webp',
    description:
      'Race through eight strange worlds to rescue your plumber from peril.',
  },
  {
    title: 'Rainbow Bullet Hell Space Princess',
    posterSlug: 'rainbow-princess',
    tag: 'Bullet-hell shooter',
    category: 'play',
    route: '/play/rainbow-bullet-hell-space-princess',
    image: '/rainbow-princess-art/hero-pearl-palace.webp',
    description:
      'Pilot a starfighter through aquatic alien fleets and spectacular boss battles.',
  },
  {
    title: 'Zuzu Pinball',
    tag: 'Haunted pinball',
    category: 'play',
    route: '/play/zuzu-pinball',
    image: '/zuzu-pinball/last-bell-cover.webp',
    description:
      'Ring the Last Bell, confront the River Croc and chase high scores on a 3D pinball table.',
  },
  {
    title: 'Zuzu: Shifting Lands',
    posterSlug: 'shifting-lands',
    tag: 'Board adventure',
    category: 'play',
    route: '/play/zuzu-shifting-lands',
    image: '/shifting-lands/cards/the-map-in-ashes.webp',
    description:
      'Explore a shifting world, meet strange travelers and risk your fate on the roll of the dice.',
  },
  {
    title: 'Zuzu Gamebook',
    posterSlug: 'zuzu-gamebook',
    tag: 'Interactive fiction',
    category: 'play',
    route: '/play/zuzu-gamebook',
    image: '/zuzu-gamebook/scenes/waterhole.webp',
    description:
      'Guide a koala ronin through illustrated encounters, dice rolls and branching stories.',
  },
  {
    title: 'Ecotone: Weird Humboldt',
    posterSlug: 'ecotone',
    tag: 'Comedy-horror adventure',
    category: 'play',
    route: '/play/ecotone',
    image: '/ecotone/title/key-art.webp',
    description:
      'Navigate a bizarre Humboldt festival weekend where your choices shape what happens next.',
  },
  {
    title: 'Downward Mobility',
    tag: 'Interactive satire',
    category: 'play',
    route: '/play/shifting-desks',
    posterSlug: 'the-elevator-only-goes-down',
    image: '/api/art/images/272631/file',
    description:
      'Navigate office politics, absurd dilemmas and the hazards of your first 90-day review.',
  },
  {
    title: 'Cthulhuquarium',
    posterSlug: 'aquarium',
    tag: 'Idle aquarium',
    category: 'play',
    route: '/play/aquarium',
    image: '/images/channels/admin/aquarium.webp',
    description:
      'Collect strange aquatic creatures and cultivate an increasingly eldritch aquarium.',
  },
  {
    title: 'Memory Dungeon',
    posterSlug: 'memory-dungeon',
    tag: 'Memory roguelite',
    category: 'play',
    route: '/play/memory',
    image: '/memory-dungeon/link-preview.webp',
    description:
      "Match cards to survive strange realms, unlock rewards and discover the dungeon's secrets.",
  },
  {
    title: 'Mandarin Tutor',
    tag: 'Language learning',
    category: 'learn',
    route: '/play/mandarin',
    image: '/images/mandarin-tutor/cards/v2/f24c02b7272a3d3004079114.webp',
    description:
      'Explore how Chinese characters work and build your Mandarin skills through practice.',
  },
  {
    title: 'Kind Robots Pinball',
    tag: 'Arcade pinball',
    category: 'play',
    route: '/play/arcade?game=kind-pinball',
    image: '/images/arcade/games/kind-pinball-title.webp',
    description:
      'Launch into AMI Village Rescue and chase high scores on an original pinball table.',
  },
]

function posterForFeature(feature: FeaturedExperience) {
  return advertStore.posters.find(
    (view) => view.poster.slug === feature.posterSlug,
  )
}

function hasCuratedFeatureHero(feature: FeaturedExperience): boolean {
  const view = posterForFeature(feature)
  const hero = view?.poster.hero
  return Boolean(
    hero && view?.images[hero.key] && view.images[hero.key] !== hero.defaultSrc,
  )
}

function featureArt(feature: FeaturedExperience): string | undefined {
  if (feature.route === '/play/slime-city') return feature.image
  const view = posterForFeature(feature)
  return (
    (view?.poster.hero && view.images[view.poster.hero.key]) || feature.image
  )
}

function featureStyle(feature: FeaturedExperience) {
  const accent = posterForFeature(feature)?.poster.palette.a1
  return accent ? { '--visitor-accent': accent } : undefined
}
</script>

<style scoped>
.visitor-home {
  container-type: inline-size;
}

.visitor-poster-dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 1rem;
  border: 0;
  overflow: hidden;
  background: transparent;
  color: inherit;
}

.visitor-poster-dialog[open] {
  display: grid;
  place-items: center;
}

.visitor-poster-dialog::backdrop {
  background: rgb(0 0 0 / 85%);
}

.visitor-poster-lightbox {
  width: min(100%, calc(80vh - 4.8rem));
  width: min(100%, calc(80dvh - 4.8rem));
}

.visitor-layout {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}

.visitor-mission-trigger {
  max-width: 13rem;
  min-height: 2.75rem;
}

.visitor-mission-invitation {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 0.35rem;
  filter: drop-shadow(0 0.25rem 0.35rem rgb(0 0 0 / 25%));
}

@media (prefers-reduced-motion: no-preference) {
  .visitor-mission-invitation {
    transition:
      transform 180ms ease,
      filter 180ms ease;
  }

  .visitor-mission-trigger:hover .visitor-mission-invitation,
  .visitor-mission-trigger:focus-visible .visitor-mission-invitation {
    transform: translateY(-2px) rotate(-2deg);
    filter: drop-shadow(0 0.4rem 0.55rem rgb(0 0 0 / 30%));
  }
}

.visitor-mission-dialog {
  position: fixed;
  inset: 0;
  width: min(calc(100% - 1.5rem), 64rem);
  max-height: calc(100% - 2rem);
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 0.75rem;
  overflow: auto;
  background: transparent;
  color: inherit;
}

.visitor-mission-dialog::backdrop {
  background: rgb(0 0 0 / 70%);
}

.visitor-mission {
  max-width: 64rem;
  border: 1px solid
    color-mix(in srgb, var(--color-primary) 32%, var(--color-base-300));
  border-radius: 0.75rem;
  background: var(--color-base-100);
  box-shadow: 0 0.35rem 1.2rem
    color-mix(in srgb, var(--color-base-content) 12%, transparent);
}

.visitor-mission-ribbon {
  height: 0.45rem;
  background: repeating-linear-gradient(
    125deg,
    #bc526b 0 0.65rem,
    var(--color-base-100) 0.65rem 1.15rem,
    #5385a9 1.15rem 1.8rem,
    var(--color-base-100) 1.8rem 2.3rem
  );
}

.visitor-mission-letter {
  display: grid;
  gap: 1rem;
  padding: clamp(0.85rem, 2.5cqi, 1.75rem);
  padding-top: 3rem;
  background: radial-gradient(
    ellipse at top left,
    color-mix(in srgb, var(--color-primary) 8%, transparent),
    transparent 70%
  );
}

.visitor-mission-sender {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.visitor-mission-stamp {
  width: 5.5rem;
  aspect-ratio: 1;
  padding: 0.35rem;
  border: 2px dashed var(--color-base-300);
  background: var(--color-base-100);
  box-shadow: 0 0.2rem 0.4rem
    color-mix(in srgb, var(--color-base-content) 12%, transparent);
}

.visitor-mission-stamp :deep(img) {
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: 0.2rem;
}

.visitor-mission-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
}

.visitor-mission-action {
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  border-radius: 0.5rem;
  color: var(--color-primary);
  cursor: pointer;
}

.visitor-mission-action:hover,
.visitor-mission-action[aria-pressed='true'] {
  background: color-mix(in srgb, var(--color-primary) 12%, transparent);
}

.visitor-mission-action:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.visitor-mission-copy {
  font-size: 1rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

@container (min-width: 36rem) {
  .visitor-mission-letter {
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 1.5rem;
  }

  .visitor-mission-sender {
    flex-direction: column;
    justify-content: flex-start;
    padding-inline-end: 0.75rem;
    border-inline-end: 1px dashed var(--color-base-300);
  }
}

.visitor-feature-card {
  isolation: isolate;
}

.visitor-feature-art::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  border: 1px solid
    color-mix(in srgb, var(--visitor-accent, white) 38%, transparent);
  border-radius: inherit;
}

.visitor-feature-card:hover .visitor-feature-title {
  color: var(--visitor-accent, white);
}

.visitor-montage--arcade {
  gap: 0.65rem;
  padding: 0.85rem;
  background: radial-gradient(circle at 50% 0%, #79255c, #101027 76%);
}

.visitor-montage--arcade img {
  border: 1px solid rgb(255 255 255 / 40%);
  border-radius: 0.5rem;
  box-shadow: 0 0.75rem 1.5rem rgb(0 0 0 / 55%);
  transform: rotate(-5deg) translateY(7%);
}

.visitor-montage--arcade img:nth-child(2) {
  transform: rotate(4deg) translateY(-3%) scale(1.07);
}

.visitor-montage--arcade img:nth-child(3) {
  transform: rotate(7deg) translateY(9%);
}

@container (min-width: 36rem) {
  .visitor-featured-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .visitor-feature-card--lead {
    grid-column: span 2;
  }

  .visitor-feature-card--lead .visitor-feature-art {
    aspect-ratio: 16 / 7;
  }

  .visitor-feature-card--lead .visitor-feature-title {
    font-size: 2.75rem;
  }
}

@container (min-width: 56rem) {
  .visitor-featured-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-content: start;
  }

  .visitor-featured-grid h3 {
    font-size: 1rem;
    line-height: 1.35;
  }

  .visitor-featured-grid article p {
    font-size: 0.8125rem;
    line-height: 1.4;
  }
}
@container (min-width: 84rem) {
  .visitor-featured-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
