import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  createVtBattle,
  vtActions,
  vtCheckPlan,
  vtResolveRound,
} from '~/utils/villainTactics/battle'
import { vtCpuPlan } from '~/utils/villainTactics/cpu'
import {
  vtApplyChoice,
  vtChooseNode,
  vtChooseOption,
  vtFreshRunMeta,
  vtRecordRun,
  vtResolveRunBattle,
  vtRunBattle,
  vtStartRun,
  vtTakeReward,
  type VtRun,
  type VtRunMeta,
} from '~/utils/villainTactics/graduation'
import type { VtGadgetId } from '~/utils/villainTactics/graduationContent'
import {
  vtMatchupProblems,
  vtOpposite,
  vtPresetMatchup,
  vtRandomMatchup,
  type VtMatchup,
} from '~/utils/villainTactics/matchups'
import type {
  VtAllegiance,
  VtAllocation,
  VtBattle,
  VtTeam,
} from '~/utils/villainTactics/types'

export type VtScreen = 'title' | 'versus' | 'battle' | 'graduation'
export type VtBattleMode = 'versus' | 'graduation'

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
  battleMode?: VtBattleMode
}

interface VtGraduationSaved {
  version: 1
  run: VtRun | null
  meta: VtRunMeta
}

export const VT_STORAGE_KEY = 'kr-villain-tactics-v1'
export const VT_GRADUATION_KEY = 'kr-villain-tactics-graduation-v1'

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage
}

function emptyRecord(): VtRecord {
  return { wins: 0, losses: 0, draws: 0, played: [] }
}

const newSeed = () => Date.now() % 2_147_483_647

