<template>
  <section
    class="wizbattle-arena relative min-h-0 overflow-hidden"
    aria-label="WizBattle"
    data-testid="wizbattle-arena"
    :data-at="at"
  >
    <div class="stage" :inert="at !== 'arena'">
      <canvas
        id="world"
        ref="canvas"
        tabindex="0"
        aria-label="The WizBattle arena. Escape opens the settings, with every key in them."
      />
    </div>

    <div
      v-if="at !== 'arena'"
      class="wizbattle-home absolute inset-0 z-10 flex flex-col items-center"
      data-testid="wizbattle-home"
      @keydown.esc="closeTutorial"
    >
      <img
        src="/wizbattle/wizbattle-splash.webp"
        alt=""
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div class="wizbattle-shade absolute inset-0" aria-hidden="true" />
      <div v-if="at === 'home'" class="wizbattle-head relative text-center">
        <h1>
          <img
            src="/title-art/arcade-wizbattle.webp"
            alt="WizBattle"
            class="wizbattle-title mx-auto"
          />
        </h1>
        <p class="wizbattle-line font-bold">
          {{
            invited
              ? 'A friend is waiting in the drain.'
              : 'Death is just your next mutation.'
          }}
        </p>
      </div>
      <p
        v-if="trouble && at === 'home'"
        class="wizbattle-note relative px-4 py-2"
        role="alert"
      >
        {{ trouble }}
      </p>
      <KrChoiceHand
        v-if="at === 'home'"
        class="wizbattle-hand relative w-full"
        :choices="ways"
        :deal-key="String(visits)"
        :animate="false"
        testid-prefix="wizbattle"
        @play="play"
      />
      <section
        v-else
        class="wizbattle-guide relative"
        aria-labelledby="wizbattle-guide-title"
        data-testid="wizbattle-tutorial"
      >
        <header class="flex items-center justify-between gap-2">
          <h2 id="wizbattle-guide-title" class="text-lg font-bold">
            How to play
          </h2>
          <button
            type="button"
            class="wizbattle-button btn"
            @click="closeTutorial"
          >
            Close
          </button>
        </header>
        <article
          :key="page"
          class="wizbattle-guide-page kr-scroll"
          aria-live="polite"
        >
          <img :src="lesson.image" :alt="lesson.alt" />
          <div>
            <p class="font-bold">{{ page + 1 }} / {{ lessons.length }}</p>
            <h3
              ref="lessonHeading"
              tabindex="-1"
              class="my-2 text-2xl font-bold"
            >
              {{ lesson.title }}
            </h3>
            <p v-for="paragraph in lesson.body" :key="paragraph" class="mb-2">
              {{ paragraph }}
            </p>
          </div>
        </article>
        <footer class="flex flex-wrap justify-between gap-2">
          <button
            type="button"
            class="wizbattle-button btn"
            :disabled="page === 0"
            @click="showLesson(page - 1)"
          >
            Previous
          </button>
          <button
            v-if="page < lessons.length - 1"
            type="button"
            class="wizbattle-button btn"
            @click="showLesson(page + 1)"
          >
            Next
          </button>
          <button
            v-else
            type="button"
            class="wizbattle-button btn"
            @click="closeTutorial"
          >
            Back to title
          </button>
        </footer>
      </section>
    </div>

    <p
      v-else-if="!news"
      class="wizbattle-note absolute inset-0 z-10 grid place-items-center text-xl font-bold"
      role="status"
    >
      Opening the drain...
    </p>

    <div
      v-else-if="news.people && (news.table || !store.signedIn)"
      class="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3"
    >
      <div
        class="wizbattle-note pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm"
      >
        <template v-if="news.table">
          <button
            type="button"
            class="wizbattle-button btn btn-sm"
            data-testid="wizbattle-invite"
            @click="invite(news.table)"
          >
            Invite a friend
          </button>
          <span v-if="sent" role="status" class="break-all">{{ sent }}</span>
          <span v-else>They need no account.</span>
        </template>
        <template v-else>
          <span>Sign in to open a match and invite friends.</span>
          <NuxtLink
            :to="{ path: '/login', query: { redirect: '/play/wizbattle' } }"
            class="wizbattle-button btn btn-sm"
          >
            Sign in
          </NuxtLink>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import { useWizBattleStore } from '~/stores/wizBattleStore'
