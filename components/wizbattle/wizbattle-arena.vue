<template>
  <section
    class="wizbattle-arena relative min-h-0 overflow-hidden"
    aria-label="WizBattle"
    data-testid="wizbattle-arena"
    :data-at="at"
  >
    <div class="stage">
      <canvas
        id="world"
        ref="canvas"
        tabindex="0"
        aria-label="The WizBattle arena. Escape opens the settings, with every key in them."
      />
    </div>

    <div
      v-if="at === 'home'"
      class="wizbattle-home absolute inset-0 z-10 flex flex-col items-center"
      data-testid="wizbattle-home"
    >
      <img
        src="/wizbattle/wizbattle-splash.webp"
        alt=""
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div class="wizbattle-shade absolute inset-0" aria-hidden="true" />
      <div class="wizbattle-head relative text-center">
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
      <p v-if="trouble" class="wizbattle-note relative p-4" role="alert">
        {{ trouble }}
      </p>
      <template v-else>
        <KrChoiceHand
          class="wizbattle-hand relative w-full"
          :choices="ways"
          :deal-key="String(visits)"
          testid-prefix="wizbattle"
          @play="play"
        />
        <button
          type="button"
          class="wizbattle-button btn btn-sm relative mb-3 shrink-0"
          data-testid="wizbattle-setup"
          @click="go('setup')"
        >
          Set up the match
        </button>
      </template>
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import { useWizBattleStore } from '~/stores/wizBattleStore'
import { canRenderWebGL } from '~/utils/arcade/games'
import type { WizNews, WizPlay, WizWay } from '~/utils/wizbattle/stage/play'

const { match = null } = defineProps<{ match?: string | null }>()

const store = useWizBattleStore()
const canvas = ref<HTMLCanvasElement | null>(null)
const at = ref<'home' | 'arena'>('home')
const news = ref<WizNews | null>(null)
const trouble = ref('')
const sent = ref('')
const visits = ref(0)
let game: WizPlay | undefined
let gone = false
let chosen: (() => void) | undefined

const invited = computed(() => match)
const ways = computed<KrHandChoice[]>(() => [
  ...(invited.value
    ? [
        {
          id: 'join',
          label: 'Join your friend',
          hint: store.signedIn
            ? 'Straight into their match.'
            : 'Straight in, as a guest.',
          image: '/wizbattle/card-friend.webp',
          icon: '★',
        },
      ]
    : []),
  {
    id: 'bots',
    label: 'Fight the bots',
    hint: 'Last one standing wins the round.',
    image: '/wizbattle/card-bots.webp',
    icon: '✦',
  },
  {
    id: 'people',
    label: 'Fight people',
    hint: 'Open a match, or join one.',
    image: '/wizbattle/card-people.webp',
    icon: '⚔',
  },
  {
    id: 'lab',
    label: 'Mutation Laboratory',
    hint: 'Every power, and dummies who do not mind.',
    image: '/wizbattle/card-lab.webp',
    icon: '⚗',
  },
])

function play({ id }: KrHandChoice) {
  if (id === 'join' && invited.value) join(invited.value)
  else go(id as WizWay)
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
    at.value = 'home'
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
  --hand-card-vh: 33cqh;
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
