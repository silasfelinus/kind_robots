import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { catalogPortrait } from '@/utils/serendipityPortrait'
import {
  mergeVoiceCatalogChoices,
  visitVoiceCatalogPages,
} from '@/utils/serendipityCatalogPages'
import { performFetch } from '@/stores/utils'
import {
  characterVoiceKey,
  parseCharacterVoiceProfile,
  type CharacterVoiceProfile,
  type VoiceSubject,
} from '@/utils/characterVoiceProfile'
import {
  parseVoiceSettingSave,
  MAX_SAVED_VOICE_PROFILES,
} from '@/utils/characterVoiceStorage'

export type VoiceCatalogChoice = VoiceSubject & {
  name: string
  portrait: string
}

export const useSerendipityVoiceProfileStore = defineStore(
  'serendipityVoiceProfiles',
  () => {
    const user = useUserStore()
    const profiles = ref<CharacterVoiceProfile[]>([])
    const choices = ref<VoiceCatalogChoice[]>([])
    const more = ref(false)
    const busy = ref(false)
    const loaded = ref(false)
    const error = ref('')
    const deviceVoices = ref<{ id: string; name: string }[]>([])
    const saving = ref(false)
    const savedHere = new Map<string, CharacterVoiceProfile>()
    let focus: {
      account: number
      key: string
      choice: VoiceCatalogChoice | null
    } | null = null
    let generation = 0
    let catalogQuery = ''
    let nextPage = 0
    function owner() {
      return user.isLoggedIn && (user.isAdmin || user.isFamily)
        ? user.user?.id
        : null
    }
    function focusSubject(
      subject: VoiceSubject,
      card?: { name: string; portrait: string },
    ) {
      const accountId = owner()
      focus = accountId
        ? {
            account: accountId,
            key: characterVoiceKey(subject),
            choice: card
              ? { ...subject, name: card.name, portrait: card.portrait }
              : null,
          }
        : null
      if (focus?.choice && loaded.value)
        choices.value = mergeVoiceCatalogChoices([focus.choice], choices.value)
    }
    /** Opens on what is already loaded, and loads the rest or a fresh list. */
    function open() {
      if (!loaded.value || catalogQuery) return refresh()
      return more.value ? refresh('', true) : Promise.resolve(true)
    }
    function takeFocus() {
      const next = focus && focus.account === owner() ? focus.key : null
      focus = null
      return next
    }
    function clear() {
      focus = null
      savedHere.clear()
      saving.value = false
      generation++
      catalogQuery = ''
      nextPage = 0
      profiles.value = []
      choices.value = []
      deviceVoices.value = []
      loaded.value = false
      more.value = false
      busy.value = false
      error.value = ''
    }
    function scanDeviceVoices() {
      if (!import.meta.client || !owner()) return
      deviceVoices.value = (window.speechSynthesis?.getVoices() ?? [])
        .filter((voice) => voice.localService && voice.voiceURI)
        .map((voice) => ({
          id: voice.voiceURI,
          name: voice.name + ' (' + voice.lang + ')',
        }))
    }
    async function refresh(query = '', resume = false) {
      const accountId = owner()
      if (!accountId || busy.value || (resume && !more.value)) return false
      const session = generation
      const isCurrent = () => session === generation && owner() === accountId
      if (!resume) {
        catalogQuery = query.trim().slice(0, 100)
        nextPage = 0
        choices.value = []
        savedHere.clear()
        loaded.value = false
        more.value = true
      }
      busy.value = true
      error.value = ''
      try {
        return await visitVoiceCatalogPages(
          nextPage,
          isCurrent,
          async (page) => {
            const response = await performFetch<{
              userId: number
              profiles: unknown[]
              choices: VoiceCatalogChoice[]
              more: boolean
            }>(
              '/api/serendipity/voice-profiles?q=' +
                encodeURIComponent(catalogQuery) +
                '&page=' +
                page,
              { cache: 'no-store', redirect: 'error' },
            )
            const data = response.data
            if (
              !response.success ||
              data?.userId !== accountId ||
              !Array.isArray(data.profiles) ||
              data.profiles.length > MAX_SAVED_VOICE_PROFILES ||
              !Array.isArray(data.choices) ||
              typeof data.more !== 'boolean'
            )
              throw new Error('Invalid voice catalog receipt')
            return data
          },
          (data, page) => {
            const saved = data.profiles.map(parseCharacterVoiceProfile)
            if (
              new Set(
                saved.map((profile) => characterVoiceKey(profile.subject)),
              ).size !== saved.length
            )
              throw new Error('Duplicate saved profile')
            const incoming = data.choices
              .filter(
                (choice) =>
                  ['bot', 'character', 'radio', 'assistant'].includes(
                    choice.kind,
                  ) &&
                  typeof choice.id === 'string' &&
                  /^[a-z0-9][a-z0-9_-]{0,99}$/.test(choice.id) &&
                  typeof choice.name === 'string',
              )
              .map((choice) => ({
                ...choice,
                portrait: catalogPortrait(
                  typeof choice.portrait === 'string' ? choice.portrait : null,
                ),
              }))
            profiles.value = [
              ...saved.filter((profile) => {
                const mine = savedHere.get(characterVoiceKey(profile.subject))
                return !mine || mine.revision < profile.revision
              }),
              ...[...savedHere].flatMap(([key, mine]) => {
                const theirs = saved.find(
                  (profile) => characterVoiceKey(profile.subject) === key,
                )
                return theirs && theirs.revision > mine.revision ? [] : [mine]
              }),
            ]
            const focused =
              page === 0 && focus?.account === accountId ? focus.choice : null
            choices.value = mergeVoiceCatalogChoices(
              focused ? [...choices.value, focused] : choices.value,
              incoming,
            )
            nextPage = page + 1
            more.value = data.more
            loaded.value = true
          },
        )
      } catch {
        if (!isCurrent()) return false
        error.value = loaded.value
          ? 'Catalog incomplete. Retry to load the remaining companions.'
          : 'Could not load your voice profiles.'
        return loaded.value
      } finally {
        if (session === generation) busy.value = false
      }
    }
    function profileFor(subject: VoiceSubject) {
      const key = characterVoiceKey(subject)
      return profiles.value.find(
        (item) => characterVoiceKey(item.subject) === key,
      )
    }
    async function loadRemaining() {
      return refresh(catalogQuery, true)
    }
    async function save(
      profile: CharacterVoiceProfile,
      expectedRevision: number,
    ) {
      const accountId = owner()
      if (!accountId || saving.value || !loaded.value) return false
      const session = generation
      saving.value = true
      error.value = ''
      try {
        const parsed = parseVoiceSettingSave({ profile, expectedRevision })
        const response = await performFetch<{
          userId: number
          profile: unknown
        }>(
          '/api/serendipity/voice-profiles',
          {
            method: 'POST',
            body: JSON.stringify({ profile: parsed.profile, expectedRevision }),
            cache: 'no-store',
            redirect: 'error',
          },
          1,
        )
        if (session !== generation || owner() !== accountId) return false
        if (
          !response.success ||
          response.data?.userId !== accountId ||
          JSON.stringify(parseCharacterVoiceProfile(response.data.profile)) !==
            JSON.stringify(parsed.profile)
        ) {
          error.value =
            response.status === 409
              ? 'Profile changed elsewhere. Reload before saving.'
              : 'Save not confirmed. Reload before retrying.'
          loaded.value = false
          return false
        }
        profiles.value = [
          ...profiles.value.filter(
            (item) => characterVoiceKey(item.subject) !== parsed.subjectKey,
          ),
          parsed.profile,
        ]
        savedHere.set(parsed.subjectKey, parsed.profile)
        return true
      } catch {
        if (session === generation)
          error.value = 'Invalid voice settings or save not confirmed.'
        return false
      } finally {
        if (session === generation) saving.value = false
      }
    }
    return {
      profiles,
      choices,
      more,
      loaded,
      busy,
      saving,
      error,
      deviceVoices,
      clear,
      open,
      refresh,
      loadRemaining,
      save,
      scanDeviceVoices,
      focusSubject,
      takeFocus,
      profileFor,
    }
  },
)