import { canRenderWebGL } from '~/utils/arcade/games'
import type { WizNews, WizPlay, WizWay } from '~/utils/wizbattle/stage/play'

const { match = null } = defineProps<{ match?: string | null }>()

const store = useWizBattleStore()
const canvas = ref<HTMLCanvasElement | null>(null)
const at = ref<'home' | 'arena' | 'tutorial'>('home')
const news = ref<WizNews | null>(null)
const trouble = ref('')
const sent = ref('')
const visits = ref(0)
let game: WizPlay | undefined
let gone = false
let chosen: (() => void) | undefined

const invited = computed(() => match)
const ways = computed<KrHandChoice[]>(() => [
  {
    id: 'start',
    label: 'Start a Game',
    hint: 'Set up a match with bots, friends, or both.',
    image: '/wizbattle/card-bots.webp',
    icon: '✦',
  },
  {
    id: 'join',
    label: 'Join a Game',
    hint: invited.value ? 'Accept your match invite.' : 'Find an open match.',
    image: '/wizbattle/card-people.webp',
    icon: '⚔',
  },
  {
    id: 'lab',
    label: 'Mutation Laboratory',
    hint: 'Try mutations and practice on dummies.',
    image: '/wizbattle/card-lab.webp',
    icon: '⚗',
  },
  {
    id: 'help',
    label: 'How to Play',
    hint: 'Learn the ropes in three pages.',
    image: '/wizbattle/card-friend.webp',
    icon: '?',
  },
])

const lessons = [
  {
    title: 'Set up your match',
    image: '/wizbattle/card-people.webp',
    alt: 'Two WizBattle fighters facing off in the slime-covered arena.',
    body: [
      'Choose Start a Game, then pick the number of rounds to win, how many bots to add, and their difficulty.',
      'Start now to play locally, or host a lobby to mix bots with friends. To enter an existing lobby, choose Join a Game or follow an invite link.',
    ],
  },
  {
    title: 'Move, aim, and fire',
    image: '/wizbattle/card-bots.webp',
    alt: 'A mutant fighter fires a large glowing projectile.',
    body: [
      'Keyboard and mouse: WASD to move, mouse to aim, click to fire, Space to jump, Shift to dash. Escape opens settings and key bindings.',
      'Touch: drag on the left to move and on the right to aim. Use the on-screen buttons to fire, jump, and dash.',
    ],
  },
  {
    title: 'Get knocked out. Come back weirder.',
    image: '/wizbattle/card-lab.webp',
    alt: 'A pink mutant shows off its oversized equipment.',
    body: [
      'The last fighter standing wins the round. When you go down, pick a mutation to bring into the next round. Mutations stack as you play.',
      'In the Mutation Laboratory, try powers against practice dummies without starting a match.',
    ],
  },
]
const page = ref(0)
const lesson = computed(() => lessons[page.value]!)
const lessonHeading = ref<HTMLElement | null>(null)

async function showLesson(index: number) {
  page.value = index
  await nextTick()
  if (at.value === 'tutorial') lessonHeading.value?.focus()
}

async function closeTutorial() {
  if (at.value !== 'tutorial') return
  at.value = 'home'
  await nextTick()
  const button = canvas.value
    ?.closest('section')
    ?.querySelector<HTMLElement>('[data-testid="wizbattle-help"]')
  button?.focus({ preventScroll: true })
}

function play({ id }: KrHandChoice) {
  if (id === 'help') {
    at.value = 'tutorial'
    void showLesson(0)
  } else if (id === 'join') {
    if (invited.value) join(invited.value)
    else go('join')
  } else if (id === 'start' || id === 'lab') go(id)
}
const go = (way: WizWay) => enter(() => game?.enter(way))
const join = (table: string) => enter(() => game?.join(table))
/** The game may still be on its way: then it goes there as soon as it has come. */
function enter(act: () => void) {
  if (!canRenderWebGL()) {
    trouble.value =
      'This browser cannot draw the arena: it needs WebGL. Any recent Chrome, Safari, Edge or Firefox has it.'
    return
  }
  at.value = 'arena'
  news.value = null
  sent.value = ''
  if (game) act()
  else chosen = act
}
async function invite(table: string) {
  const how = await store.invite(table)
  sent.value =
    how === 'copied'
      ? 'Link copied. Send it to a friend.'
      : how === 'shared'
        ? 'Sent.'
        : store.linkTo(table)
}

