import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  BREATHE,
  LIVING_PORTRAITS,
  PORTRAIT_CAST,
  TALK,
  type PortraitWho,
} from '@/utils/livingPortrait/cast'
import {
  actionState,
  slotIsReady,
  type SlotReports,
} from '@/utils/livingPortrait/status'
import {
  chooseNext,
  findAction,
  newDirector,
  nextClip,
  portraitPlan,
  PLAN_LIMIT,
  type DirectorState,
  type PlanOrder,
  type PortraitPlan,
} from '@/utils/livingPortrait/director'

type Report = { who: PortraitWho; look: number | null; slots: SlotReports }
type Saved = { on: boolean; plans: Partial<Record<PortraitWho, unknown>> }
type Cue = { clip: string; url: string; serial: number }

const ROOT = '/api/serendipity/living-portraits/'
const REFRESH_MS = 60_000

function storageKey(account: number) {
  return 'serendipity:living-portraits:' + account
}

export const useLivingPortraitStore = defineStore('livingPortrait', () => {
  const user = useUserStore()
  const who = ref<PortraitWho>('serendipity')
  const report = ref<Report | null>(null)
  const plan = ref<PortraitPlan>({ order: 'list', actions: [] })
  const on = ref(true)
  const loading = ref(false)
  const busy = ref('')
  const message = ref('')
  const error = ref('')
  const speaking = ref(false)
  const broken = ref<string[]>([])
  const pictures = ref<Record<string, string>>({})
  const playing = shallowRef<DirectorState>(newDirector())
  const cue = shallowRef<Cue | null>(null)

  let cued: { state: DirectorState; clip: string } | null = null
  let urls = new Map<string, Promise<string>>()
  let generation = 0
  let serial = 0
  let saved: Saved = { on: true, plans: {} }
  let timer: ReturnType<typeof setTimeout> | null = null

  const character = computed(() => LIVING_PORTRAITS[who.value])
  const allowed = computed(
    () => user.isLoggedIn && (user.isAdmin || user.isFamily),
  )
  const mayUseMature = computed(
    () => user.showMature && !user.isMaturityRestricted,
  )
  const cast = computed(() =>
    PORTRAIT_CAST.map((key) => LIVING_PORTRAITS[key]).filter(
      (entry) => !entry.mature || mayUseMature.value,
    ),
  )
  const slots = computed<SlotReports>(() => report.value?.slots ?? {})
  const alive = computed(() => on.value && ready(BREATHE))
  const canTalk = computed(() => ready(TALK))
  const actions = computed(() =>
    character.value.actions.map((action) => ({
      ...action,
      state: actionState(action, slots.value),
    })),
  )
  const reviews = computed(() =>
    Object.values(character.value.slots).filter(
      (slot) => slots.value[slot.key]?.candidate,
    ),
  )
  const making = computed(() =>
    Object.values(slots.value).some(
      (slot) => slot.state === 'drawing' || slot.state === 'waiting',
    ),
  )
  const now = computed(() =>
    alive.value
      ? (findAction(character.value, playing.value.current)?.label ??
        'Breathing easy')
      : 'Holding still',
  )
  const next = computed(() => {
    const upcoming = alive.value
      ? (playing.value.next ?? chooseNext(input(), -1, null))
      : null
    return findAction(character.value, upcoming?.key ?? null)
  })
  const waitingFirst = computed(() => {
    const first = plan.value.actions[0]
    return !next.value && first ? findAction(character.value, first) : null
  })

  function ready(key: string) {
    return slotIsReady(slots.value, key) && !broken.value.includes(key)
  }

  function input() {
    return {
      character: character.value,
      plan: plan.value,
      ready,
      speaking: speaking.value,
      random: Math.random,
    }
  }

  function read() {
    const account = user.user?.id
    saved = { on: true, plans: {} }
    if (!import.meta.client || !account) return
    try {
      const held = JSON.parse(
        window.localStorage.getItem(storageKey(account)) || 'null',
      ) as Partial<Saved> | null
      if (held && typeof held === 'object')
        saved = { on: held.on !== false, plans: held.plans ?? {} }
    } catch {
      saved = { on: true, plans: {} }
    }
  }

  function write() {
    const account = user.user?.id
    if (!import.meta.client || !account) return
    saved = {
      on: on.value,
      plans: { ...saved.plans, [who.value]: plan.value },
    }
    try {
      window.localStorage.setItem(storageKey(account), JSON.stringify(saved))
    } catch {
      message.value = 'This list lasts until you close the page.'
    }
  }

  function stopTimer() {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }

  function release() {
    generation++
    stopTimer()
    for (const pending of urls.values())
      void pending.then((url) => url && URL.revokeObjectURL(url))
    urls = new Map()
    pictures.value = {}
    broken.value = []
    report.value = null
    cued = null
    cue.value = null
    playing.value = newDirector()
  }

  function clear() {
    release()
    message.value = ''
    error.value = ''
    speaking.value = false
  }

  async function fetchMedia(key: string, candidate: boolean) {
    const token = user.token || user.user?.token
    if (!token) return ''
    const query = new URLSearchParams({ slot: key })
    if (candidate) query.set('candidate', '1')
    try {
      const response = await fetch(ROOT + who.value + '/media?' + query, {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        redirect: 'error',
      })
      if (
        !response.ok ||
        !/^(?:image|video)\//.test(response.headers.get('content-type') || '')
      )
        return ''
      const blob = await response.blob()
      return blob.size ? URL.createObjectURL(blob) : ''
    } catch {
      return ''
    }
  }

  /** A private object URL for one drawing or clip, loaded once per version. */
  function media(key: string, candidate = false): Promise<string> {
    const slot = slots.value[key]
    const version =
      key === 'look'
        ? report.value?.look
        : candidate
          ? slot?.candidate
          : slot?.version
    if (!version || !import.meta.client) return Promise.resolve('')
    const name = key + '@' + version
    const held = urls.get(name)
    if (held) return held
    const pending = fetchMedia(key, candidate)
    urls.set(name, pending)
    void pending.then((url) => {
      if (!url && urls.get(name) === pending) urls.delete(name)
    })
    return pending
  }

  async function showPicture(key: string, candidate = false) {
    const turn = generation
    const url = await media(key, candidate)
    if (turn === generation && url)
      pictures.value = {
        ...pictures.value,
        [candidate ? key + '?' : key]: url,
      }
  }

  async function line() {
    if (!alive.value) {
      cued = null
      cue.value = null
      return
    }
    const turn = generation
    const ticket = ++serial
    const step = nextClip(playing.value, input())
    if (!step.clip) return
    const url = await media(step.clip)
    if (turn !== generation || ticket !== serial) return
    if (!url) {
      markBroken(step.clip)
      return
    }
    cued = { state: step.state, clip: step.clip }
    cue.value = { clip: step.clip, url, serial: ticket }
  }

  /** A clip that will not load is passed over, and she carries on without it. */
  function markBroken(key: string) {
    if (!broken.value.includes(key)) broken.value = [...broken.value, key]
    void line()
  }

  /** The stage calls this as a cued clip starts, which lines up the one after. */
  function started() {
    if (!cued) return
    playing.value = cued.state
    void line()
  }

  function restart() {
    playing.value = newDirector()
    void line()
  }

  function setSpeaking(value: boolean) {
    if (speaking.value === value) return
    speaking.value = value
    void line()
  }

  function schedule() {
    stopTimer()
    if (making.value && user.isAdmin)
      timer = setTimeout(() => void refresh(), REFRESH_MS)
  }

  function accept(value: Report) {
    const wasAlive = alive.value
    report.value = value
    for (const key of ['still:front']) void showPicture(key)
    if (alive.value && !wasAlive) restart()
    schedule()
  }

  async function refresh() {
    if (!allowed.value) return
    const turn = generation
    loading.value = true
    try {
      const response = await performFetch<Report>(ROOT + who.value, {
        cache: 'no-store',
      })
      if (turn !== generation) return
      if (response.success && response.data) {
        error.value = ''
        accept(response.data)
      } else error.value = response.message || 'Her portrait could not load.'
    } finally {
      if (turn === generation) loading.value = false
    }
  }

  async function choose(next: PortraitWho) {
    if (
      !import.meta.client ||
      !allowed.value ||
      (LIVING_PORTRAITS[next].mature && !mayUseMature.value)
    ) {
      clear()
      return
    }
    if (report.value && who.value === next) return
    clear()
    who.value = next
    read()
    on.value = saved.on
    plan.value = portraitPlan(character.value, saved.plans[next])
    await refresh()
  }

  async function send(body: Record<string, unknown>, name: string) {
    if (!user.isAdmin || busy.value) return
    const turn = generation
    busy.value = name
    error.value = ''
    message.value = ''
    try {
      const response = await performFetch<Report>(
        ROOT + who.value,
        { method: 'POST', body: JSON.stringify(body) },
        1,
        60_000,
      )
      if (turn !== generation) return
      if (response.success && response.data) {
        message.value = response.message || ''
        accept(response.data)
      } else error.value = response.message || 'That could not be saved.'
    } finally {
      busy.value = ''
    }
  }

  const make = (key: string) => send({ action: 'make', key }, key)
  const begin = () => send({ action: 'start' }, 'start')
  const keep = (key: string) => send({ action: 'keep', key }, key)
  const redo = (key: string) => send({ action: 'redo', key }, key)
  const setLook = (image: string) => send({ action: 'look', image }, 'look')

  function setPlan(actions: string[], order: PlanOrder = plan.value.order) {
    plan.value = portraitPlan(character.value, { order, actions })
    write()
    playing.value = {
      ...playing.value,
      next: chooseNext(input(), -1, playing.value.current),
    }
    void line()
  }

  function addAction(key: string) {
    if (plan.value.actions.length < PLAN_LIMIT)
      setPlan([...plan.value.actions, key])
  }

  function changeAction(index: number, key: string) {
    setPlan(plan.value.actions.map((held, at) => (at === index ? key : held)))
  }

  function removeAction(index: number) {
    setPlan(plan.value.actions.filter((_, at) => at !== index))
  }

  function moveAction(index: number, by: number) {
    const list = [...plan.value.actions]
    const [held] = list.splice(index, 1)
    if (held === undefined) return
    list.splice(Math.max(0, index + by), 0, held)
    setPlan(list)
  }

  /** Plays one action as soon as the clip on stage ends. */
  function playNow(index: number) {
    const key = plan.value.actions[index]
    if (!key) return
    playing.value = {
      ...playing.value,
      queue: [],
      calm: 0,
      next: { index, key },
    }
    void line()
  }

  function setOn(value: boolean) {
    on.value = value
    write()
    if (value) restart()
    else void line()
  }

  return {
    who,
    report,
    plan,
    on,
    loading,
    busy,
    message,
    error,
    pictures,
    cue,
    character,
    cast,
    slots,
    alive,
    canTalk,
    actions,
    reviews,
    making,
    now,
    next,
    waitingFirst,
    allowed,
    choose,
    clear,
    refresh,
    started,
    restart,
    markBroken,
    setSpeaking,
    showPicture,
    make,
    begin,
    keep,
    redo,
    setLook,
    setPlan,
    addAction,
    changeAction,
    removeAction,
    moveAction,
    playNow,
    setOn,
  }
})
