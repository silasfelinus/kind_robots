// stores/chatFriendWakeStore.ts
//
// The Chat Friend wake word (voice chat plan, last phase). "Serendipity" or
// "hey Serendipity" always wakes it, and the partner last chatted with from the
// header icon answers to their own name too. Listening is opt-in per account on
// each device, runs only while the page is open and visible, and uses the
// browser's on-device speech recognition, so no audio or words leave the
// device until a command sends a text. It steps aside during a call, which
// uses the microphone itself, and when the Windows Serendipity app is
// connected it holds that app's microphone lease so the two never listen at
// the same time. Conversation mode, also opt-in per account on each device,
// turns "hey Serendipity, …" into a hands-free call instead of one text, so
// the person keeps talking without the wake word until they say goodbye.
import { computed, ref, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useChatFriendCallStore } from '@/stores/chatFriendCallStore'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import { createWakeEars, type WakeEars } from '@/stores/helpers/chatWakeEars'
import {
  BrowserListenerLease,
  LeaseRequestError,
} from '@/utils/serendipityBrowserListener'
import {
  installLocalSpeech,
  localSpeechStatus,
} from '@/utils/serendipityLocalSpeech'
import { isHostPartner } from '@/utils/chatFriendDock'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import type { EncounterKind } from '@/utils/chatFriendEncounter'
import { portableSpeechSupported } from '@/stores/helpers/portableRecognizer'
import {
  CHAT_WAKE_ACTION_SHOW_MS,
  CHAT_WAKE_FOLLOWUP_MS,
  CHAT_WAKE_LANG,
  conversationSettingKey,
  matchPartnerName,
  readWake,
  splitRecipient,
  wakeSettingKey,
  type WakeCommand,
  type WakeSource,
} from '@/utils/chatFriendWake'

export type WakeState = 'off' | 'starting' | 'listening' | 'resting'

type Target = {
  name: string
  threadId: number | null
  card: ChatPartnerCard | null
}

const MIN_CONFIDENCE = 0.45

