<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col items-center justify-center gap-4 p-6 text-center"
    data-testid="holodeck-connect"
  >
    <h1 class="text-lg font-black tracking-widest uppercase">
      Holodeck sign-in
    </h1>
    <p class="max-w-md text-sm" role="status">{{ message }}</p>
    <div
      v-if="state === 'signed-out'"
      class="flex flex-wrap justify-center gap-2"
    >
      <button
        v-if="returnMode"
        class="btn btn-primary btn-sm"
        type="button"
        @click="signInWithGoogle"
      >
        Sign in with Google
      </button>
      <button class="btn btn-ghost btn-sm" type="button" @click="signIn">
        Sign in with username
      </button>
    </div>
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
// Sign-in for the private Holodeck client (silasfelinus/holodeck), two ways:
// - popup: answers the opener's postMessage hello with this browser's session.
// - return: /holodeck/connect?return=<origin>&state=<nonce>[&via=google] sends
//   the session back by redirecting this window to <origin>/#kr-session=…, so
//   Google sign-in works (Google's pages cut the popup's link to its opener).
// Rules in utils/holodeckHandoff.ts: an exact trusted HTTPS origin only, admin
// and family accounts only. Nothing is stored here.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from '#app'
import { useUserStore } from '@/stores/userStore'
import {
  HOLODECK_DENIED,
  HOLODECK_SESSION,
  holodeckReturnUrl,
  isSessionToken,
  isTrustedHolodeckOrigin,
  readHolodeckHello,
  trustedHostSuffixes,
} from '@/utils/holodeckHandoff'

const user = useUserStore()
const route = useRoute()
// Google's pages cut a popup's link to its opener, so Google sign-in is
// offered only when the Holodeck sent this window here to be redirected back.
const returnMode = computed(() => route.query.return !== undefined)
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
      return 'Holodeck is for admin and family accounts. Ask an admin to add yours.'
    case 'no-opener':
      return 'Open this from the Holodeck’s sign-in buttons.'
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
  rememberHere()
  void navigateTo({
    path: '/login',
    query: { redirect: route.fullPath },
  })
}

function rememberHere() {
  try {
    sessionStorage.setItem('kindrobots:navigation-return-to', route.fullPath)
  } catch {
    // No session storage: sign in, then press the Holodeck button again.
  }
}

function signInWithGoogle() {
  rememberHere()
  window.location.href = '/api/auth/google'
}

const holodeckAccount = () => user.isAdmin || user.isFamily

// Return mode: send the session back to the Holodeck page by redirect.
function returnSession(): boolean {
  const back = holodeckReturnUrl(
    route.query.return,
    route.query.state,
    suffixes,
    import.meta.dev,
  )
  if (!back) return false
  target.value = back.origin
  if (!user.isLoggedIn) {
    state.value = 'signed-out'
    if (route.query.via === 'google') signInWithGoogle()
    return true
  }
  const token = user.token || user.user?.token
  if (!holodeckAccount() || !isSessionToken(token)) {
    state.value = 'denied'
    return true
  }
  state.value = 'sent'
  window.location.replace(back.withSession(token))
  return true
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
  if (!holodeckAccount() || !isSessionToken(token)) {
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
  if (route.query.return !== undefined) {
    await user.initialize()
    if (!returnSession()) {
      target.value = String(route.query.return ?? '').slice(0, 200)
      state.value = 'untrusted'
    }
    return
  }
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
