<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col items-center justify-center gap-4 p-6 text-center"
    data-testid="holodeck-connect"
  >
    <h1 class="text-lg font-black tracking-widest uppercase">
      Holodeck sign-in
    </h1>
    <p class="max-w-md text-sm" role="status">{{ message }}</p>
    <button
      v-if="state === 'signed-out'"
      class="btn btn-primary btn-sm"
      type="button"
      @click="signIn"
    >
      Sign in to Kind Robots
    </button>
    <button
      v-if="state === 'sent' || state === 'denied' || state === 'no-opener'"
      class="btn btn-ghost btn-sm"
      type="button"
      @click="closeWindow"
    >
      Close
    </button>
  </main>
</template>

<script setup lang="ts">
// Popup opened by the private Holodeck client's "Sign in with Kind Robots"
// button (silasfelinus/holodeck). Answers its postMessage hello with this
// browser's session so the owner never pastes a token. Rules in
// utils/holodeckHandoff.ts: trusted tailnet origin, the opener window only,
// admins only. Nothing is stored or put in a URL.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useUserStore } from '@/stores/userStore'
import {
  HOLODECK_DENIED,
  HOLODECK_SESSION,
  isSessionToken,
  isTrustedHolodeckOrigin,
  readHolodeckHello,
  trustedHostSuffixes,
} from '@/utils/holodeckHandoff'

const user = useUserStore()
const config = useRuntimeConfig()
const suffixes = trustedHostSuffixes(config.public.holodeckTrustedHosts)
const state = ref<
  'waiting' | 'signed-out' | 'sent' | 'denied' | 'no-opener' | 'untrusted'
>('waiting')
const target = ref('')
// Hellos repeat until answered; ignore them until the session is known.
let ready = false

const message = computed(() => {
  switch (state.value) {
    case 'signed-out':
      return 'Sign in here first; this window then finishes the Holodeck sign-in.'
    case 'sent':
      return `Signed in to the Holodeck at ${target.value} as ${user.user?.username ?? 'you'}. You can close this window.`
    case 'denied':
      return 'Holodeck sign-in from Kind Robots is for admin accounts. Paste a session token in the Holodeck instead.'
    case 'no-opener':
      return 'Open this from the Holodeck’s “Sign in with Kind Robots” button.'
    case 'untrusted':
      return `${target.value} is not a trusted Holodeck host, so no sign-in was sent.`
    default:
      return 'Waiting for the Holodeck…'
  }
})

function closeWindow() {
  window.close()
}

// The login page lands on /dashboard, which resumes this stored return path
// (middleware/navigation-access.global.ts); the popup keeps its opener.
function signIn() {
  try {
    sessionStorage.setItem(
      'kindrobots:navigation-return-to',
      '/holodeck/connect',
    )
  } catch {
    // No session storage: sign in, then press the Holodeck button again.
  }
  void navigateTo({
    path: '/login',
    query: { redirect: '/holodeck/connect' },
  })
}

function onMessage(event: MessageEvent) {
  if (!ready || !window.opener || event.source !== window.opener) return
  const hello = readHolodeckHello(event.data)
  if (!hello) return
  if (!isTrustedHolodeckOrigin(event.origin, suffixes, import.meta.dev)) {
    target.value = event.origin
    state.value = 'untrusted'
    return
  }
  target.value = event.origin
  const opener = window.opener as Window
  if (!user.isLoggedIn) {
    state.value = 'signed-out'
    return
  }
  const token = user.token || user.user?.token
  if (!user.isAdmin || !isSessionToken(token)) {
    state.value = 'denied'
    opener.postMessage(
      { type: HOLODECK_DENIED, nonce: hello.nonce },
      event.origin,
    )
    return
  }
  opener.postMessage(
    {
      type: HOLODECK_SESSION,
      nonce: hello.nonce,
      token,
      username: user.user?.username ?? '',
    },
    event.origin,
  )
  state.value = 'sent'
  window.removeEventListener('message', onMessage)
  setTimeout(closeWindow, 600)
}

onMounted(async () => {
  window.addEventListener('message', onMessage)
  if (!window.opener) {
    state.value = 'no-opener'
    return
  }
  await user.initialize()
  ready = true
  if (!user.isLoggedIn) state.value = 'signed-out'
})

onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>
