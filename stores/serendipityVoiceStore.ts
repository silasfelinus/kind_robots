import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useAnimationStore } from '@/stores/animationStore'
import type { AnimationEffectId, FxRegion } from '@/stores/animationCatalog'
import { useThemeStore } from '@/stores/themeStore'
import { resolveVoiceTheme } from '@/utils/serendipityThemeName'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityMouthStore } from '@/stores/serendipityMouthStore'
import {
  matchingRelayCredential,
  passwordCredentialConstructor,
  relayCredentialId,
  relayAutoConnectPreference,
} from '@/utils/serendipityCredentialVault'
import type { CharacterVoiceProfile } from '@/utils/characterVoiceProfile'
import {
  ConversationWindow,
  conversationPreference,
  type ConversationState,
} from '@/utils/serendipityConversationWindow'
import {
  characterQuestion,
  parseCharacterReply,
  type CharacterReply,
} from '@/utils/serendipityCharacterReply'
import { replySpeechPlan } from '@/utils/serendipityReplySpeech'
import {
  devicePlaybackPlan,
  parsePlaybackGrant,
} from '@/utils/serendipityDevicePlayback'
import {
  LeaseRequestError,
  type LeaseTransport,
} from '@/utils/serendipityBrowserListener'

export type VoiceBusRole = 'voice' | 'view' | 'system'

export type VoiceBusMessage = {
  id: number
  role: VoiceBusRole
  text: string
  at: string
}

export type VoiceBusCommand = {
  id: number
  target: string
  action: 'on' | 'off' | 'toggle' | 'clear' | 'set' | 'draft'
  effect?: string
  effectId?: string
  surface?: string
  theme?: string
  prompt?: string
  style?: string
  size?: string
  gallery?: string
  spokenText: string
  source: string
  at: string
}

// An art draft surfaced on the view for review. Voice never generates or
// publishes images — this is display + a manual handoff only.
export type VoiceArtRequest = {
  id: number
  prompt: string
  style?: string
  size?: string
  gallery?: string
  at: string
}

const DEFAULT_RELAY_URL = 'http://127.0.0.1:4173'
const POLL_INTERVAL_MS = 1200
const FX_REGIONS: FxRegion[] = ['header', 'sheet', 'page', 'hand']

class PlaybackHeldError extends Error {}

type SpokenReply = {
  stop: () => void
  lease: { credential: string; clientId: string; leaseId: string } | null
  timer: ReturnType<typeof setTimeout> | null
}

