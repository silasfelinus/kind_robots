<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="chaos-invited-player"
  >
    <header-page-bar>
      <p class="font-bold">Checkmate Chaos · Private invitation</p>
    </header-page-bar>
    <div
      v-if="!account"
      class="grid flex-1 place-content-center gap-3 p-4 text-center"
    >
      <p>Sign in with the account that received this invitation.</p>
      <NuxtLink :to="loginLink" class="btn btn-primary">Sign in</NuxtLink>
    </div>
    <div
      v-else-if="checking"
      class="grid flex-1 place-content-center"
      role="status"
    >
      Checking your invitation…
    </div>
    <CheckmateChaosOnlineDraft
      v-else-if="verified"
      :key="account + ':' + verified.id"
      :initial-match-id="verified.id"
      :compact="verified.game === 'checkmate-chaos-compact-draft'"
      :constructed="verified.game === 'checkmate-chaos-constructed'"
      :public-mode="publicMode"
    />
    <div v-else class="grid flex-1 place-content-center gap-3 p-4 text-center">
      <p role="alert">No invitation available for this account.</p>
      <button type="button" class="btn btn-sm" @click="verify">
        Try again
      </button>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import type { OnlineMatchSummary } from '~/utils/multiplayer/onlineMatchClient'

definePageMeta({ layout: 'default' })
useHead({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const user = useUserStore()
const route = useRoute()
const account = computed(() =>
  user.authenticatedUserId === 10 ? null : (user.authenticatedUserId ?? null),
)
const matchId = computed(() =>
  typeof route.params.id === 'string' &&
  /^[a-zA-Z0-9_-]{1,128}$/.test(route.params.id)
    ? route.params.id
    : '',
)
const loginLink = computed(() => ({
  path: '/login',
  query: { redirect: route.fullPath },
}))
const publicMode = computed(() => {
  const game = verified.value?.game
  if (game === 'checkmate-chaos-classic') return 'classic'
  if (game === 'checkmate-chaos-960') return '960'
  if (game === 'checkmate-chaos-shared') return 'shared'
  return undefined
})
const checking = ref(false)
const verified = ref<OnlineMatchSummary | null>(null)
let generation = 0

async function verify() {
  const ticket = ++generation
  verified.value = null
  checking.value = false
  const id = matchId.value
  const owner = account.value
  if (!import.meta.client || !owner || !id) return
  checking.value = true
  try {
    const response = await performFetch<OnlineMatchSummary>(
      '/api/online-matches?id=' + encodeURIComponent(id),
      { cache: 'no-store' },
    )
    if (
      ticket !== generation ||
      owner !== account.value ||
      id !== matchId.value
    )
      return
    const match = response.data
    // Membership is verified by the existing authenticated server endpoint.
    // Knowing an invite URL never grants membership or creates a match.
    if (
      response.success &&
      match?.id === id &&
      (match.game === 'checkmate-chaos-draft' ||
        match.game === 'checkmate-chaos-compact-draft' ||
        match.game === 'checkmate-chaos-constructed' ||
        match.game === 'checkmate-chaos-classic' ||
        match.game === 'checkmate-chaos-960' ||
        match.game === 'checkmate-chaos-shared')
    )
      verified.value = match
  } finally {
    if (ticket === generation) checking.value = false
  }
}

watch(
  [account, matchId],
  () => {
    void verify()
  },
  { flush: 'sync' },
)
onMounted(async () => {
  await user.initialize()
  void verify()
})
onBeforeUnmount(() => {
  generation++
})
</script>
