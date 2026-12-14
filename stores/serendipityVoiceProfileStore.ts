import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { catalogPortrait } from '@/utils/serendipityPortrait'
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
    let generation = 0
    function owner() {
      return user.isLoggedIn && (user.isAdmin || user.isFamily)
        ? user.user?.id
        : null
    }
    function clear() {
      generation++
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
    async function refresh(query = '', page = 0) {
      const accountId = owner()
      if (!accountId || busy.value) return false
      const session = generation
      busy.value = true
      loaded.value = false
      error.value = ''
      try {
        const response = await performFetch<{
          userId: number
          profiles: unknown[]
          choices: VoiceCatalogChoice[]
          more: boolean
        }>(
          '/api/serendipity/voice-profiles?q=' +
            encodeURIComponent(query.trim().slice(0, 100)) +
            '&page=' +
            page,
          { cache: 'no-store', redirect: 'error' },
        )
        if (session !== generation || owner() !== accountId) return false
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
        const saved = data.profiles.map(parseCharacterVoiceProfile)
        if (
          new Set(saved.map((profile) => characterVoiceKey(profile.subject)))
            .size !== saved.length
        )
          throw new Error('Duplicate saved profile')
        profiles.value = saved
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
        choices.value =
          page === 0
            ? incoming
            : [
                ...new Map(
                  [...choices.value, ...incoming].map((item) => [
                    characterVoiceKey(item),
                    item,
                  ]),
                ).values(),
              ]
        more.value = data.more
        loaded.value = true
        return true
      } catch {
        if (session === generation)
          error.value = 'Could not load your voice profiles.'
        return false
      } finally {
        if (session === generation) busy.value = false
      }
    }
    async function save(
      profile: CharacterVoiceProfile,
      expectedRevision: number,
    ) {
      const accountId = owner()
      if (!accountId || busy.value || !loaded.value) return false
      const session = generation
      busy.value = true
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
        return true
      } catch {
        if (session === generation)
          error.value = 'Invalid voice settings or save not confirmed.'
        return false
      } finally {
        if (session === generation) busy.value = false
      }
    }
    return {
      profiles,
      choices,
      more,
      loaded,
      busy,
      error,
      deviceVoices,
      clear,
      refresh,
      save,
      scanDeviceVoices,
    }
  },
)
