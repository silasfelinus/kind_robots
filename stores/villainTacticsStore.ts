import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  createVtBattle,
  vtCanPlay,
  vtEndTurn,
  vtPlay,
} from '~/utils/villainTactics/battle'
import { vtCpuPlay } from '~/utils/villainTactics/cpu'
import {
  vtMatchupProblems,
  vtOpposite,
  vtPresetMatchup,
  vtRandomMatchup,
  type VtMatchup,
} from '~/utils/villainTactics/matchups'
import type {
  VtAllegiance,
  VtBattle,
  VtTeam,
} from '~/utils/villainTactics/types'

export type VtScreen = 'title' | 'versus' | 'battle'

interface VtRecord {
  wins: number
  losses: number
  draws: number
  played: string[]
}

interface VtSaved {
  version: 1
  record: VtRecord
  battle: VtBattle | null
  matchup: VtMatchup | null
}

export const VT_STORAGE_KEY = 'kr-villain-tactics-v1'
const CPU_PAUSE_MS = 420

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage
}

function emptyRecord(): VtRecord {
  return { wins: 0, losses: 0, draws: 0, played: [] }
}

const pause = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

export const useVillainTacticsStore = defineStore('villainTactics', () => {
  const screen = ref<VtScreen>('title')
  const battle = ref<VtBattle | null>(null)
  const matchup = ref<VtMatchup | null>(null)
  const record = ref<VtRecord>(emptyRecord())
  const selectedCard = ref<number | null>(null)
  const cpuThinking = ref(false)
  const message = ref('')
  const loaded = ref(false)

  const canResume = computed(() => !!battle.value && !battle.value.winner)
  const yourTurn = computed(
    () =>
      !!battle.value &&
      !battle.value.winner &&
      battle.value.turn === 'player' &&
      !cpuThinking.value,
  )

  function persist() {
    const store = storage()
    if (!store) return
    const saved: VtSaved = {
      version: 1,
      record: record.value,
      battle: battle.value,
      matchup: matchup.value,
    }
    try {
      store.setItem(VT_STORAGE_KEY, JSON.stringify(saved))
    } catch {
      message.value = 'Progress could not be saved on this device.'
    }
  }

  function load() {
    if (loaded.value) return
    loaded.value = true
    const store = storage()
    const raw = store?.getItem(VT_STORAGE_KEY)
    if (!raw) return
    try {
      const saved = JSON.parse(raw) as VtSaved
      if (saved.version !== 1) return
      record.value = { ...emptyRecord(), ...saved.record }
      battle.value = saved.battle
      matchup.value = saved.matchup
    } catch {
      message.value = 'A damaged save was ignored.'
    }
  }

  function open(next: VtScreen) {
    screen.value = next
    selectedCard.value = null
    message.value = ''
  }

  function buildPreset(
    lead: SignaturePowerId,
    allegiance: VtAllegiance,
    partnerChoice: 0 | 1,
  ) {
    return vtPresetMatchup(lead, allegiance, partnerChoice)
  }

  function buildRandom(allegiance?: VtAllegiance) {
    return vtRandomMatchup(Date.now() % 2_147_483_647, allegiance)
  }

  function buildCustom(player: VtTeam, rival: Omit<VtTeam, 'allegiance'>) {
    const built: VtMatchup = {
      kind: 'custom',
      player,
      rival: { ...rival, allegiance: vtOpposite(player.allegiance) },
    }
    return built
  }

  async function startBattle(next: VtMatchup) {
    const problems = vtMatchupProblems(next)
    if (problems.length) {
      message.value = problems[0]!
      return
    }
    matchup.value = next
    battle.value = createVtBattle(
      next.player,
      next.rival,
      Date.now() % 2_147_483_647,
    )
    selectedCard.value = null
    message.value = ''
    screen.value = 'battle'
    persist()
    if (battle.value.turn === 'rival') await runCpu()
  }

  function selectCard(index: number | null) {
    selectedCard.value = selectedCard.value === index ? null : index
    message.value = ''
  }

  function playToLane(lane: number) {
    if (!battle.value || selectedCard.value === null || !yourTurn.value) return
    const check = vtCanPlay(battle.value, 'player', selectedCard.value, lane)
    if (!check.ok) {
      message.value = check.reason ?? 'That play is not allowed.'
      return
    }
    battle.value = vtPlay(battle.value, 'player', selectedCard.value, lane)
    selectedCard.value = null
    settle()
  }

  async function endTurn() {
    if (!battle.value || !yourTurn.value) return
    selectedCard.value = null
    battle.value = vtEndTurn(battle.value)
    settle()
    await runCpu()
  }

  async function runCpu() {
    if (!battle.value || battle.value.turn !== 'rival') return
    cpuThinking.value = true
    try {
      await pause(CPU_PAUSE_MS)
      while (
        battle.value &&
        !battle.value.winner &&
        battle.value.turn === 'rival' &&
        battle.value.playsLeft > 0
      ) {
        const play = vtCpuPlay(battle.value, 'rival')
        if (!play) break
        battle.value = vtPlay(battle.value, 'rival', play.handIndex, play.lane)
        await pause(CPU_PAUSE_MS)
      }
      if (battle.value && !battle.value.winner)
        battle.value = vtEndTurn(battle.value)
    } finally {
      cpuThinking.value = false
      settle()
    }
  }

  function settle() {
    const current = battle.value
    if (current?.winner && matchup.value) {
      const key = `${current.seed}`
      if (!record.value.played.includes(key)) {
        record.value.played = [...record.value.played, key].slice(-200)
        if (current.winner === 'player') record.value.wins += 1
        else if (current.winner === 'rival') record.value.losses += 1
        else record.value.draws += 1
      }
    }
    persist()
  }

  function leaveBattle() {
    if (battle.value?.winner) battle.value = null
    open('title')
    persist()
  }

  return {
    screen,
    battle,
    matchup,
    record,
    selectedCard,
    cpuThinking,
    message,
    canResume,
    yourTurn,
    load,
    open,
    buildPreset,
    buildRandom,
    buildCustom,
    startBattle,
    selectCard,
    playToLane,
    endTurn,
    runCpu,
    leaveBattle,
  }
})