export const useChatFriendWakeStore = defineStore('chatFriendWake', () => {
  const user = useUserStore()
  const chat = useChatFriendStore()
  const dock = useChatFriendDockStore()
  const call = useChatFriendCallStore()
  const wanted = ref(false)
  const conversationMode = ref(false)
  const state = ref<WakeState>('off')
  const hearing = ref('')
  const armedVia = ref<WakeSource | null>(null)
  const action = ref('')
  const problem = ref('')
  const canInstall = ref(false)
  const installing = ref(false)
  const tapToTalk = ref(false)
  const ears = shallowRef<WakeEars | null>(null)
  let lease: BrowserListenerLease | null = null
  let accountId: number | null = null
  let generation = 0
  let armedTimer: ReturnType<typeof setTimeout> | null = null
  let actionTimer: ReturnType<typeof setTimeout> | null = null
  let watching = false

  const aliasName = computed(() => {
    const partner = dock.buttonPartner
    if (!partner || isHostPartner(partner)) return null
    return partner.name
  })
  const listening = computed(() => state.value === 'listening')
  const hint = computed(() => {
    if (state.value === 'resting') return 'Resting while the call uses the mic.'
    if (tapToTalk.value && state.value === 'off')
      return 'On this device, tap Talk instead of saying “hey Serendipity”.'
    if (state.value !== 'listening') return ''
    if (conversationMode.value)
      return aliasName.value
        ? 'Say “hey Serendipity” or “' +
            aliasName.value +
            '” to start a conversation.'
        : 'Say “hey Serendipity” to start a conversation.'
    return aliasName.value
      ? 'Say “hey Serendipity” or “' + aliasName.value + '”.'
      : 'Say “hey Serendipity”.'
  })

  function storage(): Storage | null {
    try {
      return import.meta.client ? window.localStorage : null
    } catch {
      return null
    }
  }

  function say(line: string) {
    action.value = line
    if (actionTimer) clearTimeout(actionTimer)
    actionTimer = setTimeout(() => {
      action.value = ''
      actionTimer = null
    }, CHAT_WAKE_ACTION_SHOW_MS)
  }

  function disarm() {
    armedVia.value = null
    if (armedTimer) clearTimeout(armedTimer)
    armedTimer = null
  }

  function arm(via: WakeSource) {
    disarm()
    armedVia.value = via
    armedTimer = setTimeout(disarm, CHAT_WAKE_FOLLOWUP_MS)
  }

  async function releaseMic() {
    disarm()
    hearing.value = ''
    ears.value?.stop()
    ears.value = null
    const held = lease
    lease = null
    await held?.end()
  }

  async function shareWithWindowsApp(session: number): Promise<boolean> {
    const voice = useSerendipityVoiceStore()
    const transport = voice.leaseTransport()
    const boot = voice.currentBootId()
    if (!transport || !boot) return true
    try {
      const granted = await BrowserListenerLease.acquire(transport, boot)
      if (session !== generation) {
        await granted.end()
        return false
      }
      lease = granted
      granted.onLost(() => {
        if (lease !== granted || session !== generation) return
        void stop('The Windows Serendipity app needed the microphone back.')
      })
      return true
    } catch (error) {
      problem.value =
        error instanceof LeaseRequestError && error.status === 409
          ? 'The Windows Serendipity app is listening, so this one waits.'
          : 'Could not share the microphone with the Windows Serendipity app.'
      return false
    }
  }

  async function start(): Promise<boolean> {
    if (!import.meta.client || !chat.allowed) return false
    if (state.value === 'listening' || state.value === 'starting') return true
    problem.value = ''
    canInstall.value = false
    if (!chat.enabled) {
      problem.value = 'Chat is resting, so the wake word is off.'
      return false
    }
    if (call.live || call.phase === 'starting') {
      state.value = 'resting'
      return true
    }
    if (document.visibilityState === 'hidden') return false
    const session = ++generation
    state.value = 'starting'
    const status = await localSpeechStatus(CHAT_WAKE_LANG)
    if (session !== generation) return false
    if (status !== 'available') {
      state.value = 'off'
      canInstall.value = status === 'downloadable'
      tapToTalk.value =
        status !== 'downloadable' &&
        status !== 'downloading' &&
        portableSpeechSupported()
      problem.value =
        status === 'downloadable' || status === 'downloading'
          ? 'On-device English speech needs installing first.'
          : tapToTalk.value
            ? ''
            : 'This browser cannot recognize speech on the device.'
      return false
    }
    tapToTalk.value = false
    if (!(await shareWithWindowsApp(session))) {
      if (session === generation) state.value = 'off'
      return false
    }
    const next = createWakeEars({
      onPhrase: (text, confidence) => void heard(session, text, confidence),
      onHearing: (text) => {
        if (session === generation) hearing.value = text
      },
      onStopped: (reason) => {
        if (session === generation) void stop(reason)
      },
    })
    ears.value = next
    const failed = await next.start()
    if (session !== generation) {
      next.stop()
      return false
    }
    if (failed) {
      await stop(failed)
      return false
    }
    state.value = 'listening'
    return true
  }

  async function stop(reason = '') {
    generation++
    await releaseMic()
    state.value = 'off'
    if (reason) problem.value = reason
  }

  async function rest() {
    generation++
    await releaseMic()
    state.value = 'resting'
  }

  async function resume() {
    if (!wanted.value || state.value === 'listening') return
    state.value = 'off'
    await start()
  }

  async function setWanted(next: boolean) {
    wanted.value = next
    const key = accountId ? wakeSettingKey(accountId) : null
    try {
      if (key && next) storage()?.setItem(key, 'on')
      else if (key) storage()?.removeItem(key)
    } catch {
      problem.value = 'This browser could not remember the wake word setting.'
    }
    if (next) await start()
    else await stop()
  }

  async function toggle() {
    await setWanted(!wanted.value)
  }

  function setConversationMode(next: boolean) {
    conversationMode.value = next
    const key = accountId ? conversationSettingKey(accountId) : null
    try {
      if (key && next) storage()?.setItem(key, 'on')
      else if (key) storage()?.removeItem(key)
    } catch {
      problem.value = 'This browser could not remember conversation mode.'
    }
    say(
      next
        ? 'Conversation mode on. Say goodbye to finish.'
        : 'Conversation mode off. Each phrase sends one text.',
    )
  }

  function toggleConversationMode() {
    setConversationMode(!conversationMode.value)
  }

  async function installSpeech() {
    if (installing.value) return
    installing.value = true
    try {
      await installLocalSpeech(CHAT_WAKE_LANG)
    } finally {
      installing.value = false
    }
    if (wanted.value) await start()
  }

  async function micAlreadyAllowed(): Promise<boolean> {
    try {
      const result = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      })
      return result.state === 'granted'
    } catch {
      return false
    }
  }

  function watchSurroundings() {
    if (watching || !import.meta.client) return
    watching = true
    watch(
      () => call.live || call.phase === 'starting',
      (busy) => {
        if (busy && state.value !== 'off') void rest()
        else if (!busy && state.value === 'resting') void resume()
      },
    )
    watch(
      () => chat.enabled,
      (on) => {
        if (!on && state.value !== 'off')
          void stop('Chat is resting, so the wake word is off.')
        else if (on && wanted.value) void resume()
      },
    )
    watch(
      () => user.user?.id ?? null,
      (id) => {
        if (id !== accountId) void init()
      },
    )
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (state.value === 'listening' || state.value === 'starting')
          void rest()
      } else if (state.value === 'resting' && !call.live) void resume()
    })
    window.addEventListener('pagehide', () => void releaseMic())
  }

  async function init() {
    if (!import.meta.client) return
    watchSurroundings()
    const id = chat.allowed ? (user.user?.id ?? null) : null
    if (id === accountId && (state.value !== 'off' || !wanted.value)) return
    if (id !== accountId && state.value !== 'off') await stop()
    accountId = id
    wanted.value = !!id && storage()?.getItem(wakeSettingKey(id)) === 'on'
    conversationMode.value =
      !!id && storage()?.getItem(conversationSettingKey(id)) === 'on'
    if (wanted.value && (await micAlreadyAllowed())) await start()
  }

  function threadTargets(): Target[] {
    const activeId = chat.active?.thread.id ?? null
    const rows = [...chat.threads].sort((a, b) => {
      if (a.id === activeId) return -1
      if (b.id === activeId) return 1
      return (
        new Date(b.lastMessageAt ?? 0).getTime() -
        new Date(a.lastMessageAt ?? 0).getTime()
      )
    })
    return rows.map((row) => ({
      name: row.partner.name,
      threadId: row.id,
      card: row.partner,
    }))
  }

  function cardTargets(cards: readonly ChatPartnerCard[]): Target[] {
    const known = new Set(chat.threads.map((row) => row.partner.key))
    return cards
      .filter((card) => !known.has(card.key))
      .map((card) => ({ name: card.name, threadId: null, card }))
  }

  async function targets(spoken: string): Promise<Target[]> {
    if (!chat.threads.length) await chat.fetchThreads()
    if (!chat.presets.length) await chat.fetchPartners('')
    const local = [
      ...threadTargets(),
      ...cardTargets(chat.presets),
      ...cardTargets(chat.characters),
    ]
    if (splitRecipient(spoken, local)) return local
    const first = spoken.trim().split(/\s+/)[0] ?? ''
    if (first.length >= 2) await chat.fetchPartners(first)
    return [...local, ...cardTargets(chat.characters)]
  }

  async function show(target: Target): Promise<number | null> {
    if (dock.visible && !dock.open) dock.open = true
    if (target.threadId) await dock.openThread(target.threadId)
    else if (target.card) await dock.openPartner(target.card)
    return chat.active?.thread.id ?? null
  }

  function buttonTarget(): Target | null {
    const id = chat.active?.thread.id ?? dock.lastThreadId
    const row = chat.threads.find((item) => item.id === id)
    if (row)
      return { name: row.partner.name, threadId: row.id, card: row.partner }
    if (chat.active)
      return {
        name: chat.active.partner.name,
        threadId: chat.active.thread.id,
        card: chat.active.partner,
      }
    return null
  }

  async function hostTarget(): Promise<Target | null> {
    if (!chat.threads.length) await chat.fetchThreads()
    const host = dock.sections.host
    if (host)
      return { name: host.partner.name, threadId: host.id, card: host.partner }
    if (!chat.presets.length) await chat.fetchPartners('')
    const preset = dock.hostPreset
    return preset ? { name: preset.name, threadId: null, card: preset } : null
  }

  function aliasTarget(): Target | null {
    const name = aliasName.value
    if (!name) return null
    const target = buttonTarget()
    return target?.name === name ? target : null
  }

  async function textTo(target: Target, message: string) {
    const threadId = await show(target)
    if (!threadId) {
      problem.value = 'Could not open the chat with ' + target.name + '.'
      return
    }
    if (!message) {
      say('Opened ' + target.name + '.')
      return
    }
    const sent = await chat.send(message)
    say(sent ? 'Texted ' + target.name + '.' : 'That text did not send.')
  }

  async function callTarget(target: Target, opening = '') {
    const threadId = await show(target)
    if (!threadId) {
      problem.value = 'Could not open the chat with ' + target.name + '.'
      return
    }
    const talking = conversationMode.value
    say(
      talking
        ? 'Talking with ' + target.name + '. Say goodbye to finish.'
        : 'Calling ' + target.name + '…',
    )
    const started = await call.startCall(threadId, {
      conversation: talking,
      opening,
    })
    if (started || !opening) return
    const sent = await chat.send(opening)
    say(
      sent ? 'Texted ' + target.name + ' instead.' : 'That text did not send.',
    )
  }

  async function deal(kind: EncounterKind) {
    if (dock.visible && !dock.open) dock.open = true
    const threadId = await chat.startEncounter(kind, 'standard')
    if (threadId) {
      await dock.openThread(threadId)
      say(
        kind === 'crossover'
          ? 'Two strangers just met. Say hi.'
          : 'Say hi to ' + (chat.active?.partner.name ?? 'them') + '.',
      )
      return
    }
    say(chat.error || 'Nobody new is around right now.')
  }

  async function surprise() {
    await deal('chance')
  }

  async function nextEncounter() {
    if (!chat.isEncounter) {
      say('This chat is not a chance encounter.')
      return
    }
    const threadId = await chat.nextEncounter('standard')
    if (threadId) {
      await dock.openThread(threadId)
      say('Say hi to ' + (chat.active?.partner.name ?? 'them') + '.')
    } else say(chat.error || 'Nobody new is around right now.')
  }

  async function keepEncounter() {
    if (!chat.active) {
      say('Open a chat first.')
      return
    }
    await chat.keepEncounter()
    say('Kept ' + chat.active.partner.name + '.')
  }

  async function run(command: WakeCommand, via: WakeSource) {
    problem.value = ''
    switch (command.kind) {
      case 'sleep':
        await setWanted(false)
        say('Stopped listening.')
        return
      case 'hangUp':
        if (call.live) await call.hangUp()
        return
      case 'messages':
        if (dock.visible) await dock.openDrawer()
        say('Here are your messages.')
        return
      case 'surprise':
        await surprise()
        return
      case 'crossover':
        await deal('crossover')
        return
      case 'next':
        await nextEncounter()
        return
      case 'keep':
        await keepEncounter()
        return
      case 'call': {
        const target = command.name
          ? matchPartnerName(command.name, await targets(command.name))
          : via === 'alias'
            ? aliasTarget()
            : buttonTarget()
        if (!target) {
          say(
            command.name
              ? 'I could not find ' + command.name + '.'
              : 'Who should I call?',
          )
          return
        }
        await callTarget(target)
        return
      }
      case 'open': {
        const target = matchPartnerName(
          command.name,
          await targets(command.name),
        )
        if (!target) {
          say('I could not find ' + command.name + '.')
          return
        }
        await show(target)
        say('Opened ' + target.name + '.')
        return
      }
      case 'text': {
        const split = splitRecipient(
          command.words,
          await targets(command.words),
        )
        if (!split) {
          say('I could not tell who that text is for.')
          return
        }
        await textTo(split.partner, split.message)
        return
      }
      case 'say': {
        const target = via === 'alias' ? aliasTarget() : await hostTarget()
        if (!target) {
          say('Nobody is ready to hear that yet.')
          return
        }
        if (conversationMode.value) await callTarget(target, command.message)
        else await textTo(target, command.message)
      }
    }
  }

  async function heard(session: number, text: string, confidence: number) {
    if (session !== generation || state.value !== 'listening') return
    if (confidence > 0 && confidence < MIN_CONFIDENCE) return
    const hit = readWake(text, {
      alias: aliasName.value,
      armedVia: armedVia.value,
    })
    if (hit.kind === 'none') {
      if (armedVia.value) disarm()
      return
    }
    if (hit.kind === 'armed') {
      arm(hit.via)
      say('Listening…')
      return
    }
    disarm()
    try {
      await run(hit.command, hit.via)
    } catch {
      problem.value = 'That did not work. Try again.'
    }
  }

  return {
    wanted,
    conversationMode,
    state,
    listening,
    hearing,
    armedVia,
    action,
    problem,
    hint,
    aliasName,
    canInstall,
    installing,
    init,
    start,
    stop,
    setWanted,
    toggle,
    setConversationMode,
    toggleConversationMode,
    installSpeech,
    run,
  }
})
