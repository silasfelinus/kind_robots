import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import {
  canRecord,
  microphoneProblem,
  startTake,
} from '~/stores/helpers/namVoiceRecorder'
import type { RunningTake } from '~/stores/helpers/namVoiceRecorder'
import { ALL_LINES } from '~/utils/kindBand/hero/nam/friend'
import type { FriendLine, Speaker } from '~/utils/kindBand/hero/nam/line'
import { NAM_VOICES } from '~/utils/kindBand/hero/nam/voices'
import { CAST_SHEETS } from '~/utils/kindBand/nam/cast'
import { LINE_NOTES } from '~/utils/kindBand/nam/lineNotes'
import type { LineNote } from '~/utils/kindBand/nam/lineNotes'
import { chosenTakes, TAKE_FOLDER } from '~/utils/kindBand/nam/takes'
import type { HumanTake, TakesByLine } from '~/utils/kindBand/nam/takes'

export type VoiceLine = FriendLine &
  LineNote & {
    /** What the game plays today, one address for each reading. */
    samples: string[]
  }
export type LineFilter = 'all' | 'missing' | 'recorded'
export type Portrait = { job: number; src: string }

const PORTRAIT_KEY = 'nam-voice-portraits'
const words = new Map(ALL_LINES.map((line) => [line.id, line]))
const packed = new Map(NAM_VOICES.map((line) => [line.id, line]))

const VOICE_LINES: readonly VoiceLine[] = LINE_NOTES.flatMap((note) => {
  const line = words.get(note.id)
  if (!line) return []
  const samples = (packed.get(note.id)?.takes ?? []).map(
    ({ file }) => `/kind-band/nam/${file}`,
  )
  return [{ ...line, ...note, samples }]
})

export const takeUrl = ({ line, file }: HumanTake) =>
  `/images/${TAKE_FOLDER}/${line}/${file}`