export const useSerendipityVoiceStore = defineStore(
  'serendipityVoiceStore',
  () => {
    const animationStore = useAnimationStore()
    const themeStore = useThemeStore()
    const userStore = useUserStore()

    const relayBaseUrl = computed(() => DEFAULT_RELAY_URL)
    let localCredential = ''
    // Admins connect with their own Kind Robots sign-in; the relay checks it
    // with Kind Robots (serendipity-voice kr-session). A relay that refuses it
    // (not updated, or pointed elsewhere) falls back to the local-key flow.
    const accountSession = ref(false)
    let refusedAccountBearer = ''
    // Automatic (page-load) attempt: one failed probe means no relay on this
    // device (a phone, say), so stop instead of polling loopback forever.
    let accountProbe = false
    const autoConnectEnabled = ref(false)
    const credentialVaultBusy = ref(false)
    const credentialVaultMessage = ref('')
    let vaultOperation = 0
    let vaultAbort: AbortController | null = null
    let generation = 0
    let bootId: string | null = null
    let pending: { text: string; requestId: string; createdAt: number } | null =
      null
    let pendingBoot: string | null = null
    let pendingCharacter: {
      profile: CharacterVoiceProfile
      speak: boolean
    } | null = null
    let replyGeneration = 0
    const characterReply = ref<CharacterReply | null>(null)
    const characterReplyMessage = ref('')
    const characterWaiting = ref(false)
    let replyTimer: ReturnType<typeof setTimeout> | null = null
    const connected = ref(false)
    const relayAbsent = ref(false)
    const conversationState = ref<ConversationState>('shared')
    let conversation: ConversationWindow | null = null
    const preferenceRevision = ref(0)
    const conversationPreferred = computed(() => {
      const accountId = vaultAccountId()
      return (
        preferenceRevision.value >= 0 &&
        !!accountId &&
        conversationPreference(accountId)
      )
    })
    const polling = ref(false)
    const pollInFlight = ref(false)
    const sending = ref(false)
    const lastError = ref<string | null>(null)
    const lastAppliedText = ref<string | null>(null)

    const messages = ref<VoiceBusMessage[]>([])
    const artRequests = ref<VoiceArtRequest[]>([])
    const commandCursor = ref(0)
    const messageCursor = ref(0)

    const pollTimer = ref<ReturnType<typeof setInterval> | null>(null)
    const playbackBusy = ref(false)
    const playbackMessage = ref('')
    let playbackGeneration = 0
    let playbackInFlight = false
    let deviceWarm = false
    const mouth = useSerendipityMouthStore()
    let playing: {
      credential: string
      clientId: string
      leaseId: string
      timer: ReturnType<typeof setTimeout>
    } | null = null
    let spokenReply: SpokenReply | null = null

    async function playbackRequest(
      credential: string,
      action: 'acquire' | 'release',
      payload: Record<string, string>,
    ) {
      const response = await fetch(
        DEFAULT_RELAY_URL + '/api/playback/' + action,
        {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + credential,
            'content-type': 'application/json',
          },
          body: JSON.stringify(payload),
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(3000),
          keepalive: action === 'release',
        },
      )
      if (response.status === 409)
        throw new PlaybackHeldError(
          'Pause microphone listening or other playback before previewing.',
        )
      if (!response.ok)
        throw new Error(
          'Playback reservation unavailable. Connect an updated local relay.',
        )
      return response.json()
    }
    function releasePlayback(lease: {
      credential: string
      clientId: string
      leaseId: string
    }) {
      return playbackRequest(lease.credential, 'release', {
        clientId: lease.clientId,
        leaseId: lease.leaseId,
      })
        .then((receipt) => receipt?.released === true)
        .catch(() => false)
    }
    function hiddenPlayback() {
      if (document.hidden)
        stopPlayback('Playback stopped when the page was hidden.')
    }
    function stopPlayback(message = '', onReleased?: () => void) {
      const stopped = ++playbackGeneration
      const lease = playing
      playing = null
      if (isClient()) {
        document.removeEventListener('visibilitychange', hiddenPlayback)
        window.removeEventListener('pagehide', stopOnPageHide)
      }
      if (lease) {
        clearTimeout(lease.timer)
        window.speechSynthesis.cancel()
        mouth.endTurn()
        void releasePlayback(lease).then((released) => {
          if (released && stopped === playbackGeneration && !playbackBusy.value)
            onReleased?.()
        })
      }
      const reply = spokenReply
      spokenReply = null
      if (reply) {
        if (reply.timer) clearTimeout(reply.timer)
        reply.stop()
        void (
          reply.lease ? releasePlayback(reply.lease) : Promise.resolve(true)
        ).then((released) => {
          if (released && stopped === playbackGeneration && !playbackBusy.value)
            onReleased?.()
        })
      }
      playbackMessage.value = message
      playbackBusy.value = playbackInFlight
    }

    // The Windows app must not hear a reply spoken in the browser, so while it
    // is connected a reply holds its playback lease, renewed for a long reply.
    async function holdSpokenReply(reply: SpokenReply) {
      const credential = localCredential
      if (!connected.value || !polling.value || !credential) return
      const clientId = crypto.randomUUID()
      const asked = performance.now()
      const grant = parsePlaybackGrant(
        await playbackRequest(credential, 'acquire', { clientId }),
        performance.now() - asked,
      )
      const lease = { credential, clientId, leaseId: grant.leaseId }
      if (spokenReply !== reply) {
        void releasePlayback(lease)
        return
      }
      reply.lease = lease
      reply.timer = setTimeout(
        async () => {
          reply.lease = null
          await releasePlayback(lease)
          if (spokenReply === reply)
            await holdSpokenReply(reply).catch(() => undefined)
        },
        Math.max(1000, grant.durationMs),
      )
    }

    /** Speaks a reply with a voice that runs in this page. Resolves once it is
     * heard, or once it is clear that it will not be. */
    async function playSpokenReply(
      speech: {
        prepare: () => Promise<unknown>
        speak: (onStarted: () => void) => Promise<void>
        stop: () => void
      },
      current: () => boolean,
      onCompleted?: () => void,
      onStarted?: () => void,
    ) {
      if (
        !current() ||
        !isClient() ||
        document.hidden ||
        playbackBusy.value ||
        playbackInFlight
      )
        return
      playbackGeneration++
      const reply: SpokenReply = { stop: speech.stop, lease: null, timer: null }
      spokenReply = reply
      playbackBusy.value = true
      playbackMessage.value = ''
      document.addEventListener('visibilitychange', hiddenPlayback)
      window.addEventListener('pagehide', stopOnPageHide)
      try {
        await speech.prepare()
        if (spokenReply !== reply) return
        await holdSpokenReply(reply).catch((error: unknown) => {
          if (error instanceof PlaybackHeldError) throw error
        })
        if (spokenReply !== reply) return
        if (!current()) {
          stopPlayback()
          return
        }
        let heard = false
        await new Promise<void>((resolve) => {
          speech
            .speak(() => {
              if (spokenReply !== reply) return
              heard = true
              onStarted?.()
              resolve()
            })
            .catch(() => undefined)
            .then(() => {
              if (spokenReply === reply)
                stopPlayback(
                  heard ? '' : 'This reply could not be spoken here.',
                  heard ? onCompleted : undefined,
                )
              resolve()
            })
        })
      } catch (error) {
        if (spokenReply === reply)
          stopPlayback(
            error instanceof Error ? error.message : 'Playback unavailable.',
          )
      }
    }
    function stopOnPageHide() {
      stopPlayback()
    }
    async function playDeviceVoice(
      profile: CharacterVoiceProfile,
      text: string,
    ) {
      let plan: ReturnType<typeof devicePlaybackPlan>
      try {
        plan = devicePlaybackPlan(profile, text)
      } catch {
        playbackMessage.value = 'Choose a valid local device voice.'
        return
      }
      await playDevicePlan(plan)
    }

    async function playLocalReply(
      voiceId: string,
      text: string,
      current: () => boolean,
      onCompleted?: () => void,
      onStarted?: () => void,
      tuning?: { rate: number; pitch: number },
    ) {
      let plan: ReturnType<typeof replySpeechPlan>
      try {
        plan = replySpeechPlan(voiceId, text, tuning)
      } catch {
        playbackMessage.value =
          'Choose a local voice; long replies remain text.'
        return
      }
      await playDevicePlan(plan, current, onCompleted, onStarted)
    }

    async function playDevicePlan(
      plan: ReturnType<typeof devicePlaybackPlan>,
      current: () => boolean = () => true,
      onCompleted?: () => void,
      onStarted?: () => void,
    ) {
      if (
        !current() ||
        !isClient() ||
        !connected.value ||
        !polling.value ||
        !localCredential ||
        document.hidden
      ) {
        playbackMessage.value =
          'Connect the local relay before playing a voice.'
        return
      }
      if (playbackBusy.value || playbackInFlight) return
      const synth = window.speechSynthesis
      const selected = synth
        ?.getVoices()
        .find(
          (voice) =>
            voice.localService === true && voice.voiceURI === plan.voiceId,
        )
      if (!selected) {
        playbackMessage.value =
          'This saved local voice is unavailable on this device.'
        return
      }
      const session = generation
      const boot = bootId
      const turn = ++playbackGeneration
      const credential = localCredential
      const clientId = crypto.randomUUID()
      const started = performance.now()
      playbackInFlight = true
      playbackBusy.value = true
      playbackMessage.value = 'Requesting exclusive playback…'
      document.addEventListener('visibilitychange', hiddenPlayback)
      window.addEventListener('pagehide', stopOnPageHide)
      let granted: {
        credential: string
        clientId: string
        leaseId: string
      } | null = null
      try {
        const raw = await playbackRequest(credential, 'acquire', { clientId })
        const grant = parsePlaybackGrant(raw, performance.now() - started)
        granted = { credential, clientId, leaseId: grant.leaseId }
        if (
          !current() ||
          turn !== playbackGeneration ||
          session !== generation ||
          boot !== bootId ||
          !connected.value ||
          !polling.value ||
          document.hidden ||
          grant.durationMs <= 0
        )
          return
        const utterance = new SpeechSynthesisUtterance(plan.text)
        utterance.voice = selected
        utterance.lang = selected.lang
        utterance.rate = plan.rate
        utterance.pitch = plan.pitch
        const finish = (message: string, completed = false) => {
          if (turn === playbackGeneration) {
            mouth.endTurn()
            stopPlayback(message, completed ? onCompleted : undefined)
          }
        }
        playing = {
          ...granted,
          timer: setTimeout(
            () => finish('Playback time limit reached.'),
            grant.durationMs,
          ),
        }
        granted = null
        mouth.beginTurn(
          deviceWarm ? 'warm' : 'cold',
          'device-estimate',
          started,
        )
        deviceWarm = true
        utterance.onstart = () => {
          if (turn !== playbackGeneration) return
          mouth.startDevice(plan.text, plan.rate)
          if (current()) onStarted?.()
        }
        utterance.onboundary = (event) => {
          if (turn === playbackGeneration && event.name === 'word')
            mouth.deviceBoundary(event.charIndex)
        }
        utterance.onend = () => finish('Playback complete.', true)
        utterance.onerror = () => finish('Local playback failed.')
        synth.speak(utterance)
        if (turn === playbackGeneration)
          playbackMessage.value = 'Playing local voice.'
      } catch (error) {
        if (turn === playbackGeneration)
          stopPlayback(
            error instanceof Error ? error.message : 'Playback unavailable.',
          )
      } finally {
        if (granted) void releasePlayback(granted)
        playbackInFlight = false
        playbackBusy.value = playing !== null
        if (!playing) {
          document.removeEventListener('visibilitychange', hiddenPlayback)
          window.removeEventListener('pagehide', stopOnPageHide)
        }
      }
    }
    watch(
      connected,
      (value) => {
        if (!value && !spokenReply) stopPlayback()
      },
      { flush: 'sync' },
    )

    const recentMessages = computed(() => messages.value.slice(-40))

    function isClient(): boolean {
      return typeof window !== 'undefined'
    }

    function vaultAccountId(): number | null {
      if (!userStore.isLoggedIn || (!userStore.isAdmin && !userStore.isFamily))
        return null
      return userStore.user?.id ?? null
    }

    function conversationHidden() {
      if (document.hidden) stopConversation()
    }

    function stopConversation() {
      if (conversation) void conversation.stop()
    }

    function toggleConversation() {
      const accountId = vaultAccountId()
      if (!accountId || !isClient()) return
      if (conversation) {
        conversationPreference(accountId, false)
        preferenceRevision.value++
        stopConversation()
        return
      }
      const transport = leaseTransport()
      const boot = currentBootId()
      const session = generation
      if (!transport || !boot || document.hidden) return
      conversationPreference(accountId, true)
      preferenceRevision.value++
      const window = new ConversationWindow(
        transport,
        () =>
          session === generation &&
          currentBootId() === boot &&
          vaultAccountId() === accountId &&
          !document.hidden,
        (state) => {
          if (conversation !== window) return
          conversationState.value = state
          if (state === 'shared' || state === 'unconfirmed') {
            conversation = null
            document.removeEventListener('visibilitychange', conversationHidden)
            globalThis.window.removeEventListener('pagehide', stopConversation)
          }
        },
      )
      conversation = window
      document.addEventListener('visibilitychange', conversationHidden)
      globalThis.window.addEventListener('pagehide', stopConversation)
      window.start()
    }

    async function saveRelayCredential() {
      const accountId = vaultAccountId()
      if (
        !accountId ||
        !connected.value ||
        !polling.value ||
        !localCredential ||
        accountSession.value ||
        credentialVaultBusy.value
      )
        return
      const Password = passwordCredentialConstructor()
      if (!Password) {
        credentialVaultMessage.value =
          'Browser password-manager access is unavailable. Use manual Connect.'
        return
      }
      const operation = ++vaultOperation
      credentialVaultBusy.value = true
      credentialVaultMessage.value = ''
      try {
        await navigator.credentials.store(
          new Password({
            id: relayCredentialId(accountId),
            name: 'Serendipity local relay',
            password: localCredential,
          }),
        )
        if (operation === vaultOperation && accountId === vaultAccountId())
          credentialVaultMessage.value =
            'Password manager request finished. Accept its save prompt if shown.'
      } catch {
        if (operation === vaultOperation)
          credentialVaultMessage.value =
            'Password manager did not save the key.'
      } finally {
        if (operation === vaultOperation) credentialVaultBusy.value = false
      }
    }

    function accountBearer(): string | null {
      if (!userStore.isLoggedIn || !userStore.isAdmin) return null
      const bearer = userStore.token || userStore.user?.token || ''
      if (!/^[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}$/.test(bearer)) return null
      return bearer === refusedAccountBearer ? null : bearer
    }

    /** Connect with the signed-in admin's own session; false if unavailable. */
    function startWithAccount(automatic = false): boolean {
      const bearer = accountBearer()
      if (!bearer || !vaultAccountId() || polling.value || !isClient())
        return false
      start(bearer)
      accountSession.value = polling.value
      accountProbe = automatic && polling.value
      return accountSession.value
    }

    function accountRefused() {
      refusedAccountBearer = localCredential
      stop()
      lastError.value =
        'This relay does not accept Kind Robots sign-in yet. Update serendipity-voice, or connect with the local key.'
      restoreSavedConnection()
    }

    function restoreRelayConnection() {
      if (startWithAccount(true)) return
      restoreSavedConnection()
    }

    function restoreSavedConnection() {
      const accountId = vaultAccountId()
      autoConnectEnabled.value =
        !!accountId && relayAutoConnectPreference(accountId)
      if (autoConnectEnabled.value) void connectSavedCredential(true)
    }

    async function setAutoConnect(enabled: boolean) {
      const accountId = vaultAccountId()
      if (!accountId || !isClient()) return
      autoConnectEnabled.value = relayAutoConnectPreference(accountId, enabled)
      if (!enabled) {
        vaultOperation++
        vaultAbort?.abort()
        vaultAbort = null
        credentialVaultBusy.value = false
        credentialVaultMessage.value =
          'Automatic connection disabled. Manage saved keys in browser settings.'
        return
      }
      if (!autoConnectEnabled.value) {
        credentialVaultMessage.value =
          'Could not save the automatic connection preference.'
        return
      }
      if (connected.value && polling.value) await saveRelayCredential()
      else if (!polling.value) await connectSavedCredential(false)
      else
        credentialVaultMessage.value =
          'After the connection is verified, save the key in your password manager.'
    }

    async function connectSavedCredential(automatic = false) {
      const accountId = vaultAccountId()
      if (
        !accountId ||
        polling.value ||
        credentialVaultBusy.value ||
        (automatic && !autoConnectEnabled.value)
      )
        return
      if (!passwordCredentialConstructor()) {
        credentialVaultMessage.value =
          'Browser password-manager access is unavailable. Use manual Connect.'
        return
      }
      const operation = ++vaultOperation
      const session = generation
      const controller = new AbortController()
      vaultAbort = controller
      credentialVaultBusy.value = true
      credentialVaultMessage.value = ''
      try {
        const options = {
          password: true,
          mediation: automatic ? ('silent' as const) : ('required' as const),
          signal: controller.signal,
        }
        const candidate = await navigator.credentials.get(options)
        if (
          operation !== vaultOperation ||
          session !== generation ||
          accountId !== vaultAccountId() ||
          (automatic && !autoConnectEnabled.value) ||
          polling.value
        )
          return
        const saved = matchingRelayCredential(candidate, accountId)
        if (!saved) {
          credentialVaultMessage.value = automatic
            ? 'Automatic connection unavailable. Connect with saved key once, or check browser auto sign-in settings.'
            : 'Select the Serendipity relay entry for this account, or enter the key.'
          return
        }
        start(saved)
      } catch {
        if (operation === vaultOperation)
          credentialVaultMessage.value = automatic
            ? 'Automatic sign-in blocked by the browser. Connect with saved key or use manual Connect.'
            : 'Password manager unavailable or cancelled. Use manual Connect.'
      } finally {
        if (operation === vaultOperation) {
          vaultAbort = null
          credentialVaultBusy.value = false
        }
      }
    }

    function setRelayBaseUrl(url: string): void {
      if (url !== DEFAULT_RELAY_URL) {
        lastError.value = 'Only the fixed local runtime is supported.'
        return
      }
      stop()
      commandCursor.value = 0
      messageCursor.value = 0
    }

    function request(path: string, init: RequestInit = {}): Promise<Response> {
      if (!polling.value || !localCredential) {
        return Promise.reject(new Error('Connect to the local runtime first.'))
      }
      return fetch(DEFAULT_RELAY_URL + path, {
        ...init,
        headers: {
          authorization: 'Bearer ' + localCredential,
          ...(init.method === 'POST'
            ? { 'content-type': 'application/json' }
            : {}),
        },
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(10000),
      })
    }

    // Transport for the browser microphone lease routes, bound to the current
    // connection's credential. Acquire/renew/speech require this same live
    // connection; release still goes out after a disconnect so the relay does
    // not hold a stale browser lease until it expires. Same fixed loopback
    // origin, no cookies, as every relay call.
    function leaseTransport(): LeaseTransport | null {
      if (!polling.value || !connected.value || !localCredential) return null
      const credential = localCredential
      const session = generation
      return async (path, payload, signal) => {
        if (
          path !== '/api/listening/release' &&
          !(path === '/api/conversation' && payload.action === 'release') &&
          (session !== generation || !polling.value || !connected.value)
        )
          throw new LeaseRequestError(0, 'Relay disconnected.')
        const response = await fetch(DEFAULT_RELAY_URL + path, {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + credential,
            'content-type': 'application/json',
          },
          body: JSON.stringify(payload),
          credentials: 'omit',
          redirect: 'error',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal,
          keepalive:
            path === '/api/conversation' && payload.action === 'release',
        })
        if (!response.ok)
          throw new LeaseRequestError(
            response.status,
            `Relay responded ${response.status}`,
          )
        return response.json()
      }
    }

    function currentBootId(): string | null {
      return polling.value && connected.value ? bootId : null
    }

    function pushLocalMessage(role: VoiceBusRole, text: string): void {
      // Local-only feed entries (for example an applied-effect note) get a
      // negative id so they never collide with server-assigned ids.
      const id = -(messages.value.length + 1)
      messages.value.push({ id, role, text, at: new Date().toISOString() })
    }

    // Map a spoken effect ("butterflies") to a real Kind Robots effect id. Prefer
    // the id the voice runtime guessed; otherwise resolve by id/label substring so
    // an unknown alias still has a chance to land on the right effect.
    function resolveEffectId(
      command: VoiceBusCommand,
    ): AnimationEffectId | null {
      const byId = animationStore.effects.find(
        (effect) => effect.id === command.effectId,
      )
      if (byId) return byId.id

      const slug = (command.effect ?? '').toLowerCase().trim()
      if (!slug) return null

      // "surprise me" — pick a random generation-safe effect.
      if (slug === 'surprise') {
        const pool = animationStore.safeEffects
        const pick = pool[Math.floor(Math.random() * pool.length)]
        return pick ? pick.id : null
      }

      const singular = slug.replace(/s$/, '')
      const match = animationStore.effects.find((effect) => {
        const id = effect.id.toLowerCase()
        const label = effect.label.toLowerCase()
        return (
          id.includes(slug) ||
          label.includes(slug) ||
          id.includes(singular) ||
          label.includes(singular)
        )
      })

      return match ? match.id : null
    }

    function normalizeRegion(surface?: string): FxRegion {
      return FX_REGIONS.includes(surface as FxRegion)
        ? (surface as FxRegion)
        : 'page'
    }

    function applyThemeCommand(command: VoiceBusCommand): void {
      // 'on' / 'off' / 'toggle' / 'clear' are only meaningful for the
      // animation target (VoiceBusCommand's action union is shared across
      // every target). A theme command only ever means "set the active
      // theme" -- without this guard, a mis-targeted on/off/toggle/clear
      // command carrying a stale/leftover `command.theme` value would still
      // fall through to setActiveTheme() below and report a false "Applied:
      // theme set to X" even though the action itself made no sense for
      // this target.
      if (command.action !== 'set') {
        pushLocalMessage(
          'system',
          `Ignored unsupported theme action: ${command.action}`,
        )
        return
      }

      const requested = (command.theme ?? '').trim()
      if (!requested) {
        pushLocalMessage('system', 'Which theme should I switch to?')
        return
      }
      const theme = resolveVoiceTheme(requested, [
        ...themeStore.daisyuiThemes,
        ...themeStore.sharedThemes.map((entry) => entry.name),
      ])
      if (!theme) {
        const message =
          'Unknown or ambiguous theme "' +
          requested +
          '". Choose a registered theme.'
        lastError.value = message
        pushLocalMessage('system', message)
        return
      }

      const session = generation
      void themeStore.setActiveTheme(theme).then((result) => {
        if (session !== generation || !polling.value) return
        if (result.success) {
          lastAppliedText.value = `theme → ${theme}`
          pushLocalMessage('system', `Applied: theme set to ${theme}.`)
          void postAck(`Serendipity view: theme is now ${theme}.`)
        } else {
          const message = result.message ?? `Unknown theme "${theme}".`
          lastError.value = message
          pushLocalMessage('system', message)
        }
      })
    }

    function applyArtCommand(command: VoiceBusCommand): void {
      // Only 'draft' is meaningful for the art target -- 'on' / 'off' /
      // 'toggle' / 'clear' / 'set' would otherwise still fall through and
      // push a spurious art-draft entry (and a false "Art draft received"
      // report) regardless of what the action actually meant.
      if (command.action !== 'draft') {
        pushLocalMessage(
          'system',
          `Ignored unsupported art action: ${command.action}`,
        )
        return
      }

      // Draft only: surface the request for review. Never generate or publish.
      // Every other successful command target (clear, animation on/off/
      // toggle, theme set) sends postAck() so the voice side gets a spoken
      // confirmation -- a successful art draft did not, leaving a spoken
      // "generate art of X" request with no acknowledgement at all even
      // though it landed. Ack it the same way the other targets do.
      const request: VoiceArtRequest = {
        id: command.id,
        prompt: command.prompt ?? command.spokenText,
        at: command.at,
      }
      if (command.style) request.style = command.style
      if (command.size) request.size = command.size
      if (command.gallery) request.gallery = command.gallery

      artRequests.value.push(request)
      lastAppliedText.value = `art draft: ${request.prompt}`
      pushLocalMessage('system', `Art draft received: ${request.prompt}`)
      void postAck(
        `Serendipity view: art draft received for "${request.prompt}".`,
      )
    }

    function applyCommand(command: VoiceBusCommand): void {
      if (command.target === 'theme') {
        applyThemeCommand(command)
        return
      }

      if (command.target === 'art') {
        applyArtCommand(command)
        return
      }

      if (command.target !== 'animation') {
        pushLocalMessage(
          'system',
          `Ignored unsupported command target: ${command.target}`,
        )
        return
      }

      if (command.action === 'clear') {
        animationStore.clearScreenEffects()
        lastAppliedText.value = 'Cleared all animations'
        pushLocalMessage('system', 'Applied: cleared all animations.')
        void postAck('Serendipity view: cleared all animations.')
        return
      }

      // 'set' and 'draft' are only meaningful for the theme/art targets
      // (VoiceBusCommand's action union is shared across all targets). An
      // animation command carrying one of them falls outside every branch
      // below -- without this guard it would resolve an effect id, skip the
      // on/off/toggle toggle entirely (nothing actually changes), then still
      // fall through to the unconditional setSurfacePlacement() call and the
      // default-to-"on" verb, reporting a false "Applied: <effect> on." to
      // the feed and the voice ack even though no effect state changed.
      if (
        command.action !== 'on' &&
        command.action !== 'off' &&
        command.action !== 'toggle'
      ) {
        pushLocalMessage(
          'system',
          `Ignored unsupported animation action: ${command.action}`,
        )
        return
      }

      const effectId = resolveEffectId(command)
      if (!effectId) {
        const message = `Could not match animation "${command.effect ?? command.effectId ?? 'unknown'}".`
        lastError.value = message
        pushLocalMessage('system', message)
        return
      }

      const active = animationStore.isScreenEffectActive(effectId)
      let stateChanged = false
      if (command.action === 'on' && !active) {
        animationStore.toggleScreenEffect(effectId)
        stateChanged = true
      } else if (command.action === 'off' && active) {
        animationStore.toggleScreenEffect(effectId)
        stateChanged = true
      } else if (command.action === 'toggle') {
        animationStore.toggleScreenEffect(effectId)
        stateChanged = true
      }

      // Gate on whether this command actually changed the effect's active
      // state, not just its resulting state. Gating on resulting state
      // alone (isNowActive) still forced the region to 'front' on a
      // redundant "turn X on" while X was already on -- e.g. after a user
      // manually placed that region 'behind' via the Coverage Zones panel
      // (screen-fx.vue's per-region setSurfacePlacement() control), a
      // repeated "on" voice command for an effect already active there
      // would silently re-home the whole region to 'front' with no user
      // intent to move it. A 'toggle' that flips an active effect off ends
      // up just as inactive as a literal 'off', and forcing its fx region
      // to front placement anyway would bring a now-empty region to the
      // front for no reason -- so also require the effect to actually be
      // active afterward.
      const isNowActive = animationStore.isScreenEffectActive(effectId)
      if (stateChanged && isNowActive) {
        animationStore.setSurfacePlacement(
          normalizeRegion(command.surface),
          'front',
        )
      }

      const verb =
        command.action === 'off'
          ? 'off'
          : command.action === 'toggle'
            ? 'toggled'
            : 'on'
      lastAppliedText.value = `${effectId} ${verb}`
      pushLocalMessage('system', `Applied: ${effectId} ${verb}.`)
      void postAck(`Serendipity view: ${effectId} is now ${verb}.`)
    }

    async function pollOnce(): Promise<void> {
      if (!isClient() || !polling.value) return
      const session = generation
      // Guard against overlap between the interval timer and a manual poll
      // triggered by sendVoiceText — without this, two in-flight polls can
      // both read the same cursor, both receive the same command batch, and
      // both apply it (e.g. double-toggling an effect back off).
      if (pollInFlight.value) return
      pollInFlight.value = true

      try {
        const [commandsRes, messagesRes] = await Promise.all([
          request(`/api/commands?since=${commandCursor.value}`),
          request(`/api/messages?since=${messageCursor.value}`),
        ])

        // stop() (explicit Disconnect, or onBeforeUnmount) may have run while
        // the fetches above were in flight -- e.g. triggered from
        // sendVoiceText()'s trailing `await pollOnce()`. Once the caller has
        // declared itself stopped, applying a stale response would silently
        // resurrect `connected` (with no interval left to ever poll again)
        // and could apply a voice command to global stores after the page
        // that was listening has already gone away. Bail before touching any
        // state; the fetches themselves already completed so nothing is left
        // dangling.
        if (!polling.value) return
        if (session !== generation) return

        if (
          accountSession.value &&
          (commandsRes.status === 401 || messagesRes.status === 401)
        ) {
          accountRefused()
          return
        }
        if (!commandsRes.ok || !messagesRes.ok) {
          throw new Error(
            `Relay responded ${commandsRes.status}/${messagesRes.status}`,
          )
        }

        const commandsData = (await commandsRes.json()) as {
          commands: VoiceBusCommand[]
          cursor: number
          bootId: string
        }
        const messagesData = (await messagesRes.json()) as {
          messages: VoiceBusMessage[]
          cursor: number
          bootId: string
        }

        if (!polling.value || session !== generation) return
        if (
          !commandsData.bootId ||
          commandsData.bootId !== messagesData.bootId ||
          !Number.isSafeInteger(commandsData.cursor) ||
          !Number.isSafeInteger(messagesData.cursor) ||
          commandsData.cursor < 0 ||
          messagesData.cursor < 0 ||
          !Array.isArray(commandsData.commands) ||
          !Array.isArray(messagesData.messages)
        ) {
          throw new Error('Invalid or mixed runtime session.')
        }

        // Baseline a new boot without replaying historical toggle commands.
        if (bootId !== commandsData.bootId) {
          stopConversation()
          stopPlayback()
          cancelCharacterReply()
          const restarted = bootId !== null
          bootId = commandsData.bootId
          commandCursor.value = commandsData.cursor
          messageCursor.value = messagesData.cursor
          messages.value = []
          artRequests.value = []
          lastAppliedText.value = null
          connected.value = true
          accountProbe = false
          lastError.value = restarted
            ? 'Runtime restarted. Previous commands were not replayed.'
            : null
          if (restarted && pending) {
            lastError.value =
              'Runtime restarted; previous send outcome is unknown. Disconnect before a new command.'
            connected.value = false
          }
          return
        }

        if (pending && pendingBoot !== bootId) {
          connected.value = false
          lastError.value =
            'Runtime restarted; previous send outcome is unknown. Disconnect before a new command.'
          return
        }

        for (const message of messagesData.messages) {
          if (message.id > messageCursor.value) messages.value.push(message)
        }
        messageCursor.value = Math.max(messageCursor.value, messagesData.cursor)

        for (const command of commandsData.commands) {
          if (
            command.id > commandCursor.value &&
            command.source === 'serendipity-voice'
          ) {
            applyCommand(command)
          }
        }
        commandCursor.value = Math.max(commandCursor.value, commandsData.cursor)
        messages.value = messages.value.slice(-200)
        artRequests.value = artRequests.value.slice(-100)

        connected.value = true
        relayAbsent.value = false
        accountProbe = false
        if (!pending) lastError.value = null
      } catch (error) {
        if (session !== generation) return
        if (accountProbe && !connected.value) {
          stop()
          relayAbsent.value = true
          return
        }
        connected.value = false
        lastError.value =
          error instanceof Error ? error.message : 'Relay poll failed'
      } finally {
        pollInFlight.value = false
      }
    }

    function start(credential = ''): void {
      if (!isClient() || !vaultAccountId() || polling.value) return
      if (credential.length < 32 || /\s/.test(credential)) {
        lastError.value =
          'Enter the separate local client credential (32+ characters).'
        return
      }
      localCredential = credential
      accountSession.value = false
      generation++
      commandCursor.value = 0
      messageCursor.value = 0
      bootId = null
      polling.value = true
      void pollOnce()
      pollTimer.value = setInterval(() => void pollOnce(), POLL_INTERVAL_MS)
    }

    watch(
      connected,
      (value) => {
        if (!value) {
          stopConversation()
          cancelCharacterReply()
        }
      },
      { flush: 'sync' },
    )

    function stop(): void {
      stopConversation()
      vaultOperation++
      vaultAbort?.abort()
      vaultAbort = null
      credentialVaultBusy.value = false
      credentialVaultMessage.value = ''
      cancelCharacterReply()
      stopPlayback()
      generation++
      sending.value = false
      polling.value = false
      connected.value = false
      localCredential = ''
      accountSession.value = false
      accountProbe = false
      bootId = null
      pending = null
      pendingBoot = null
      pendingCharacter = null
      messages.value = []
      artRequests.value = []
      lastAppliedText.value = null
      lastError.value = null
      if (pollTimer.value) {
        clearInterval(pollTimer.value)
        pollTimer.value = null
      }
    }

    function cancelCharacterReply() {
      replyGeneration++
      if (replyTimer) clearTimeout(replyTimer)
      replyTimer = null
      characterWaiting.value = false
      characterReply.value = null
      characterReplyMessage.value = ''
      stopPlayback()
    }

    function receiveCharacterReply(
      reply: CharacterReply,
      context: { profile: CharacterVoiceProfile; speak: boolean },
      turn: number,
    ) {
      if (turn !== replyGeneration) return
      characterReply.value = reply
      characterWaiting.value = reply.state === 'queued'
      characterReplyMessage.value =
        reply.state === 'queued'
          ? 'Waiting for the local text worker…'
          : reply.state === 'done'
            ? 'Reply received.'
            : 'Text job did not complete. Check the existing job.'
      if (
        reply.state === 'done' &&
        context.speak &&
        context.profile.engine.kind === 'device'
      )
        void playDeviceVoice(context.profile, reply.text)
    }

    function followCharacterReply(
      requestId: string,
      jobId: number,
      context: { profile: CharacterVoiceProfile; speak: boolean },
      turn: number,
      session: number,
      boot: string | null,
      deadline: number,
    ) {
      const live = () =>
        turn === replyGeneration &&
        session === generation &&
        boot === bootId &&
        polling.value &&
        connected.value
      if (!live()) return
      if (Date.now() >= deadline) {
        characterWaiting.value = false
        characterReplyMessage.value =
          'Reply wait expired. The durable text job remains in Kind Robots.'
        return
      }
      replyTimer = setTimeout(async () => {
        replyTimer = null
        if (!live()) return
        try {
          const response = await request('/api/replies/' + requestId)
          if (!live()) return
          if ([401, 403, 404].includes(response.status)) {
            characterWaiting.value = false
            characterReplyMessage.value =
              'Reply receipt unavailable. Check the existing text job.'
            return
          }
          if (response.ok) {
            const raw: unknown = await response.json()
            if (!live()) return
            let reply: CharacterReply
            try {
              reply = parseCharacterReply(
                raw,
                context.profile.subject.id,
                jobId,
              )
            } catch {
              characterWaiting.value = false
              characterReplyMessage.value =
                'Reply receipt did not match the original job.'
              return
            }
            receiveCharacterReply(reply, context, turn)
            if (reply.state !== 'queued') return
          }
        } catch {
          /* A transient read failure never submits a second job. */
        }
        if (live())
          followCharacterReply(
            requestId,
            jobId,
            context,
            turn,
            session,
            boot,
            deadline,
          )
      }, 1000)
    }

    async function askCharacter(
      profile: CharacterVoiceProfile,
      text: string,
      speak = false,
    ) {
      try {
        const question = characterQuestion(profile, text)
        await sendVoiceText(question.command, {
          profile: question.voice,
          speak,
        })
      } catch (error) {
        characterReplyMessage.value =
          error instanceof Error ? error.message : 'Invalid character question.'
      }
    }

    async function sendVoiceText(
      text: string,
      character?: { profile: CharacterVoiceProfile; speak: boolean },
    ): Promise<void> {
      if (!isClient() || !connected.value || !polling.value || sending.value)
        return
      const task = text
        .trim()
        .replace(/^serendipity\s*[:,]?\s*/i, '')
        .trim()
      if (!task || task.length > 1986) return
      const normalized = 'Serendipity: ' + task
      if (
        pending &&
        (pending.text !== normalized ||
          pendingBoot !== bootId ||
          Boolean(pendingCharacter) !== Boolean(character) ||
          (pendingCharacter &&
            character &&
            JSON.stringify(pendingCharacter) !== JSON.stringify(character)) ||
          Date.now() - pending.createdAt >= 240000)
      ) {
        lastError.value =
          'A previous send is unresolved. Retry the same command or disconnect before starting a new one.'
        return
      }
      cancelCharacterReply()
      const turn = replyGeneration
      const session = generation
      const previousBoot = bootId
      sending.value = true
      if (character) {
        characterWaiting.value = true
        characterReplyMessage.value = 'Submitting character question…'
      }
      try {
        const health = await request('/api/health')
        if (!health.ok) throw new Error('Local runtime health check failed.')
        const data = (await health.json()) as {
          bootId: string
          protocolVersion: number
          characterQuestionRouting?: boolean
          mode?: string
        }
        if (session !== generation || !polling.value) return
        if (data.protocolVersion !== 1 || data.bootId !== previousBoot) {
          connected.value = false
          throw new Error('Runtime restarted. Reconnect before sending.')
        }
        if (
          character &&
          (data.characterQuestionRouting !== true || data.mode !== 'local-text')
        ) {
          throw new Error(
            'Update the local relay and enable local text before sending character questions.',
          )
        }
        if (!pending) {
          pending = {
            text: normalized,
            requestId: crypto.randomUUID(),
            createdAt: Date.now(),
          }
          pendingBoot = previousBoot
          pendingCharacter = character ?? null
        }
        const response = await request('/api/handle', {
          method: 'POST',
          body: JSON.stringify(pending),
        })
        if (session !== generation || !polling.value) return
        if (!response.ok) throw new Error(`Relay responded ${response.status}`)
        const receipt = (await response.json()) as {
          spokenText?: unknown
          transcriptText?: unknown
        }
        if (session !== generation || !polling.value) return
        if (
          typeof receipt.spokenText !== 'string' ||
          typeof receipt.transcriptText !== 'string'
        ) {
          throw new Error(
            'No valid command receipt; retry retains the request ID.',
          )
        }
        const confirmedRequestId = pending.requestId
        const context = pendingCharacter
        pending = null
        pendingBoot = null
        pendingCharacter = null
        lastError.value = null
        if (context && turn === replyGeneration) {
          try {
            const reply = parseCharacterReply(
              receipt,
              context.profile.subject.id,
            )
            receiveCharacterReply(reply, context, turn)
            if (reply.state === 'queued')
              followCharacterReply(
                confirmedRequestId,
                reply.jobId,
                context,
                turn,
                session,
                previousBoot,
                Date.now() + 240000,
              )
          } catch (error) {
            characterWaiting.value = false
            characterReplyMessage.value =
              error instanceof Error
                ? error.message
                : 'Character reply unavailable.'
          }
        }
        await pollOnce()
      } catch (error) {
        if (session !== generation) return
        lastError.value = error instanceof Error ? error.message : 'Send failed'
        if (character && turn === replyGeneration) {
          characterWaiting.value = false
          characterReplyMessage.value =
            'Send not confirmed. Retry the same question or check the existing job.'
        }
      } finally {
        if (session === generation) sending.value = false
      }
    }

    async function postAck(text: string): Promise<void> {
      if (!isClient() || !polling.value) return
      try {
        await request('/api/messages', {
          method: 'POST',
          body: JSON.stringify({
            text,
            requestId: crypto.randomUUID(),
            createdAt: Date.now(),
          }),
        })
      } catch {
        // A failed acknowledgement does not change the applied view state.
      }
    }

    return {
      relayBaseUrl,
      relayAbsent,
      connected,
      conversationState,
      conversationPreferred,
      toggleConversation,
      polling,
      sending,
      lastError,
      lastAppliedText,
      messages,
      recentMessages,
      artRequests,
      setRelayBaseUrl,
      autoConnectEnabled,
      restoreRelayConnection,
      startWithAccount,
      accountSession,
      setAutoConnect,
      credentialVaultBusy,
      credentialVaultMessage,
      saveRelayCredential,
      connectSavedCredential,
      start,
      stop,
      pollOnce,
      leaseTransport,
      currentBootId,
      sendVoiceText,
      askCharacter,
      cancelCharacterReply,
      characterReply,
      characterReplyMessage,
      characterWaiting,
      playbackBusy,
      playbackMessage,
      playDeviceVoice,
      playLocalReply,
      playSpokenReply,
      stopPlayback,
      applyCommand,
    }
  },
)