export const useVillainTacticsStore = defineStore('villainTactics', () => {
  const screen = ref<VtScreen>('title')
  const battle = ref<VtBattle | null>(null)
  const battleMode = ref<VtBattleMode>('versus')
  const matchup = ref<VtMatchup | null>(null)
  const record = ref<VtRecord>(emptyRecord())
  const run = ref<VtRun | null>(null)
  const runMeta = ref<VtRunMeta>(vtFreshRunMeta())
  const selectedCard = ref<number | null>(null)
  const plan = ref<VtAllocation[]>([])
  const revealing = ref(false)
  const message = ref('')
  const loaded = ref(false)

  const canResume = computed(
    () =>
      battleMode.value === 'versus' && !!battle.value && !battle.value.winner,
  )
  const runActive = computed(
    () =>
      !!run.value &&
      run.value.phase !== 'failed' &&
      run.value.phase !== 'graduated',
  )
  const canPlan = computed(
    () => !!battle.value && !battle.value.winner && !revealing.value,
  )
  const actionsLeft = computed(() =>
    battle.value ? vtActions(battle.value, 'player') - plan.value.length : 0,
  )

  function write(key: string, value: unknown) {
    const store = storage()
    if (!store) return
    try {
      store.setItem(key, JSON.stringify(value))
    } catch {
      message.value = 'Progress could not be saved on this device.'
    }
  }

  function persist() {
    const saved: VtSaved = {
      version: 1,
      record: record.value,
      battle: battle.value,
      matchup: matchup.value,
      battleMode: battleMode.value,
    }
    write(VT_STORAGE_KEY, saved)
    const graduation: VtGraduationSaved = {
      version: 1,
      run: run.value,
      meta: runMeta.value,
    }
    write(VT_GRADUATION_KEY, graduation)
  }

  function read<T>(key: string): T | null {
    const raw = storage()?.getItem(key)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      message.value = 'A damaged save was ignored.'
      return null
    }
  }

  function load() {
    if (loaded.value) return
    loaded.value = true
    const saved = read<VtSaved>(VT_STORAGE_KEY)
    if (saved?.version === 1) {
      record.value = { ...emptyRecord(), ...saved.record }
      battle.value = saved.battle?.version === 2 ? saved.battle : null
      matchup.value = saved.matchup
      battleMode.value = saved.battleMode ?? 'versus'
    }
    const graduation = read<VtGraduationSaved>(VT_GRADUATION_KEY)
    if (graduation?.version === 1) {
      run.value = graduation.run
      runMeta.value = { ...vtFreshRunMeta(), ...graduation.meta }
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
    return vtRandomMatchup(newSeed(), allegiance)
  }

  function buildCustom(player: VtTeam, rival: Omit<VtTeam, 'allegiance'>) {
    const built: VtMatchup = {
      kind: 'custom',
      player,
      rival: { ...rival, allegiance: vtOpposite(player.allegiance) },
    }
    return built
  }

  function startBattle(next: VtMatchup) {
    const problems = vtMatchupProblems(next)
    if (problems.length) {
      message.value = problems[0]!
      return
    }
    matchup.value = next
    battleMode.value = 'versus'
    battle.value = createVtBattle(next.player, next.rival, newSeed())
    resetRound()
    message.value = ''
    screen.value = 'battle'
    persist()
  }

  function resetRound() {
    selectedCard.value = null
    plan.value = []
    revealing.value = false
  }

  function selectCard(uid: number | null) {
    if (!canPlan.value) return
    message.value = ''
    if (uid !== null && plan.value.some((entry) => entry.uid === uid)) {
      plan.value = plan.value.filter((entry) => entry.uid !== uid)
      selectedCard.value = null
      return
    }
    selectedCard.value = selectedCard.value === uid ? null : uid
  }

  function assignToQuest(quest: number) {
    if (!battle.value || selectedCard.value === null || !canPlan.value) return
    const next = [
      ...plan.value.filter((entry) => entry.uid !== selectedCard.value),
      { uid: selectedCard.value, quest },
    ]
    const check = vtCheckPlan(battle.value, 'player', next)
    if (!check.ok) {
      message.value = check.reason ?? 'That plan is not allowed.'
      return
    }
    plan.value = next
    selectedCard.value = null
  }

  function lockIn() {
    if (!battle.value || !canPlan.value) return
    const check = vtCheckPlan(battle.value, 'player', plan.value)
    if (!check.ok) {
      message.value = check.reason ?? 'That plan is not allowed.'
      return
    }
    const rival = vtCpuPlan(battle.value, 'rival')
    battle.value = vtResolveRound(battle.value, {
      player: plan.value,
      rival,
    })
    plan.value = []
    selectedCard.value = null
    revealing.value = true
    settle()
  }

  function closeReveal() {
    revealing.value = false
  }

  function settle() {
    const current = battle.value
    if (current?.winner && battleMode.value === 'versus' && matchup.value) {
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

  function guard(action: () => VtRun) {
    try {
      const next = action()
      const finished =
        run.value?.phase !== next.phase &&
        (next.phase === 'failed' || next.phase === 'graduated')
      run.value = next
      if (finished) runMeta.value = vtRecordRun(runMeta.value, next)
      message.value = ''
    } catch (error) {
      message.value =
        error instanceof Error ? error.message : 'That choice did not work.'
    }
    persist()
  }

  function startRun(input: {
    lead: SignaturePowerId
    partner: SignaturePowerId
    allegiance: VtAllegiance
    gadget: VtGadgetId | null
  }) {
    if (input.gadget && !runMeta.value.gadgets.includes(input.gadget)) {
      message.value = 'That gadget is not unlocked yet.'
      return
    }
    if (battleMode.value === 'graduation') battle.value = null
    guard(() => vtStartRun({ ...input, seed: newSeed() }))
    screen.value = 'graduation'
  }

  function beginRunFight() {
    const current = run.value
    if (!current || current.phase !== 'battle') return
    const setup = vtRunBattle(current)
    battleMode.value = 'graduation'
    battle.value = createVtBattle(
      setup.player,
      setup.rival,
      setup.seed,
      setup.options,
    )
    resetRound()
    screen.value = 'battle'
    persist()
  }

  function chooseRoute(index: number) {
    if (!run.value) return
    guard(() => vtChooseNode(run.value!, index))
    if (run.value?.phase === 'battle') beginRunFight()
  }

  function chooseOption(id: string) {
    if (!run.value) return
    guard(() => vtChooseOption(run.value!, id))
  }

  function takeReward(cardId: string | null) {
    if (!run.value) return
    guard(() => vtTakeReward(run.value!, cardId))
  }

  function applyChoice(picks: number[]) {
    if (!run.value) return
    guard(() => vtApplyChoice(run.value!, picks))
  }

  function finishRunFight() {
    const current = battle.value
    if (!run.value || !current?.winner || battleMode.value !== 'graduation')
      return
    guard(() => vtResolveRunBattle(run.value!, current))
    battle.value = null
    screen.value = 'graduation'
    persist()
    if (run.value?.phase === 'battle') beginRunFight()
  }

  function resumeRun() {
    screen.value =
      run.value?.phase === 'battle' &&
      battleMode.value === 'graduation' &&
      battle.value
        ? 'battle'
        : 'graduation'
  }

  function abandonRun() {
    if (run.value && runActive.value) {
      run.value = { ...run.value, phase: 'failed', message: 'You dropped out.' }
      runMeta.value = vtRecordRun(runMeta.value, run.value)
    }
    run.value = null
    if (battleMode.value === 'graduation') battle.value = null
    persist()
  }

  return {
    screen,
    battle,
    battleMode,
    matchup,
    record,
    run,
    runMeta,
    selectedCard,
    plan,
    revealing,
    message,
    canResume,
    runActive,
    canPlan,
    actionsLeft,
    load,
    open,
    buildPreset,
    buildRandom,
    buildCustom,
    startBattle,
    selectCard,
    assignToQuest,
    lockIn,
    closeReveal,
    leaveBattle,
    startRun,
    beginRunFight,
    chooseRoute,
    chooseOption,
    takeReward,
    applyChoice,
    finishRunFight,
    resumeRun,
    abandonRun,
  }
})
