// A Bog Witch match on this device: you in the first seat, one to three CPU
// witches in the others. The rules are in utils/bogWitch; this keeps the
// match, paces the other witches and remembers where you stopped.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  safeGetLocalStorage,
  safeRemoveLocalStorage,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import type { Skill } from '~/utils/bogWitch/cpu'
import { chooseMove, CPU_WITCHES, temperament } from '~/utils/bogWitch/cpu'
import {
  applyMove,
  createMatch,
  legalMoves,
  openTable,
} from '~/utils/bogWitch/engine'
import type { Line, NightAccount } from '~/utils/bogWitch/narrate'
import { accountOfNight, tell } from '~/utils/bogWitch/narrate'
import { dice } from '~/utils/bogWitch/random'
import type { BogEvent, MatchState, Move } from '~/utils/bogWitch/types'
import { curseChance, leftInBog, viewFor } from '~/utils/bogWitch/view'

export type Pace = 'slow' | 'steady' | 'quick'

const MATCH_KEY = 'kr-bog-witch-match-v1'
const SETUP_KEY = 'kr-bog-witch-setup-v1'
const YOU = 0
const LOG_LENGTH = 60
const PAUSE: Record<Pace, number> = { slow: 1500, steady: 800, quick: 250 }

interface Setup {
  rivals: string[]
  skill: Skill
  pace: Pace
}

interface SavedMatch {
  version: 1
  match: MatchState
  cast: string[]
  skill: Skill
  nightEvents: BogEvent[]
  renownAtDusk: number[]
}

export interface NightReport {
  night: number
  accounts: NightAccount[]
  final: boolean
}

