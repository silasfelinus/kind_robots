// What an administrator said about the squish workshop's sounds. Choices are
// kept on the server; a comment or a dial that is not saved yet is kept here.
import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import type {
  SavedRequest,
  SavedVerdict,
  Settings,
  Verdict,
  WorkshopSound,
  WorkshopState,
} from '~/utils/squishWorkshop/workshop'
import { settingsOf } from '~/utils/squishWorkshop/workshop'

const PLACE = '/api/admin/squish-workshop'
const post = <T>(path: string, body: unknown) =>
  performFetch<T>(PLACE + path, {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const useSquishWorkshopStore = defineStore('squishWorkshop', () => {
  const verdicts = ref<Record<string, SavedVerdict>>({})
  const requests = ref<SavedRequest[]>([])
  const settings = reactive<Record<string, Settings>>({})
  const comments = ref<Record<string, string>>({})
  const loaded = ref(false)
  const busy = ref(false)
  const trouble = ref('')
  const sent = ref<{ number: number; url: string } | null>(null)
  const said = computed(() => Object.values(verdicts.value))

  const verdictOf = (id: string): Verdict =>
    verdicts.value[id]?.verdict ?? 'undecided'
  /** Its dials: as they were saved, or as the sound comes. */
  function dialsOf(sound: WorkshopSound): Settings {
    return (settings[sound.id] ??= {
      ...(verdicts.value[sound.id]?.settings ?? settingsOf(sound)),
    })
  }
  const resetDials = (sound: WorkshopSound) =>
    Object.assign(dialsOf(sound), settingsOf(sound))
  const commentOf = (id: string) =>
    comments.value[id] ?? verdicts.value[id]?.comment ?? ''
  /** Something here has changed since it was last saved. */
  function unsaved(sound: WorkshopSound): boolean {
    const was = verdicts.value[sound.id]
    if (commentOf(sound.id).trim() !== (was?.comment ?? '')) return true
    const plain = was?.settings ?? settingsOf(sound)
    const now = settings[sound.id]
    return (
      !!now &&
      (Object.keys(plain) as (keyof Settings)[]).some(
        (key) => now[key] !== plain[key],
      )
    )
  }

  async function load() {
    const answer = await performFetch<WorkshopState>(PLACE)
    if (!answer.success || !answer.data) {
      trouble.value =
        'Your saved choices could not be loaded. You can still play everything.'
      return
    }
    trouble.value = ''
    loaded.value = true
    verdicts.value = Object.fromEntries(
      answer.data.verdicts.map((v) => [v.soundId, v]),
    )
    requests.value = answer.data.requests
  }
  async function judge(
    sound: WorkshopSound,
    verdict: Verdict,
  ): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    trouble.value = ''
    const comment = commentOf(sound.id)
    const answer = await post<SavedVerdict>('/verdicts', {
      soundId: sound.id,
      verdict,
      comment,
      settings: dialsOf(sound),
    })
    busy.value = false
    if (!answer.success || !answer.data) {
      trouble.value =
        'That was not saved. Your comment is still here, so press it again.'
      return false
    }
    verdicts.value = { ...verdicts.value, [sound.id]: answer.data }
    sent.value = null
    // What was typed while it was being saved is not lost.
    if (comments.value[sound.id] === comment)
      comments.value[sound.id] = answer.data.comment ?? ''
    return true
  }
  const keepRequest = (request: SavedRequest) => {
    requests.value = [
      request,
      ...requests.value.filter((r) => r.id !== request.id),
    ].sort((a, b) => b.id - a.id)
  }
  async function ask(body: { text: string } | { again: number }) {
    if (busy.value) return false
    busy.value = true
    trouble.value = ''
    const answer = await post<SavedRequest>('/requests', body)
    busy.value = false
    if (!answer.success || !answer.data) {
      trouble.value = 'That request was not saved. Try again in a moment.'
      return false
    }
    keepRequest(answer.data)
    return true
  }
  async function send() {
    if (busy.value) return
    busy.value = true
    trouble.value = ''
    const answer = await post<{ number: number; url: string }>('/report', {})
    busy.value = false
    if (answer.success && answer.data) sent.value = answer.data
    else trouble.value = answer.message ?? 'Your choices could not be sent.'
  }

  return {
    verdicts,
    requests,
    comments,
    loaded,
    busy,
    trouble,
    sent,
    said,
    verdictOf,
    dialsOf,
    resetDials,
    commentOf,
    unsaved,
    load,
    judge,
    ask,
    send,
  }
})