export const useNamVoiceStore = defineStore('namVoiceStore', () => {
  const who = ref<Speaker>('sully')
  const filter = ref<LineFilter>('all')
  const takes = ref<TakesByLine>({})
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')

  const recordingId = ref('')
  const starting = ref(false)
  const seconds = ref(0)
  const saving = ref<Record<string, boolean>>({})
  const unsent = ref<Record<string, Blob>>({})
  const playing = ref('')

  const portraits = ref<Partial<Record<Speaker, Portrait[]>>>({})
  const chosenPortraits = ref<Partial<Record<Speaker, number>>>({})
  const handover = ref('')

  let running: RunningTake | null = null
  let clock: ReturnType<typeof setInterval> | null = null
  let player: HTMLAudioElement | null = null

  const sheet = computed(
    () => CAST_SHEETS.find((cast) => cast.who === who.value) ?? CAST_SHEETS[0]!,
  )
  const hasTake = (id: string) => (takes.value[id]?.length ?? 0) > 0
  const linesOf = (speaker: Speaker) =>
    VOICE_LINES.filter((line) => line.who === speaker)
  const progress = computed(
    () =>
      Object.fromEntries(
        CAST_SHEETS.map(({ who: speaker }) => {
          const lines = linesOf(speaker)
          return [
            speaker,
            {
              done: lines.filter(({ id }) => hasTake(id)).length,
              of: lines.length,
            },
          ]
        }),
      ) as Record<Speaker, { done: number; of: number }>,
  )
  const recorded = computed(
    () => VOICE_LINES.filter(({ id }) => hasTake(id)).length,
  )
  const scenes = computed(() => {
    const found: { scene: string; lines: VoiceLine[] }[] = []
    for (const line of linesOf(who.value)) {
      const kept = hasTake(line.id)
      if (filter.value === 'missing' && kept) continue
      if (filter.value === 'recorded' && !kept) continue
      const last = found.at(-1)
      if (last?.scene === line.scene) last.lines.push(line)
      else found.push({ scene: line.scene, lines: [line] })
    }
    return found
  })

  const readings = (line: VoiceLine) => Math.max(1, line.samples.length)
  const willBeUsed = (line: VoiceLine, take: HumanTake) =>
    chosenTakes(takes.value[line.id] ?? [], readings(line)).some(
      ({ file }) => file === take.file,
    )

  function put(line: string, list: HumanTake[]) {
    takes.value = { ...takes.value, [line]: list }
  }

  async function load() {
    loading.value = true
    error.value = ''
    const response = await performFetch<{ takes: TakesByLine }>(
      '/api/kind-band/voices',
    )
    if (response.success && response.data) {
      takes.value = response.data.takes
      loaded.value = true
    } else {
      error.value = response.message || 'The recordings did not load.'
    }
    loading.value = false
    await loadPortraits()
  }

  async function loadPortraits() {
    try {
      chosenPortraits.value = JSON.parse(
        localStorage.getItem(PORTRAIT_KEY) || '{}',
      )
    } catch {
      chosenPortraits.value = {}
    }
    await Promise.all(
      CAST_SHEETS.map(async ({ who: speaker, portraitJobs }) => {
        const found = await Promise.all(
          portraitJobs.map(async (job) => {
            const response = await performFetch<{
              job: { status: string; artImageId: number | null }
            }>(`/api/art/queue/${job}`)
            const image = response.success && response.data?.job.artImageId
            return image ? { job, src: `/api/art/images/${image}/file` } : null
          }),
        )
        portraits.value = {
          ...portraits.value,
          [speaker]: found.filter((one): one is Portrait => one !== null),
        }
      }),
    )
  }
  const portraitOf = (speaker: Speaker) => {
    const found = portraits.value[speaker] ?? []
    return (
      found.find(({ job }) => job === chosenPortraits.value[speaker]) ??
      found[0] ??
      null
    )
  }
  function choosePortrait(speaker: Speaker, job: number) {
    chosenPortraits.value = { ...chosenPortraits.value, [speaker]: job }
    localStorage.setItem(PORTRAIT_KEY, JSON.stringify(chosenPortraits.value))
  }

  function silence() {
    player?.pause()
    playing.value = ''
  }
  async function play(src: string) {
    const same = playing.value === src
    silence()
    if (same) return
    player ??= new Audio()
    player.onended = () => (playing.value = '')
    player.src = src
    playing.value = src
    try {
      await player.play()
    } catch (problem) {
      if (playing.value !== src) return
      playing.value = ''
      if (!(problem instanceof DOMException && problem.name === 'AbortError'))
        error.value = 'That recording would not play.'
    }
  }

  async function record(id: string) {
    if (starting.value) return
    if (recordingId.value) await stop()
    silence()
    error.value = ''
    if (!canRecord()) {
      error.value = 'This browser cannot record.'
      return
    }
    starting.value = true
    try {
      running = await startTake(() => void stop())
      recordingId.value = id
      const from = Date.now()
      seconds.value = 0
      clock = setInterval(() => {
        seconds.value = Math.floor((Date.now() - from) / 1000)
      }, 250)
    } catch (problem) {
      error.value = microphoneProblem(problem)
    } finally {
      starting.value = false
    }
  }

  async function stop(keep = true) {
    const id = recordingId.value
    const take = running
    if (!id || !take) return
    running = null
    recordingId.value = ''
    if (clock) clearInterval(clock)
    clock = null
    const sound = await take.finish()
    if (!keep) return
    if (!sound) {
      error.value = 'Nothing was recorded. Try again.'
      return
    }
    await send(id, sound)
  }

  async function send(id: string, sound: Blob) {
    saving.value = { ...saving.value, [id]: true }
    error.value = ''
    unsent.value = { ...unsent.value, [id]: sound }
    const form = new FormData()
    form.append('line', id)
    form.append('audio', sound, 'take')
    const response = await performFetch<{ takes: HumanTake[] }>(
      '/api/kind-band/voices',
      { method: 'POST', body: form },
      1,
      60_000,
    )
    if (response.success && response.data) {
      put(id, response.data.takes)
      if (unsent.value[id] === sound) {
        const { [id]: _sent, ...rest } = unsent.value
        unsent.value = rest
      }
    } else {
      error.value = `That take is not saved yet: ${response.message}`
    }
    saving.value = { ...saving.value, [id]: false }
  }
  const sendAgain = (id: string) => {
    const sound = unsent.value[id]
    return sound ? send(id, sound) : Promise.resolve()
  }

  async function remove(take: HumanTake) {
    if (playing.value === takeUrl(take)) silence()
    const response = await performFetch<{ takes: HumanTake[] }>(
      `/api/kind-band/voices/${take.line}/${take.file}`,
      { method: 'DELETE' },
    )
    if (response.success && response.data) put(take.line, response.data.takes)
    else error.value = response.message || 'That take was not deleted.'
  }

  async function makeHandover() {
    const response = await performFetch<{ path: string }>(
      '/api/kind-band/voices/handover',
      { method: 'POST' },
    )
    if (response.success && response.data)
      handover.value = new URL(response.data.path, location.origin).href
    else error.value = response.message || 'The link was not made.'
  }

  async function leave() {
    silence()
    await stop(false)
  }

  return {
    who,
    filter,
    takes,
    loading,
    loaded,
    error,
    recordingId,
    starting,
    seconds,
    saving,
    unsent,
    playing,
    portraits,
    handover,
    total: VOICE_LINES.length,
    recorded,
    progress,
    scenes,
    sheet,
    readings,
    willBeUsed,
    load,
    portraitOf,
    choosePortrait,
    play,
    record,
    stop,
    sendAgain,
    remove,
    makeHandover,
    leave,
  }
})