function readJson<T>(key: string): T | null {
  try {
    const raw = safeGetLocalStorage(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function readSetup(): Setup {
  const kept = readJson<Partial<Setup>>(SETUP_KEY)
  const rivals = (kept?.rivals ?? []).filter((id) =>
    CPU_WITCHES.some((witch) => witch.id === id),
  )
  return {
    rivals:
      rivals.length > 0 ? rivals.slice(0, 3) : ['granny-rot', 'mad-mabel'],
    skill:
      kept?.skill === 'damp' || kept?.skill === 'drowned'
        ? kept.skill
        : 'murky',
    pace:
      kept?.pace === 'slow' || kept?.pace === 'quick' ? kept.pace : 'steady',
  }
}

export const useBogWitchStore = defineStore('bogWitch', () => {
  const setup = ref<Setup>(readSetup())
  const match = ref<MatchState | null>(null)
  const cast = ref<string[]>([])
  const skill = ref<Skill>('murky')
  const log = ref<Line[]>([])
  const report = ref<NightReport | null>(null)
  const hasSaved = ref(readJson<SavedMatch>(MATCH_KEY)?.version === 1)
  let nightEvents: BogEvent[] = []
  let renownAtDusk: number[] = []
  let timer: ReturnType<typeof setTimeout> | null = null

  const names = computed(
    () => match.value?.witches.map((witch) => witch.name) ?? [],
  )
  const you = computed(() => match.value?.witches[YOU] ?? null)
  const yourTurn = computed(
    () =>
      match.value !== null &&
      match.value.phase !== 'over' &&
      match.value.turn === YOU &&
      report.value === null,
  )
  const moves = computed<Move[]>(() =>
    match.value && yourTurn.value
      ? legalMoves(openTable(match.value), YOU)
      : [],
  )
  const curseOdds = computed(() => (match.value ? curseChance(match.value) : 0))
  const bogLeft = computed(() => (match.value ? leftInBog(match.value) : null))
  const peeked = computed(() =>
    match.value?.peek?.seat === YOU ? match.value.peek.card : null,
  )
  const latest = computed(() => log.value.at(-1) ?? null)

  function saveSetup() {
    safeSetLocalStorage(SETUP_KEY, JSON.stringify(setup.value))
  }

  function save() {
    if (!match.value || match.value.phase === 'over') {
      safeRemoveLocalStorage(MATCH_KEY)
      hasSaved.value = false
      return
    }
    const saved: SavedMatch = {
      version: 1,
      match: match.value,
      cast: cast.value,
      skill: skill.value,
      nightEvents,
      renownAtDusk,
    }
    safeSetLocalStorage(MATCH_KEY, JSON.stringify(saved))
    hasSaved.value = true
  }

  function toggleRival(id: string) {
    const rivals = setup.value.rivals
    if (rivals.includes(id)) {
      if (rivals.length > 1)
        setup.value.rivals = rivals.filter((rival) => rival !== id)
    } else if (rivals.length < 3) setup.value.rivals = [...rivals, id]
    saveSetup()
  }

  function chooseSkill(next: Skill) {
    setup.value.skill = next
    saveSetup()
  }

  function choosePace(next: Pace) {
    setup.value.pace = next
    saveSetup()
    think()
  }

  function start(seed = Math.floor(Math.random() * 2 ** 31)) {
    stop()
    cast.value = [...setup.value.rivals]
    skill.value = setup.value.skill
    const begun = createMatch({
      seed,
      names: ['You', ...cast.value.map((id) => temperament(id).name)],
    })
    match.value = begun.state
    log.value = []
    report.value = null
    nightEvents = []
    renownAtDusk = begun.state.witches.map((witch) => witch.renown)
    hear(begun.events)
    save()
    think()
  }

  function resume(): boolean {
    const saved = readJson<SavedMatch>(MATCH_KEY)
    if (saved?.version !== 1 || !saved.match?.witches) {
      safeRemoveLocalStorage(MATCH_KEY)
      hasSaved.value = false
      return false
    }
    stop()
    match.value = saved.match
    cast.value = saved.cast
    skill.value = saved.skill
    nightEvents = saved.nightEvents
    renownAtDusk = saved.renownAtDusk
    log.value = []
    report.value = null
    hear([])
    think()
    return true
  }

  function hear(events: readonly BogEvent[]) {
    const teller = { names: names.value, you: YOU }
    const lines = events
      .map((event) => tell(event, teller))
      .filter((line): line is Line => line !== null)
    log.value = [...log.value, ...lines].slice(-LOG_LENGTH)
  }

  function play(seat: number, move: Move) {
    const before = match.value
    if (!before) return
    const { state, events } = applyMove(before, seat, move)
    match.value = state
    const dusk = events.findIndex((event) => event.type === 'night')
    const tonight = dusk < 0 ? events : events.slice(0, dusk)
    nightEvents.push(...tonight)
    hear(events)
    if (dusk >= 0 || state.phase === 'over') {
      report.value = {
        night: before.night,
        accounts: accountOfNight(nightEvents, renownAtDusk),
        final: state.phase === 'over',
      }
      nightEvents = dusk < 0 ? [] : events.slice(dusk)
      renownAtDusk = state.witches.map((witch) => witch.renown)
    }
    save()
    think()
  }

  function act(move: Move) {
    if (yourTurn.value) play(YOU, move)
  }

  function onward() {
    if (report.value?.final) return
    report.value = null
    think()
  }

  function stop() {
    if (timer) clearTimeout(timer)
    timer = null
  }

  function think() {
    stop()
    const current = match.value
    if (!current || current.phase === 'over' || report.value) return
    if (current.turn === YOU) return
    const watching = current.witches[YOU]?.status !== 'foraging'
    timer = setTimeout(
      () => {
        const seat = current.turn
        const id = cast.value[seat - 1]
        if (match.value !== current || !id) return
        const move = chooseMove(viewFor(current, seat), {
          witch: temperament(id),
          skill: skill.value,
          roll: dice(current.seed ^ Math.imul(current.moves + 1, 0x9e3779b1)),
        })
        play(seat, move)
      },
      PAUSE[setup.value.pace] / (watching ? 2 : 1),
    )
  }

  function leave() {
    stop()
    match.value = null
    report.value = null
    log.value = []
  }

  return {
    setup,
    match,
    cast,
    log,
    latest,
    report,
    hasSaved,
    names,
    you,
    yourTurn,
    moves,
    curseOdds,
    bogLeft,
    peeked,
    toggleRival,
    chooseSkill,
    choosePace,
    start,
    resume,
    act,
    onward,
    leave,
  }
})