watch(
  () => news.value?.table,
  () => (sent.value = ''),
)
function signIn(guestOf = match) {
  const pass = store.pass(guestOf)
  if (pass) game?.signIn(pass.origin, pass.room, pass.bearer)
  else game?.signOut()
}
watch(
  () => store.signedIn,
  () => signIn(),
)

onMounted(async () => {
  if (!canRenderWebGL()) return
  try {
    const { WizPlay: Play } = await import('~/utils/wizbattle/stage/play')
    if (gone || !canvas.value) return
    game = new Play(canvas.value, {
      left: () => {
        at.value = 'home'
        visits.value++
      },
      news: (now) => (news.value = now),
    })
  } catch (error) {
    console.error('WizBattle did not open', error)
    trouble.value = 'The arena did not open. Load the page again to retry.'
    if (at.value === 'arena') at.value = 'home'
    return
  }
  signIn()
  chosen?.()
  chosen = undefined
})
onBeforeUnmount(() => {
  gone = true
  game?.dispose()
})
</script>

<style scoped>
.wizbattle-arena {
  --hand-accent: #c8ff3a;
  --hand-accent-2: #ff3fa0;
  --hand-band: #241633;
  --hand-band-ink: #fbf4dc;
  --hand-card-max: 18rem;
  --hand-card-cqw: 30cqw;
  --hand-card-vh: 36cqh;
  --hand-text-scale: 1.65;
  background: #120a1c;
}
.wizbattle-home {
  container-type: size;
}
.stage {
  position: absolute;
  inset: 0;
}
.stage canvas {
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
  touch-action: none;
}
.wizbattle-shade {
  background: linear-gradient(
    to bottom,
    #120a1cd9,
    #120a1c40 40%,
    #120a1cf2 92%
  );
}
.wizbattle-head {
  padding: clamp(0.5rem, 4cqh, 2.5rem) 1rem 0;
}
.wizbattle-title {
  max-height: min(20cqh, 9rem);
  max-width: 86cqw;
}
.wizbattle-line {
  color: #fbf4dc;
  font-size: clamp(1rem, 2.6cqh, 1.5rem);
  text-shadow:
    0 0 6px #120a1c,
    0 2px 0 #120a1c;
}
.wizbattle-hand {
  flex: 1 1 0;
  justify-content: center;
  min-height: 0;
}
.wizbattle-hand :deep(.krh-title),
.wizbattle-hand :deep(.krh-hint) {
  background: #241633;
}
@container (max-width: 550px) and (min-height: 475px) {
  .wizbattle-hand {
    flex: 0 1 auto;
    margin: auto;
    max-width: 25rem;
  }
  .wizbattle-hand :deep(.krh-scroll) {
    padding: 0;
    margin: 0;
    clip-path: none;
  }
  .wizbattle-hand :deep(.krh-fan) {
    display: grid;
    height: auto;
    align-items: stretch;
    padding: 0.5rem 1rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }
  .wizbattle-hand :deep(.krh-card) {
    --k: 1;
    --card-h: clamp(5.5rem, 30cqh, 13.5rem);
    width: 100%;
    margin: 0;
    transform: none;
  }
  .wizbattle-hand :deep(.krh-hint),
  .wizbattle-hand :deep(.krh-detail) {
    display: none;
  }
}
.wizbattle-guide {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 0.75rem;
  width: min(calc(100% - 1rem), 52rem);
  max-height: calc(100% - 1rem);
  margin: auto;
  padding: clamp(0.75rem, 2cqw, 1.25rem);
  color: #fbf4dc;
  background: #241633;
  border: 1px solid #c8ff3a;
  border-radius: 1rem;
}
.wizbattle-guide-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: 1rem;
  overflow-y: auto;
}
.wizbattle-guide-page img {
  width: 100%;
  max-height: min(45cqh, 24rem);
  object-fit: contain;
  background: #120a1c;
  border-radius: 0.75rem;
}
@container (max-width: 550px) {
  .wizbattle-guide-page {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
  .wizbattle-guide-page img {
    max-height: 28cqh;
  }
}
@container (max-height: 420px) {
  .wizbattle-title {
    max-height: 16cqh;
  }
  .wizbattle-line {
    display: none;
  }
}
.wizbattle-note {
  color: #fbf4dc;
  background: #241633e6;
}
.wizbattle-button {
  color: #120a1c;
  background: #c8ff3a;
  border: 2px solid #120a1c;
  font-weight: 800;
}
</style>
