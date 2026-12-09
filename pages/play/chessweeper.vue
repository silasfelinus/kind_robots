<template>
  <main class="kr-surface kr-scroll min-h-0">
    <div class="flex h-full min-h-0 flex-col gap-2 p-2">
      <header-page-bar>
        <nav
          class="flex min-w-0 flex-1 items-center gap-2 text-xs sm:text-sm"
          aria-label="Chessweeper navigation"
        >
          <NuxtLink to="/play/arcade" class="btn btn-ghost btn-sm shrink-0">
            ← Arcade
          </NuxtLink>
          <img
            v-if="iconAvailable"
            src="/images/chessweeper/icon.webp"
            alt=""
            width="28"
            height="28"
            class="size-7 shrink-0 rounded-lg object-cover"
            @error="iconAvailable = false"
          />
          <span
            v-else
            aria-hidden="true"
            class="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/20 text-lg"
          >
            ♔
          </span>
          <span class="min-w-0 flex-1 truncate font-bold"> Chessweeper </span>
          <span class="badge badge-primary hidden sm:inline-flex">
            ♔ × ✹ × ◉
          </span>
        </nav>
      </header-page-bar>
      <NuxtLink
        v-if="route.query.mode === 'classic'"
        to="/play/chessweeper"
        class="btn btn-primary btn-sm self-end"
      >
        ▶ Triple Threat
      </NuxtLink>
      <page-help
        label="How to play Chessweeper"
        @open="openGamePanel('guide')"
      />
      <GameHeaderPinFrame :frame="gameFrame" game-route="/play/chessweeper" />
      <iframe
        v-if="frameReady"
        :key="frameGeneration"
        ref="gameFrame"
        class="chessweeper-frame min-h-0 w-full flex-1 rounded-2xl border border-base-content/20"
        :src="frameSrc"
        title="Chessweeper: three simultaneous games, or original Classic campaigns"
        allow="fullscreen"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import {
  CHESSWEEPER_KEYS,
  readChessweeperCloudSave,
} from '~/utils/chessweeper/accountSave'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useUserStore } from '~/stores/userStore'

const route = useRoute()
const user = useUserStore()
const arcade = useArcadeStore()
const frameReady = ref(false)
const frameGeneration = ref(0)
const session = ref('')
let mounted = false
let frameOwner: string | null = null
const classic = computed(() => route.query.mode === 'classic')
const frameSrc = computed(() =>
  classic.value
    ? '/chessweeper/index.html?embedded=1' +
      (session.value
        ? '&accountSession=' + encodeURIComponent(session.value)
        : '')
    : '/chessweeper/triple.html',
)
const gameFrame = ref<HTMLIFrameElement | null>(null)
const iconAvailable = ref(true)
const owner = () => String(user.authenticatedUserId ?? 'guest')

async function prepareFrame() {
  if (!mounted) return
  const generation = ++frameGeneration.value
  frameReady.value = false
  frameOwner = null
  session.value = ''
  const current = owner()
  if (classic.value && current !== 'guest') {
    await arcade.syncCampaignSlots('chessweeper-triple')
    if (!mounted || generation !== frameGeneration.value || current !== owner())
      return
    session.value = crypto.randomUUID()
    frameOwner = current
  }
  if (mounted && generation === frameGeneration.value) frameReady.value = true
}

function accountMessage(event: MessageEvent) {
  if (
    !session.value ||
    !frameOwner ||
    frameOwner !== owner() ||
    event.origin !== window.location.origin ||
    event.source !== gameFrame.value?.contentWindow ||
    event.data?.session !== session.value
  )
    return
  if (event.data.type === 'chessweeper:account-ready') {
    const copies = Object.fromEntries(
      CHESSWEEPER_KEYS.map((key) => [key, arcade.saveFor(key) ?? null]),
    )
    gameFrame.value?.contentWindow?.postMessage(
      { type: 'chessweeper:account-init', session: session.value, copies },
      window.location.origin,
    )
  } else if (event.data.type === 'chessweeper:account-save') {
    const key = event.data.key
    if (typeof key !== 'string' || !CHESSWEEPER_KEYS.includes(key)) return
    const raw = event.data.save
    const save =
      raw === null && key.startsWith('chessweeper-run-')
        ? null
        : readChessweeperCloudSave(key, raw)
    if (save !== null || (raw === null && key.startsWith('chessweeper-run-')))
      arcade.recordSave(key, save)
  }
}

function reconnect() {
  if (frameOwner && frameOwner === owner())
    void arcade.syncCampaignSlots('chessweeper-triple')
}

watch([classic, () => user.authenticatedUserId], () => void prepareFrame(), {
  flush: 'sync',
})
watch(() => user.token, reconnect)
onMounted(() => {
  mounted = true
  window.addEventListener('message', accountMessage)
  window.addEventListener('online', reconnect)
  void prepareFrame()
})
onBeforeUnmount(() => {
  mounted = false
  frameOwner = null
  window.removeEventListener('message', accountMessage)
  window.removeEventListener('online', reconnect)
})

function openGamePanel(panel: string) {
  gameFrame.value?.contentWindow?.postMessage(
    { type: 'chessweeper:open', panel },
    window.location.origin,
  )
}

useHead({ title: 'Chessweeper · Triple Threat · Kind Robots' })
useSeoMeta({
  description:
    'Three simultaneous games on one clock: play chess, reveal Minesweeper fields and dodge discs in real time. Original three-world Classic campaigns remain available.',
})
</script>

<style scoped>
.chessweeper-frame {
  background: #130b28;
  color-scheme: dark;
}
</style>
